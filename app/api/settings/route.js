import { NextResponse } from 'next/server';
import { getSettings, updateSettings } from '@/lib/database';

export async function GET() {
  try {
    const settings = getSettings();

    const hfToken = process.env.HF_TOKEN;
    const geminiKey = process.env.GEMINI_API_KEY;
    const klingAccess = process.env.KLING_ACCESS_KEY;
    const klingSecret = process.env.KLING_SECRET_KEY;
    const replicateToken = process.env.REPLICATE_API_TOKEN;

    const mask = (key) => {
      if (!key) return '';
      return `${key.slice(0, 5)}${'•'.repeat(15)}${key.slice(-4)}`;
    };

    return NextResponse.json({
      settings,
      apiStatus: {
        huggingface: !!hfToken,
        hfPreview: mask(hfToken),
        gemini: !!geminiKey,
        geminiPreview: mask(geminiKey),
        kling: !!(klingAccess && klingSecret),
        klingPreview: klingAccess ? mask(klingAccess) : '',
        replicate: !!replicateToken,
        replicatePreview: mask(replicateToken),
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const updated = updateSettings(body);
    return NextResponse.json({ settings: updated });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
