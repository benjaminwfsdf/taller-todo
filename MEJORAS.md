# Taller Todo · Mejoras v2

La rama `mejoras-taller-v2` parte de `main` en `eadcbceb2613ca67fe0233d8b3aa295a80f49ed1`, en `benjaminwfsdf/taller-todo`. Los cambios se entregan para revisión en GitHub. Se mantienen el proyecto estático en HTML, CSS y JavaScript, el logotipo, la identidad negra y roja y la configuración de compilación estática en Vercel.

## Segunda etapa · Reloj, accesos y recuperación

Esta etapa continúa los 14 commits de la primera entrega, con `d38a000` como punto de partida y el PR #1 como destino de revisión.

- **Reloj automotriz.** Un SVG original muestra un sedán eléctrico rojo de perfil, inspirado en el Tesla Model 3 Highland. La hora queda dentro de la carrocería. El selector de 12/24 h se recuerda en el navegador y los segundos siguen visibles en ambos formatos. Las luces LED y la transición de minuto respetan la preferencia de movimiento reducido. La cola utiliza números simples y mantiene su espacio, su orden y su actualización.
- **Acceso directo.** Se quitaron las ventanas, formularios, hashes y sesiones de credenciales de Gestión de Vehículos, DPF e Informes. Se purgan de ambos mecanismos de almacenamiento las claves anteriores `ga_auth_until`, `acceso_computadores` y `auth_until_ts`. Continúa el saneamiento de texto y URL de fotos. Los controles retirados solo actuaban en el navegador. Las rutas hijas y las API ya accedían de forma directa, y la carga inicial de cada módulo realiza las mismas consultas que antes. La protección efectiva de datos privados y operaciones administrativas sigue pendiente de autorización del servidor. Las rutas WebAuthn existentes carecen de un consumidor activo en la aplicación y quedan intactas por el contrato de API.
- **Guardados.** Guardar, verificar, fallo previo al envío, confirmación pendiente y guardado confirmado muestran estados distintos. Los errores previos al despacho permiten un reintento manual con el borrador existente. Cancelar la verificación conserva el borrador y el recibo de una operación ambigua. Si se retoma esa operación, se consulta su resultado. Las lecturas actuales pueden confirmar cambios observables y carecen de una señal definitiva de ausencia tras una escritura dudosa. Quedan pendientes una confirmación idempotente y el control de concurrencia del lado servidor.
- **Aceite.** El navegador previsualiza, procesa y comprime las fotos grandes antes de codificarlas en el cuerpo de envío original. Usa JPEG de calidad 0,82 con un máximo de 1600 px en el lado largo, preserva las proporciones y conserva imágenes pequeñas compatibles cuando hacerlo ahorra espacio. Una lectura previa fallida evita iniciar la subida. Una subida ambigua se puede pausar y verificar más adelante desde el checklist sin repetirla. Al confirmar el cierre, desaparece el botón de guardado y la pestaña conserva el QR, el enlace público y la posibilidad de copiarlo tras recargar.
- **Consistencia.** Se revisaron los 42 HTML y se reforzaron tipografía, colores, encabezados, tarjetas, botones, formularios, tablas y mensajes compartidos. Las vistas impresas conservan sus reglas. Se eliminó una regla que ocultaba en impresión el diálogo de credenciales retirado.
- **Archivos.** `panel_clientes.html` e `img/reloj-automotriz.svg` contienen el reloj. `gestion_autos.html`, `dpf_off.html`, `informes.html`, `js/seguridad.js` y `js/ui.js` cubren acceso local. `js/guardado.js`, `agregar.html`, `estado.html`, `computador.html`, `clientes_turno.html` e `informes.html` cubren recuperación de guardados. `js/aceite.js`, `aceite_paso4.html`, `aceite_paso6.html` y `aceite_cierre.html` cubren evidencia y cierre. Los cambios visuales se concentran en `css/styles.css` y `js/ui.js`. Los ajustes de vista abarcan `aceite.html`, `agregar.html`, `buscar_aplicacion.html`, `buscar_computadores.html`, `calculadora.html`, `cliente.html`, `dpf_anadir.html`, `dpf_off.html`, `editar_autos.html`, `editar_inventario.html`, `historial.html`, `informe_dl.html`, `informes.html`, `inventario.html`, `offline.html`, `reportes.html`, `tarjeta-virtual.html`, `trabajadores.html` y `ventas.html`. `service-worker.js` renueva la versión de caché y `tests/` amplía las comprobaciones.

