# Auditoría y cambios

Fecha: 6 de noviembre de 2026. Base: ZIP suministrado y cotejo con `origin/main`. No se ha escrito en Google Sheets, Apps Script, Firebase ni Drive.

## Implementado

- Panel principal nuevo dentro del sistema existente: categorías, búsqueda insensible a acentos, accesos directos, iconos SVG locales y menú adaptable. Conserva las entradas originales y agrega acceso visible a recordatorios.
- Estilos y navegación compartidos en las páginas internas. Las consultas públicas, pantalla de turnos y documento descargable conservan su contexto sin navegación administrativa.
- Controles táctiles, foco visible, asociaciones de etiquetas, zoom permitido, movimiento reducido, tablas con cabeceras convertidas en tarjetas móviles. Los informes conservan reglas de impresión.
- Asistente de aceite extraído a `assets/oil.js`: validación por paso, avance solo tras `ok:true`, retroceso, borradores por servicio/paso en sessionStorage, fotos en IndexedDB, vista previa y botón de cámara. Fotos locales se eliminan después de verificación de carga. No se borran archivos del servidor.
- Fotografías: se espera POST real; después se lee `obtener_servicio` desde el endpoint de detalle original. Las columnas `p2_foto_aceite_url`, `p2_foto_filtro_url`, `p4_foto_filtro_url`, `p6_foto_final_url` deben contener nuevas URLs HTTPS. Una respuesta opaca, un timeout o una lectura inconclusa detienen el flujo.
- Doble clic bloqueado en aceite y varios formularios administrativos. Creación incierta conserva su ID pendiente y solo puede recuperarse mediante lectura. Las cargas inciertas no se reenvían automáticamente. El cierre vuelve a consultar el estado antes de mostrar el enlace/QR.
- El próximo kilometraje de aceite se expresa como lectura total del odómetro, mayor que el ingreso; se mantiene el nombre de columna original. La fecha de cierre usa fecha local y no UTC.
- Envíos heredados `no-cors`: conservan payload y endpoint, pero no anuncian guardado, no limpian datos ni crean una nueva OT tras una respuesta ilegible. Se bloquea repetir el mismo envío durante la sesión. Sigue disponible impresión sin confirmación, con aviso explícito.
- Escape de valores de API en inventario, trabajadores, informes, resultados, clientes y aceite. URLs de evidencias restringidas a HTTP/HTTPS. IDs dinámicos de detalle/trabajadores pasan por atributos de datos en vez de interpolarse en código ejecutable.
- Lecturas y validaciones reforzadas: números no negativos de inventario, cantidades válidas, errores de red diferenciados, nombres/categorías ausentes tolerados, búsqueda telefónica pública exige longitud suficiente.
- PWA: eliminado precache de archivos inexistentes, iconos solo disponibles, navegación sin reemplazar `window.open`, fallback offline explícito, caché de estáticos únicamente, nunca APIs ni páginas con parámetros. Actualización sin recarga forzada a mitad de servicio. Se mantienen los datos de configuración Firebase y los eventos push; los mensajes Firebase con notificación no se muestran dos veces.
- Eliminados scripts de live-server/Vercel feedback inyectados en archivos y copias de navegación PWA. Vercel ahora incluye JavaScript/CSS compartidos y recursos de raíz.

## Pendientes de backend que bloquean validación integral

1. **No se suministró Apps Script.** Existen múltiples deployments para cada parte de aceite. No se unificaron ni sustituyeron. Debe verificarse que todos operan sobre la misma hoja y servicio.
2. **Confirmación de escrituras.** Los endpoints de actualización deben devolver JSON legible `{ok:true}` solo después de persistir; errores `{ok:false,error:"..."}`. El backend de fotos debe confirmar que creó archivos y persistió sus URLs. El lector de detalle debe devolver esas columnas sin caché obsoleta. Si se sobrescribe un archivo conservando su URL, hace falta un recibo/versionado del backend; el cliente detiene ese caso porque una URL igual no demuestra carga nueva.
3. **CORS.** Se necesita comprobar acceso desde el origen Preview. Un POST `no-cors` no permite confirmar persistencia. Se conserva el envío heredado fuera del modo de lectura, pero no se interpreta como éxito. No añadir un proxy abierto para eludir autenticación.
4. **Idempotencia real.** Los bloqueos de interfaz no sustituyen unicidad/locking transaccional en Sheets. Backend debe deduplicar por `id_servicio`/OT y usar LockService o equivalente. Evitar doble carga por acción y huella del archivo. No se agregaron columnas nuevas sin conocer la hoja.
5. **Autenticación.** Las claves y autorizaciones comprobadas en JavaScript son eludibles. Necesita autorización del lado servidor en cada endpoint. WebAuthn del ZIP es demostración con Map en memoria, carece de almacenamiento duradero y su verificador usa `authenticator: undefined`; no está habilitado para producción. `api/send-push.js` está vacío en el original. Se conservan estos archivos como pendientes, sin simular un backend funcional.
6. **Búsqueda por nombre y teléfono interna.** El código original ofrece accesos pero devuelve un aviso de que su API solo permite patente. Se conservan esos accesos y aviso; se requiere contrato de búsqueda del backend para implementarlos de verdad sin descargar datos personales de todos los clientes.
7. **Privacidad.** La consulta pública original descarga el listado de clientes para filtrar localmente. Debe sustituirse en backend por consulta exacta autorizada, devolver solo campos necesarios y usar tokens públicos no predecibles en QR. No se inventó un token que el backend no pueda validar.
8. **Recordatorios/notificaciones.** UI y conexiones conservadas; envío de WhatsApp/push y sus permisos requieren prueba autorizada aparte. No se enviaron mensajes.
9. **Retención de borradores.** Fotos se conservan en el navegador durante el trabajo; los abandonados pueden persistir. Usar dispositivos de taller controlados y eliminar datos del sitio al retirarlos. No se borraron borradores preexistentes del usuario.

## Límites operativos

Si se pierde una respuesta de creación, el aviso impide repetir el alta. Recargar la recepción ofrece «Comprobar creación pendiente», que consulta el ID original. Si el backend no puede demostrar existencia o ausencia, un administrador debe resolverlo antes de liberar ese intento. No es seguro generar automáticamente otro ID.

La carga de cámara ofrece seleccionar imágenes sin forzar una cámara específica. Validación actual: hasta 10 MB; tipos JPEG, PNG, WebP, GIF, HEIC/HEIF. El payload original no incluye MIME: el soporte real de cada formato depende del backend y debe comprobarse; se recomienda JPG/PNG hasta entonces.

La revisión reduce riesgos concretos, pero no certifica que todas las interpolaciones o todos los contratos heredados sean seguros. No se considera un reemplazo de una auditoría del backend ni una aprobación de publicación en producción.
