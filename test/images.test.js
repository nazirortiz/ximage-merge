import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseName, extension, filePath, originalUrls } from '../images.js';

test('asks for the original file first', () => {
  assert.equal(originalUrls('https://pbs.twimg.com/media/AbC-1_?format=png&name=small')[0],
    'https://pbs.twimg.com/media/AbC-1_?format=png&name=orig');
  assert.equal(originalUrls('https://pbs.twimg.com/media/AbC?format=webp&name=small')[0],
    'https://pbs.twimg.com/media/AbC?format=jpg&name=orig');
});

test('rejects other hosts and paths', () => {
  assert.throws(() => originalUrls('https://example.com/media/a.jpg'));
  assert.throws(() => originalUrls('https://pbs.twimg.com/profile_images/a.jpg'));
});

test('builds safe file names', () => {
  assert.equal(baseName({ user: '../me', id: '12' }), 'me_12');
  assert.equal(baseName({}), 'x_post');
  assert.equal(extension('image/png; charset=x'), 'png');
});

test('uses a folder only for more than two files', () => {
  const post = { user: 'me', id: '12' };
  assert.equal(filePath(post, '1.jpg', 1), 'me_12_1.jpg');
  assert.equal(filePath(post, '2.jpg', 2), 'me_12_2.jpg');
  assert.equal(filePath(post, '3.jpg', 3), 'me_12/me_12_3.jpg');
  assert.equal(filePath({ user: '../..', id: '/' }, 'video_1.mp4', 3), 'x_post/x_post_video_1.mp4');
});
