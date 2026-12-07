# Taller Todo · Mejoras v2

La rama `mejoras-taller-v2` parte de `main` en `eadcbceb2613ca67fe0233d8b3aa295a80f49ed1`, en `benjaminwfsdf/taller-todo`. Los cambios se entregan para revisión en GitHub. Se mantienen el proyecto estático en HTML, CSS y JavaScript, el logotipo, la identidad negra y roja y la configuración de compilación estática en Vercel.

## Auditoría y dependencias

- El menú enlaza a gestión de vehículos, computadoras, aceites, informes, turnos e información. Gestión enlaza a alta, edición, consulta de vehículos y estado. DPF enlaza a las herramientas de computadores y DTC.
- El checklist de aceite utiliza un ID de servicio para la cadena de seis etapas y el cierre. Inicio, pasos y cierre usan los despliegues de escritura originales. La confirmación alternativa consulta el despliegue de detalle existente con `obtener_servicio`. Historial, recordatorios y QR conservan sus consultas y rutas.
- El panel de TV consulta la cola administrada por `clientes_turno.html`. Open-Meteo es una fuente independiente. La cola representa turnos de atención. Los generadores, contadores y asignación de OT de vehículos e informes permanecen en sus módulos originales.
- El historial unificado consulta `buscarPorPatente` para registros de reparaciones e informes, y `buscar_por_patente` para aceite. Los resultados muestran fechas, estados, diagnóstico, kilometraje y mantenimiento cuando la fuente devuelve esos datos.
- En la base había escrituras que tomaban respuestas opacas por éxitos, una subida de fotos separada del temporizador de avance, datos dinámicos interpolados en HTML, almacenamiento persistente de resultados de aceite y un sistema de acceso validado en el cliente. La PWA incluía rutas e iconos ausentes, caché genérica y notificaciones con más de una ruta local. También había WebSockets de desarrollo, comentarios de una previsualización y archivos de IDE y dependencias bajo seguimiento de Git.

## Cambios implementados

- **Diseño y navegación.** Las 42 páginas cargan `css/styles.css`. Las variables y controles comunes cubren colores, superficies, bordes, estados, contraste y foco. El menú conserva módulos y submenús, añade búsqueda, favoritos, recientes y tarjetas pulsables. Atrás y Adelante restauran la sección sin añadir entradas al historial. Los documentos imprimibles mantienen sus reglas de impresión y usan estilos de pantalla para el editor.
- **Turnos.** Las siluetas vectoriales originales de sedán y SUV son decorativas. Se distingue el vehículo en atención y la posición de cada vehículo en espera. El sondeo del panel compara resultados, reutiliza nodos, evita solicitudes solapadas, reduce la frecuencia ante errores y se pausa cuando la página está oculta. Una interrupción conserva la última cola visible y muestra su estado. Registrar o avanzar desde administración se contrasta con la consulta existente de la cola.
- **Guardado.** Alta de vehículo, estado, computadores e informes conservan sus solicitudes originales, incluido `no-cors` donde corresponde. Se usa una lectura existente para corroborar el registro, el estado o el incremento de coincidencias. Si falta evidencia, se conserva el borrador de la pestaña y la siguiente pulsación vuelve a verificar. La prueba del estado verifica el registro en el historial. La entrega a WhatsApp queda fuera de esa verificación. Las ediciones de vehículos ahora bloquean dobles pulsaciones y comprueban el estado HTTP antes de interpretar la respuesta.
- **Aceite.** Progreso de seis etapas, borradores de texto, reanudación en la misma pestaña, previsualización de fotos, bloqueo de escrituras repetidas y aviso de verificación. El paso 2 requiere ambas imágenes. Los pasos 4 y 6 conservan la foto opcional y, cuando se adjunta, esperan confirmación antes de avanzar. Una respuesta ambigua queda pendiente y se consulta el servicio para comprobar los campos o las URL de las fotos. El cierre conserva la URL del QR y expone el enlace al confirmar.
- **PWA.** Inicio, acceso directo e iconos apuntan a rutas existentes. El service worker usa una lista cerrada de recursos estáticos y excluye servicios externos, API y escrituras. El menú y una página de contingencia están disponibles sin conexión. Una actualización espera a que se cierren las pestañas controladas. Las notificaciones locales se envían por una sola vía en cada intento y usan etiquetas en el worker.
- **Seguridad.** Las pantallas con control de acceso mantienen su validación local. Se retiraron las contraseñas en texto de los módulos revisados, el guardado programático de la credencial y la copia en claro de DPF guardada por versiones anteriores. Se escaparon resultados en las rutas revisadas y se validó el protocolo de enlaces a fotos. El detalle de aceite dejó de persistir HTML con información personal. El historial agregado evita mostrar campos explícitos de nombre, teléfono y domicilio del propietario.