### Capturas del panel y el reloj

Las capturas utilizan clima y turnos simulados.

| Resolución de Chromium | Panel completo | Detalle del reloj |
| --- | --- | --- |
| Celular · 360 × 800 | [Panel](docs/capturas-v2/panel-360.webp) | [Reloj](docs/capturas-v2/reloj-360.webp) |
| Celular · 390 × 844 | [Panel](docs/capturas-v2/panel-390.webp) | [Reloj](docs/capturas-v2/reloj-390.webp) |
| Tablet · 768 × 1024 | [Panel](docs/capturas-v2/panel-768.webp) | [Reloj](docs/capturas-v2/reloj-768.webp) |
| Computador · 1366 × 768 | [Panel](docs/capturas-v2/panel-1366.webp) | [Reloj](docs/capturas-v2/reloj-1366.webp) |
| Full HD · 1920 × 1080 | [Panel](docs/capturas-v2/panel-1920.webp) | [Reloj](docs/capturas-v2/reloj-1920.webp) |
| 4K · 3840 × 2160 | [Panel](docs/capturas-v2/panel-3840.webp) | [Reloj](docs/capturas-v2/reloj-3840.webp) |

Revisión visual de los 42 HTML con datos simulados. [Móvil · 390 px](docs/capturas-v2/revision-390.webp) · [Escritorio · 1366 px](docs/capturas-v2/revision-1366.webp)

## Auditoría y dependencias

- El menú enlaza a gestión de vehículos, computadoras, aceites, informes, turnos e información. Gestión enlaza a alta, edición, consulta de vehículos y estado. DPF enlaza a las herramientas de computadores y DTC.
- El checklist de aceite utiliza un ID de servicio para la cadena de seis etapas y el cierre. Inicio, pasos y cierre usan los despliegues de escritura originales. La confirmación alternativa consulta el despliegue de detalle existente con `obtener_servicio`. Historial, recordatorios y QR conservan sus consultas y rutas.
- El panel de TV consulta la cola administrada por `clientes_turno.html`. Open-Meteo es una fuente independiente. La cola representa turnos de atención. Los generadores, contadores y asignación de OT de vehículos e informes permanecen en sus módulos originales.
- El historial unificado consulta `buscarPorPatente` para registros de reparaciones e informes, y `buscar_por_patente` para aceite. Los resultados muestran fechas, estados, diagnóstico, kilometraje y mantenimiento cuando la fuente devuelve esos datos.
- En la base había escrituras que tomaban respuestas opacas por éxitos, una subida de fotos separada del temporizador de avance, datos dinámicos interpolados en HTML, almacenamiento persistente de resultados de aceite y un sistema de acceso validado en el cliente. La PWA incluía rutas e iconos ausentes, caché genérica y notificaciones con más de una ruta local. También había WebSockets de desarrollo, comentarios de una previsualización y archivos de IDE y dependencias bajo seguimiento de Git.

## Cambios implementados

