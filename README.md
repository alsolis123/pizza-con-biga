# Calculadora de Pizza Napolitana con Biga

Aplicación en español con HTML, CSS y JavaScript vanilla. No usa frameworks, paquetes, fuentes remotas, servicios de pago, backend ni base de datos. Los estilos y toda la lógica de la calculadora están en `index.html`.

## Abrir y calcular

Abre `index.html` directamente en tu navegador. La calculadora funciona sin Internet incluso desde un archivo local. Cambia la cantidad de pizzas, el peso o los porcentajes en **Configuración avanzada**; los resultados se actualizan automáticamente.

- Los ingredientes se muestran con un decimal y la levadura con tres. No se redondean los cálculos intermedios.
- Todos los porcentajes admiten valores entre 0 y 100. La cantidad de pizzas debe ser un entero positivo y el peso, al menos 0,1 g.
- Si el agua necesaria para la biga supera el agua total, se indica el error y se deshabilita la copia hasta corregirlo.
- **Restaurar proporciones originales** restablece los cinco porcentajes y conserva la cantidad de pizzas y su peso.
- **Copiar receta** incluye cantidades, proporciones e instrucciones de los tres días. Si el navegador no permite copiar automáticamente, aparece el texto para seleccionarlo y copiarlo.
- `localStorage` conserva la última configuración válida en este navegador y origen. Si el almacenamiento está bloqueado, la calculadora sigue funcionando en la sesión. Borrar los datos del sitio elimina la configuración. El navegador puede separar los datos de la PWA instalada y del sitio web; abrir el archivo local tampoco comparte necesariamente los datos con GitHub Pages.

## Receta predeterminada y fórmulas

8 pizzas de 270 g, hidratación del 60%, sal del 2,8%, harina destinada a biga del 40%, hidratación de biga del 45% y levadura seca instantánea del 0,075% **sobre la harina de la biga**. Toda la levadura va en la biga.

Con `N` pizzas, `P` gramos por pizza y proporciones decimales `h`, `s`, `b`, `hb`, `l`:

```text
Masa total = N × P
Harina total = Masa total / (1 + h + s + b × l)
Agua total = Harina total × h
Sal = Harina total × s
Harina de biga = Harina total × b
Agua de biga = Harina de biga × hb
Levadura de biga = Harina de biga × l
Harina final = Harina total − Harina de biga
Agua final = Agua total − Agua de biga
Levadura final = 0
```

El resultado predeterminado es **1326,5 g de harina, 795,9 g de agua, 37,1 g de sal y 0,398 g de levadura**, aproximadamente los 1327 / 796 / 37 / 0,4 g solicitados. La masa total, antes de redondear para mostrarla, suma 2160 g.

## Publicar gratis en GitHub Pages

1. Crea un repositorio público en GitHub, por ejemplo `pizza-con-biga` (los repositorios públicos pueden usar GitHub Pages con el plan gratuito).
2. Sube `index.html`, `manifest.json`, `service-worker.js`, `.nojekyll` y la carpeta `icons/` a la raíz de la rama `main`. También puedes subir todo este proyecto; `tools/` y `tests/` son auxiliares opcionales. No hace falta instalar ni compilar nada.
3. En el repositorio, abre **Settings → Pages → Build and deployment**.
4. En **Source**, selecciona **Deploy from a branch**. Elige **main** y **/(root)**, y pulsa **Save**.
5. Espera a que termine la publicación y abre `https://TU-USUARIO.github.io/pizza-con-biga/`.
6. Visita la página con Internet y despliega **Lleva tu calculadora a la cocina**. Espera el mensaje **Lista para usar sin conexión** antes de desconectarte.

Todas las rutas de publicación son relativas, incluido el inicio y alcance de la PWA; funcionan tanto en la raíz de un dominio como en una subcarpeta de GitHub Pages. `.nojekyll` permite servir los archivos estáticos sin procesamiento de Jekyll.

