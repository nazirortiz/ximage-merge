import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseName, extension, originalUrls } from '../images.js';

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
