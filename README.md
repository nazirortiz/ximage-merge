<div align="center">
  <img src="assets/logo.svg" width="128" alt="Logo de XImageMerge">
  <h1>XImageMerge</h1>
  <p>Extensión de Chrome que une imágenes divididas en segmentos y descarga las fotos y videos de un post de X.</p>

  [![CI](https://github.com/nazirortiz/ximage-merge/actions/workflows/ci.yml/badge.svg)](https://github.com/nazirortiz/ximage-merge/actions/workflows/ci.yml)
  [![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)

  **Español** · [English](README.en.md)
</div>

![Editor de XImageMerge con cuatro segmentos unidos en una cuadrícula](docs/editor.png)

## Qué hace

- **Une segmentos.** Compara los bordes de las imágenes para encontrar el orden y la disposición: vertical, horizontal o cuadrícula. También puedes ajustarlos a mano.
- **Descarga imágenes** en el tamaño original que guarda X.
- **Descarga videos y GIF** en el MP4 de mayor bitrate que ofrece X.
- **Agrupa en una carpeta** las descargas de más de dos archivos.
- **Trabaja en tu navegador.** No hay servidores propios, analítica ni cuentas.

## Instalación

1. Descarga `ximage-merge.zip` de la [última versión](https://github.com/nazirortiz/ximage-merge/releases/latest) y descomprímelo, o clona este repositorio.
2. Abre `chrome://extensions` y activa el **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta.
4. Recarga las pestañas de X que ya tenías abiertas.

Requiere Chrome 111 o posterior, u otro navegador basado en Chromium equivalente.

## Uso

Los posts con imágenes o video muestran botones nuevos junto a los de responder y me gusta:

| Botón | Acción |
| --- | --- |
| Descargar imágenes | Guarda todas las imágenes del post |
| Unir imágenes | Abre el editor (con dos o más imágenes) |
| Descargar video | Guarda los videos del post en MP4 |

El icono de la barra de Chrome abre el editor con el post visible. En el editor puedes reordenar, excluir imágenes, cambiar la disposición y exportar en PNG o JPG.

## Límites

- Los bordes lisos, como un fondo blanco, no dan pistas para la detección. En ese caso eliges tú el orden.
- Une imágenes de un solo post, no de un hilo.
- No descarga transmisiones en vivo ni videos sin versión MP4.
- Depende del HTML y las respuestas de X, así que un cambio en el sitio puede romperla. Si pasa, [abre un issue](https://github.com/nazirortiz/ximage-merge/issues).

## Privacidad y permisos

| Permiso | Para qué |
| --- | --- |
| `downloads` | Guardar los archivos |
| `pbs.twimg.com` | Leer las imágenes originales |
| `x.com`, `twitter.com` | Mostrar los botones y encontrar las imágenes y videos |

Para encontrar los videos, la extensión lee dentro de la página las respuestas que X ya envía a tu navegador. No hace peticiones adicionales a la API de X y no guarda ni envía esos datos a ningún otro lugar.

## Desarrollo

No hay dependencias ni paso de compilación. Con Node 22 o posterior:

```sh
npm test          # pruebas
npm run package   # crea dist/ximage-merge.zip
```

| Archivo | Función |
| --- | --- |
| `content.js` | Botones en los posts y lectura de imágenes |
| `page.js` | Encuentra las URL de video en las respuestas de X |
| `background.js` | Descargas y apertura del editor |
| `editor.*` | Editor para unir imágenes |
| `stitch.js` | Detección de bordes y composición |
| `images.js` | URL originales y nombres de archivo |

Las contribuciones son bienvenidas: abre un issue o un pull request.

## Aviso

Respeta los derechos de autor y los términos de X al descargar contenido. Proyecto independiente, sin relación con X Corp.

## Licencia

[MIT](LICENSE)
