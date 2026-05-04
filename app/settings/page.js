'use client';

import { useEffect, useState } from 'react';

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    defaultModel: 'hf-t2v',
    defaultNegativePrompt: 'blurry, low quality, distorted, watermark',
  });
  const [apiStatus, setApiStatus] = useState({});
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => { loadSettings(); }, []);

  const loadSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      const data = await res.json();
      setSettings(data.settings || {});
      setApiStatus(data.apiStatus || {});
    } catch (e) {
      console.error('Failed to load settings:', e);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      showToast(res.ok ? 'success' : 'error', res.ok ? 'Settings saved!' : 'Failed');
    } catch (e) {
      showToast('error', 'Failed to save');
    }
  };

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  };

  if (loading) return <div className="empty-state"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure your AI Video Generator</p>
      </div>

      {/* API Providers */}
      <div className="settings-section">
        <h2 className="settings-section-title">🔗 API Providers</h2>
        <div className="stats-grid" style={{ marginBottom: 0 }}>
          <div className="stat-card">
            <div className="stat-icon purple">🤗</div>
            <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>HuggingFace</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Wan 2.1 model</div>
            <div style={{ fontSize: '13px' }}>
              {apiStatus.huggingface ? <span style={{ color: 'var(--success)' }}>✅ Connected</span> : <span style={{ color: 'var(--error)' }}>❌ Not configured</span>}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>🟢 FREE — truly free</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon cyan">🔮</div>
            <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>Google Veo 2</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>Gemini API</div>
            <div style={{ fontSize: '13px' }}>
              {apiStatus.gemini ? <span style={{ color: 'var(--success)' }}>✅ Connected</span> : <span style={{ color: 'var(--error)' }}>❌ Not configured</span>}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>🟡 PAID — requires GCP billing</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon orange">🎬</div>
            <div style={{ fontSize: '16px', fontWeight: 700, marginBottom: '4px' }}>Kling AI</div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>klingai.com</div>
            <div style={{ fontSize: '13px' }}>
              {apiStatus.kling ? <span style={{ color: 'var(--success)' }}>✅ Connected</span> : <span style={{ color: 'var(--error)' }}>❌ Not configured</span>}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>🟡 PAID — API requires credit</div>
          </div>
        </div>
      </div>

      {/* API Keys */}
      <div className="settings-section">
        <h2 className="settings-section-title">🔑 API Keys</h2>
        <div className="card">
          <div className="form-group">
            <label className="form-label">🤗 HuggingFace Token (FREE)</label>
            <input className="form-input" type="password" value={apiStatus.hfPreview || ''} readOnly placeholder="Set HF_TOKEN in .env.local" />
            <div className="form-hint">
              Dapatkan gratis di{' '}
              <a href="https://huggingface.co/settings/tokens" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>
                huggingface.co/settings/tokens
              </a>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Google Gemini API Key (PAID - GCP billing)</label>
            <input className="form-input" type="password" value={apiStatus.geminiPreview || ''} readOnly placeholder="Set GEMINI_API_KEY in .env.local" />
            <div className="form-hint">Requires GCP billing enabled</div>
          </div>
          <div className="form-group">
            <label className="form-label">Kling AI Keys (PAID API)</label>
            <input className="form-input" type="password" value={apiStatus.klingPreview || ''} readOnly placeholder="Set KLING_ACCESS_KEY & KLING_SECRET_KEY in .env.local" />
            <div className="form-hint">
              <span style={{ color: 'var(--warning)' }}>⚠️ Credit gratis hanya berlaku di website, bukan API</span>
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Replicate API Token (PAID)</label>
            <input className="form-input" type="password" value={apiStatus.replicatePreview || ''} readOnly placeholder="Set REPLICATE_API_TOKEN in .env.local" />
          </div>
        </div>
      </div>

      {/* Preferences */}
      <div className="settings-section">
        <h2 className="settings-section-title">⚙️ Default Preferences</h2>
        <div className="card">
          <div className="form-group">
            <label className="form-label">Default Model</label>
            <select className="form-select" value={settings.defaultModel} onChange={(e) => setSettings({ ...settings, defaultModel: e.target.value })}>
              <optgroup label="🟢 FREE">
                <option value="hf-t2v">Wan 2.1 via HuggingFace — Text to Video</option>
                <option value="hf-i2v">Wan 2.1 via HuggingFace — Image to Video</option>
              </optgroup>
              <optgroup label="🟡 PAID">
                <option value="veo-t2v">Google Veo 2 — Text to Video</option>
                <option value="kling-i2v">Kling AI — Image to Video</option>
                <option value="wan-t2v">Wan 2.1 14B — Text to Video</option>
              </optgroup>
            </select>
          </div>
          <button className="btn btn-primary" onClick={saveSettings}>💾 Save Settings</button>
        </div>
      </div>

      {/* Setup Guide */}
      <div className="settings-section">
        <h2 className="settings-section-title">📖 Cara Setup (GRATIS)</h2>
        <div className="card">
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.8' }}>
            <strong style={{ color: 'var(--success)' }}>🤗 HuggingFace — GRATIS, tanpa kartu kredit</strong>
            <ol style={{ marginTop: '6px', paddingLeft: '20px' }}>
              <li>Buka <a href="https://huggingface.co/join" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>huggingface.co/join</a> — buat akun gratis</li>
              <li>Pergi ke <a href="https://huggingface.co/settings/tokens" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>huggingface.co/settings/tokens</a></li>
              <li>Klik &quot;Create new token&quot; → pilih &quot;Read&quot; access</li>
              <li>Copy token (dimulai dengan <code>hf_</code>), paste di <code>.env.local</code> sebagai <code>HF_TOKEN</code></li>
              <li>Restart server → langsung bisa generate video gratis!</li>
            </ol>
          </div>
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
