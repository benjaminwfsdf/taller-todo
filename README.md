# El Señor de los Escáner — revisión Preview

Mejoras sobre las 40 páginas del proyecto original, sin migración de framework y sin reemplazar Google Apps Script. Rama de trabajo: `mejora/taller-responsive`.

## Ejecutar

Requiere Node.js 22 o superior. No se necesitan dependencias para la web estática, las pruebas unitarias o la vista local.

```sh
node scripts/serve.cjs
node --test tests/*.test.cjs
```

Pruebas de navegador aisladas (requieren Chrome instalado; `BROWSER_PATH` permite indicar otro ejecutable): `node tests/browser.cjs`. Para el flujo de aceite con respuestas interceptadas exclusivamente dentro del test, ejecutar con la variable de entorno `OIL_TEST=1`. En PowerShell: `$env:OIL_TEST='1'; node tests/browser.cjs`. Las capturas y resultados quedan en `work/browser-tests/`.

Abrir `http://127.0.0.1:4173`. El servidor local sirve únicamente la interfaz; no ejecuta las funciones API heredadas. `npm run preview` y `npm test` son equivalentes cuando npm está disponible.

## Seguridad del Preview

`assets/environment.js` configura `TALLER_READ_ONLY = true`. Las operaciones de escritura a Apps Script se rechazan localmente, incluidas las solicitudes automáticas de nueva OT. Las consultas existentes autorizadas siguen disponibles. **No cambiar esa bandera hasta contar con autorización y un backend de pruebas o un plan de producción aprobado.** No es un mecanismo de autorización del servidor: el backend debe autenticar cada operación.

La interfaz conserva los formularios, campos, endpoints y acciones reales. Los guardados opacos heredados (`no-cors`) nunca se presentan como confirmados ni limpian el formulario. Las fotos de aceite requieren respuesta JSON válida y una consulta posterior que confirme nuevas URLs en el servicio.

## Despliegue

Vercel usa el `vercel.json` existente ampliado para incluir los scripts compartidos. El proyecto se mantiene estático. No se habilitan las funciones WebAuthn de demostración, que antes tampoco estaban publicadas por esa configuración.

1. Subir cambios a una rama diferente de `main`.
2. Crear un deployment **Preview** del proyecto `taller-todo` desde esa rama/commit.
3. Verificar páginas y recursos, respuestas CORS de las consultas, instalación PWA y pruebas de la documentación.
4. Mantener la protección Vercel del proyecto; el enlace Preview puede requerir iniciar sesión en la cuenta del propietario.
5. Para producción: aprobación explícita, resolver los pendientes de backend, habilitar escrituras de forma controlada, volver a probar y solo entonces promover/publicar. No mezclar automáticamente esta rama a `main`.

## Documentación

- `docs/AUDITORIA.md`: cambios, riesgos, contratos que requieren validación.
- `docs/inventory.json`: inventario de todas las páginas originales, endpoints y dependencias.
- `docs/PRUEBAS.md`: evidencias, simulaciones y pendientes.

No se incluyen `node_modules`, cachés del editor, perfiles del navegador ni datos de clientes en la entrega. Las dependencias del API heredado permanecen declaradas en `package.json`.
