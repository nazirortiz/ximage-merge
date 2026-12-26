import { baseName, extension, fetchOriginal } from './images.js';

async function downloadAll(post) {
  const results = await Promise.allSettled(post.images.map(async (src, i) => {
    const response = await fetchOriginal(src, 'HEAD');
    const ext = extension(response.headers.get('content-type'));
    await chrome.downloads.download({
      url: response.url,
      filename: `${baseName(post)}_${i + 1}.${ext}`,
    });
  }));
  const failed = results.filter((r) => r.status === 'rejected');
  failed.forEach((r) => console.error(r.reason));
  return { ok: failed.length === 0, failed: failed.length };
}

async function downloadVideos(post) {
  for (const [i, src] of post.videos.entries()) {
    const url = new URL(src);
    if (url.origin !== 'https://video.twimg.com') throw new Error('URL de video no permitida');
    await chrome.downloads.download({
      url: url.href,
      filename: `${baseName(post)}_video_${i + 1}.mp4`,
    });
  }
  return { ok: true };
}

async function openEditor(post, tab) {
  const data = encodeURIComponent(JSON.stringify(post));
  await chrome.tabs.create({
    url: chrome.runtime.getURL(`editor.html#${data}`),
    index: tab ? tab.index + 1 : undefined,
  });
  return { ok: true };
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const run = { download: downloadAll, merge: openEditor, video: downloadVideos }[message.type];
  if (!run) return;
  run(message.post, sender.tab).then(reply, (error) => {
    console.error(error);
    reply({ ok: false });
  });
  return true;
});

chrome.action.onClicked.addListener(async (tab) => {
  const post = await chrome.tabs.sendMessage(tab.id, { type: 'current-post' }).catch(() => null);
  if (post) return openEditor(post, tab);
  await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
  await chrome.action.setTitle({
    tabId: tab.id,
    title: 'No encontré un post con imágenes. Abre uno en x.com (o recarga la página).',
  });
});
