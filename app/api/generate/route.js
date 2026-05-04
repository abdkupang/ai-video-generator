import { NextResponse } from 'next/server';
import { getModelById } from '@/lib/models';
import { addVideo, updateVideo } from '@/lib/database';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

async function getProvider(providerName) {
  switch (providerName) {
    case 'huggingface':
      return await import('@/lib/huggingface');
    case 'gemini':
      return await import('@/lib/gemini');
    case 'kling':
      return await import('@/lib/kling');
    case 'replicate':
      return await import('@/lib/replicate');
    default:
      throw new Error(`Unknown provider: ${providerName}`);
  }
}

export async function POST(request) {
  try {
    const body = await request.json();

    const {
      prompt,
      model: modelKey,
      negative_prompt: negativePrompt = '',
      duration = '5',
      aspect_ratio: aspectRatio = '16:9',
      mode: klingMode = 'std',
      num_frames: numFrames = 81,
      fps = 16,
      width = 848,
      height = 480,
      imageBase64 = null,
      imageMimeType = null,
    } = body;

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const model = getModelById(modelKey);
    if (!model) {
      return NextResponse.json({ error: 'Invalid model' }, { status: 400 });
    }

    const provider = await getProvider(model.provider);
    const videoId = uuidv4();

    // ===== HUGGING FACE (returns video directly — no polling) =====
    if (model.provider === 'huggingface') {
      let result;
      if (model.type === 'image-to-video' && imageBase64) {
        result = await provider.generateImageToVideo(prompt, imageBase64, imageMimeType, {
          hfModel: model.id,
          num_frames: parseInt(numFrames) || 16,
          fps: parseInt(fps) || 8,
        });
      } else {
        result = await provider.generateTextToVideo(prompt, {
          hfModel: model.id,
          num_frames: parseInt(numFrames) || 16,
          fps: parseInt(fps) || 8,
        });
      }

      // Model is still loading — tell user to retry
      if (result.status === 'loading') {
        return NextResponse.json({
          error: result.message,
          retryAfter: result.estimatedTime,
        }, { status: 503 });
      }

      // Save video file locally
      const fileName = `${videoId}.mp4`;
      const localDir = path.join(process.cwd(), 'public', 'videos');
      if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });
      const localPath = path.join(localDir, fileName);
      fs.writeFileSync(localPath, result.videoBuffer);

      const videoRecord = {
        id: videoId,
        predictionId: `hf-${videoId}`,
        prompt,
        model: modelKey,
        modelName: model.name,
        type: model.type,
        provider: 'huggingface',
        status: 'succeeded',
        params: { numFrames, fps },
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        localPath: `/videos/${fileName}`,
        fileSize: result.videoBuffer.length,
      };

      addVideo(videoRecord);

      return NextResponse.json({
        predictionId: videoRecord.predictionId,
        videoId: videoRecord.id,
        status: 'succeeded',
        provider: 'huggingface',
        videoUrl: `/videos/${fileName}`,
        immediate: true,
      });
    }

    // ===== ASYNC PROVIDERS (Gemini, Kling, Replicate) =====
    let predictionId;

    if (model.provider === 'gemini') {
      let result;
      if (model.type === 'image-to-video' && imageBase64) {
        result = await provider.generateImageToVideo(prompt, imageBase64, imageMimeType, { aspectRatio });
      } else {
        result = await provider.generateTextToVideo(prompt, { aspectRatio });
      }
      predictionId = result.operationName;
    } else if (model.provider === 'kling') {
      let result;
      if (model.type === 'image-to-video' && imageBase64) {
        const dataUri = `data:${imageMimeType || 'image/png'};base64,${imageBase64}`;
        result = await provider.generateImageToVideo(prompt, dataUri, imageMimeType, { duration, aspect_ratio: aspectRatio, mode: klingMode });
      } else {
        result = await provider.generateTextToVideo(prompt, { duration, aspect_ratio: aspectRatio, mode: klingMode, negative_prompt: negativePrompt });
      }
      predictionId = result.taskId;
    } else if (model.provider === 'replicate') {
      let input = { prompt };
      if (modelKey === 'wan-t2v') {
        input = { prompt, negative_prompt: negativePrompt, num_frames: parseInt(numFrames), fps: parseInt(fps), width: parseInt(width), height: parseInt(height), guidance_scale: 5, num_inference_steps: 30 };
      } else if (modelKey === 'wan-i2v') {
        if (!imageBase64) return NextResponse.json({ error: 'Image is required' }, { status: 400 });
        input = { prompt, image: `data:${imageMimeType || 'image/png'};base64,${imageBase64}`, negative_prompt: negativePrompt, num_frames: parseInt(numFrames), fps: parseInt(fps), max_area: `${width}x${height}`, guidance_scale: 5, num_inference_steps: 30 };
      }
      const prediction = await provider.createPrediction(model.id, input);
      predictionId = prediction.id;
    }

    const videoRecord = {
      id: videoId,
      predictionId,
      prompt,
      model: modelKey,
      modelName: model.name,
      type: model.type,
      provider: model.provider,
      status: 'processing',
      params: { duration, aspectRatio, mode: klingMode, numFrames, fps, width, height },
      createdAt: new Date().toISOString(),
      localPath: null,
      fileSize: 0,
    };

    addVideo(videoRecord);

    return NextResponse.json({
      predictionId,
      videoId: videoRecord.id,
      status: 'processing',
      provider: model.provider,
    });
  } catch (error) {
    console.error('Generate error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate video' },
      { status: 500 }
    );
  }
}