- **Diseño y navegación.** Las 42 páginas cargan `css/styles.css`. Las variables y controles comunes cubren colores, superficies, bordes, estados, contraste y foco. El menú conserva módulos y submenús, añade búsqueda, favoritos, recientes y tarjetas pulsables. Atrás y Adelante restauran la sección sin añadir entradas al historial. Los documentos imprimibles mantienen sus reglas de impresión y usan estilos de pantalla para el editor.
- **Turnos.** La única ilustración de automóvil se integra en el reloj. La cola presenta insignias numéricas. Se distingue el vehículo en atención y la posición de cada vehículo en espera. El sondeo del panel compara resultados, reutiliza nodos, evita solicitudes solapadas, reduce la frecuencia ante errores y se pausa cuando la página está oculta. Una interrupción conserva la última cola visible y muestra su estado. Registrar o avanzar desde administración se contrasta con la consulta existente de la cola.
- **Guardado.** Alta de vehículo, estado, computadores e informes conservan sus solicitudes originales, incluido `no-cors` donde corresponde. Se usa una lectura existente para corroborar el registro, el estado o el incremento de coincidencias. Si falta evidencia, se conserva el borrador de la pestaña y la siguiente pulsación vuelve a verificar. La prueba del estado verifica el registro en el historial. La entrega a WhatsApp queda fuera de esa verificación. Las ediciones de vehículos ahora bloquean dobles pulsaciones y comprueban el estado HTTP antes de interpretar la respuesta.
- **Aceite.** Progreso de seis etapas, borradores de texto, reanudación en la misma pestaña, previsualización de fotos, bloqueo de escrituras repetidas y aviso de verificación. El paso 2 requiere ambas imágenes. Los pasos 4 y 6 conservan la foto opcional y, cuando se adjunta, esperan confirmación antes de avanzar. Una respuesta ambigua queda pendiente y se consulta el servicio para comprobar los campos o las URL de las fotos. El cierre conserva la URL del QR y expone el enlace al confirmar.
- **PWA.** Inicio, acceso directo e iconos apuntan a rutas existentes. El service worker usa una lista cerrada de recursos estáticos y excluye servicios externos, API y escrituras. El menú y una página de contingencia están disponibles sin conexión. Una actualización espera a que se cierren las pestañas controladas. Las notificaciones locales se envían por una sola vía en cada intento y usan etiquetas en el worker.
- **Seguridad.** Se retiraron el control de acceso local, el guardado programático de credenciales y la copia en claro de DPF guardada por versiones anteriores. Se escaparon resultados en las rutas revisadas y se validó el protocolo de enlaces a fotos. El detalle de aceite dejó de persistir HTML con información personal. El historial agregado evita mostrar campos explícitos de nombre, teléfono y domicilio del propietario.

## Archivos

- **Añadidos.** `.gitignore`, `MEJORAS.md`, `css/styles.css`, `historial.html`, `offline.html`, `img/turnos.svg`, módulos en `js/` y pruebas en `tests/`.
- **Modificados.** Los 40 HTML históricos de la tabla, `manifest.json`, `service-worker.js` y `vercel.json`.
- **Eliminados del seguimiento.** `auth.js` carecía de referencias en la aplicación. Se quitaron nueve archivos de `.vs/` y seis HTML de `node_modules/`, que eran archivos de entorno, licencias o ejemplos vendorizados. Las dependencias declaradas en `package.json` y los archivos de `api/` se conservan. Se retiraron referencias a scripts de desarrollo y previsualización incrustados.

## Pruebas y resultados

1. `python tests/contratos.py` valida rutas estáticas y del manifiesto, sintaxis de los scripts compartidos e incrustados, igualdad de las URL de Apps Script por archivo histórico, reglas de impresión y el árbol de `api/`. Se revisaron las acciones, los parámetros y la codificación de las escrituras modificadas contra la base. Las lecturas nuevas reutilizan acciones y esquemas existentes.
2. `python tests/navegador.py` comprueba en Chromium las 42 páginas a 360, 390, 768, 1366, 1920 y 3840 px. Pasaron las 252 combinaciones de carga de CSS, inicialización y ancho. La segunda revisión inspeccionó las pantallas con respuestas simuladas y capturó el panel y el reloj en las seis resoluciones de la tabla.
3. Se probaron con respuestas simuladas el historial del navegador, favoritos, el historial por patente, seis etapas y cierre de aceite, borradores, fotos de los pasos 2, 4 y 6, reintento de verificación sin reenvío, cola estable entre sondeos, fallo de conexión y operaciones de turnos. Se comprobó el menú sin conexión, la página de contingencia y el reemplazo de la caché anterior sin borrar cachés ajenas. También se verificaron el cambio de minuto, los segundos, la persistencia de 12/24 h, los tres accesos directos, la compresión de 2400 × 1200 a 1600 × 800 y el bloqueo de un segundo cierre. Se restableció el QR tras recargar y se decodificó su contenido en Chromium con las bibliotecas de prueba fijadas. El escaneo con dispositivos físicos queda pendiente.
4. Las pruebas interceptan las solicitudes de Apps Script y no crean registros. No se consultaron registros reales para validar sus contenidos ni se ejecutaron escrituras de producción.
5. Se comparó el flujo de OT en el diff. Se preservaron los bloques que obtienen, numeran y asignan OT y la estructura de impresión. Queda pendiente una validación de negocio con datos de una instancia de prueba, incluido el guardado de informes y el aviso al cliente.

