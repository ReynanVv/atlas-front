import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeVideoUrl, resolveVideoMedia } from '../src/lib/video.js'

test('normalizeVideoUrl prepends https and blocks unsafe schemes', () => {
  assert.equal(normalizeVideoUrl('youtu.be/dQw4w9WgXcQ'), 'https://youtu.be/dQw4w9WgXcQ')
  assert.equal(normalizeVideoUrl('  https://vimeo.com/123456789  '), 'https://vimeo.com/123456789')
  assert.equal(normalizeVideoUrl('javascript:alert(1)'), '')
  assert.equal(normalizeVideoUrl('blob:http://localhost:5173/abc'), 'blob:http://localhost:5173/abc')
})

test('resolveVideoMedia converts YouTube watch, short and youtu.be URLs to embed iframes', () => {
  const watch = resolveVideoMedia('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=12s')
  assert.equal(watch.kind, 'iframe')
  assert.equal(watch.provider, 'youtube')
  assert.match(watch.embedUrl, /www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/)

  const shorts = resolveVideoMedia('https://youtube.com/shorts/dQw4w9WgXcQ?feature=share', { autoPlay: true, loop: true })
  assert.equal(shorts.kind, 'iframe')
  assert.match(shorts.embedUrl, /embed\/dQw4w9WgXcQ.*autoplay=1.*mute=1.*loop=1.*playlist=dQw4w9WgXcQ/)

  const shortLink = resolveVideoMedia('youtu.be/dQw4w9WgXcQ')
  assert.equal(shortLink.kind, 'iframe')
  assert.match(shortLink.embedUrl, /embed\/dQw4w9WgXcQ/)
})

test('resolveVideoMedia handles Vimeo, Google Drive, direct MP4 and blob URLs', () => {
  const vimeo = resolveVideoMedia('https://vimeo.com/123456789')
  assert.equal(vimeo.kind, 'iframe')
  assert.equal(vimeo.embedUrl, 'https://player.vimeo.com/video/123456789')

  const drive = resolveVideoMedia('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view?usp=sharing')
  assert.equal(drive.kind, 'iframe')
  assert.equal(drive.embedUrl, 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/preview')

  const mp4 = resolveVideoMedia('https://cdn.example.com/demo/supino.mp4')
  assert.equal(mp4.kind, 'external')

  const blob = resolveVideoMedia('blob:http://localhost:5173/1234')
  assert.equal(blob.kind, 'video')
})