## Archivos

- **Añadidos.** `.gitignore`, `MEJORAS.md`, `css/styles.css`, `historial.html`, `offline.html`, `img/turnos.svg`, módulos en `js/` y pruebas en `tests/`.
- **Modificados.** Los 40 HTML históricos de la tabla, `manifest.json`, `service-worker.js` y `vercel.json`.
- **Eliminados del seguimiento.** `auth.js` carecía de referencias en la aplicación. Se quitaron nueve archivos de `.vs/` y seis HTML de `node_modules/`, que eran archivos de entorno, licencias o ejemplos vendorizados. Las dependencias declaradas en `package.json` y los archivos de `api/` se conservan. Se retiraron referencias a scripts de desarrollo y previsualización incrustados.

## Pruebas y resultados

1. `python tests/contratos.py` valida rutas estáticas y del manifiesto, sintaxis de los scripts compartidos y 54 bloques JavaScript, igualdad de las URL de Apps Script por archivo histórico, reglas de impresión y el árbol de `api/`. Se revisaron las acciones, los parámetros y la codificación de las escrituras modificadas contra la base. Las lecturas nuevas reutilizan acciones y esquemas existentes.
2. `python tests/navegador.py` comprueba en Chromium las 42 páginas a 360, 390, 768, 1366, 1920 y 3840 px. Pasaron las 252 combinaciones de carga de CSS, inicialización y ancho. Se hicieron capturas del menú, el historial, el paso 2 y el panel. El panel se inspeccionó con turnos simulados en móvil y escritorio y se capturó también en Full HD y 4K.
3. Se probaron con respuestas simuladas el historial del navegador, favoritos, el historial por patente, seis etapas y cierre de aceite, borradores, fotos de los pasos 2, 4 y 6, reintento de verificación sin reenvío, cola estable entre sondeos, fallo de conexión y operaciones de turnos. Se comprobó el menú sin conexión y la contingencia de navegación del service worker. La prueba de cierre verifica la ruta del QR. La biblioteca externa y su escaneo en un dispositivo quedan pendientes de validación.
4. Las pruebas interceptan las solicitudes de Apps Script y no crean registros. No se consultaron registros reales para validar sus contenidos ni se ejecutaron escrituras de producción.
5. Se comparó el flujo de OT en el diff. Se preservaron los bloques que obtienen, numeran y asignan OT y la estructura de impresión. Queda pendiente una validación de negocio con datos de una instancia de prueba, incluido el guardado de informes y el aviso al cliente.

### Ejecutar en local

Desde la raíz del repositorio, sirve los archivos con `python -m http.server 3000`. En otra terminal, ejecuta `python tests/contratos.py` con Node disponible y `python tests/navegador.py` con Playwright para Python y Chromium instalados. Si Chromium está en otra ruta, define `CHROMIUM`. El servidor estático reproduce la navegación. Las pruebas son las que sustituyen las respuestas externas.

### Pendientes y limitaciones

