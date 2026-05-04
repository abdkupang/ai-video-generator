import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'videos.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const VIDEOS_DIR = path.join(process.cwd(), 'public', 'videos');

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(VIDEOS_DIR)) fs.mkdirSync(VIDEOS_DIR, { recursive: true });
}

function readJSON(filePath, defaultValue = []) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch (e) {
    console.error(`Error reading ${filePath}:`, e);
  }
  return defaultValue;
}

function writeJSON(filePath, data) {
  ensureDirectories();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

// Video operations
export function getVideos() {
  ensureDirectories();
  return readJSON(DB_FILE, []);
}

export function getVideoById(id) {
  const videos = getVideos();
  return videos.find((v) => v.id === id) || null;
}

export function addVideo(video) {
  const videos = getVideos();
  videos.unshift(video);
  writeJSON(DB_FILE, videos);
  return video;
}

export function updateVideo(id, updates) {
  const videos = getVideos();
  const index = videos.findIndex((v) => v.id === id);
  if (index === -1) return null;
  videos[index] = { ...videos[index], ...updates };
  writeJSON(DB_FILE, videos);
  return videos[index];
}

export function deleteVideo(id) {
  const videos = getVideos();
  const video = videos.find((v) => v.id === id);
  if (video && video.localPath) {
    const fullPath = path.join(process.cwd(), 'public', video.localPath);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  }
  const filtered = videos.filter((v) => v.id !== id);
  writeJSON(DB_FILE, filtered);
  return video;
}

// Settings operations
export function getSettings() {
  ensureDirectories();
  return readJSON(SETTINGS_FILE, {
    defaultModel: 'wan-t2v',
    defaultNegativePrompt: 'blurry, low quality, distorted, watermark',
    theme: 'dark',
  });
}

export function updateSettings(updates) {
  const settings = getSettings();
  const merged = { ...settings, ...updates };
  writeJSON(SETTINGS_FILE, merged);
  return merged;
}

// Stats
export function getStats() {
  const videos = getVideos();
  const totalVideos = videos.length;
  const completedVideos = videos.filter((v) => v.status === 'succeeded').length;
  const failedVideos = videos.filter((v) => v.status === 'failed').length;
  const totalDiskUsage = videos.reduce((acc, v) => acc + (v.fileSize || 0), 0);
  return { totalVideos, completedVideos, failedVideos, totalDiskUsage };
}