### Ejecutar en local

Desde la raíz del repositorio, sirve los archivos con `python -m http.server 3000`. En otra terminal, ejecuta `python tests/contratos.py` con Node disponible y `python tests/navegador.py` con Playwright para Python y Chromium instalados. Si Chromium está en otra ruta, define `CHROMIUM`. El servidor estático reproduce la navegación. Las pruebas son las que sustituyen las respuestas externas.

La verificación opcional de decodificación carga dos bibliotecas con huellas SHA-256 fijadas en `tests/navegador.py`. Usa una carpeta temporal para los archivos de prueba.

```sh
mkdir -p /tmp/taller-qr-fixtures
curl -fLsS https://cdn.jsdelivr.net/npm/qrious@4.0.2/dist/qrious.min.js -o /tmp/taller-qr-fixtures/qrious-4.0.2.min.js
curl -fLsS https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js -o /tmp/taller-qr-fixtures/jsqr-1.4.0.js
TALLER_QR_FIXTURES=/tmp/taller-qr-fixtures python tests/navegador.py
```

### Pendientes y limitaciones

- **Autorización real.** Las antiguas ventanas de credenciales solo controlaban la presentación en el navegador. La autenticación, la autorización por operación y la protección de datos requieren un backend autorizado que valide sesiones y permisos. Deben rotarse las contraseñas que ya estuvieron expuestas. Las rutas WebAuthn existentes y `api/send-push.js`, que está vacío y carece de referencias en la aplicación, quedan pendientes de decisión de infraestructura.
- **Escrituras ambiguas.** La consulta secundaria puede tardar, devolver valores normalizados de otra forma o no mostrar una escritura parcial. Los datos locales se conservan en la pestaña mientras siga disponible su sesión. Las fotos seleccionadas requieren volver a seleccionarse si se recarga antes del envío. Tras un envío incierto, la comprobación consulta el servidor sin subirlas otra vez. Las fotografías se comprimen al preparar el envío. Los binarios seleccionados se conservan en memoria durante la visita. Un reinicio entre dispositivos requiere API de reanudación y claves de idempotencia.
- **Cambios que requieren autorización en Google Apps Script.** Confirmaciones estructuradas para escrituras, identificadores de operación, estado individual de cada foto, confirmación de WhatsApp y control de concurrencia de la cola y los servicios. El historial solo ofrece el mantenimiento devuelto por sus fuentes, principalmente el próximo cambio de aceite.
- **Dispositivos y recorridos secundarios.** Las resoluciones se comprobaron en Chromium. Quedan pendientes iOS/Safari y televisores físicos, permisos de notificaciones, entrega Firebase y pruebas de escritura completas de inventario, ventas, trabajadores y otros recorridos secundarios. Subsisten estilos específicos y bloques de navegación heredados en varios módulos. El saneamiento de entradas cubre rutas modificadas y no constituye una auditoría exhaustiva de XSS.

### Reversión

