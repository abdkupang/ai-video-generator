export const VIDEO_MODELS = {
  // ===== HUGGING FACE (FREE — truly free) =====
  'hf-t2v': {
    id: 'Wan-AI/Wan2.1-T2V-1.3B',
    name: 'Wan 2.1 via HuggingFace — Text to Video',
    description: 'Wan 2.1 gratis via Hugging Face Inference API',
    type: 'text-to-video',
    provider: 'huggingface',
    cost: 'FREE',
    defaultParams: {
      num_frames: 16,
      fps: 8,
      num_inference_steps: 25,
    },
    paramOptions: {
      num_frames: [8, 16, 24, 32],
      fps: [4, 8, 12, 16],
    },
  },
  'hf-i2v': {
    id: 'Wan-AI/Wan2.1-I2V-14B-480P',
    name: 'Wan 2.1 via HuggingFace — Image to Video',
    description: 'Wan 2.1 I2V gratis via Hugging Face',
    type: 'image-to-video',
    provider: 'huggingface',
    cost: 'FREE',
    defaultParams: {
      num_frames: 16,
      fps: 8,
    },
    paramOptions: {
      num_frames: [8, 16, 24, 32],
      fps: [4, 8, 12, 16],
    },
  },

  // ===== GOOGLE VEO 2 (PAID — requires GCP billing) =====
  'veo-t2v': {
    id: 'veo-2.0-generate-001',
    name: 'Google Veo 2 — Text to Video',
    description: 'Google Veo 2 (perlu GCP billing)',
    type: 'text-to-video',
    provider: 'gemini',
    cost: 'PAID (GCP)',
    defaultParams: { aspectRatio: '16:9' },
    paramOptions: { aspectRatio: ['16:9', '9:16'] },
  },
  'veo-i2v': {
    id: 'veo-2.0-generate-001',
    name: 'Google Veo 2 — Image to Video',
    description: 'Google Veo 2 I2V (perlu GCP billing)',
    type: 'image-to-video',
    provider: 'gemini',
    cost: 'PAID (GCP)',
    defaultParams: { aspectRatio: '16:9' },
    paramOptions: { aspectRatio: ['16:9', '9:16'] },
  },

  // ===== KLING AI (PAID — API requires credit purchase) =====
  'kling-t2v': {
    id: 'kling-v1-6',
    name: 'Kling AI — Text to Video',
    description: 'Kling AI (API berbayar)',
    type: 'text-to-video',
    provider: 'kling',
    cost: 'PAID (API)',
    defaultParams: { duration: '5', aspect_ratio: '16:9', mode: 'std' },
    paramOptions: { duration: ['5', '10'], aspect_ratio: ['16:9', '9:16', '1:1'], mode: ['std', 'pro'] },
  },
  'kling-i2v': {
    id: 'kling-v1-6',
    name: 'Kling AI — Image to Video',
    description: 'Kling AI I2V (API berbayar)',
    type: 'image-to-video',
    provider: 'kling',
    cost: 'PAID (API)',
    defaultParams: { duration: '5', aspect_ratio: '16:9', mode: 'std' },
    paramOptions: { duration: ['5', '10'], aspect_ratio: ['16:9', '9:16', '1:1'], mode: ['std', 'pro'] },
  },

  // ===== REPLICATE (PAID) =====
  'wan-t2v': {
    id: 'wan-ai/wan2.1-t2v-14b',
    name: 'Wan 2.1 14B via Replicate — Text to Video',
    description: 'Model lebih besar, berbayar via Replicate',
    type: 'text-to-video',
    provider: 'replicate',
    cost: 'PAID ($0.10-$0.30)',
    defaultParams: { negative_prompt: 'blurry, low quality, distorted, watermark', num_frames: 81, fps: 16, width: 848, height: 480 },
    paramOptions: { width: [480, 624, 720, 848], height: [320, 480, 624, 720], fps: [8, 12, 16, 24], num_frames: [17, 33, 49, 65, 81] },
  },
  'wan-i2v': {
    id: 'wan-ai/wan2.1-i2v-14b-480p',
    name: 'Wan 2.1 14B via Replicate — Image to Video',
    description: 'I2V model besar, berbayar via Replicate',
    type: 'image-to-video',
    provider: 'replicate',
    cost: 'PAID ($0.10-$0.30)',
    defaultParams: { negative_prompt: 'blurry, low quality, distorted, watermark', num_frames: 81, fps: 16, max_area: '832x480' },
    paramOptions: { max_area: ['512x512', '640x480', '832x480', '480x832'], fps: [8, 12, 16, 24], num_frames: [17, 33, 49, 65, 81] },
  },
};

export const getModelsByType = (type) =>
  Object.entries(VIDEO_MODELS)
    .filter(([, m]) => m.type === type)
    .reduce((acc, [k, m]) => ({ ...acc, [k]: m }), {});

export const getModelById = (key) => VIDEO_MODELS[key] || null;

export const getFreeModels = () =>
  Object.entries(VIDEO_MODELS)
    .filter(([, m]) => m.cost === 'FREE')
    .reduce((acc, [k, m]) => ({ ...acc, [k]: m }), {});
