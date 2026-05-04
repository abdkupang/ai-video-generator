import { NextResponse } from 'next/server';
import { getVideos, updateVideo } from '@/lib/database';
import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';

async function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const dir = path.dirname(destPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const file = fs.createWriteStream(destPath);
    const client = url.startsWith('https') ? https : http;

    client
      .get(url, (response) => {
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          file.close();
          try { fs.unlinkSync(destPath); } catch (e) {}
          return downloadFile(response.headers.location, destPath).then(resolve).catch(reject);
        }
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          const stat = fs.statSync(destPath);
          resolve(stat.size);
        });
      })
      .on('error', (err) => {
        fs.unlink(destPath, () => {});
        reject(err);
      });
  });
}

export async function GET(request, { params }) {
  try {
    const { id } = params;

    // Find the video record to determine provider
    const videos = getVideos();
    const videoRecord = videos.find((v) => v.predictionId === id);

    if (!videoRecord) {
      return NextResponse.json({ error: 'Prediction not found' }, { status: 404 });
    }

    const provider = videoRecord.provider || 'replicate';
    let statusResult;

    // ===== GEMINI =====
    if (provider === 'gemini') {
      const gemini = await import('@/lib/gemini');
      statusResult = await gemini.getOperationStatus(id);
    }

    // ===== KLING =====
    else if (provider === 'kling') {
      const kling = await import('@/lib/kling');
      const taskType = videoRecord.type === 'image-to-video' ? 'image2video' : 'text2video';
      statusResult = await kling.getTaskStatus(id, taskType);
    }

    // ===== REPLICATE =====
    else {
      const replicate = await import('@/lib/replicate');
      const prediction = await replicate.getPrediction(id);

      if (prediction.status === 'succeeded') {
        let videoUrl = null;
        if (typeof prediction.output === 'string') {
          videoUrl = prediction.output;
        } else if (Array.isArray(prediction.output)) {
          videoUrl = prediction.output[0];
        } else if (prediction.output?.url) {
          videoUrl = prediction.output.url;
        }

        statusResult = {
          done: true,
          status: 'succeeded',
          videoUrl,
          logs: prediction.logs,
        };
      } else if (prediction.status === 'failed' || prediction.status === 'canceled') {
        statusResult = {
          done: true,
          status: 'failed',
          error: prediction.error || 'Generation failed',
          logs: prediction.logs,
        };
      } else {
        statusResult = {
          done: false,
          status: prediction.status || 'processing',
          logs: prediction.logs,
        };
      }
    }

    // If done + succeeded, download video locally
    if (statusResult.done && statusResult.status === 'succeeded' && statusResult.videoUrl && !videoRecord.localPath) {
      const fileName = `${videoRecord.id}.mp4`;
      const localDir = path.join(process.cwd(), 'public', 'videos');
      const localPath = path.join(localDir, fileName);

      try {
        const fileSize = await downloadFile(statusResult.videoUrl, localPath);
        updateVideo(videoRecord.id, {
          status: 'succeeded',
          localPath: `/videos/${fileName}`,
          remoteUrl: statusResult.videoUrl,
          fileSize,
          completedAt: new Date().toISOString(),
        });
      } catch (dlError) {
        console.error('Download error:', dlError);
        updateVideo(videoRecord.id, {
          status: 'succeeded',
          remoteUrl: statusResult.videoUrl,
          completedAt: new Date().toISOString(),
        });
      }
    } else if (statusResult.done && statusResult.status === 'failed') {
      updateVideo(videoRecord.id, {
        status: 'failed',
        error: statusResult.error,
      });
    } else if (!statusResult.done && videoRecord.status !== statusResult.status) {
      updateVideo(videoRecord.id, { status: statusResult.status });
    }

    // Refresh
    const updatedVideos = getVideos();
    const updated = updatedVideos.find((v) => v.predictionId === id);

    return NextResponse.json({
      status: statusResult.status,
      logs: statusResult.logs || '',
      error: statusResult.error || null,
      videoUrl: updated?.localPath || null,
      remoteUrl: updated?.remoteUrl || statusResult.videoUrl || null,
      provider,
    });
  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to check status' },
      { status: 500 }
    );
  }
}
