// Runs in the page itself. X streams video in fragments, but the API responses
// the page already requests also list plain MP4 files. This reads those
// responses and passes the video URLs to content.js. It makes no requests.
(() => {
  const isApi = (url) => /\/graphql\//.test(String(url));

  function bestMp4(media) {
    const files = (media.video_info?.variants || []).filter((v) => v.content_type === 'video/mp4');
    return files.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0]?.url;
  }

  function collect(root) {
    const posts = [];
    const stack = [[root, null]];
    while (stack.length) {
      const [node, parentId] = stack.pop();
      const media = node.extended_entities?.media;
      const id = node.id_str || parentId;
      if (id && (Array.isArray(media) || node.quoted_status_id_str)) {
        const videos = (Array.isArray(media) ? media : []).map(bestMp4).filter(Boolean);
        if (videos.length || node.quoted_status_id_str) {
          posts.push({ id, videos, quoted: node.quoted_status_id_str });
        }
      }
      for (const child of Object.values(node)) {
        if (child && typeof child === 'object') stack.push([child, node.rest_id || null]);
      }
    }
    return posts;
  }

  function inspect(body) {
    try {
      if (typeof body === 'string') {
        if (!body.includes('"video_info"')) return;
        body = JSON.parse(body);
      }
      if (!body || typeof body !== 'object') return;
      const posts = collect(body);
      if (posts.length) window.postMessage({ source: 'uix-videos', posts }, location.origin);
    } catch {
      // Never let an unexpected response affect the page.
    }
  }

  const { open } = XMLHttpRequest.prototype;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    if (isApi(url)) {
      this.addEventListener('load', () => {
        if (['', 'text', 'json'].includes(this.responseType)) inspect(this.response);
      }, { once: true });
    }
    return open.call(this, method, url, ...rest);
  };

  const { fetch } = window;
  window.fetch = function (...args) {
    const result = fetch.apply(this, args);
    if (isApi(args[0]?.url || args[0])) {
      result.then((r) => r.clone().text()).then(inspect).catch(() => {});
    }
    return result;
  };
})();
