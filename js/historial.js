const VEHICLE_URL = "https://script.google.com/macros/s/AKfycbylWprbcHvUITXljajbJYO1pxGJ_nGtubA8NOjI-dKuoB6GRklwksrqUcS64fX-_N3a/exec";
const OIL_URL = "https://script.google.com/macros/s/AKfycbyJvXWcFMSY3EFXeip7vdesod6ExMTV_Ubb1auUN2VIDJ5_jMK8nkvwpppdgiBmtl8b/exec";

const form = document.getElementById('history-search');
const input = document.getElementById('history-plate');
const message = document.getElementById('history-message');
const results = document.getElementById('history-results');
let search;

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function value(row, ...names) {
  return names.map(name => row?.[name]).find(item => item !== null && item !== undefined && item !== '') ?? '—';
}

function date(raw) {
  if (raw === '—') return raw;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.valueOf()) ? String(raw) : parsed.toLocaleDateString('es-CL', {timeZone: 'UTC'});
}

function group(title, rows, describe, failed = false) {
  const section = document.createElement('section');
  section.className = 'card history-group';
  section.append(element('h2', title));
  if (rows.length) {
    const list = document.createElement('ul');
    for (const row of rows) list.append(element('li', describe(row)));
    section.append(list);
  } else {
    section.append(element('p', failed ? 'Consulta temporalmente no disponible.' : 'Sin datos disponibles para esta patente.'));
  }
  results.append(section);
}

function nextKm(row) {
  const current = Number(value(row, 'km'));
  const next = Number(value(row, 'proximo_servicio_km'));
  if (!Number.isFinite(current) || !Number.isFinite(next) || next <= 0) return '—';
  return (next <= current ? current + next : next) + ' km';
}

async function get(url, signal) {
  const response = await fetch(url, {cache: 'no-store', signal});
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  search?.abort();
  results.replaceChildren();
  const plate = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  input.value = plate;
  if (plate.length < 3) {
    message.textContent = 'Ingresa una patente válida.';
    return;
  }
  const request = new AbortController();
  search = request;
  message.textContent = 'Consultando el historial…';
  const encoded = encodeURIComponent(plate);
  const [vehicles, oil] = await Promise.allSettled([
    get(`${VEHICLE_URL}?action=buscarPorPatente&patente=${encoded}&t=${Date.now()}`, request.signal),
    get(OIL_URL + '?' + new URLSearchParams({action: 'buscar_por_patente', patente: plate}), request.signal)
  ]);
  if (request.signal.aborted) return;
  const records = vehicles.value?.registros;
  const vehicleFailed = vehicles.status === 'rejected' || !Array.isArray(records);
  const oilFailed = oil.status === 'rejected' || !Array.isArray(oil.value);
  const byDate = (a, b) => (new Date(value(b, 'Fecha', 'fecha')).valueOf() || 0)
    - (new Date(value(a, 'Fecha', 'fecha')).valueOf() || 0);
  const repairs = vehicleFailed ? [] : records.filter(row => row?.Fuente === 'Hoja1').sort(byDate);
  const reports = vehicleFailed ? [] : records.filter(row => row?.Fuente === 'DatosInforme').sort(byDate);
  const services = oilFailed ? [] : oil.value.filter(Boolean).sort(byDate);
  const latest = repairs[0] || reports[0];
  message.textContent = vehicleFailed && oilFailed ? 'No se pudo consultar el historial.' : 'Historial de ' + plate;
  group('Vehículo y estado', latest ? [latest] : [], row =>
    [value(row, 'Marca', 'marca'), value(row, 'Modelo', 'modelo'), value(row, 'Estado', 'estado')].join(' · '), vehicleFailed);
  group('Reparaciones', repairs, row =>
    date(value(row, 'Fecha')) + ' · ' + value(row, 'Estado') + ' · ' + value(row, 'Detalle_Estado', 'Detalle Estado', 'Detalle'), vehicleFailed);
  group('Diagnósticos', reports, row =>
    date(value(row, 'Fecha', 'fecha')) + ' · ' + value(row, 'Codigo', 'codigo') + ' · ' + value(row, 'Detalle', 'detalle'), vehicleFailed);
  group('Servicios de aceite', services, row =>
    date(value(row, 'fecha')) + ' · Kilometraje: ' + value(row, 'km'), oilFailed);
  group('Kilometraje registrado', [...repairs, ...reports, ...services].filter(row =>
    value(row, 'Kilometraje', 'KM', 'km') !== '—').sort(byDate), row =>
    date(value(row, 'Fecha', 'fecha')) + ' · ' + value(row, 'Kilometraje', 'KM', 'km') + ' km', vehicleFailed && oilFailed);
  group('Próximo cambio de aceite', services.length && nextKm(services[0]) !== '—' ? [services[0]] : [],
    nextKm, oilFailed);
});

form.addEventListener('reset', () => {
  search?.abort();
  results.replaceChildren();
  message.textContent = '';
});