- **Autorización real.** Un hash incluido en el cliente y una vigencia de `localStorage` ofrecen un control visual. La autenticación, la autorización por operación y la protección de datos requieren un backend autorizado que valide sesiones y permisos. Deben rotarse las contraseñas que ya estuvieron expuestas. Las rutas WebAuthn existentes y `api/send-push.js`, que está vacío y carece de referencias en la aplicación, quedan pendientes de decisión de infraestructura.
- **Escrituras ambiguas.** La consulta secundaria puede tardar, devolver valores normalizados de otra forma o no mostrar una escritura parcial. Los datos locales se conservan en la pestaña mientras siga disponible su sesión. Las fotos seleccionadas requieren volver a seleccionarse si se recarga antes del envío. Tras un envío incierto, la comprobación consulta el servidor sin subirlas otra vez. No se comprimen ni persisten binarios. Un reinicio entre dispositivos requiere API de reanudación y claves de idempotencia.
- **Cambios que requieren autorización en Google Apps Script.** Confirmaciones estructuradas para escrituras, identificadores de operación, estado individual de cada foto, confirmación de WhatsApp y control de concurrencia de la cola y los servicios. El historial solo ofrece el mantenimiento devuelto por sus fuentes, principalmente el próximo cambio de aceite.
- **Dispositivos y recorridos secundarios.** Las resoluciones se comprobaron en Chromium. Quedan pendientes iOS/Safari y televisores físicos, permisos de notificaciones, entrega Firebase y pruebas de escritura completas de inventario, ventas, trabajadores y otros recorridos secundarios. Subsisten estilos específicos y bloques de navegación heredados en varios módulos. El saneamiento de entradas cubre rutas modificadas y no constituye una auditoría exhaustiva de XSS.

### Reversión

Para revisar el estado original en paralelo, crea un checkout separado desde `eadcbceb2613ca67fe0233d8b3aa295a80f49ed1`. Para retirar una etapa de la rama de revisión, usa `git log --oneline main..mejoras-taller-v2` y revierte los commits afectados con `git revert <commit>`, en orden inverso si hay dependencias. Si un entorno de pruebas ya instaló la PWA, cierra sus pestañas para que cambie el worker. Si mantienes abierto un entorno de pruebas y necesitas volver al worker anterior inmediatamente, anula su registro en las herramientas del navegador.

## Revisión individual de HTML

**Carga** indica comprobación estática, carga en Chromium y barrido de las seis resoluciones. **Flujo** indica una interacción probada con datos simulados. El estado *Carga verificada* deja pendiente el ensayo completo del flujo de negocio.

| HTML | Revisión funcional | Unificación estética | Compatibilidad móvil | Pruebas | Estado final |
| --- | --- | --- | --- | --- | --- |
| `index.html` | Menú, submenús, historial, favoritos y recientes | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `gestion_autos.html` | Acceso local y enlaces de gestión | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `agregar.html` | Alta, confirmación y borrador | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `editar_autos.html` | Historial editable y respuesta HTTP | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `buscar.html` | Reparaciones por patente y resultados seguros | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `estado.html` | Actualización, verificación y recuperación | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `cliente.html` | Consulta de estado y datos devueltos | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `computador.html` | Alta, borrador y comparación por patente | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `dpf_off.html` | Acceso local y menú electrónico | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `dpf_anadir.html` | Formulario y búsqueda de códigos | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `buscar_dpf.html` | Consulta de DPF | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `buscar_computadores.html` | Consulta JSONP, errores y tabla | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `buscador_averias.html` | Búsqueda local de DTC | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `informes.html` | Editor, guardado y formato de impresión | Compartida en pantalla | Chromium 360–3840 px | Carga | Carga verificada |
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
| `panel_clientes.html` | Visualización, clima, reloj y sondeo | Compartida con layout TV | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `tarjeta-virtual.html` | Contacto, QR y enlaces | Compartida | Chromium 360–3840 px | Carga | Carga verificada |
| `historial.html` | Consulta agregada de fuentes de vehículo y aceite | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
| `offline.html` | Contingencia de navegación sin conexión | Compartida | Chromium 360–3840 px | Carga y flujo | Flujo simulado verificado |