Guía oficial: [configurar el origen de publicación de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Instalar en Android

1. Abre la dirección HTTPS publicada en Chrome.
2. Pulsa **Instalar aplicación**, si aparece en la sección de instalación, o abre el menú de Chrome y selecciona **Instalar aplicación / Añadir a pantalla de inicio**.
3. Confirma y abre **Pizza con Biga** desde su icono. El manifiesto solicita `display: standalone`, para abrir sin la barra de navegación del navegador.

## Instalar en iPhone o iPad

1. Abre la dirección HTTPS publicada en Safari.
2. Toca **Compartir → Añadir a pantalla de inicio**.
3. Si aparece la opción **Abrir como app web**, déjala activada y confirma con **Añadir**.
4. Abre **Pizza con Biga** desde su icono. Se incluyen el icono Apple de 180 px y los metadatos de aplicación web para iOS.

Los menús pueden variar según la versión del sistema y navegador. iOS utiliza el flujo manual de añadir a inicio; el botón programático de instalación solo se muestra cuando el navegador lo ofrece. Consulta [instalación de aplicaciones web en MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Installing).

## Funcionamiento sin conexión y actualizaciones

El service worker guarda el documento, el manifiesto y todos los iconos antes de anunciar que la aplicación está lista. Tras esa primera visita completa, el sitio puede abrirse y calcular sin Internet. Los datos de la receta se guardan por separado en `localStorage`.

La instalación y el service worker requieren **HTTPS**, o `localhost` / `127.0.0.1` durante el desarrollo. No funcionan desde `file://`; abrir `index.html` como archivo sigue permitiendo calcular sin conexión, pero no instalar una PWA.

Para publicar cambios, incrementa `VERSION` en `service-worker.js` (por ejemplo, de `v1` a `v2`) y sube los archivos modificados. La siguiente visita con Internet descarga el conjunto nuevo; vuelve a abrir o recarga la aplicación tras su activación. Cada versión sirve su documento y recursos desde la misma caché. La limpieza de versiones solo afecta a esta aplicación y su alcance, sin borrar cachés de otros proyectos alojados en el mismo dominio. Si el usuario o el sistema elimina los datos del sitio, será necesaria otra visita con Internet para recuperar el modo sin conexión.

## Desarrollo y comprobaciones opcionales

La aplicación no necesita Node.js para funcionar. Si lo tienes instalado, puedes ejecutar:

```sh
node tests/verify.mjs
node tools/serve.mjs
```

La segunda orden abre un servidor de prueba en `http://127.0.0.1:4173`. Detén el servidor con Ctrl+C. Permite comprobar el registro del service worker y la recarga sin conexión mediante las herramientas del navegador. Para probar una actualización, incrementa `VERSION`, vuelve a cargar con Internet y después recarga sin conexión.

`tests/verify.mjs` utiliza exclusivamente módulos incluidos en Node para comprobar fórmulas, balance de masa, escalado, límites, validaciones, manifiesto, iconos y ciclo de caché del service worker. No añade dependencias a la aplicación.

Los iconos son ilustraciones originales creadas con primitivas vectoriales. `icons/pizza.svg` contiene el dibujo editable; `tools/generate-icons.ps1` genera sus variantes PNG usando System.Drawing de Windows, sin paquetes ni descargas.

## Estructura

```text
index.html                   Interfaz, CSS, modelo matemático y presentación
manifest.json                Identidad, iconos y modo standalone
service-worker.js            Caché sin conexión con versiones y alcance relativo
.nojekyll                    Publicación estática en GitHub Pages
icons/pizza.svg              Ilustración y favicon
icons/icon-192.png           Icono Android
icons/icon-512.png           Icono de alta resolución
icons/icon-maskable-512.png  Icono adaptable con margen de seguridad
icons/apple-touch-icon.png  Icono iOS de 180 × 180
tests/verify.mjs             Comprobaciones sin paquetes externos
tools/serve.mjs              Servidor local opcional
tools/generate-icons.ps1     Generador de iconos PNG opcional para Windows
```

El bloque `recipe-model` de `index.html` es un modelo puro y separado del DOM: define los valores originales, valida y calcula. `recipe-ui` gestiona campos, formato, guardado y copia; `pwa-ui` gestiona instalación y estado sin conexión.
