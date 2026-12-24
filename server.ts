import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '6mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    handwritingAvailable: Boolean(getGeminiClient()),
  });
});

app.post('/api/recognize-handwriting', async (req, res) => {
  try {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Handwriting recognition service is not configured on this server. You can type or edit the equation directly below.',
      });
      return;
    }

    const { imageBase64, mimeType } = req.body as {
      imageBase64?: string;
      mimeType?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Missing canvas image data.' });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    if (cleanBase64.length > 5_000_000) {
      res.status(413).json({ error: 'Image is too large. Please clear and redraw.' });
      return;
    }

    const safeMime =
      mimeType === 'image/jpeg' || mimeType === 'image/webp' ? mimeType : 'image/png';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are an OCR math transcription engine. Read the handwritten math expression or equation from the image and return JSON matching the requested schema. Convert visual math symbols into plain standard keyboard math notation (e.g., use ^ for powers, sqrt(...) for square roots, * for multiplication, / for division, pi for π). If the image is blank or unreadable, set expression to empty string and confidence to low.',
      input: [
        {
          type: 'image',
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: 'Transcribe the handwritten mathematical expression or equation shown in this image.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            expression: {
              type: 'string',
              description: 'Plain mathematical notation, e.g., "2x + 5 = 15" or "sqrt(144) + 8".',
            },
            confidence: {
              type: 'string',
              description: 'high, medium, or low',
            },
            notes: {
              type: 'string',
              description: 'Short note if anything was ambiguous, otherwise empty string.',
            },
          },
          required: ['expression', 'confidence', 'notes'],
        },
      },
      store: false,
    });

    const raw = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(raw) as {
      expression?: string;
      confidence?: string;
      notes?: string;
    };

    res.json({
      expression: typeof parsed.expression === 'string' ? parsed.expression.trim() : '',
      confidence: typeof parsed.confidence === 'string' ? parsed.confidence : 'medium',
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
    });
  } catch (err) {
    console.error('Handwriting recognition error:', err);
    res.status(502).json({
      error: 'Unable to recognize handwriting right now. Please check your connection or type the expression manually.',
    });
  }
});

const isProd = process.env.NODE_ENV === 'production';

async function start() {
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Math Master server running on http://0.0.0.0:${PORT}`);
  });
}

void start();
