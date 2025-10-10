# Inspecto - AI-Powered Document Generator

A Next.js application that generates professional property inspection reports using AI. Upload a template, add your notes (text or voice), and generate a polished PDF document instantly.

## Features

- 📄 **Template Upload**: Support for .txt, .md, .html, .pdf, and .docx files
- 🎤 **Voice Notes**: Record audio notes that get transcribed and included in the document
- 🤖 **AI Content Generation**: Uses Cohere AI to transform rough notes into professional reports
- 📑 **PDF Export**: Generates beautiful, formatted PDF documents with markdown support
- 🎨 **Modern UI**: Clean, responsive interface built with Tailwind CSS and shadcn/ui

## Tech Stack

- **Framework**: Next.js 15.5.4 (App Router)
- **AI**: Cohere API (command-a-03-2025 model)
- **Speech-to-Text**: Deepgram API
- **PDF Generation**: pdf-lib
- **UI Components**: Radix UI + shadcn/ui
- **Styling**: Tailwind CSS

## Getting Started

### Prerequisites

You'll need API keys from:
- [Cohere](https://dashboard.cohere.com/api-keys) - For AI content generation
- [Deepgram](https://developers.deepgram.com/docs/create-additional-api-keys) - For voice transcription

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd inspecto
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file in the root directory:
```env
COHERE_API_KEY=your_cohere_api_key_here
DEEPGRAM_API_KEY=your_deepgram_api_key_here
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

### Setup Instructions

For detailed setup instructions, see [SETUP.md](./SETUP.md)

## Project Structure

```
inspecto/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── generate-pdf/    # PDF generation API route
│   │   │   └── transcribe/      # Audio transcription API route
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── document-generator.tsx   # Main component
│   │   └── ui/                      # UI components (shadcn)
│   ├── lib/
│   │   └── cohere.ts               # Cohere API integration
│   └── controller/                  # Additional controllers
├── public/                          # Static assets
├── DEPLOYMENT.md                    # Deployment guide
└── SETUP.md                        # API setup guide
```

## Usage

1. **Upload Template**: Click or drag-and-drop a document template file
2. **Add Description**: Type your inspection notes in the description field
3. **Voice Notes (Optional)**: Click "Start Recording" to add voice notes
4. **Generate PDF**: Click "Generate PDF" to create your document
5. **Download**: The PDF will automatically download and show in the preview

## API Routes

### POST `/api/generate-pdf`
Generates a PDF document from template and description.

**Request Body:**
```json
{
  "template": "string",
  "description": "string", 
  "fileName": "string"
}
```

**Response:** PDF file (binary)

### POST `/api/transcribe`
Transcribes audio to text using Deepgram.

**Request Body:** FormData with audio file

**Response:**
```json
{
  "text": "transcribed text"
}
```

## Deployment

### Quick Deploy to Vercel (Recommended)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone)

1. Click the button above or go to [vercel.com](https://vercel.com)
2. Import your GitHub repository
3. Add environment variables:
   - `COHERE_API_KEY`
   - `DEEPGRAM_API_KEY`
4. Deploy!

**For detailed deployment instructions to various platforms, see [DEPLOYMENT.md](./DEPLOYMENT.md)**

### Environment Variables Required in Production

```env
COHERE_API_KEY=your_cohere_api_key
DEEPGRAM_API_KEY=your_deepgram_api_key
```

## Development

### Build for production
```bash
npm run build
```

### Run production build locally
```bash
npm start
```

### Lint code
```bash
npm run lint
```

## Troubleshooting

### API Routes Not Working in Production
Make sure you're deploying to a platform that supports Next.js API routes with Node.js runtime (Vercel, Netlify, Railway, Render). See [DEPLOYMENT.md](./DEPLOYMENT.md) for details.

### Environment Variables Not Working
- Verify variable names match exactly: `COHERE_API_KEY` and `DEEPGRAM_API_KEY`
- Redeploy after adding/changing environment variables
- Check your hosting platform's environment variable settings

### Build Errors
Run `npm run build` locally to check for issues before deploying.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

[Add your license here]

## Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Cohere API Documentation](https://docs.cohere.com/)
- [Deepgram Documentation](https://developers.deepgram.com/)
- [shadcn/ui Documentation](https://ui.shadcn.com/)
