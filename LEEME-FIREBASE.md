# Overlays en línea GRATIS: GitHub Pages + Firebase

Panel en tu celular, overlays en el celular con Prism. Sin servidor, no se duerme, guarda todo.

## 1. Firebase (5 min)
1. Entra a https://console.firebase.google.com con tu cuenta Google → **Crear proyecto** (sin Analytics).
2. **Compilación → Realtime Database → Crear base de datos** → elige cualquier región → **modo bloqueado**.
3. Pestaña **Reglas** → borra todo y pega el contenido de `database.rules.json` → **Publicar**.
4. **Compilación → Authentication → Comenzar → Correo/contraseña → Habilitar**. Pestaña **Usuarios → Agregar usuario**: pon tu correo y una contraseña. (Esos son tus datos de entrada al panel.)
5. **Configuración del proyecto (⚙) → Tus apps → icono Web `</>`** → registra la app → copia el bloque `firebaseConfig`.
6. Abre `firebase-config.js` y pega esos valores (apiKey, authDomain, databaseURL, projectId, appId).
   Si no aparece `databaseURL`, es `https://NOMBRE-DEL-PROYECTO-default-rtdb.firebaseio.com`.

## 2. GitHub Pages
1. Cuenta en github.com → repositorio nuevo **público** (ej. `overlays`).
2. Sube TODOS los archivos de esta carpeta (arrastrar → Commit).
3. **Settings → Pages → Branch: main / (root) → Save**. En 1–2 min tendrás `https://TU-USUARIO.github.io/overlays/`.

## 3. Usar
- **Panel (celular de control):** abre `https://TU-USUARIO.github.io/overlays/` → entra con correo y contraseña. La primera vez pregunta si cargar tu diseño (`estado.json`): **Aceptar**.
- **Prism:** Widget → Web Page → `.../titular.html` y otro con `.../marcador.html` (1920×1080).
- Los enlaces exactos aparecen arriba en el panel con botón Copiar.

## Notas
- Al cambiar `firebase-config.js` en GitHub, espera ~1 min y recarga.
- Cualquiera con el enlace puede VER los overlays, pero solo tú (con contraseña) puede cambiarlos.
- Límites gratis de Firebase (1 GB guardado, 10 GB/mes de descarga) sobran para este uso. Usa logos pequeños.
- El cronómetro sigue corriendo aunque cierres el panel.
