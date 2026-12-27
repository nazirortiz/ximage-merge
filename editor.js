import { baseName, extension, fetchOriginal, filePath } from './images.js';
import { detect, layout } from './stitch.js';

const $ = (id) => document.getElementById(id);
const canvas = $('preview');
let post = { images: [] };
let pieces = []; // { number, blob, bitmap, url, on }

const active = () => pieces.filter((p) => p.on);
const mode = () => document.querySelector('[name="mode"]:checked').value;

function status(text, isError = false) {
  $('status').textContent = text;
  $('status').classList.toggle('error', isError);
}

function setMode(value) {
  document.querySelector(`[name="mode"][value="${value}"]`).checked = true;
}

/** Average colours along one side, as an RGB array of fixed length. */
function readEdge({ bitmap }, side) {
  const samples = 96;
  const depth = 2;
  const { width: w, height: h } = bitmap;
  const upright = side === 'left' || side === 'right';
  const strip = new OffscreenCanvas(upright ? 1 : samples, upright ? samples : 1);
  const context = strip.getContext('2d', { willReadFrequently: true });
  context.imageSmoothingQuality = 'high';
  const source = {
    top: [0, 0, w, depth], bottom: [0, h - depth, w, depth],
    left: [0, 0, depth, h], right: [w - depth, 0, depth, h],
  }[side];
  context.drawImage(bitmap, ...source, 0, 0, strip.width, strip.height);
  const { data } = context.getImageData(0, 0, strip.width, strip.height);
  return Array.from(data).filter((_, i) => i % 4 !== 3);
}

function autoDetect() {
  const chosen = active();
  const result = detect(chosen.map((p) => ({
    width: p.bitmap.width, height: p.bitmap.height,
    top: readEdge(p, 'top'), bottom: readEdge(p, 'bottom'),
    left: readEdge(p, 'left'), right: readEdge(p, 'right'),
  })));
  pieces = [...result.order.map((i) => chosen[i]), ...pieces.filter((p) => !p.on)];
  setMode(result.mode);
  render();
  if (chosen.length > 1) {
    status(result.confident
      ? 'Detecté cómo encajan los segmentos. Revisa la vista previa.'
      : 'No encontré una unión clara. Elige el orden y la disposición.');
  }
}

function move(from, to) {
  if (to < 0 || to >= pieces.length || from === to) return;
  pieces.splice(to, 0, ...pieces.splice(from, 1));
  render();
}

function renderList() {
  $('pieces').replaceChildren(...pieces.map((piece, i) => {
    const li = document.createElement('li');
    li.draggable = true;
    li.classList.toggle('off', !piece.on);

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = piece.on;
    check.ariaLabel = `Incluir imagen ${piece.number}`;
    check.onchange = () => { piece.on = check.checked; render(); };

    const img = document.createElement('img');
    img.src = piece.url;
    img.alt = `Imagen ${piece.number}`;
    img.draggable = false;

    const size = document.createElement('span');
    size.className = 'size';
    size.textContent = `${piece.bitmap.width} × ${piece.bitmap.height}`;

    const arrow = (text, label, to) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.ariaLabel = `${label} imagen ${piece.number}`;
      button.disabled = to < 0 || to >= pieces.length;
      button.onclick = () => move(i, to);
      return button;
    };
    li.append(check, img, size, arrow('↑', 'Subir', i - 1), arrow('↓', 'Bajar', i + 1));

    li.ondragstart = (event) => {
      event.dataTransfer.setData('text/plain', String(i));
      event.dataTransfer.effectAllowed = 'move';
      li.classList.add('dragging');
    };
    li.ondragend = () => li.classList.remove('dragging');
    li.ondragover = (event) => event.preventDefault();
    li.ondrop = (event) => {
      event.preventDefault();
      const from = Number.parseInt(event.dataTransfer.getData('text/plain'), 10);
      if (pieces[from]) move(from, i);
    };
    return li;
  }));
}

function render() {
  const chosen = active();
  const grid = document.querySelector('[value="grid"]');
  grid.disabled = chosen.length < 4 || chosen.length % 2 !== 0;
  if (grid.disabled && grid.checked) setMode('vertical');
  renderList();
  $('save').disabled = !chosen.length;
  $('detect').disabled = chosen.length < 2;
  $('save-all').disabled = !pieces.length;

  if (!chosen.length) {
    canvas.width = canvas.height = 0;
    status('Marca al menos una imagen.');
    return;
  }
  const plan = layout(chosen.map((p) => p.bitmap), mode());
  canvas.width = plan.width;
  canvas.height = plan.height;
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  chosen.forEach((piece, i) => {
    const box = plan.boxes[i];
    context.drawImage(piece.bitmap, box.x, box.y, box.width, box.height);
  });
  status(`Resultado: ${plan.width} × ${plan.height} px${plan.shrunk ? ' (reducido al máximo que admite Chrome)' : ''}`);
}

async function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  try {
    await chrome.downloads.download({ url, filename: `${name}.${extension(blob.type)}` });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

async function saveMerged() {
  const type = $('format').value;
  let source = canvas;
  if (type === 'image/jpeg') {
    // JPG has no transparency: put white behind it instead of black.
    source = new OffscreenCanvas(canvas.width, canvas.height);
    const context = source.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, source.width, source.height);
    context.drawImage(canvas, 0, 0);
  }
  const blob = source === canvas
    ? await new Promise((resolve) => canvas.toBlob(resolve, type))
    : await source.convertToBlob({ type, quality: 0.95 });
  if (!blob) throw new Error('Chrome no pudo generar la imagen');
  await saveBlob(blob, `${baseName(post)}_unida`);
}

async function saveSeparate() {
  for (const piece of pieces) {
    await saveBlob(piece.blob, filePath(post, piece.number, pieces.length));
  }
}

function onSave(button, action) {
  button.onclick = async () => {
    button.disabled = true;
    try {
      await action();
      status('Descarga iniciada.');
    } catch (error) {
      status(`Error al descargar: ${error.message}`, true);
    }
    button.disabled = false;
  };
}

async function load() {
  post = JSON.parse(decodeURIComponent(location.hash.slice(1)));
  if (post.user && post.id) {
    const link = $('source');
    link.href = `https://x.com/${encodeURIComponent(post.user)}/status/${encodeURIComponent(post.id)}`;
    link.textContent = `Post de @${post.user}`;
    link.hidden = false;
  }
  const results = await Promise.allSettled(post.images.map(async (src, i) => {
    const blob = await (await fetchOriginal(src)).blob();
    const bitmap = await createImageBitmap(blob);
    return { number: i + 1, blob, bitmap, url: URL.createObjectURL(blob), on: true };
  }));
  pieces = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  const failed = results.length - pieces.length;
  if (pieces.length) autoDetect();
  if (failed) status(`No se pudieron cargar ${failed} de ${results.length} imágenes. Recarga para reintentar.`, true);
}

$('modes').onchange = render;
$('detect').onclick = autoDetect;
onSave($('save'), saveMerged);
onSave($('save-all'), saveSeparate);
load().catch((error) => {
  console.error(error);
  status('No hay imágenes. Abre esta página desde un post de X.', true);
});
