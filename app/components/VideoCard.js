'use client';

export default function VideoCard({ video, onPlay, onDelete }) {
  const formattedDate = new Date(video.createdAt).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const statusClass = `badge-${video.status}`;

  return (
    <div className="video-card" id={`video-${video.id}`}>
      <div className="video-card-preview">
        {video.status === 'succeeded' && video.localPath ? (
          <>
            <video
              src={video.localPath}
              muted
              loop
              onMouseEnter={(e) => e.target.play()}
              onMouseLeave={(e) => {
                e.target.pause();
                e.target.currentTime = 0;
              }}
            />
            <div className="video-card-overlay">
              <button
                className="video-card-play"
                onClick={() => onPlay && onPlay(video)}
              >
                ▶
              </button>
            </div>
          </>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              fontSize: '32px',
              opacity: 0.3,
            }}
          >
            {video.status === 'failed' ? '❌' : '⏳'}
          </div>
        )}
      </div>

      <div className="video-card-body">
        <p className="video-card-prompt">{video.prompt || 'No prompt'}</p>
        <div className="video-card-meta">
          <span className={`video-card-badge ${statusClass}`}>
            {video.status}
          </span>
          <span>{video.modelName || video.model}</span>
          <span>{formattedDate}</span>
        </div>

        <div className="video-card-actions">
          {video.status === 'succeeded' && video.localPath && (
            <a
              href={video.localPath}
              download
              className="btn btn-secondary btn-sm"
              onClick={(e) => e.stopPropagation()}
            >
              ⬇ Download
            </a>
          )}
          <button
            className="btn btn-danger btn-sm"
            onClick={(e) => {
              e.stopPropagation();
              if (onDelete) onDelete(video);
            }}
          >
            🗑 Delete
          </button>
        </div>
      </div>
    </div>
  );
}
