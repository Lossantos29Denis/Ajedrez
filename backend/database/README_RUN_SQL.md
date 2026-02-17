README - Cómo ejecutar scripts SQL cuando 'mysql' no está en Windows PATH

Opciones para ejecutar `backend/database/create_read_user.sql` o `setup.sql` si el cliente `mysql` no está disponible en tu equipo Windows:

1) Usar MySQL Workbench (recomendado para GUI)
 - Abre MySQL Workbench y conéctate al servidor Synology (host, puerto, usuario root).
 - Ve a File -> Open SQL Script y selecciona el archivo `backend/database/create_read_user.sql` o `setup.sql`.
 - Para scripts que contienen DELIMITER y CREATE PROCEDURE, usa File -> Run SQL Script... (esto ejecuta todo el archivo). Si abres el archivo en un editor de pestaña y ejecutas sólo una selección, las líneas DELIMITER pueden no procesarse correctamente.
 - Ejecuta todo el script (Botón "Execute" o F5). Revisa la pestaña "Action Output / Query" para errores.

2) Instalar MySQL Client en Windows
 - Descarga MySQL Installer desde https://dev.mysql.com/downloads/installer/ y selecciona 'MySQL Shell' o 'MySQL Server' con cliente.
 - Durante la instalación asegúrate de que la carpeta bin (por ejemplo C:\Program Files\MySQL\MySQL Server 8.0\bin) esté en la variable de entorno PATH.
 - Abre PowerShell y ejecuta el comando (ejemplo):
   mysql -h nasdenis.synology.me -P 3306 -u root -p < "C:\ruta\a\backend\database\create_read_user.sql"

3) Usar Docker para ejecutar el cliente MySQL sin instalar nada
 - Requiere Docker Desktop instalado.
 - Ejemplo: ejecutar el script con la imagen oficial (evita dejar la contraseña visible en la línea de comandos cuando sea posible):
   # Pedirá la contraseña interactiva
   docker run --rm -i mysql:8.0 mysql -h nasdenis.synology.me -P 3306 -u root -p < "backend/database/create_read_user.sql"

 - Alternativa (pasar contraseña por variable de entorno, menos seguro):
   docker run --rm -e MYSQL_PWD=TuRootPass mysql:8.0 mysql -h nasdenis.synology.me -P 3306 -u root -e "SOURCE /tmp/create_read_user.sql" \
     -v "%CD%/backend/database/create_read_user.sql:/tmp/create_read_user.sql:ro"

4) Si eliges Workbench y ves errores sobre DELIMITER o DECLARE
 - Asegúrate de ejecutar el archivo completo con "Run SQL Script" en Workbench, no ejecutar sólo la selección.
 - Si Workbench sigue fallando para procedimientos complejos, usa Docker o instala el cliente MySQL.

5) Después de ejecutar
 - Verifica la vista y el usuario con:
   SHOW FULL TABLES IN chess_stats WHERE TABLE_TYPE = 'VIEW';
   SHOW GRANTS FOR 'chess_reader'@'YOUR_APP_HOST';

6) Seguridad
 - Reemplaza 'YOUR_APP_HOST' por la IP del servidor de la app si la conoces.
 - Cambia la contraseña por una fuerte y guárdala en un gestor de contraseñas.

Si quieres, puedo aplicar más cambios al backend para usar la cuenta read-only automáticamente (crear pool read-only y parchear la ruta `/api/leaderboard`). Dime si quieres que lo haga y te indicaré el siguiente paso.