Para revisar el estado original en paralelo, crea un checkout separado desde `eadcbceb2613ca67fe0233d8b3aa295a80f49ed1`. Para retirar una etapa de la rama de revisión, usa `git log --oneline main..mejoras-taller-v2` y revierte los commits afectados con `git revert <commit>`, en orden inverso si hay dependencias. Si un entorno de pruebas ya instaló la PWA, cierra sus pestañas para que cambie el worker. Si mantienes abierto un entorno de pruebas y necesitas volver al worker anterior inmediatamente, anula su registro en las herramientas del navegador.

## Revisión individual de HTML

**Carga** indica comprobación estática, carga en Chromium y barrido de las seis resoluciones. **Flujo** indica una interacción probada con datos simulados. El estado *Carga verificada* deja pendiente el ensayo completo del flujo de negocio.

| HTML | Revisión funcional | Unificación estética | Compatibilidad móvil | Pruebas | Estado final |
| --- | --- | --- | --- | --- | --- |
| `index.html` | Menú, submenús, historial, favoritos y recientes | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `gestion_autos.html` | Acceso directo y enlaces de gestión | Compartida | Chromium 360–3840 px | Carga y flujo | Acceso directo verificado |
| `agregar.html` | Alta, confirmación y borrador | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `editar_autos.html` | Historial editable y respuesta HTTP | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `buscar.html` | Reparaciones por patente y resultados seguros | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `estado.html` | Actualización, verificación y recuperación | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `cliente.html` | Consulta de estado y datos devueltos | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `computador.html` | Alta, borrador y comparación por patente | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `dpf_off.html` | Acceso directo y menú electrónico | Compartida | Chromium 360–3840 px | Carga y flujo | Acceso directo verificado |
| `dpf_anadir.html` | Formulario y búsqueda de códigos | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `buscar_dpf.html` | Consulta de DPF | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `buscar_computadores.html` | Consulta JSONP, errores y tabla | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `buscador_averias.html` | Búsqueda local de DTC | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `informes.html` | Editor, guardado y formato de impresión | Compartida en pantalla | Chromium 360–3840 px | Carga y acceso directo | Acceso directo verificado |
| `buscar_informe.html` | Consulta por patente y texto escapado | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `informe_dl.html` | Descarga y reglas de impresión | Compartida en pantalla | Chromium 360–3840 px | Carga | Carga verificada |
| `aceite.html` | Accesos de inventario y reanudación | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `checklist.html` | Menú y reanudación de checklist | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `aceite_nuevo.html` | Datos iniciales y creación | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `aceite_paso1.html` | Observaciones, borrador y avance | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `aceite_paso2.html` | Dos fotos, verificación y bloqueo de duplicados | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `aceite_paso3.html` | Vaciado y estado del tapón | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `aceite_paso4.html` | Filtro y evidencia opcional | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `aceite_paso5.html` | Tipo, norma y cantidad | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `aceite_paso6.html` | Verificación final y evidencia opcional | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `aceite_cierre.html` | Cierre confirmado y URL pública | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `aceite_buscar.html` | Historial por patente | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `aceite_detalle.html` | Lectura detallada y enlaces de evidencia | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `aceite_publico.html` | Registro público y evidencia | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `aceite_recordatorios.html` | Próximo mantenimiento y WhatsApp | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `inventario.html` | Alta y listado de productos | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `editar_inventario.html` | Búsqueda y edición de inventario | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `buscar_aplicacion.html` | Consulta de productos aplicables | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `trabajadores.html` | Búsqueda y estado de trabajadores | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `ventas.html` | Selección y registro de venta | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `reportes.html` | Resumen de ventas y bonos | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `calculadora.html` | Cálculo de combustible | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `clientes_turno.html` | Alta, avance, avisos y cola | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `panel_clientes.html` | Reloj SVG 12/24 h, clima y sondeo | Compartida con layout TV | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `tarjeta-virtual.html` | Contacto, QR y enlaces | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `historial.html` | Consulta agregada de fuentes de vehículo y aceite | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `offline.html` | Contingencia de navegación sin conexión | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
