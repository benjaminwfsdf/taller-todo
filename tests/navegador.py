"""Pruebas de navegador contra un servidor estático local con API simuladas."""
import hashlib
import os
import random
import re
import struct
import zlib
from collections import Counter
from datetime import datetime
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:3000"
WIDTHS = [360, 390, 768, 1366, 1920, 3840]
HTML = sorted(path.name for path in Path(".").glob("*.html"))
QR_FILES = {
    "qrious-4.0.2.min.js": "db99dcaf40a926181bce4522477c2efc5924f6c4b29111b6a97faea477c9528b",
    "jsqr-1.4.0.js": "bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859",
}
qr_directory = os.environ.get("TALLER_QR_FIXTURES")
qr_sources = {}
if qr_directory:
    for name, digest in QR_FILES.items():
        source = (Path(qr_directory) / name).read_bytes()
        assert hashlib.sha256(source).hexdigest() == digest, name
        qr_sources[name] = source


def photo(width, height):
    def chunk(kind, data):
        return (struct.pack(">I", len(data)) + kind + data
                + struct.pack(">I", zlib.crc32(kind + data)))

    random_bytes = random.Random(52).randbytes
    raster = b"".join(b"\x00" + random_bytes(width * 3) for _ in range(height))
    return (b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raster))
            + chunk(b"IEND", b""))


PHOTO = photo(2, 2)
LARGE_PHOTO = photo(2400, 1200)


