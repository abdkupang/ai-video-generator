'use client';

import { useEffect, useState } from 'react';

export default function GenerationProgress({ predictionId, onComplete, onError }) {
  const [status, setStatus] = useState('starting');
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState('');
  const [videoUrl, setVideoUrl] = useState(null);

  useEffect(() => {
    if (!predictionId) return;

    let cancelled = false;
    let intervalId;

    const poll = async () => {
      try {
        const res = await fetch(`/api/status/${predictionId}`);
        const data = await res.json();

        if (cancelled) return;

        setStatus(data.status);
        setLogs(data.logs || '');

        if (data.status === 'processing') {
          setProgress((prev) => Math.min(prev + 5, 90));
        }

        if (data.status === 'succeeded') {
          setProgress(100);
          setVideoUrl(data.videoUrl);
          clearInterval(intervalId);
          if (onComplete) onComplete(data);
        } else if (data.status === 'failed' || data.status === 'canceled') {
          clearInterval(intervalId);
          if (onError) onError(data.error || 'Generation failed');
        }
      } catch (err) {
        console.error('Polling error:', err);
      }
    };

    // Poll every 3 seconds
    intervalId = setInterval(poll, 3000);
    poll(); // immediate first call

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [predictionId, onComplete, onError]);

  const statusMessages = {
    starting: '🚀 Starting generation...',
    processing: '🎨 AI is generating your video...',
    succeeded: '✅ Video generated successfully!',
    failed: '❌ Generation failed',
    canceled: '⛔ Generation canceled',
  };

  return (
    <div className="progress-container">
      <div style={{ marginBottom: '12px', fontSize: '14px', color: 'var(--text-secondary)' }}>
        {statusMessages[status] || `Status: ${status}`}
      </div>

      <div className="progress-bar-track">
        <div
          className="progress-bar-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="progress-text">
        <span>{status === 'processing' ? 'Processing...' : status}</span>
        <span>{progress}%</span>
      </div>

      {logs && (
        <pre
          style={{
            marginTop: '12px',
            padding: '12px',
            background: 'rgba(0,0,0,0.3)',
            borderRadius: 'var(--radius-sm)',
            fontSize: '11px',
            color: 'var(--text-muted)',
            maxHeight: '120px',
            overflow: 'auto',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
          }}
        >
          {logs}
        </pre>
      )}

      {videoUrl && (
        <div className="generation-result">
          <video src={videoUrl} controls autoPlay style={{ width: '100%' }} />
          <div className="generation-result-actions">
            <a href={videoUrl} download className="btn btn-primary">
              ⬇ Download Video
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
