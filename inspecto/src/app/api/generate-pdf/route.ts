import { NextResponse } from 'next/server';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { generateDocumentContent, type DocumentGenerationRequest } from '@/lib/cohere';

export const runtime = 'nodejs'; 


export async function POST(req: Request) {
  try {
    const body = (await req.json()) as DocumentGenerationRequest;

    const { success, content, error } = await generateDocumentContent(body);
        if (!success || !content?.trim()) {
        throw new Error(error || 'No content generated');
        }
        const aiText = content.trim(); 


    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    const margin = 56;
    const fontSize = 12;
    const lineHeight = fontSize * 1.4;

    let page = pdfDoc.addPage();
    let { width, height } = page.getSize();
    let x = margin;
    let y = height - margin;

    //title
    const title = body.fileName || 'Generated Document';
    const titleFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const boldFont = titleFont;
    const titleSize = 18;
    y = drawWrappedText({
      page,
      text: title,
      x,
      y,
      maxWidth: width - margin * 2,
      font: titleFont,
      size: titleSize,
      lineHeight: titleSize * 1.2,
      color: rgb(0, 0, 0),
    }).y - lineHeight;


    //body
    ({ page, x, y } = renderMarkdownToPdf({
    pdfDoc,
    page,
    text: aiText,
    x,
    y,
    margin,
    baseFont: font,
    titleFont: titleFont,
    }));


    const pdfBytes = await pdfDoc.save(); 

    const arrayBuffer = new ArrayBuffer(pdfBytes.byteLength);
    new Uint8Array(arrayBuffer).set(pdfBytes);

    return new NextResponse(arrayBuffer, {
    status: 200,
    headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${(body.fileName || 'document').replace(/"/g, '')}.pdf"`,
        'Cache-Control': 'no-store',
        'Content-Length': String(pdfBytes.byteLength),
    },
    });



  } catch (err) {
    console.error('PDF generation failed:', err);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  }
}


function drawWrappedText({
  page,
  text,
  x,
  y,
  maxWidth,
  font,
  size,
  lineHeight,
  color,
}: {
  page: any;
  text: string;
  x: number;
  y: number;
  maxWidth: number;
  font: any;
  size: number;
  lineHeight: number;
  color: any;
}) {
  const words = text.split(/\s+/);
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    const w = font.widthOfTextAtSize(test, size);
    if (w <= maxWidth) {
      line = test;
    } else {
      page.drawText(line, { x, y, size, font, color });
      y -= lineHeight;
      line = word;
    }
  }
  if (line) {
    page.drawText(line, { x, y, size, font, color });
    y -= lineHeight;
  }
  return { page, x, y };
}


function drawWrappedMultiline({
  pdfDoc,
  page,
  text,
  x,
  y,
  margin,
  font,
  size,
  lineHeight,
  color,
}: {
  pdfDoc: PDFDocument;
  page: any;
  text: string;
  x: number;
  y: number;
  margin: number;
  font: any;
  size: number;
  lineHeight: number;
  color: any;
}) {
  const maxWidth = page.getSize().width - margin * 2;
  const minY = margin;

  const paragraphs = String(text).split(/\r?\n/);

  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let line = '';

    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      const w = font.widthOfTextAtSize(test, size);
      if (w <= maxWidth) {
        line = test;
      } else {
        if (y - lineHeight < minY) {
          page = pdfDoc.addPage();
          const { width, height } = page.getSize();
          x = margin;
          y = height - margin;
        }
        page.drawText(line, { x, y, size, font, color });
        y -= lineHeight;
        line = word;
      }
    }

    if (line) {
      if (y - lineHeight < minY) {
        page = pdfDoc.addPage();
        const { width, height } = page.getSize();
        x = margin;
        y = height - margin;
      }
      page.drawText(line, { x, y, size, font, color });
      y -= lineHeight;
    }

    y -= lineHeight * 0.5;
  }
    return { page, x, y };

}

function renderMarkdownToPdf({
  pdfDoc,
  page,
  text,
  x,
  y,
  margin,
  baseFont,
  titleFont, 
}: {
  pdfDoc: PDFDocument;
  page: any;
  text: string;
  x: number;
  y: number;
  margin: number;
  baseFont: any;
  titleFont: any;
}) {
  const boldFont = titleFont;
  const minY = margin;

  const ensureRoom = (need = 20) => {
    if (y - need < minY) {
      page = pdfDoc.addPage();
      const { height } = page.getSize();
      x = margin;
      y = height - margin;
    }
  };

  const lines = text.split(/\r?\n/);

  const drawInline = (raw: string, size: number) => {
    const maxWidth = page.getSize().width - margin * 2;
    const lineHeight = size * 1.3;

    const tokens: Array<{ text: string; bold: boolean }> = [];
    let idx = 0;
    const re = /\*\*(.+?)\*\*/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(raw))) {
      if (m.index > idx) tokens.push({ text: raw.slice(idx, m.index), bold: false });
      tokens.push({ text: m[1], bold: true });
      idx = m.index + m[0].length;
    }
    if (idx < raw.length) tokens.push({ text: raw.slice(idx), bold: false });

    if (tokens.length === 0) tokens.push({ text: raw, bold: false });

    let cursorX = x;

    const drawWord = (word: string, useBold: boolean) => {
      const font = useBold ? boldFont : baseFont;
      const w = font.widthOfTextAtSize(word, size);
      if (cursorX + w > x + maxWidth && word.trim() !== '') {
        y -= lineHeight;
        ensureRoom(lineHeight);
        cursorX = x;
      }
      page.drawText(word, { x: cursorX, y, size, font, color: rgb(0, 0, 0) });
      return w;
    };

    for (const token of tokens) {
      const parts = token.text.split(/(\s+)/);
      for (const part of parts) {
        if (!part) continue;
        const advanced = drawWord(part, token.bold);
        cursorX += advanced;
      }
    }
    y -= lineHeight;
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line) {
      y -= 8; 
      continue;
    }

    let m: RegExpMatchArray | null;
    if ((m = line.match(/^#\s+(.*)$/))) {
      const size = 18;
      ensureRoom(size * 1.3);
      drawInline(m[1], size);
      y -= 8;
      continue;
    }
    if ((m = line.match(/^##\s+(.*)$/))) {
      const size = 16;
      ensureRoom(size * 1.3);
      drawInline(m[1], size);
      y -= 6;
      continue;
    }
    if ((m = line.match(/^###\s+(.*)$/))) {
      const size = 14;
      ensureRoom(size * 1.3);
      drawInline(m[1], size);
      y -= 4;
      continue;
    }

    if ((m = line.match(/^[-*]\s+(.*)$/))) {
      const size = 12;
      ensureRoom(size * 1.3);
      const savedX = x;
      x = margin + 12;
      drawInline(`• ${m[1]}`, size);
      x = savedX;
      continue;
    }

    ensureRoom(16);
    drawInline(line, 12);
  }

  return { page, x, y };
}


