import { CohereClientV2 } from 'cohere-ai';

// Initialize Cohere client
const cohere = new CohereClientV2({
  token: process.env.NEXT_PUBLIC_COHERE_API_KEY || '',
});

export interface DocumentGenerationRequest {
  template: string;
  description: string;
  fileName: string;
}

export interface DocumentGenerationResponse {
  content: string;
  success: boolean;
  error?: string;
}

/**
 * Generate document content using Cohere API
 */
export async function generateDocumentContent(
  request: DocumentGenerationRequest
): Promise<DocumentGenerationResponse> {
  try {
    // Check if API key is available
    if (!process.env.NEXT_PUBLIC_COHERE_API_KEY) {
      throw new Error('Cohere API key is not configured');
    }

    const today = new Date().toLocaleDateString('en-CA'); // e.g., 2025-10-08
    const cleanTitle = (request.fileName || 'Property Inspection Report').replace(/\.(docx|txt|md|html|pdf)$/i, '');

    const prompt = `You are a professional property inspection report writer. Turn brief, messy notes and (optionally) a long template into a concise, polished report that mirrors the template's section order and tone without copying sentences.

    Strict requirements (very important):
    - Convert fragments into **complete, grammatical sentences**.
    - **Do not invent facts**. Use only information present in the notes or template.
    - If key metadata (address, inspector) isn’t present, write **"Not specified"** rather than making it up.
    - Fix typos and clarify shorthand (e.g., "sould" → "should").
    - Avoid placeholders like "[Insert ...]".
    - Use a neutral, professional tone.
    - Use **today’s date** for the report date: ${today}.
    - Prefer the template’s section labels/order when the template is provided, but **omit any sections that have no signal** in the notes/template (do NOT write “No data”).

    Output format: strict Markdown only (no code fences). Use these categories **when present in the notes/template**; otherwise omit them. Within each category, write **full sentences** (not fragments). You may use short bullets, but each bullet must be a full sentence.

    # ${cleanTitle}
    **Inspection Date:** ${today}
    **Property Address:** <extract if present; otherwise "Not specified">
    **Inspector:** <extract if present; otherwise "Not specified">

    ## Roof
    - Overview (1–2 sentences).
    - Observations (full-sentence bullets).
    - Issues (include only if supported by notes).
    - Recommendations (include only if the notes explicitly imply an action or timeframe; otherwise omit).

    ## Attic
    (overview, observations, issues, recommendations—same rules as Roof)

    ## Crawlspace
    (overview, observations, issues, recommendations)

    ## Basement
    (overview, observations, issues, recommendations)

    ## Bedrooms
    (overview, observations, issues, recommendations)

    ## Bathrooms
    (overview, observations, issues, recommendations)

    ## Garage
    (overview, observations, issues, recommendations)

    ## Kitchen
    (overview, observations, issues, recommendations)

    ## Exterior
    (overview, observations, issues, recommendations)

    ## Foundation
    (overview, observations, issues, recommendations)

    ## Electrical
    (overview, observations, issues, recommendations)

    ## Plumbing
    (overview, observations, issues, recommendations)

    ## HVAC
    (overview, observations, issues, recommendations)

    Context to guide style/structure (do **not** copy sentences verbatim):
    Template File: ${request.fileName}
    Template Content:
    ${request.template || ''}

    User Notes:
    ${request.description || ''}

    Return ONLY the Markdown content described above (no explanations or placeholders).`;




    // Call Cohere API using the chat method
    const response = await cohere.chat({
      model: 'command-a-03-2025',
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      maxTokens: 2000,
      temperature: 0.7
    });

    const content = response.message?.content;
    let generatedContent = '';
    
    if (Array.isArray(content)) {
      generatedContent = content
        .map(item => {
          // Handle different content types
          if ('text' in item) {
            return item.text || '';
          }
          return '';
        })
        .join('');
    } else if (typeof content === 'string') {
      generatedContent = content;
    }

    if (!generatedContent.trim()) {
      throw new Error('No content was generated');
    }

    return {
      content: generatedContent,
      success: true,
    };
  } catch (error) {
    console.error('Error generating document with Cohere:', error);
    return {
      content: '',
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Extract text content from uploaded file
 */
export async function extractFileContent(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (event) => {
      const content = event.target?.result as string;
      resolve(content);
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    // Handle different file types
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    
    switch (fileExtension) {
      case 'txt':
      case 'md':
      case 'html':
        reader.readAsText(file);
        break;
      case 'pdf':
        // For PDF files, we'll need additional processing
        // For now, return a placeholder
        resolve('');
        break;
      case 'docx':
        // For DOCX files, we'll need additional processing
        // For now, return a placeholder
        resolve('');
        break;
      default:
        reader.readAsText(file);
        break;
    }
  });
}

/**
 * Validate file type and size
 */
export function validateFile(file: File): { valid: boolean; error?: string } {
  const allowedTypes = ['.txt', '.md', '.html', '.pdf', '.docx'];
  const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
  
  if (!allowedTypes.includes(fileExtension)) {
    return {
      valid: false,
      error: 'Invalid file type. Please upload a .txt, .md, .html, .pdf, or .docx file.',
    };
  }
  
  // Check file size (10MB limit)
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) {
    return {
      valid: false,
      error: 'File size too large. Please upload a file smaller than 10MB.',
    };
  }
  
  return { valid: true };
}
