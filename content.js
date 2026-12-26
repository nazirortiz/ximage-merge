(() => {
  const ICONS = {
    download: 'M12 3v11m0 0 4.5-4.5M12 14 7.5 9.5M4 17v3h16v-3',
    merge: 'M4 3h16v6H4zM4 15h16v6H4zM12 9v6',
    video: 'M3 4h18v10H3zM10 6.5v5l4-2.5zM12 17v4m-3-2.5 3 3 3-3',
  };
  const VIDEO_AREA = '[data-testid="videoPlayer"], [data-testid="videoComponent"], video';

  // Post id -> { videos, quoted }, filled with what page.js finds.
  const known = new Map();

  /** Read user, id, image URLs (in post order) and video URLs from a post. */
  function readPost(article) {
    const permalink = article.querySelector('a[href*="/status/"] time')?.closest('a');
    const source = permalink?.getAttribute('href') || location.pathname;
    const [, user, id] = source.match(/([^/]+)\/status\/(\d+)/) || [];

    const photos = [...article.querySelectorAll('img[src*="pbs.twimg.com/media/"]')]
      .filter((img) => !img.closest(VIDEO_AREA)) // video covers
      .map((img) => {
      const href = img.closest('a[href*="/photo/"]')?.getAttribute('href') || '';
      const [, status, number] = href.match(/\/status\/(\d+)\/photo\/(\d+)/) || [];
      return { src: img.src, status, number: Number(number) || 0 };
    });
    // Leave out images of a quoted post when the post has its own.
    const own = photos.filter((p) => p.status === id);
    const ownVideos = known.get(id)?.videos || [];
    const chosen = own.length || ownVideos.length ? own : photos;
    const videos = own.length || ownVideos.length
      ? ownVideos
      : known.get(known.get(id)?.quoted)?.videos || [];
    // The DOM order of X's photo grid is not always the post order.
    chosen.sort((a, b) => a.number - b.number);

    const seen = new Set();
    const images = chosen.map((p) => p.src).filter((src) => {
      const key = new URL(src).pathname;
      return !seen.has(key) && seen.add(key);
    });
    return { user, id, images, videos };
  }

  function makeButton(type, label, article) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'uix-button';
    button.dataset.action = type;
    button.title = label;
    button.setAttribute('aria-label', label);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', ICONS[type]);
    svg.append(path);
    button.append(svg);

    button.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      button.disabled = true;
      let error = '';
      try {
        const post = readPost(article);
        if (type === 'video' && !post.videos.length) {
          error = 'No encontré el archivo del video: recarga la página';
        } else {
          const result = await chrome.runtime.sendMessage({ type, post });
          if (!result?.ok) error = 'No se pudo completar la descarga';
        }
      } catch {
        error = 'La extensión se actualizó: recarga la página';
      }
      button.disabled = false;
      button.classList.toggle('uix-error', Boolean(error));
      button.title = error || label;
    });
    return button;
  }

  function scan() {
    for (const article of document.querySelectorAll('article')) {
      const bar = article.querySelector('[data-testid="reply"]')?.closest('[role="group"]');
      if (!bar) continue;
      const { images, videos } = readPost(article);
      const show = {
        download: images.length > 0,
        merge: images.length > 1,
        video: videos.length > 0 || Boolean(article.querySelector(VIDEO_AREA)),
      };
      let tools = bar.querySelector('.uix-tools');
      if (!show.download && !show.video) {
        tools?.remove();
        continue;
      }
      if (!tools) {
        tools = document.createElement('div');
        tools.className = 'uix-tools';
        tools.append(
          makeButton('download', 'Descargar imágenes', article),
          makeButton('merge', 'Unir imágenes', article),
          makeButton('video', 'Descargar video', article),
        );
        bar.append(tools);
      }
      for (const button of tools.children) button.hidden = !show[button.dataset.action];
    }
  }

  /** The post the page is about, or the one nearest the middle of the screen. */
  function currentPost() {
    const posts = [...document.querySelectorAll('article')]
      .map((article) => ({ article, post: readPost(article) }))
      .filter(({ post }) => post.images.length);
    const urlId = location.pathname.match(/\/status\/(\d+)/)?.[1];
    const distance = ({ article }) => {
      const box = article.getBoundingClientRect();
      return Math.abs(box.top + box.height / 2 - innerHeight / 2);
    };
    const match = posts.find(({ post }) => post.id === urlId)
      || posts.sort((a, b) => distance(a) - distance(b))[0];
    return match?.post || null;
  }

  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    if (message.type === 'current-post') reply(currentPost());
  });

  let pending = false;
  function scheduleScan() {
    if (pending) return;
    pending = true;
    setTimeout(() => { pending = false; scan(); }, 200);
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || event.data?.source !== 'uix-videos') return;
    for (const { id, videos, quoted } of event.data.posts) known.set(id, { videos, quoted });
    scheduleScan();
  });

  new MutationObserver(scheduleScan).observe(document.documentElement, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['src'],
  });
  scan();
})();
