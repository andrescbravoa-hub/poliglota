# Poliglota Clínico

Aplicación web personal de idiomas para Andrés: **portugués brasileño** (registro gaúcho de Porto Alegre)
e **inglés médico**, 8 semanas × 6 días cada uno, todo contextualizado en la vida real de un fellow de
hombro y codo.

Sitio estático puro: HTML + CSS + JavaScript vanilla. **Sin frameworks, sin build, sin npm, sin CDN.**
Se despliega arrastrando la carpeta.

---

## Abrirla en el PC — lo más rápido

**Doble clic en `ABRIR Poliglota.cmd`.** Arranca un servidor local y abre la app en el navegador.
Deja esa ventana negra abierta mientras estudias; al cerrarla se apaga el servidor.

Si prefieres, también puedes hacer doble clic en `index.html` a secas: funciona, pero así el navegador
no permite el modo sin conexión ni instalarla en el móvil.

## Ponerla en el móvil sin cuenta de GitHub

1. Entra en <https://app.netlify.com/drop> desde el PC.
2. Arrastra **la carpeta `poliglota-clinico` entera** a esa página.
3. En unos segundos te da una dirección tipo `https://algo-al-azar.netlify.app`.
4. Abre esa dirección en el móvil y añádela a la pantalla de inicio.

No hace falta registrarse para que funcione. Si quieres que la dirección no caduque ni cambie,
usa GitHub Pages, que se explica justo debajo.

## Cómo publicarlo en GitHub Pages sin usar la terminal

1. Entra en <https://github.com> y accede a tu cuenta (o créala; es gratis).
2. Arriba a la derecha, pulsa **+** → **New repository**.
3. Rellena:
   - **Repository name**: `poliglota` (o el nombre que quieras).
   - Marca **Public**. *(Si lo pones privado, GitHub Pages solo funciona con cuenta de pago.)*
   - **No** marques "Add a README file".
4. Pulsa **Create repository**.
5. En la página que aparece, pulsa el enlace **uploading an existing file**
   (o entra en la pestaña **Add file** → **Upload files**).
6. Abre el explorador de Windows en la carpeta `poliglota-clinico` y **arrastra a la ventana del navegador
   todo el contenido de dentro**: `index.html`, `manifest.json`, `sw.js`, `README.md`, `.nojekyll`
   y las carpetas `css`, `js`, `data`, `icons`.
   *Arrastra el contenido, no la carpeta `poliglota-clinico` entera: `index.html` tiene que quedar en la raíz.*
7. Espera a que suban todos los archivos (aparecen listados abajo) y pulsa **Commit changes**.
8. Ve a la pestaña **Settings** del repositorio (arriba) → en el menú izquierdo, **Pages**.
9. En **Build and deployment** → **Source**, elige **Deploy from a branch**.
   En **Branch** elige `main` y carpeta `/ (root)`. Pulsa **Save**.
10. Espera 1-2 minutos y recarga esa página de **Pages**: aparecerá la dirección
    `https://TUUSUARIO.github.io/poliglota/`. Ábrela en el móvil.

### Instalarlo en la pantalla de inicio del móvil

- **Android (Chrome)**: abre la dirección → menú de tres puntos → **Añadir a pantalla de inicio** →
  **Instalar**. Se abrirá sin barra del navegador.
- **iPhone (Safari)**: abre la dirección → botón compartir → **Añadir a pantalla de inicio**.

La primera visita descarga el esqueleto de la aplicación; a partir de ahí **funciona sin conexión**
(las semanas que ya hayas abierto quedan guardadas en el móvil).

Si vas a estar sin señal, entra en **Progreso y copia de seguridad** → **Descargar todo (16 semanas)**:
baja los 96 días de golpe (unos 380 KB) y quedan disponibles sin conexión aunque no los hayas abierto.

### Alternativas de despliegue

- **Netlify**: <https://app.netlify.com/drop> → arrastra la carpeta. Listo, sin cuenta.
- **Vercel**: New Project → Deploy → arrastra la carpeta. Framework preset: *Other*.

Todas las rutas del proyecto son relativas, así que funciona igual en la raíz de un dominio
o dentro de un subdirectorio.

---

## Cómo no perder el progreso

El progreso se guarda **en cada respuesta** en cuatro sitios a la vez:

| Dónde | Sobrevive a cerrar el navegador | Para qué sirve |
|---|---|---|
| `localStorage` | sí | almacén principal |
| `IndexedDB` | sí | respaldo, se recupera solo si el principal se pierde |
| `window.name` | no (solo esa pestaña) | red de seguridad ante fallos temporales |
| hash de la URL | no (solo esa pestaña) | red de seguridad; permite copiar el enlace con el estado |

Si el navegador bloquea los dos almacenes duraderos (modo incógnito muy restrictivo, permisos de sitio
desactivados), aparece una **barra roja fija** avisando de que estás trabajando en memoria.

### Pasar el progreso del PC al móvil (o al revés)

1. En el dispositivo de origen: pantalla de inicio → **Progreso y copia de seguridad** → **Copiar código**.
2. Mándate el código por WhatsApp o correo.
3. En el dispositivo de destino: misma pantalla → pega el código en **Importar progreso** → **Importar**.

El borrado de progreso siempre pide confirmación y además escribir `BORRAR` a mano.

---

## Estructura del proyecto

```
ABRIR Poliglota.cmd     doble clic: levanta el servidor local y abre la app
index.html              esqueleto y CSS crítico inline
css/app.css             hoja de estilos completa
js/storage.js           persistencia multicapa, exportar/importar
js/audio.js             Web Speech API (voz pt-BR / en-US)
js/drill.js             corrección de respuestas y motor de sesión
js/app.js               router, vistas, carga fragmentada, repaso espaciado
data/pt-w1..8.json      contenido de portugués, una semana por archivo
data/en-w1..8.json      contenido de inglés, una semana por archivo
data/en-placement.json  test de nivel de inglés (25 ítems)
data/bundle.js          copia generada de todo lo anterior, solo para abrir con doble clic
manifest.json           PWA
sw.js                   service worker (offline)
icons/                  iconos generados
tools/                  validador de contenido y generador de iconos
```

Ningún archivo se carga hasta que hace falta: al abrir una semana se descarga **solo** ese JSON,
y en segundo plano se precarga la semana siguiente.

---

## Mantenimiento

### Validar el contenido

Desde esta carpeta:

```bash
python tools/validate.py
```

Comprueba en los 16 archivos: 6 días por semana, numeración correcta, 10 ejercicios por día,
mínimo 4 de producción activa, 6 entradas de vocabulario, 3 pares en la regla, enunciados no repetidos,
opciones distintas y misiones no vacías. Para validar solo uno: `python tools/validate.py pt-w3`.

### Verlo en el PC antes de publicarlo

**Doble clic en `index.html` funciona.** Cuando el navegador abre la app desde el disco (`file://`)
tiene prohibido leer los JSON uno a uno, así que la app carga `data/bundle.js`, que es una copia de todo
el contenido en un solo archivo. Publicada en un servidor ese paquete no se descarga nunca: allí manda
la carga fragmentada por semanas.

Abierta con doble clic no se puede instalar en la pantalla de inicio ni funciona el service worker
(el navegador solo los permite sobre http/https). Para eso, publícala o levanta un servidor local:

```bash
python -m http.server 8765
```

y abre <http://localhost:8765>. Añadiendo `?local=1` a la dirección puedes probar el modo paquete
sobre el servidor.

### Si tocas el contenido

`data/bundle.js` se genera a partir de los JSON, así que **hay que regenerarlo** al cambiar cualquiera:

```bash
python tools/make_bundle.py
```

`python tools/validate.py` avisa si el paquete se ha quedado desfasado.

### Regenerar los iconos

```bash
python tools/make_icons.py
```

### Después de tocar el código

El service worker cachea el esqueleto, así que **sube el número de versión** en la primera línea de
`sw.js` (`var VER = 'pgc-v1';` → `'pgc-v2'`) cada vez que cambies HTML, CSS o JS. Si no, el móvil
seguirá sirviendo la versión antigua desde la caché.

### Escribir contenido nuevo

`tools/CONTENT_SPEC.md` tiene el formato exacto, las reglas y el plan de las 16 semanas.

---

## Audio

La app usa la Web Speech API del navegador. Si el dispositivo no tiene voz instalada para el idioma,
los botones de altavoz simplemente no aparecen; nada falla.
En Android, las voces de portugués e inglés se instalan desde
*Ajustes → Sistema → Idiomas → Salida de texto a voz*.
