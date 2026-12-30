
para inicializar develop

docker compose -f docker-compose.dev.yml down

docker compose -f docker-compose.dev.yml build --no-cache

docker compose -f docker-compose.dev.yml up -d

para inicializar prod

docker compose.dev.yml down

docker compose.dev.yml build --no-cache

docker compose.dev.yml up -d

para reinicia el contenedor
cd ~/collabrium-prod

docker compose up -d --force-recreate collabrium-server

debuggear con breakpoint
Run and Debug en VS Code (el ícono del bicho con el símbolo de play en el menú lateral izquierdo).

"Docker: Attach to Next.js" esté seleccionado en el menú desplegable y presiona el botón verde de Play (o F5).

¿Cómo debugguear tu handleDragStart ahora?
Asegúrate de que tu contenedor de Docker esté corriendo (como siempre).

Ve a la pestaña Run and Debug en VS Code.

En el menú desplegable superior, selecciona la nueva opción: "🌐 Debug Frontend (Chrome)".

Presiona el botón verde de Play (o F5).


# 2. Elimina tu lockfile local para evitar que fuerce la arquitectura de macOS
rm -rf package-lock.json node_modules