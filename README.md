# PetCare — MVP académico v0.2 (candidato React)

## Qué contiene
El frontend React con JavaScript conserva el recorrido principal del propietario, la identidad visual (azul #0D4184, morado #8948C8, lavanda #F3EAFB), y las cuatro imágenes originales optimizadas a WebP. Poppins se solicita a Google Fonts y tiene alternativa Arial si no está disponible. Se corrigió el borde de foco de los títulos, sin quitar el foco visible de los controles interactivos. La interfaz está pensada primero para móviles, con tarjetas en dos columnas en escritorio cuando hay espacio.

La API PHP y el SQL son copias del backend piloto ya publicado. No volver a importar el SQL ni reemplazar el backend o la configuración privada de MySQL. El frontend React llama a `/api/index.php?route=...` en el mismo dominio. No hay datos personales en este paquete ni contraseñas de MySQL. Usar datos ficticios en todas las pruebas.

## Windows: generar la versión para revisión
1. Extraer TODO el ZIP en una carpeta local, por ejemplo Documentos/PetCare_React.
2. Si no está instalado Node.js, instalar una versión LTS (Node 22.12+ o 24 LTS). No hace falta XAMPP para compilar el frontend.
3. Abrir `PREPARAR_PETCARE.bat`. Instala las dependencias, ejecuta las pruebas y exige al menos 85% de líneas, funciones, ramas e instrucciones. Si falla, no se genera un ZIP nuevo. Compartir el resultado de la consola para corregir.
4. Si termina correctamente, abrir `coverage/index.html` para consultar el informe real. `PetCare_Revision.zip` contiene los archivos compilados listos para el servidor.
5. En Hostinger, dentro de `public_html`, crear una carpeta `revision`. Subir el ZIP compilado y extraer su **contenido** directamente en esa carpeta (deben aparecer `index.html` y `assets` dentro de `revision`, sin otra carpeta intermedia). Eliminar el ZIP del servidor tras la extracción.
6. Abrir `https://mipetcare.online/revision/`. Comprobar acceso con la cuenta de demostración, Max y PC-0001; no modificar datos existentes salvo con autorización. Esta revisión comparte la misma API y base de datos; cualquier nueva reserva se guarda realmente. No dejar ambas versiones activas en la entrega final.
7. Mantener `public_html/index.html`, `app.js`, `styles.css`, `api/` y `petcare-config.php` existentes hasta aprobar la nueva revisión. No sustituir el sitio publicado todavía.

## Archivos para explicar
- `src/App.jsx`: componente principal y componentes visuales reutilizables (Boton, Campo, Marca, ListaServicios, TarjetaReserva). Administra el estado, la navegación, errores y formularios. Se utiliza un componente de clase para concentrar el recorrido, y funciones para los componentes pequeños; no se requieren hooks personalizados para esta implementación.
- `src/logica.js`: filtrar servicios y productos, formatear fechas/precios, validar coincidencia de contraseñas.
- `src/api.js`: consulta al backend con fetch, JSON y manejo de errores.
- `src/styles.css`: estilos del prototipo y adaptación móvil/escritorio.
- `servidor/api/index.php`: backend PHP con sesión, consultas preparadas y autorización por propietario.
- `servidor/PetCare_base_datos.sql`: esquema inicial MySQL (solo para una instalación nueva).
- `pruebas/`: casos unitarios y de componentes; se usa una API simulada en los tests automatizados para que nunca creen registros reales en Hostinger.
- `.github/workflows/calidad.yml`: flujo GitHub Actions que ejecuta las pruebas y compila solo si se supera el umbral de cobertura. No publica en Hostinger automáticamente.

## Verificaciones y límites
El piloto HTML/JS/PHP/MySQL fue validado manualmente en el servidor con registro, mascota Max, reserva PC-0001 y persistencia entre sesiones. Esta nueva versión React necesita su propia validación. No confundir esas evidencias con la cobertura automatizada.

En el entorno de generación se ejecutaron 16 pruebas Node de lógica/API (ver `pruebas/resultado-node.txt`), pero no se pudo resolver registry.npmjs.org ni instalar React moderno, Vite o Vitest. Se completó también una prueba preliminar de navegación en Chromium con una versión local antigua de React 16 y una adaptación temporal de Fragment, usando una API simulada. No es una certificación del runtime de React 18. La compilación de Vite y las pruebas de componentes Vitest deben ejecutarse en Windows o GitHub Actions. No se ha certificado 85% global. Las pruebas de usabilidad humanas y la correspondencia visual pantalla a pantalla con Figma quedan pendientes. El alcance de esta versión es el flujo de propietario; los paneles proveedor y administrador, calificaciones propias y reportes no se implementan. No es una plataforma comercial ni permite contratar servicios veterinarios reales.

## Sustentación breve
Ejemplo: cuando el usuario confirma una reserva, React lee los campos, valida la selección y utiliza `api.js` para enviar una petición POST a PHP. PHP comprueba la sesión, que la mascota pertenezca al usuario y que el horario esté disponible, registra en MySQL y devuelve el identificador. React muestra la confirmación. Al volver a iniciar sesión, solicita a PHP las reservas que pertenecen al propietario. El esquema de datos y los controles se pueden explicar con phpMyAdmin sin mostrar credenciales ni registros de terceros.
