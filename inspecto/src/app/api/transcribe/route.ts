import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get('audio') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No audio provided' }, { status: 400 });
    }
    if (!process.env.DEEPGRAM_API_KEY) {
      return NextResponse.json({ error: 'Missing DEEPGRAM_API_KEY' }, { status: 500 });
    }

    const arrayBuf = await file.arrayBuffer();
    const buf = Buffer.from(arrayBuf);

    const dgRes = await fetch('https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${process.env.DEEPGRAM_API_KEY}`,
        'Content-Type': file.type || 'audio/webm',
      },
      body: buf,
    });

    if (!dgRes.ok) {
      const txt = await dgRes.text().catch(() => '');
      return NextResponse.json({ error: `Deepgram error: ${dgRes.status} ${txt}` }, { status: 502 });
    }

    const json = await dgRes.json();
    const text =
      json?.results?.channels?.[0]?.alternatives?.[0]?.transcript?.trim?.() || '';

    return NextResponse.json({ text });
  } catch (err) {
    console.error('Transcription failed:', err);
    return NextResponse.json({ error: 'Transcription failed' }, { status: 500 });
  }
}
