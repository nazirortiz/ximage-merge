// Shared by the service worker and the editor.

/** Candidate URLs for the original file, best first. */
export function originalUrls(src) {
  const url = new URL(src);
  if (url.origin !== 'https://pbs.twimg.com' || !url.pathname.startsWith('/media/')) {
    throw new Error('URL de imagen no permitida');
  }
  const match = url.pathname.match(/^\/media\/([\w-]+)(?:\.(\w+))?/);
  if (!match) throw new Error('URL de imagen no reconocida');
  const shown = url.searchParams.get('format') || match[2] || 'jpg';
  // X may display webp while the original is stored as jpg or png.
  const formats = [...new Set([shown === 'webp' ? 'jpg' : shown, 'jpg', 'png', 'webp'])];
  return ['orig', 'large'].flatMap((name) =>
    formats.map((f) => `https://pbs.twimg.com/media/${match[1]}?format=${f}&name=${name}`));
}

/** Fetch the best available version. Pass method 'HEAD' to only locate it. */
export async function fetchOriginal(src, method = 'GET') {
  let status;
  for (const url of originalUrls(src)) {
    const response = await fetch(url, { method, credentials: 'omit' });
    if (response.ok) return response;
    status = response.status;
  }
  throw new Error(`No se pudo obtener la imagen (HTTP ${status})`);
}

export function extension(mime) {
  return { 'image/png': 'png', 'image/webp': 'webp' }[mime?.split(';')[0]] || 'jpg';
}

export function baseName(post) {
  const clean = (s) => String(s || '').replace(/[^\w-]/g, '');
  return `${clean(post.user) || 'x'}_${clean(post.id) || 'post'}`;
}

/** Download path. More than two files go together in a folder for the post. */
export function filePath(post, suffix, count) {
  const base = baseName(post);
  return `${count > 2 ? `${base}/` : ''}${base}_${suffix}`;
}
