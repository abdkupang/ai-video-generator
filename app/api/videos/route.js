import { NextResponse } from 'next/server';
import { getVideos, deleteVideo, getStats } from '@/lib/database';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeStats = searchParams.get('stats') === 'true';
    const limit = parseInt(searchParams.get('limit') || '0');

    let videos = getVideos();
    if (limit > 0) {
      videos = videos.slice(0, limit);
    }

    const response = { videos };
    if (includeStats) {
      response.stats = getStats();
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error('Videos GET error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'ID is required' },
        { status: 400 }
      );
    }

    const deleted = deleteVideo(id);
    if (!deleted) {
      return NextResponse.json(
        { error: 'Video not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Videos DELETE error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
