# Deployment Guide

This guide will help you deploy the Inspecto app to production with working API routes.

## Prerequisites

Before deploying, make sure you have:

1. **Cohere API Key** - Get it from [Cohere Dashboard](https://dashboard.cohere.com/api-keys)
2. **Deepgram API Key** - Get it from [Deepgram](https://developers.deepgram.com/docs/create-additional-api-keys)
3. A GitHub repository with your code (recommended)

---

## ✅ Recommended: Deploy to Vercel (Easiest)

Vercel is built by the creators of Next.js and provides the best support for Next.js apps with API routes.

### Step 1: Prepare Your Repository

1. Make sure your code is pushed to GitHub:
   ```bash
   git add .
   git commit -m "Prepare for deployment"
   git push origin main
   ```

### Step 2: Deploy to Vercel

1. Go to [https://vercel.com](https://vercel.com)
2. Sign up or log in (you can use your GitHub account)
3. Click **"Add New Project"**
4. Import your GitHub repository
5. Vercel will auto-detect Next.js settings

### Step 3: Configure Environment Variables

Before deploying, add your API keys:

1. In the Vercel project setup, scroll to **"Environment Variables"**
2. Add the following variables:
   ```
   COHERE_API_KEY = your_actual_cohere_key
   DEEPGRAM_API_KEY = your_actual_deepgram_key
   ```
3. Click **"Deploy"**

### Step 4: Done! 🎉

Your app will be deployed with a URL like: `https://your-app-name.vercel.app`

Both API routes will work automatically:
- `/api/generate-pdf` ✅
- `/api/transcribe` ✅

---

## Alternative: Deploy to Netlify

### Step 1: Install Netlify CLI

```bash
npm install -g netlify-cli
```

### Step 2: Build Your App

```bash
npm run build
```

### Step 3: Deploy

```bash
netlify deploy --prod
```

### Step 4: Set Environment Variables

In the Netlify dashboard:
1. Go to **Site settings** → **Environment variables**
2. Add:
   - `COHERE_API_KEY`
   - `DEEPGRAM_API_KEY`
3. Redeploy the site

---

## Alternative: Deploy to Railway

Railway is great for apps with API routes.

### Step 1: Install Railway CLI

```bash
npm install -g @railway/cli
```

### Step 2: Login and Initialize

```bash
railway login
railway init
```

### Step 3: Add Environment Variables

```bash
railway variables set COHERE_API_KEY=your_key
railway variables set DEEPGRAM_API_KEY=your_key
```

### Step 4: Deploy

```bash
railway up
```

---

## Alternative: Deploy to Render

### Step 1: Go to Render

1. Visit [https://render.com](https://render.com)
2. Sign up or log in

### Step 2: Create New Web Service

1. Click **"New +"** → **"Web Service"**
2. Connect your GitHub repository
3. Use these settings:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`

### Step 3: Add Environment Variables

In the Environment section, add:
- `COHERE_API_KEY`
- `DEEPGRAM_API_KEY`

### Step 4: Deploy

Click **"Create Web Service"**

---

## Troubleshooting

### API Routes Return 404

**Problem**: API routes not working in production  
**Solution**: Make sure you're using a platform that supports Next.js API routes (Vercel, Netlify, Railway, Render)

### Environment Variables Not Working

**Problem**: Getting "API key not configured" errors  
**Solution**: 
1. Check that environment variables are set in your hosting platform
2. Make sure variable names match exactly: `COHERE_API_KEY` and `DEEPGRAM_API_KEY`
3. Redeploy after adding variables

### Puppeteer/PDF Generation Fails

**Problem**: PDF generation fails in production  
**Solution**: The current implementation uses `pdf-lib` which works everywhere. If you switch to Puppeteer, you'll need:

For Vercel:
```json
// vercel.json
{
  "functions": {
    "api/generate-pdf/route.ts": {
      "memory": 1024,
      "maxDuration": 10
    }
  }
}
```

### Build Fails

**Problem**: Build fails during deployment  
**Solution**:
1. Make sure `npm run build` works locally
2. Check that all dependencies are in `dependencies` (not `devDependencies`)
3. Check the build logs for specific errors

### Large Bundle Size

**Problem**: Deployment fails due to bundle size  
**Solution**: 
1. Remove unused dependencies
2. Use Next.js dynamic imports for large components
3. Consider using Vercel Pro for larger limits

---

## Environment Variables Reference

| Variable | Required | Where to Get It |
|----------|----------|-----------------|
| `COHERE_API_KEY` | ✅ Yes | [Cohere Dashboard](https://dashboard.cohere.com/api-keys) |
| `DEEPGRAM_API_KEY` | ✅ Yes | [Deepgram](https://developers.deepgram.com/docs/create-additional-api-keys) |

---

## Checking Your Deployment

After deployment, test these endpoints:

1. **Homepage**: `https://your-app.vercel.app/`
2. **Generate PDF API**: Should work when you upload a file and generate a document
3. **Transcribe API**: Should work when you record audio

---

## Need Help?

- Check the deployment logs in your hosting platform
- Make sure all environment variables are set
- Verify your API keys are valid
- Check that your build passes locally with `npm run build`

## Quick Deploy Commands

### Vercel (recommended)
```bash
npm install -g vercel
vercel
# Follow prompts and add environment variables
```

### Netlify
```bash
npm install -g netlify-cli
netlify deploy --prod
```

### Railway
```bash
npm install -g @railway/cli
railway login
railway init
railway up
```

