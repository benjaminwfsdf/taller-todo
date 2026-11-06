# Pruebas

## Realizadas localmente

- 10 pruebas Node: escape HTML, protocolos de URL, confirmación explícita de escrituras, HTTP/JSON inválido, caída de red sin reintentos, exclusión concurrente, sintaxis, enlaces y recursos, manifest, conservación de páginas/endpoints, ausencia de inyecciones de desarrollo. Resultado inicial y posterior a correcciones: aprobadas.
- Chrome real sin interfaz visible: renderizado de 41 páginas a 1440×900 y 390×900, 82 visitas. Archivos locales entregados al navegador mediante interceptación CDP por bloqueo de loopback del entorno. Todas las conexiones externas se bloquearon. Sin desbordamiento horizontal en ambas medidas. Dos rechazos sin manejar detectados en ventas y buscar_aplicacion fueron corregidos; ver informe final adjunto.
- Inspección visual de capturas del dashboard en escritorio/móvil.

## Flujo simulado en navegador real

El test de aceite intercepta cada petición a Apps Script y usa un Map en memoria en el proceso de pruebas. **No existe backend simulado en el código desplegado.** No se realizaron escrituras reales.

Resultado: recepción → seis pasos → cierre → enlace público, aprobado. Ocho escrituras simuladas. Comprueba: campos obligatorios, doble clic, rechazo explícito de API, previsualización de las dos fotos, recuperación de fotos tras recarga, consulta de URLs tras carga, recuperación de borradores de campos, litros positivos, kilometraje de cierre, cierre confirmado y bloqueo de cierre repetido. QR gráfico queda pendiente cuando el CDN está bloqueado; se comprueba enlace y aviso de dependencia no disponible. La repetición final de 82 visitas terminó sin errores JavaScript ni desbordamientos; evidencia en `docs/browser-local.json`.

## No comprobado con escrituras reales

Por instrucción del propietario: altas, ediciones, ventas, deducción de stock, fotografías en Drive, cierres en Sheets, cambios históricos, WhatsApp y push. Se necesita backend de pruebas o autorización adicional. No afirmar persistencia real basándose en estas simulaciones.

## PWA

Manifest y recursos comprobados. Pruebas del ciclo de Service Worker y del deployment Preview se registrarán en el informe de despliegue. Instalación física en iOS/Android, comportamiento de cámara y notificaciones del sistema requieren dispositivos reales; la emulación de 390 px no los sustituye.
