import jwt from 'jsonwebtoken';

const KLING_API_BASE = 'https://api-singapore.klingai.com';

/**
 * Generate JWT token for Kling AI authentication
 */
function generateKlingToken() {
  const accessKey = process.env.KLING_ACCESS_KEY;
  const secretKey = process.env.KLING_SECRET_KEY;
  if (!accessKey || !secretKey) {
    throw new Error('KLING_ACCESS_KEY and KLING_SECRET_KEY must be set in .env.local');
  }

  const now = Math.floor(Date.now() / 1000);
  const payload = {
    iss: accessKey,
    exp: now + 1800, // 30 minutes
    nbf: now - 5,
  };

  return jwt.sign(payload, secretKey, {
    algorithm: 'HS256',
    header: {
      alg: 'HS256',
      typ: 'JWT',
    },
  });
}

/**
 * Make API request to Kling AI
 */
async function klingFetch(endpoint, options = {}) {
  const token = generateKlingToken();
  const url = `${KLING_API_BASE}${endpoint}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await res.json();

  if (data.code !== 0 && data.code !== undefined) {
    throw new Error(data.message || `Kling API error: ${data.code}`);
  }

  return data;
}

/**
 * Generate video from text prompt using Kling AI
 */
export async function generateTextToVideo(prompt, params = {}) {
  const body = {
    model_name: params.model_name || 'kling-v1-6',
    prompt,
    negative_prompt: params.negative_prompt || '',
    duration: params.duration || '5',
    aspect_ratio: params.aspect_ratio || '16:9',
    mode: params.mode || 'std',
    cfg_scale: params.cfg_scale || 0.5,
  };

  const data = await klingFetch('/v1/videos/text2video', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  return {
    taskId: data.data?.task_id,
    status: data.data?.task_status || 'submitted',
  };
}

/**
 * Generate video from image + prompt using Kling AI
 */
export async function generateImageToVideo(prompt, imageBase64, mimeType, params = {}) {
  // Kling expects image URL or base64 with data URI prefix
  const imageData = imageBase64.startsWith('data:')
    ? imageBase64
    : `data:${mimeType || 'image/png'};base64,${imageBase64}`;

  const body = {
    model_name: params.model_name || 'kling-v1-6',
    prompt,
    negative_prompt: params.negative_prompt || '',
    image: imageData,
    duration: params.duration || '5',
    aspect_ratio: params.aspect_ratio || '16:9',
    mode: params.mode || 'std',
    cfg_scale: params.cfg_scale || 0.5,
  };

  const data = await klingFetch('/v1/videos/image2video', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  return {
    taskId: data.data?.task_id,
    status: data.data?.task_status || 'submitted',
  };
}

/**
 * Get task status from Kling AI
 */
export async function getTaskStatus(taskId, taskType = 'text2video') {
  const endpoint = `/v1/videos/${taskType}/${taskId}`;
  const data = await klingFetch(endpoint, { method: 'GET' });

  const taskData = data.data;
  const status = taskData?.task_status;

  if (status === 'succeed') {
    // Extract video URL from works
    let videoUrl = null;
    if (taskData.task_result?.videos?.length > 0) {
      videoUrl = taskData.task_result.videos[0].url;
    }

    return {
      done: true,
      status: 'succeeded',
      videoUrl,
    };
  }

  if (status === 'failed') {
    return {
      done: true,
      status: 'failed',
      error: taskData.task_status_msg || 'Kling generation failed',
    };
  }

  return {
    done: false,
    status: 'processing',
    taskStatus: status,
  };
}
