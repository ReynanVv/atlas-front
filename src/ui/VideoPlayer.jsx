import React, { useEffect, useState } from 'react'
import { ExternalLink, Video } from 'lucide-react'
import { resolveVideoMedia } from '../lib/video.js'

export default function VideoPlayer({
  src,
  title = 'Vídeo do exercício',
  videoRef,
  loop = false,
  autoPlay = false,
  showExternalLink = false,
  className = '',
}) {
  const [failed, setFailed] = useState(false)
  const media = resolveVideoMedia(src, { autoPlay, loop })

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!media) {
    return (
      <div className={`video-fallback ${className}`.trim()}>
        <Video size={26} />
        <strong>Link de vídeo inválido</strong>
        <span>Verifique o endereço informado para este exercício.</span>
      </div>
    )
  }

  if (media.kind === 'external') return <div className="video-fallback"><Video size={26}/><span>Vídeo externo</span><a className="primary-btn compact" href={media.originalUrl} target="_blank" rel="noopener noreferrer">Abrir vídeo <ExternalLink size={14}/></a></div>

  if (media.kind === 'iframe') {
    return (
      <div className={`video-embed-wrap ${className}`.trim()}>
        <div className="video-embed-frame">
          <iframe
            key={media.embedUrl}
            src={media.embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
        {showExternalLink && media.originalUrl && (
          <a
            href={media.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="video-external-link"
          >
            Abrir no {media.providerLabel || 'navegador'} <ExternalLink size={14} />
          </a>
        )}
      </div>
    )
  }

  if (failed) {
    return (
      <div className={`video-fallback ${className}`.trim()}>
        <Video size={26} />
        <strong>Não foi possível reproduzir aqui</strong>
        <span>Esse formato ou site bloqueia reprodução incorporada.</span>
        {media.originalUrl && (
          <a
            href={media.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="primary-btn compact"
          >
            Abrir vídeo <ExternalLink size={15} />
          </a>
        )}
      </div>
    )
  }

  return (
    <video
      ref={videoRef}
      key={media.src}
      src={media.src}
      className={className || undefined}
      controls
      playsInline
      autoPlay={autoPlay}
      loop={loop}
      preload="metadata"
      onError={() => setFailed(true)}
    />
  )
}

