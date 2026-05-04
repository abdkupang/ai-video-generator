'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import VideoCard from './components/VideoCard';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalVideos: 0,
    completedVideos: 0,
    failedVideos: 0,
    totalDiskUsage: 0,
  });
  const [recentVideos, setRecentVideos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await fetch('/api/videos?stats=true&limit=6');
      const data = await res.json();
      if (data.stats) setStats(data.stats);
      if (data.videos) setRecentVideos(data.videos);
    } catch (e) {
      console.error('Failed to load dashboard data:', e);
    } finally {
      setLoading(false);
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const handleDelete = async (video) => {
    if (!confirm('Delete this video?')) return;
    await fetch(`/api/videos?id=${video.id}`, { method: 'DELETE' });
    loadData();
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome to your AI Video Generator studio</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">🎬</div>
          <div className="stat-value">{stats.totalVideos}</div>
          <div className="stat-label">Total Videos</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green">✅</div>
          <div className="stat-value">{stats.completedVideos}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange">❌</div>
          <div className="stat-value">{stats.failedVideos}</div>
          <div className="stat-label">Failed</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon cyan">💾</div>
          <div className="stat-value">{formatBytes(stats.totalDiskUsage)}</div>
          <div className="stat-label">Disk Usage</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <Link href="/generate?mode=text" className="quick-action-card">
          <div className="quick-action-icon gradient-purple">✍️</div>
          <div>
            <div className="quick-action-title">Text to Video</div>
            <div className="quick-action-desc">
              Generate a video from a text description
            </div>
          </div>
        </Link>
        <Link href="/generate?mode=image" className="quick-action-card">
          <div className="quick-action-icon gradient-cyan">🖼️</div>
          <div>
            <div className="quick-action-title">Image to Video</div>
            <div className="quick-action-desc">
              Animate an image into a dynamic video clip
            </div>
          </div>
        </Link>
      </div>

      {/* Recent Videos */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Generations</h2>
          {recentVideos.length > 0 && (
            <Link href="/gallery" className="btn btn-secondary btn-sm">
              View All →
            </Link>
          )}
        </div>

        {loading ? (
          <div className="empty-state">
            <div className="spinner" style={{ margin: '0 auto' }} />
          </div>
        ) : recentVideos.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🎥</div>
            <div className="empty-state-title">No videos yet</div>
            <div className="empty-state-text">
              Start by generating your first AI video!
            </div>
            <Link href="/generate" className="btn btn-primary">
              ✨ Generate Video
            </Link>
          </div>
        ) : (
          <div className="video-grid">
            {recentVideos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
