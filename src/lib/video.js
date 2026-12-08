const DIRECT_VIDEO_RE = /\.(mp4|webm|mov|m4v|ogv|ogg)(\?|#|$)/i
const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{11}$/
const VIMEO_ID_RE = /^\d{6,12}$/
const DRIVE_ID_RE = /^[a-zA-Z0-9_-]{15,80}$/

export function normalizeVideoUrl(raw) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return ''
  if (/^(blob:|data:video\/)/i.test(trimmed)) return trimmed
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return /^https?:\/\//i.test(trimmed) ? trimmed : ''
  }
  return `https://${trimmed}`
}

function parseUrl(raw) {
  const normalized = normalizeVideoUrl(raw)
  if (!normalized || /^(blob:|data:)/i.test(normalized)) return null
  try {
    return new URL(normalized)
  } catch {
    return null
  }
}

function extractYouTubeId(url) {
  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  const parts = url.pathname.split('/').filter(Boolean)
  let candidate = ''
  if (host === 'youtu.be') {
    candidate = parts[0] || ''
  } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (parts[0] === 'watch') candidate = url.searchParams.get('v') || ''
    else if (['shorts', 'embed', 'live', 'v'].includes(parts[0])) candidate = parts[1] || ''
  }
  return YOUTUBE_ID_RE.test(candidate) ? candidate : ''
}

function extractVimeoId(url) {
  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  const parts = url.pathname.split('/').filter(Boolean)
  let candidate = ''
  if (host === 'vimeo.com') candidate = parts[0] === 'video' ? parts[1] || '' : parts[0] || ''
  else if (host === 'player.vimeo.com' && parts[0] === 'video') candidate = parts[1] || ''
  return VIMEO_ID_RE.test(candidate) ? candidate : ''
}

function extractDriveId(url) {
  const host = url.hostname.toLowerCase()
  if (host !== 'drive.google.com') return ''
  const parts = url.pathname.split('/').filter(Boolean)
  const dIndex = parts.indexOf('d')
  const candidate = dIndex >= 0 ? parts[dIndex + 1] || '' : url.searchParams.get('id') || ''
  return DRIVE_ID_RE.test(candidate) ? candidate : ''
}

export function resolveVideoMedia(raw, { autoPlay = false, loop = false } = {}) {
  const normalized = normalizeVideoUrl(raw)
  if (!normalized) return null
  if (/^(blob:|data:video\/)/i.test(normalized)) {
    return { kind: 'video', src: normalized, originalUrl: '' }
  }
  const url = parseUrl(normalized)
  if (!url) return null

  const youtubeId = extractYouTubeId(url)
  if (youtubeId) {
    const params = new URLSearchParams({ rel: '0', playsinline: '1' })
    if (autoPlay) {
      params.set('autoplay', '1')
      params.set('mute', '1')
    }
    if (loop) {
      params.set('loop', '1')
      params.set('playlist', youtubeId)
    }
    return {
      kind: 'iframe',
      provider: 'youtube',
      providerLabel: 'YouTube',
      embedUrl: `https://www.youtube.com/embed/${youtubeId}?${params.toString()}`,
      originalUrl: url.href,
    }
  }

  const vimeoId = extractVimeoId(url)
  if (vimeoId) {
    const params = new URLSearchParams()
    if (autoPlay) {
      params.set('autoplay', '1')
      params.set('muted', '1')
    }
    if (loop) params.set('loop', '1')
    const query = params.toString() ? `?${params.toString()}` : ''
    return {
      kind: 'iframe',
      provider: 'vimeo',
      providerLabel: 'Vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoId}${query}`,
      originalUrl: url.href,
    }
  }

  const driveId = extractDriveId(url)
  if (driveId) {
    return {
      kind: 'iframe',
      provider: 'drive',
      providerLabel: 'Google Drive',
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      originalUrl: url.href,
    }
  }

  if (DIRECT_VIDEO_RE.test(url.pathname + url.search)) {
    return { kind: 'video', src: url.href, originalUrl: url.href }
  }

  return { kind: 'video-or-link', src: url.href, originalUrl: url.href }
}
