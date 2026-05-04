'use client';

import { useEffect, useState } from 'react';
import VideoCard from '../components/VideoCard';

export default function GalleryPage() {
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [playingVideo, setPlayingVideo] = useState(null);

  useEffect(() => {
    loadVideos();
  }, []);

  const loadVideos = async () => {
    try {
      const res = await fetch('/api/videos');
      const data = await res.json();
      setVideos(data.videos || []);
    } catch (e) {
      console.error('Failed to load videos:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (video) => {
    if (!confirm('Are you sure you want to delete this video?')) return;
    try {
      await fetch(`/api/videos?id=${video.id}`, { method: 'DELETE' });
      setVideos((prev) => prev.filter((v) => v.id !== video.id));
    } catch (e) {
      console.error('Failed to delete:', e);
    }
  };

  const handlePlay = (video) => {
    setPlayingVideo(video);
  };

  const filteredVideos = videos.filter((v) => {
    if (filter === 'all') return true;
    return v.status === filter;
  });

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Gallery</h1>
        <p className="page-subtitle">
          Browse all your generated videos ({videos.length} total)
        </p>
      </div>

      {/* Filters */}
      <div className="mode-selector" style={{ maxWidth: '500px', marginBottom: '24px' }}>
        {['all', 'succeeded', 'processing', 'failed'].map((f) => (
          <button
            key={f}
            className={`mode-option ${filter === f ? 'active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' && '📁 All'}
            {f === 'succeeded' && '✅ Completed'}
            {f === 'processing' && '⏳ Processing'}
            {f === 'failed' && '❌ Failed'}
          </button>
        ))}
      </div>

      {/* Video Grid */}
      {loading ? (
        <div className="empty-state">
          <div className="spinner" style={{ margin: '0 auto' }} />
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🎬</div>
          <div className="empty-state-title">
            {filter === 'all' ? 'No videos yet' : `No ${filter} videos`}
          </div>
          <div className="empty-state-text">
            {filter === 'all'
              ? 'Generate your first video to see it here!'
              : 'Try a different filter.'}
          </div>
        </div>
      ) : (
        <div className="video-grid">
          {filteredVideos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              onPlay={handlePlay}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Video Player Modal */}
      {playingVideo && (
        <div
          className="modal-overlay"
          onClick={() => setPlayingVideo(null)}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              src={playingVideo.localPath}
              controls
              autoPlay
              style={{
                width: '100%',
                maxHeight: '70vh',
                display: 'block',
                background: 'black',
              }}
            />
            <div style={{ padding: '16px' }}>
              <p
                style={{
                  fontSize: '14px',
                  color: 'var(--text-secondary)',
                  marginBottom: '12px',
                }}
              >
                {playingVideo.prompt}
              </p>
              <div style={{ display: 'flex', gap: '12px' }}>
                <a
                  href={playingVideo.localPath}
                  download
                  className="btn btn-primary btn-sm"
                >
                  ⬇ Download
                </a>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPlayingVideo(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
