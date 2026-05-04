'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import GenerationProgress from '../components/GenerationProgress';

const MODELS = {
  // FREE - Hugging Face
  'hf-t2v': {
    name: 'Wan 2.1 via HuggingFace — Text to Video',
    type: 'text-to-video',
    provider: 'huggingface',
    cost: '🟢 FREE',
  },
  'hf-i2v': {
    name: 'Wan 2.1 via HuggingFace — Image to Video',
    type: 'image-to-video',
    provider: 'huggingface',
    cost: '🟢 FREE',
  },
  // PAID - Google Veo 2
  'veo-t2v': {
    name: 'Google Veo 2 — Text to Video',
    type: 'text-to-video',
    provider: 'gemini',
    cost: '🟡 PAID (GCP)',
  },
  'veo-i2v': {
    name: 'Google Veo 2 — Image to Video',
    type: 'image-to-video',
    provider: 'gemini',
    cost: '🟡 PAID (GCP)',
  },
  // PAID - Kling AI
  'kling-t2v': {
    name: 'Kling AI — Text to Video',
    type: 'text-to-video',
    provider: 'kling',
    cost: '🟡 PAID (API)',
  },
  'kling-i2v': {
    name: 'Kling AI — Image to Video',
    type: 'image-to-video',
    provider: 'kling',
    cost: '🟡 PAID (API)',
  },
  // PAID - Replicate
  'wan-t2v': {
    name: 'Wan 2.1 14B via Replicate — Text to Video',
    type: 'text-to-video',
    provider: 'replicate',
    cost: '🟡 $0.10 - $0.30',
  },
  'wan-i2v': {
    name: 'Wan 2.1 14B via Replicate — Image to Video',
    type: 'image-to-video',
    provider: 'replicate',
    cost: '🟡 $0.10 - $0.30',
  },
};

