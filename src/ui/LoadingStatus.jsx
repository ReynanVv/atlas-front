const skeletonLines = {
  dashboard: [3, 2, 3],
  list: [2, 2, 2],
  conversation: [1, 1, 1],
}

export default function LoadingStatus({ children, className = '', variant }) {
  if (!variant) {
    return (
      <div className={`loading-status ${className}`} role="status">
        <span className="loading-spinner" aria-hidden="true" />
        <span>{children}</span>
      </div>
    )
  }

  return (
    <div className={`loading-skeleton loading-skeleton--${variant} ${className}`} role="status">
      <span className="loading-status-label">{children}</span>
      <div className="loading-skeleton-layout" aria-hidden="true">
        {skeletonLines[variant].map((lineCount, index) => (
          <div className="loading-skeleton-block" key={index}>
            {Array.from({ length: lineCount }, (_, line) => <span key={line} />)}
          </div>
        ))}
      </div>
    </div>
  )
}
