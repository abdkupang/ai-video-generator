/**
 * Google Gemini / Veo video generation provider
 * Uses REST API directly for Node 18 compatibility
 */

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

function getApiKey() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not set in .env.local');
  return apiKey;
}

/**
 * Generate video from text prompt using Google Veo 2
 */
export async function generateTextToVideo(prompt, params = {}) {
  const apiKey = getApiKey();
  const model = params.model || 'veo-2.0-generate-001';

  const body = {
    instances: [
      {
        prompt,
      },
    ],
  };

  // Add generation config if params specified
  const generationConfig = {};
  if (params.aspectRatio) generationConfig.aspectRatio = params.aspectRatio;
  if (params.personGeneration) generationConfig.personGeneration = params.personGeneration;
  if (Object.keys(generationConfig).length > 0) {
    body.parameters = generationConfig;
  }

  const url = `${GEMINI_API_BASE}/models/${model}:predictLongRunning?key=${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  if (data.error) {
    throw new Error(JSON.stringify(data.error));
  }

  return {
    operationName: data.name,
    done: data.done || false,
  };
}

/**
 * Generate video from image + prompt using Google Veo 2
 */
export async function generateImageToVideo(prompt, imageBase64, mimeType, params = {}) {
  const apiKey = getApiKey();
  const model = params.model || 'veo-2.0-generate-001';

  const body = {
    instances: [
      {
        prompt,
        image: {
          bytesBase64Encoded: imageBase64,
          mimeType: mimeType || 'image/png',
        },
      },
    ],
  };

  const generationConfig = {};
  if (params.aspectRatio) generationConfig.aspectRatio = params.aspectRatio;
  if (Object.keys(generationConfig).length > 0) {
    body.parameters = generationConfig;
  }

  const url = `${GEMINI_API_BASE}/models/${model}:predictLongRunning?key=${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  if (data.error) {
    throw new Error(JSON.stringify(data.error));
  }

  return {
    operationName: data.name,
    done: data.done || false,
  };
}

/**
 * Poll Gemini operation status
 */
export async function getOperationStatus(operationName) {
  const apiKey = getApiKey();
  const url = `${GEMINI_API_BASE}/${operationName}?key=${apiKey}`;

  const res = await fetch(url);
  const data = await res.json();

  if (data.error) {
    return {
      done: true,
      status: 'failed',
      error: data.error.message || 'Gemini API error',
    };
  }

  if (data.done) {
    let videoUri = null;
    try {
      const samples = data.response?.generateVideoResponse?.generatedSamples;
      if (samples && samples.length > 0) {
        videoUri = samples[0].video?.uri;
      }
    } catch (e) {
      console.error('Error extracting video URI:', e);
    }

    if (videoUri) {
      const downloadUrl = videoUri.includes('?')
        ? `${videoUri}&key=${apiKey}`
        : `${videoUri}?key=${apiKey}`;
      return {
        done: true,
        status: 'succeeded',
        videoUrl: downloadUrl,
      };
    }

    return {
      done: true,
      status: 'failed',
      error: 'No video generated',
    };
  }

  return {
    done: false,
    status: 'processing',
    metadata: data.metadata,
  };
}