export default function GeneratePage() {
  const searchParams = useSearchParams();
  const initialMode = searchParams.get('mode') === 'image' ? 'image-to-video' : 'text-to-video';

  const [mode, setMode] = useState(initialMode);
  const [selectedModel, setSelectedModel] = useState(
    initialMode === 'image-to-video' ? 'hf-i2v' : 'hf-t2v'
  );
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('blurry, low quality, distorted, watermark');
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [predictionId, setPredictionId] = useState(null);
  const [completedVideo, setCompletedVideo] = useState(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const fileInputRef = useRef(null);

  // Shared params
  const [numFrames, setNumFrames] = useState(16);
  const [fps, setFps] = useState(8);
  const [aspectRatio, setAspectRatio] = useState('16:9');

  // Kling params
  const [duration, setDuration] = useState('5');
  const [klingMode, setKlingMode] = useState('std');

  // Replicate Wan params
  const [width, setWidth] = useState(848);
  const [height, setHeight] = useState(480);

  const filteredModels = Object.entries(MODELS).filter(([, m]) => m.type === mode);
  const currentModel = MODELS[selectedModel];
  const currentProvider = currentModel?.provider || 'huggingface';

  useEffect(() => {
    const available = Object.entries(MODELS).filter(([, m]) => m.type === mode);
    if (available.length > 0) {
      const freeModel = available.find(([, m]) => m.cost.includes('FREE'));
      setSelectedModel(freeModel ? freeModel[0] : available[0][0]);
    }
  }, [mode]);

  const handleImageUpload = useCallback((file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file');
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (e) => setImagePreview(e.target.result);
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      handleImageUpload(file);
    },
    [handleImageUpload]
  );

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt');
      return;
    }
    if (mode === 'image-to-video' && !imageFile) {
      setError('Please upload an image');
      return;
    }

    setError('');
    setGenerating(true);
    setPredictionId(null);
    setCompletedVideo(null);

    try {
      let imageBase64 = null;
      let imageMimeType = null;
      if (imageFile) {
        const buffer = await imageFile.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        imageBase64 = btoa(binary);
        imageMimeType = imageFile.type || 'image/png';
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          model: selectedModel,
          negative_prompt: negativePrompt,
          duration,
          aspect_ratio: aspectRatio,
          mode: klingMode,
          num_frames: numFrames,
          fps,
          width,
          height,
          imageBase64,
          imageMimeType,
        }),
      });

      const data = await res.json();

      if (res.status === 503) {
        // Model loading — show retry message
        setError(data.error || 'Model sedang dimuat, coba lagi dalam beberapa detik...');
        setGenerating(false);
        return;
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to start generation');
      }

      // HuggingFace returns immediately
      if (data.immediate && data.videoUrl) {
        setCompletedVideo(data.videoUrl);
        setGenerating(false);
        setToast({ type: 'success', message: 'Video generated! 🎉' });
        setTimeout(() => setToast(null), 4000);
        return;
      }

      // Async providers use polling
      setPredictionId(data.predictionId);
    } catch (err) {
      setError(err.message);
      setGenerating(false);
    }
  };

  const handleComplete = () => {
    setGenerating(false);
    setToast({ type: 'success', message: 'Video generated! 🎉' });
    setTimeout(() => setToast(null), 4000);
  };

  const handleError = (errorMsg) => {
    setGenerating(false);
    setError(errorMsg);
  };

  const handleReset = () => {
    setPrompt('');
    setImageFile(null);
    setImagePreview(null);
    setPredictionId(null);
    setCompletedVideo(null);
    setGenerating(false);
    setError('');
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Generate Video</h1>
        <p className="page-subtitle">Create AI-powered videos from text or images</p>
      </div>

      {/* Mode Selector */}
      <div className="mode-selector">
        <button
          className={`mode-option ${mode === 'text-to-video' ? 'active' : ''}`}
          onClick={() => setMode('text-to-video')}
        >
          ✍️ Text to Video
        </button>
        <button
          className={`mode-option ${mode === 'image-to-video' ? 'active' : ''}`}
          onClick={() => setMode('image-to-video')}
        >
          🖼️ Image to Video
        </button>
      </div>

      <div className="grid-2">
        {/* Left Column */}
        <div>
          {/* Model Selection */}
          <div className="card" style={{ marginBottom: '16px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">AI Model</label>
              <select
                className="form-select"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                disabled={generating}
              >
                {filteredModels.map(([key, model]) => (
                  <option key={key} value={key}>
                    {model.name} ({model.cost})
                  </option>
                ))}
              </select>
              <div className="form-hint" style={{ marginTop: '8px' }}>
                {currentModel?.cost.includes('FREE') ? (
                  <span style={{ color: 'var(--success)' }}>✅ Gratis — tidak ada biaya</span>
                ) : (
                  <span style={{ color: 'var(--warning)' }}>⚠️ Berbayar</span>
                )}
              </div>
            </div>
          </div>

          {/* Prompt */}
          <div className="card" style={{ marginBottom: '16px' }}>
            <div className="form-group">
              <label className="form-label">Prompt</label>
              <textarea
                className="form-textarea"
                placeholder="Describe the video you want to create..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={generating}
                rows={4}
              />
              <div className="form-hint">Be descriptive — include motion, camera, style.</div>
            </div>

            {currentProvider !== 'gemini' && currentProvider !== 'huggingface' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Negative Prompt</label>
                <input
                  className="form-input"
                  placeholder="What to avoid..."
                  value={negativePrompt}
                  onChange={(e) => setNegativePrompt(e.target.value)}
                  disabled={generating}
                />
              </div>
            )}
          </div>

          {/* Image Upload */}
          {mode === 'image-to-video' && (
            <div className="card" style={{ marginBottom: '16px' }}>
              <label className="form-label">Source Image</label>
              {imagePreview ? (
                <div className="upload-preview">
                  <img src={imagePreview} alt="Upload preview" />
                  <button
                    className="upload-preview-remove"
                    onClick={() => { setImageFile(null); setImagePreview(null); }}
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div
                  className="upload-area"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                >
                  <div className="upload-area-icon">📁</div>
                  <div className="upload-area-text">Click or drag an image here</div>
                  <div className="upload-area-hint">PNG, JPG, WEBP — Max 10MB</div>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => handleImageUpload(e.target.files[0])}
              />
            </div>
          )}

          {/* Parameters — HuggingFace */}
          {currentProvider === 'huggingface' && (
            <div className="card" style={{ marginBottom: '16px' }}>
              <div className="card-title" style={{ marginBottom: '16px' }}>Parameters</div>
              <div className="form-group">
                <label className="form-label">Frames ({numFrames})</label>
                <div className="param-chips">
                  {[8, 16, 24, 32].map((v) => (
                    <button key={v} className={`param-chip ${numFrames === v ? 'active' : ''}`} onClick={() => setNumFrames(v)} disabled={generating}>
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">FPS ({fps})</label>
                <div className="param-chips">
                  {[4, 8, 12, 16].map((v) => (
                    <button key={v} className={`param-chip ${fps === v ? 'active' : ''}`} onClick={() => setFps(v)} disabled={generating}>
                      {v}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Parameters — Gemini */}
          {currentProvider === 'gemini' && (
            <div className="card" style={{ marginBottom: '16px' }}>
              <div className="card-title" style={{ marginBottom: '16px' }}>Parameters</div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Aspect Ratio</label>
                <div className="param-chips">
                  {['16:9', '9:16'].map((v) => (
                    <button key={v} className={`param-chip ${aspectRatio === v ? 'active' : ''}`} onClick={() => setAspectRatio(v)} disabled={generating}>{v}</button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Parameters — Kling */}
          {currentProvider === 'kling' && (
            <div className="card" style={{ marginBottom: '16px' }}>
              <div className="card-title" style={{ marginBottom: '16px' }}>Parameters</div>
              <div className="form-group">
                <label className="form-label">Duration</label>
                <div className="param-chips">
                  {['5', '10'].map((v) => (
                    <button key={v} className={`param-chip ${duration === v ? 'active' : ''}`} onClick={() => setDuration(v)} disabled={generating}>{v}s</button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Aspect Ratio</label>
                <div className="param-chips">
                  {['16:9', '9:16', '1:1'].map((v) => (
                    <button key={v} className={`param-chip ${aspectRatio === v ? 'active' : ''}`} onClick={() => setAspectRatio(v)} disabled={generating}>{v}</button>
                  ))}
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Quality</label>
                <div className="param-chips">
                  {['std', 'pro'].map((v) => (
                    <button key={v} className={`param-chip ${klingMode === v ? 'active' : ''}`} onClick={() => setKlingMode(v)} disabled={generating}>
                      {v === 'std' ? '⚡ Standard' : '✨ Pro'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Parameters — Replicate */}
          {currentProvider === 'replicate' && selectedModel.startsWith('wan') && (
            <div className="card" style={{ marginBottom: '16px' }}>
              <div className="card-title" style={{ marginBottom: '16px' }}>Parameters</div>
              <div className="form-group">
                <label className="form-label">Frames ({numFrames})</label>
                <div className="param-chips">
                  {[17, 33, 49, 65, 81].map((v) => (
                    <button key={v} className={`param-chip ${numFrames === v ? 'active' : ''}`} onClick={() => setNumFrames(v)} disabled={generating}>{v}</button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">FPS ({fps})</label>
                <div className="param-chips">
                  {[8, 12, 16, 24].map((v) => (
                    <button key={v} className={`param-chip ${fps === v ? 'active' : ''}`} onClick={() => setFps(v)} disabled={generating}>{v}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column */}
        <div>
          {error && (
            <div className="card" style={{ marginBottom: '16px', borderColor: 'rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.05)' }}>
              <div style={{ color: 'var(--error)', fontSize: '14px' }}>❌ {error}</div>
            </div>
          )}

          <div className="card" style={{ marginBottom: '16px' }}>
            <button
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={handleGenerate}
              disabled={generating || !prompt.trim()}
            >
              {generating ? (
                <><span className="spinner" /> Generating...</>
              ) : (
                <>✨ Generate Video</>
              )}
            </button>
            {generating && (
              <button className="btn btn-secondary" style={{ width: '100%', marginTop: '8px' }} onClick={handleReset}>
                Cancel & Reset
              </button>
            )}
          </div>

          {/* Completed video (HuggingFace immediate) */}
          {completedVideo && (
            <div className="card" style={{ marginBottom: '16px' }}>
              <div className="card-title" style={{ marginBottom: '12px' }}>🎉 Video Selesai!</div>
              <video
                src={completedVideo}
                controls
                autoPlay
                loop
                muted
                style={{ width: '100%', borderRadius: '8px', marginBottom: '12px' }}
              />
              <a
                href={completedVideo}
                download
                className="btn btn-primary"
                style={{ width: '100%', textAlign: 'center', textDecoration: 'none' }}
              >
                ⬇️ Download Video
              </a>
            </div>
          )}

          {/* Polling progress (async providers) */}
          {predictionId && (
            <div className="card">
              <GenerationProgress
                predictionId={predictionId}
                onComplete={handleComplete}
                onError={handleError}
              />
            </div>
          )}

          {!predictionId && !generating && !completedVideo && (
            <div className="card">
              <div className="card-title" style={{ marginBottom: '12px' }}>💡 Tips</div>
              <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                <li>• <strong>HuggingFace (FREE)</strong> — perlu HF token gratis, model kecil tapi gratis</li>
                <li>• <strong>Google Veo 2</strong> — kualitas tinggi, perlu GCP billing</li>
                <li>• <strong>Kling AI</strong> — API berbayar (credit web tidak berlaku)</li>
                <li>• <strong>Wan 2.1 14B</strong> — model besar via Replicate, berbayar</li>
                <li>• Describe camera movement (pan, zoom, dolly)</li>
                <li>• Mention art style (cinematic, anime, photorealistic)</li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div className={`toast toast-${toast.type}`}>
          {toast.type === 'success' ? '✅' : '❌'} {toast.message}
        </div>
      )}
    </>
  );
}