def smoke(browser):
    context = browser.new_context(service_workers="block", reduced_motion="reduce")
    context.route("**/*", baseline)
    page = context.new_page()
    issues = []
    page.on("pageerror", lambda error: issues.append((page.url, str(error))))
    page.on("response", lambda response: issues.append((response.url, response.status))
            if response.url.startswith(BASE) and response.status >= 400 else None)
    page.on("dialog", lambda dialog: dialog.dismiss())
    for name in HTML:
        page.goto(f"{BASE}/{name}", wait_until="load")
        for width in WIDTHS:
            page.set_viewport_size({"width": width, "height": min(2160, max(800, width // 2))})
            page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
            result = page.evaluate("""() => ({
                css: [...document.styleSheets].some(sheet => sheet.href?.endsWith('/css/styles.css')),
                excess: document.documentElement.scrollWidth - innerWidth
            })""")
            if not result["css"] or result["excess"] > 1:
                issues.append((name, width, result))
    context.close()
    assert not issues, issues
    print(f"Pantallas: {len(HTML)} × {len(WIDTHS)} resoluciones")


def baseline(route):
    url = route.request.url
    if url.startswith(BASE):
        return route.continue_()
    if url == "https://cdn.jsdelivr.net/npm/qrious@4.0.2/dist/qrious.min.js" and qr_sources:
        return route.fulfill(content_type="application/javascript", body=qr_sources["qrious-4.0.2.min.js"])
    if "script.google.com" in url:
        return route.fulfill(json=[] if "obtenerClientes" in url else {})
    if "open-meteo.com" in url:
        return route.fulfill(json={
            "current": {"temperature_2m": 18, "wind_speed_10m": 4, "weather_code": 0},
            "daily": {"temperature_2m_min": [7], "temperature_2m_max": [20]},
        })
    if route.request.resource_type == "script":
        return route.fulfill(content_type="application/javascript", body="")
    return route.abort()


def direct_access(browser):
    context = browser.new_context(service_workers="block")
    context.route("**/*", baseline)
    page = context.new_page()
    page.add_init_script("""(() => {
        for (const store of [localStorage, sessionStorage]) {
            for (const key of ['ga_auth_until', 'acceso_computadores', 'auth_until_ts']) {
                store.setItem(key, 'obsolete-fixture');
            }
            store.setItem('taller:test-unrelated', 'keep');
        }
    })();""")
    for path, control in (
        ("gestion_autos.html", "a[href='agregar.html']"),
        ("dpf_off.html", "a[href='buscar_dpf.html']"),
        ("informes.html", "#paper #patente"),
    ):
        page.goto(f"{BASE}/{path}")
        expect(page.locator(control).first).to_be_visible()
        expect(page.locator("input[type=password], #auth-overlay, #lockForm")).to_have_count(0)
        assert not page.locator("body").evaluate("body => body.classList.contains('locked')")
        assert page.evaluate("""() => [localStorage, sessionStorage].every(store =>
            ['ga_auth_until', 'acceso_computadores', 'auth_until_ts'].every(key =>
                store.getItem(key) === null) && store.getItem('taller:test-unrelated') === 'keep'
        )""")
        if path == "informes.html":
            page.locator(control).fill("TEST21")
            expect(page.locator(control)).to_have_value("TEST21")
    context.close()
    print("Acceso directo a Gestión, DPF e Informes: correcto")


def automotive_clock(browser):
    context = browser.new_context(
        service_workers="block", timezone_id="America/Santiago", reduced_motion="reduce"
    )
    context.route("**/*", baseline)
    page = context.new_page()
    page.clock.install(time=datetime.fromisoformat("2026-12-07T13:27:00-03:00"))
    page.clock.pause_at(datetime.fromisoformat("2026-12-07T13:27:59-03:00"))
    page.goto(BASE + "/panel_clientes.html")
    expect(page.locator("#horaPrincipal")).to_have_text("13:27")
    expect(page.locator("#segundos")).to_have_text("59")
    expect(page.locator("#meridiano")).to_be_hidden()
    expect(page.locator("#tActual")).to_have_text("18")
    expect(page.locator("#fecha")).to_contain_text("diciembre")
    car = page.locator(".clock-car img")
    expect(car).to_have_count(1)
    assert car.evaluate("img => img.complete && img.naturalWidth > 0")
    page.clock.run_for(1000)
    expect(page.locator("#horaPrincipal")).to_have_text("13:28")
    expect(page.locator("#segundos")).to_have_text("00")
    expect(page.locator("#hora")).to_have_attribute("datetime", "13:28:00")
    page.locator("#formatoHora").click()
    expect(page.locator("#horaPrincipal")).to_have_text("01:28")
    expect(page.locator("#meridiano")).to_have_text("PM")
    page.reload()
    expect(page.locator("#formatoHora")).to_have_attribute("aria-pressed", "true")
    expect(page.locator("#horaPrincipal")).to_have_text("01:28")
    page.locator("#formatoHora").click()
    expect(page.locator("#horaPrincipal")).to_have_text("13:28")
    context.close()
    print("Reloj: SVG local, cambio de minuto, segundos, preferencias 12/24 h, fecha y clima correctos")


def check_qr(page):
    if not qr_sources:
        print("Decodificación QR omitida: define TALLER_QR_FIXTURES para ejecutarla")
        return
    expect(page.locator("#qr")).to_be_visible()
    page.add_script_tag(content=qr_sources["jsqr-1.4.0.js"].decode())
    decoded = page.locator("#qr").evaluate("""canvas => {
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
        return jsQR(pixels.data, pixels.width, pixels.height)?.data;
    }""")
    assert decoded == BASE + "/aceite_publico.html?id=TEST", decoded


def functionality(browser):
    context = browser.new_context(service_workers="block", reduced_motion="reduce")
    calls = Counter()
    queue = [{"Patente": "SIM001", "Modelo": "<b>Modelo</b>"},
             {"Patente": "SIM002", "Modelo": "Segundo"}]
    service = {"patente": "SIM001"}
    upload = {}
    state = {"queue_failed": False, "photos_confirmed": False, "hold_delete": False, "detail_failed": False}

    def mock(route):
        request = route.request
        url = request.url
        params = parse_qs(urlsplit(url).query)
        action = params.get("action", params.get("funcion", [""]))[0]
        if "script.google.com" not in url:
            return baseline(route)
        if request.method == "POST":
            calls["POST"] += 1
            if request.headers.get("content-type", "").startswith("text/plain"):
                payload = request.post_data_json
                oil_action = payload.get("action", "")
                if oil_action.startswith("subir_"):
                    calls[oil_action] += 1
                    assert payload["id_servicio"] == "TEST"
                    upload[oil_action] = payload
                if oil_action == "actualizar_servicio":
                    return route.fulfill(json={"ok": True})
            return route.abort("failed")
        if action == "agregarCliente":
            calls[action] += 1
            queue.append({"Patente": params["patente"][0], "Modelo": params["modelo"][0]})
            return route.fulfill(json={"ok": True})
        if action == "eliminarPrimero":
            calls[action] += 1
            if state["hold_delete"]:
                return route.abort("failed")
            queue.pop(0)
            return route.fulfill(json={"ok": True})
        if action == "obtenerClientes":
            calls[action] += 1
            return route.fulfill(status=503, json={}) if state["queue_failed"] else route.fulfill(json=queue)
        if action == "obtener_servicio":
            if state["detail_failed"]:
                return route.fulfill(status=503, json={})
            if state["photos_confirmed"]:
                service.update(p2_foto_aceite_url="https://example.com/aceite",
                               p2_foto_filtro_url="https://example.com/filtro")
            return route.fulfill(json=service)
        if action == "actualizar_servicio":
            if params.get("estado") == ["cerrado"]:
                calls["close"] += 1
                service["estado"] = "cerrado"
            return route.fulfill(json={"ok": True})
        if action == "buscar_por_patente":
            return route.fulfill(json=[{"fecha": "2026-11-01", "km": "10000", "proximo_servicio_km": "15000"}])
        if action == "buscarPorPatente":
            return route.fulfill(json={"success": True, "registros": [
                {"Fuente": "Hoja1", "Marca": "Marca", "Modelo": "Modelo", "Estado": "LISTO",
                 "Fecha": "2026-11-02", "Detalle": "Revisión"},
                {"Fuente": "DatosInforme", "Codigo": "P0001", "Detalle": "Diagnóstico"},
            ]})
        return route.fulfill(json={})

    context.route("**/*", mock)
    page = context.new_page()
    page.goto(BASE + "/index.html")
    page.locator("#menu-search").fill("panel clientes")
    expect(page.locator("#menu-results")).to_contain_text("Panel")
    page.locator("#menu-clear").click()
    page.get_by_role("button", name="Ver opciones").first.click()
    expect(page).to_have_url(BASE + "/index.html?section=grupo-aceite")
    page.go_back()
    expect(page.locator("#main-menu")).to_be_visible()
    page.go_forward()
    expect(page.locator("#grupo-aceite")).to_be_visible()
    page.locator("#grupo-aceite .menu-favorite").first.click()
    page.go_back()
    expect(page.locator("#menu-shortcuts")).to_contain_text("Accesos rápidos")
    page.reload()
    expect(page.locator("#menu-shortcuts")).to_contain_text("Accesos rápidos")

    page.goto(BASE + "/historial.html")
    page.locator("#history-plate").fill("sim-001")
    page.get_by_role("button", name="Consultar").click()
    expect(page.locator("#history-results")).to_contain_text("15000 km")
    expect(page.locator("#history-results")).to_contain_text("Diagnóstico")
    page.get_by_role("button", name="Limpiar").click()
    expect(page.locator("#history-results")).to_be_empty()

    page.goto(BASE + "/panel_clientes.html")
    expect(page.locator("#actual")).to_contain_text("SIM001")
    expect(page.locator("#actual")).to_contain_text("<b>Modelo</b>")
    expect(page.locator("#actual b")).to_have_count(0)
    page.evaluate("window.firstCard = document.querySelector('#actual .turno')")
    page.wait_for_timeout(3300)
    assert page.evaluate("window.firstCard === document.querySelector('#actual .turno')")
    queue.pop(0)
    expect(page.locator("#actual")).to_contain_text("SIM002", timeout=6000)
    state["queue_failed"] = True
    expect(page.locator("#turnosConexion")).to_contain_text("última actualización", timeout=6000)
    expect(page.locator("#actual")).to_contain_text("SIM002")

    state["queue_failed"] = False
    page.goto(BASE + "/clientes_turno.html")
    page.locator("#patente").fill("SIM003")
    page.locator("#modelo").fill("Modelo simulado")
    page.locator("#registrarTurno").click()
    expect(page.locator("#confirmacion")).to_contain_text("Cliente verificado")
    assert calls["agregarCliente"] == 1
    page.on("dialog", lambda dialog: dialog.accept())
    state["hold_delete"] = True
    page.locator("#cerrarTurno").click()
    expect(page.locator(".app-status")).to_contain_text("Confirmación pendiente")
    page.locator("#cerrarTurno").click()
    assert calls["eliminarPrimero"] == 1
    queue.pop(0)
    page.locator("#cerrarTurno").click()
    expect(page.locator("#confirmacion")).to_contain_text("Operación pendiente verificada")
    assert calls["eliminarPrimero"] == 1

    page.evaluate("""() => {
      sessionStorage.setItem('aceite_id', 'TEST');
      sessionStorage.setItem('taller:aceite:resume', 'aceite_paso1.html');
    }""")
    page.goto(BASE + "/aceite_paso3.html")
    expect(page.locator("#guardarAceite")).to_be_disabled()
    page.get_by_role("link", name="Reanudar servicio").click()
    expect(page).to_have_url(BASE + "/aceite_paso1.html")
    page.locator("#observaciones").fill("Borrador de prueba")
    page.reload()
    expect(page.locator("#observaciones")).to_have_value("Borrador de prueba")
    page.locator("#guardarAceite").click()
    expect(page).to_have_url(BASE + "/aceite_paso2.html")
    page.locator("#guardarAceite").click()
    expect(page.locator(".app-status")).to_contain_text("ambas fotos")
    page.locator("#fotoAceite").set_input_files({
        "name": "invalida.png", "mimeType": "image/png", "buffer": b"imagen invalida"
    })
    page.locator("#fotoFiltro").set_input_files({
        "name": "evidencia.png", "mimeType": "image/png", "buffer": PHOTO
    })
    page.locator("#guardarAceite").click()
    expect(page.locator("#aceite-estado[data-state=error]")).to_be_visible()
    assert calls["subir_fotos"] == 0
    page.locator("#fotoAceite").set_input_files({
        "name": "evidencia.png", "mimeType": "image/png", "buffer": LARGE_PHOTO
    })
    expect(page.locator(".evidence-preview").first).to_be_visible()
    state["detail_failed"] = True
    page.locator("#guardarAceite").click()
    expect(page.locator("#aceite-estado[data-state=error]")).to_be_visible()
    assert calls["subir_fotos"] == 0
    state["detail_failed"] = False
    page.locator("#guardarAceite").click()
    expect(page.locator("#aceite-estado")).to_contain_text("Confirmación pendiente")
    encoded = upload["subir_fotos"]["foto_aceite"]
    assert len(encoded) < len(LARGE_PHOTO)
    assert set(upload["subir_fotos"]) == {"action", "id_servicio", "foto_aceite", "foto_filtro"}
    image_size = page.evaluate("""async encoded => {
        const image = new Image();
        image.src = 'data:image/jpeg;base64,' + encoded;
        await image.decode();
        return [image.naturalWidth, image.naturalHeight];
    }""", encoded)
    assert image_size == [1600, 800], image_size
    page.get_by_role("link", name="Pausar verificación").click()
    expect(page).to_have_url(BASE + "/checklist.html")
    page.get_by_role("link", name="Reanudar servicio abierto").click()
    expect(page).to_have_url(BASE + "/aceite_paso2.html")
    page.locator("#guardarAceite").click()
    expect(page.locator(".app-status")).to_contain_text("Confirmación pendiente")
    assert calls["subir_fotos"] == 1, calls
    state["photos_confirmed"] = True
    page.locator("#guardarAceite").click()
    expect(page).to_have_url(BASE + "/aceite_paso3.html")
    assert calls["subir_fotos"] == 1, calls

    for field in ("temp", "tapon", "drenado"):
        page.locator("#" + field).check()
    page.locator("#estado_tapon").select_option(label="Bueno")
    page.locator("#guardarAceite").click()
    expect(page).to_have_url(BASE + "/aceite_paso4.html")
    for field in ("filtro_viejo", "sello_viejo", "filtro_nuevo"):
        page.locator("#" + field).check()
    page.locator("#fotoFiltro").set_input_files({
        "name": "filtro.png", "mimeType": "image/png", "buffer": PHOTO
    })
    page.locator("#guardarAceite").click()
    expect(page.locator(".app-status")).to_contain_text("Confirmación pendiente")
    service["p4_foto_filtro_url"] = "https://example.com/filtro-instalado"
    page.locator("#guardarAceite").click()
    expect(page).to_have_url(BASE + "/aceite_paso5.html")
    assert calls["subir_foto_paso4"] == 1
    for field, text in {"tipo": "5W30", "norma": "ACEA C3", "cantidad": "4.5"}.items():
        page.locator("#" + field).fill(text)
    page.locator("#guardarAceite").click()
    expect(page).to_have_url(BASE + "/aceite_paso6.html")
    for field in ("motor", "luz", "fugas", "nivel"):
        page.locator("#" + field).check()
    page.locator("#fotoFinal").set_input_files({
        "name": "final.png", "mimeType": "image/png", "buffer": PHOTO
    })
    page.locator("#guardarAceite").click()
    expect(page.locator(".app-status")).to_contain_text("Confirmación pendiente")
    service["p6_foto_final_url"] = "https://example.com/final"
    page.locator("#guardarAceite").click()
    expect(page).to_have_url(BASE + "/aceite_cierre.html")
    assert calls["subir_foto_paso6"] == 1
    page.locator("#kmprox").fill("15000")
    page.locator("#guardarAceite").click()
    expect(page.locator("#link")).to_contain_text("aceite_publico.html?id=TEST")
    check_qr(page)
    expect(page.locator("#guardarAceite")).to_be_disabled()
    page.reload()
    expect(page.locator("#link")).to_contain_text("aceite_publico.html?id=TEST")
    expect(page.locator("#guardarAceite")).to_be_disabled()
    context.grant_permissions(["clipboard-read", "clipboard-write"])
    copy = page.get_by_role("button", name=re.compile("copiar", re.IGNORECASE))
    copy.click()
    copy.click()
    assert page.evaluate("navigator.clipboard.readText()") == BASE + "/aceite_publico.html?id=TEST"
    assert calls["close"] == 1
    page.evaluate("sessionStorage.setItem('aceite_id', 'TEST')")
    page.reload()
    page.locator("#kmprox").fill("15000")
    page.locator("#guardarAceite").click()
    expect(page.locator("#link")).to_contain_text("aceite_publico.html?id=TEST")
    assert calls["close"] == 1

    page.goto(BASE + "/estado.html")
    page.locator("#patente").fill("SIM001")
    context.set_offline(True)
    before = calls["POST"]
    page.locator("#btnGuardar").click()
    expect(page.locator(".app-status[data-save-state=failed]")).to_be_visible()
    assert calls["POST"] == before
    expect(page.locator("#patente")).to_have_value("SIM001")
    context.set_offline(False)
    page.locator("#btnGuardar").click()
    expect(page.locator("#mensaje")).to_contain_text("Confirmación pendiente")
    page.reload()
    expect(page.locator("#patente")).to_have_value("SIM001")
    post_count = calls["POST"]
    page.locator("#btnGuardar").click()
    expect(page.locator("#mensaje")).to_contain_text("Confirmación pendiente")
    assert calls["POST"] == post_count, calls
    page.locator("[data-cancel-save]").click()
    expect(page.locator(".app-status[data-save-state='cancelled']")).to_be_visible()
    expect(page.locator("#patente")).to_have_value("SIM001")
    page.reload()
    page.locator("#btnGuardar").click()
    expect(page.locator("#mensaje")).to_contain_text("Confirmación pendiente")
    assert calls["POST"] == post_count, calls
    context.close()
    print("Menú, historial, turnos, borradores y confirmaciones ambiguas: correctos")


def pwa(browser):
    context = browser.new_context()
    context.route("**/*", baseline)
    page = context.new_page()
    page.route(BASE + "/prueba-cache", lambda route: route.fulfill(content_type="text/html", body="<title>Caché previa</title>"))
    page.goto(BASE + "/prueba-cache")
    page.evaluate("async () => { await caches.open('taller-cache-v2.1'); await caches.open('otra-aplicacion'); }")
    page.goto(BASE + "/index.html")
    page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=25000)
    names = page.evaluate("caches.keys()")
    assert [name for name in names if name.startswith("taller-cache-")] == ["taller-cache-v2.2"]
    assert "otra-aplicacion" in names
    context.set_offline(True)
    page.goto(BASE + "/index.html")
    expect(page.locator("#main-menu")).to_be_visible()
    page.goto(BASE + "/informes.html")
    expect(page.get_by_role("heading", name="Sin conexión")).to_be_visible()
    context.close()
    print("Service worker, menú sin conexión y página de contingencia: correctos")


with sync_playwright() as playwright:
    executable = os.environ.get("CHROMIUM", "/usr/bin/chromium")
    browser = playwright.chromium.launch(executable_path=executable, args=["--no-sandbox"])
    smoke(browser)
    direct_access(browser)
    automotive_clock(browser)
    functionality(browser)
    pwa(browser)
    browser.close()
