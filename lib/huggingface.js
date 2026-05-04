/**
 * Hugging Face Inference API provider — TRULY FREE
 * Uses the HF Inference API with Wan2.1 models on Hugging Face
 * Free tier: 300 requests/hour with HF token
 */

const HF_API_BASE = 'https://api-inference.huggingface.co/models';

function getToken() {
  const token = process.env.HF_TOKEN;
  if (!token) throw new Error('HF_TOKEN not set in .env.local — get one free at huggingface.co/settings/tokens');
  return token;
}

/**
 * Generate video from text using Hugging Face Inference API
 * Uses Wan-AI/Wan2.1-T2V-1.3B (lighter model, works on free tier)
 */
export async function generateTextToVideo(prompt, params = {}) {
  const token = getToken();
  const model = params.hfModel || 'Wan-AI/Wan2.1-T2V-1.3B';

  const res = await fetch(`${HF_API_BASE}/${model}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs: prompt,
      parameters: {
        num_frames: params.num_frames || 16,
        num_inference_steps: params.num_inference_steps || 25,
        fps: params.fps || 8,
        guidance_scale: params.guidance_scale || 5.0,
      },
    }),
  });

  // HF may return 503 if model is loading
  if (res.status === 503) {
    const data = await res.json();
    const waitTime = data.estimated_time || 60;
    return {
      status: 'loading',
      estimatedTime: waitTime,
      message: `Model sedang dimuat (~${Math.round(waitTime)}s). Coba lagi sebentar.`,
    };
  }

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`HuggingFace API error (${res.status}): ${err}`);
  }

  // Response is the video binary
  const videoBuffer = Buffer.from(await res.arrayBuffer());

  return {
    status: 'succeeded',
    videoBuffer,
    contentType: res.headers.get('content-type') || 'video/mp4',
  };
}

/**
 * Generate video from image using Hugging Face
 * Uses Wan-AI/Wan2.1-I2V-14B-480P
 */
export async function generateImageToVideo(prompt, imageBase64, mimeType, params = {}) {
  const token = getToken();
  const model = params.hfModel || 'Wan-AI/Wan2.1-I2V-14B-480P';

  const res = await fetch(`${HF_API_BASE}/${model}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs: {
        prompt,
        image: imageBase64,
      },
      parameters: {
        num_frames: params.num_frames || 16,
        num_inference_steps: params.num_inference_steps || 25,
        fps: params.fps || 8,
        guidance_scale: params.guidance_scale || 5.0,
      },
    }),
  });

  if (res.status === 503) {
    const data = await res.json();
    const waitTime = data.estimated_time || 120;
    return {
      status: 'loading',
      estimatedTime: waitTime,
      message: `Model sedang dimuat (~${Math.round(waitTime)}s). Coba lagi sebentar.`,
    };
  }

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`HuggingFace API error (${res.status}): ${err}`);
  }

  const videoBuffer = Buffer.from(await res.arrayBuffer());

  return {
    status: 'succeeded',
    videoBuffer,
    contentType: res.headers.get('content-type') || 'video/mp4',
  };
}
