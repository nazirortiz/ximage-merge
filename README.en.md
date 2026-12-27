<div align="center">
  <img src="assets/logo.svg" width="128" alt="XImageMerge logo">
  <h1>XImageMerge</h1>
  <p>Chrome extension that joins images split into segments and downloads the photos and videos in an X post.</p>

  [Español](README.md) · **English**
</div>

![The XImageMerge editor with four segments joined in a grid](docs/editor.png)

## What it does

- **Joins segments.** Compares image edges to find their order and layout: vertical, horizontal or grid. You can also adjust both by hand.
- **Downloads images** at the original size X stores.
- **Downloads videos and GIFs** as the highest-bitrate MP4 X offers.
- **Groups downloads in a folder** when there are more than two files.
- **Runs in your browser.** No servers of its own, analytics or accounts.

The interface is in Spanish.

## Install

1. Download `ximage-merge.zip` from the [latest release](https://github.com/nazirortiz/ximage-merge/releases/latest) and unzip it, or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder.
4. Reload any X tabs that were already open.

Requires Chrome 111 or later, or an equivalent Chromium browser.

## Use

Posts with media get new buttons next to reply and like: download images, join images (two or more) and download video. The toolbar icon opens the editor for the visible post.

## Limits

- Plain edges, such as a white background, give the detector nothing to match. Choose the order yourself in that case.
- Joins images from one post, not a thread.
- Cannot download live streams or videos without an MP4 version.
- Relies on X's HTML and responses, so a site change can break it.

## Privacy

To find videos, the extension reads, inside the page, the responses X already sends to your browser. It makes no extra X API requests and does not store that data or send it anywhere else.

## Development

No dependencies or build step. With Node 22 or later, run `npm test`, or `npm run package` to create the zip.

## Notice

Respect copyright and X's terms when downloading content. Independent project, not affiliated with X Corp.

## License

[MIT](LICENSE)
