// Client for Google's Gemini image-generation model ("Nano Banana" /
// gemini-2.5-flash-image). Given several reference images (an embroidery
// pattern, a fabric swatch, a neckline photo, etc.) plus a text prompt, the
// model composes ONE new photorealistic image that merges all of them onto
// a single mannequin — this is what powers the "AI Generated Look" preview
// in the Custom Blouse / Custom Kurti flows.
//
// FALLBACK: If Gemini is unavailable (quota exhausted, no billing linked,
// network error, etc.) this now automatically falls back to Hugging Face's
// Inference Providers (see ./huggingface.ts) instead of throwing. Note the
// fallback is TEXT-ONLY — it can't see the actual reference images, so it
// builds a text description from each ReferenceImage's `label` instead.
// Quality/faithfulness will be noticeably lower than Gemini's real
// multi-image merge; treat it as "better than the static catalogue photo,"
// not parity.
//
// SECURITY NOTE: this app has no backend, so both API keys are read from
// Vite env vars and shipped in the client bundle. Fine for a local
// demo/prototype; before shipping to real users, move both calls behind a
// small server/edge function that holds the keys server-side.
//
// RATE LIMITS: gemini-2.5-flash-image's free tier is very restrictive for
// image generation specifically — some free-tier projects get 0 free
// requests for this model and need a linked Google Cloud billing account
// before any call succeeds. If you're hitting persistent 429s, the fix is
// enabling billing on the project behind your API key, not code changes.

import { generateImage as generateHuggingFaceImage } from './huggingface';

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY as string | undefined;
const GEMINI_MODEL = 'gemini-2.5-flash-image';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const MAX_RETRIES = 2;
const BASE_DELAY_MS = 1200;

export interface ReferenceImage {
  /** URI of the image: a bundled-asset URI (from resolveCatalogUri) or a data: URL. */
  url: string;
  /** Short human label describing what this reference shows, given to the model as context. */
  label: string;
}

interface InlineImagePart {
  inlineData: { mimeType: string; data: string };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function urlToInlineImage(url: string): Promise<InlineImagePart> {
  // Already-generated images (the "anchor" front view) come back as data: URLs.
  const dataMatch = url.match(/^data:(.+?);base64,(.+)$/);
  if (dataMatch) return { inlineData: { mimeType: dataMatch[1], data: dataMatch[2] } };
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Could not load reference image (${res.status}): ${url}`);
  }
  const blob = await res.blob();
  const mimeType = blob.type || 'image/png';
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read reference image'));
    reader.readAsDataURL(blob);
  });
  return { inlineData: { mimeType, data } };
}

/** Thrown specifically for 429 responses so callers/UI can distinguish "try again shortly" from other failures. */
export class GeminiRateLimitError extends Error {
  /** true when the 429 says the free-tier quota itself is exhausted (retrying is pointless). */
  readonly isQuotaExhausted: boolean;
  constructor(detail: string) {
    super(
      detail ||
        'Gemini image generation is rate-limited right now. This usually means the free tier quota for image generation has been used up — try again in a minute, or enable billing on the Google Cloud project behind your API key for higher limits.',
    );
    this.name = 'GeminiRateLimitError';
    this.isQuotaExhausted = /quota|RESOURCE_EXHAUSTED|limit:\s*0/i.test(detail);
  }
}

async function callGemini(annotatedPrompt: string, imageParts: InlineImagePart[]): Promise<Response> {
  return fetch(GEMINI_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': GEMINI_API_KEY as string,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: annotatedPrompt }, ...imageParts],
        },
      ],
      generationConfig: {
        responseModalities: ['IMAGE'],
      },
    }),
  });
}

/**
 * Falls back to Hugging Face when Gemini can't produce an image. Builds a
 * text prompt from the original prompt plus each reference's label (since
 * HF's text-to-image model can't see the actual reference images), then
 * converts the returned blob: URL into a data: URL so the return type is
 * identical regardless of which provider actually generated the image.
 */
async function fallbackToHuggingFace(references: ReferenceImage[], prompt: string): Promise<string> {
  const combinedPrompt = [
    prompt.trim(),
    references.length
      ? `Incorporate these described elements: ${references.map((r) => r.label).join('; ')}.`
      : '',
    'Photorealistic, studio lighting, single mannequin, high detail.',
  ]
    .filter(Boolean)
    .join(' ');

  // huggingface.ts already returns a data: URL, which is what callers expect.
  const { imageUrl } = await generateHuggingFaceImage(combinedPrompt);
  return imageUrl;
}

/**
 * Sends reference images + a merge prompt to Gemini and returns a single
 * generated image as a data: URL. Retries on 429 with backoff; if Gemini
 * is still unavailable after retries (zero quota, no billing linked,
 * network error, bad response), automatically falls back to Hugging Face
 * instead of throwing, so the UI always gets *some* generated image rather
 * than needing a separate static-catalogue fallback path.
 */
export async function generateMergedGarmentImage(
  references: ReferenceImage[],
  prompt: string,
): Promise<string> {
  references = references.filter((r) => !!r.url);
  if (references.length === 0) {
    throw new Error('No reference images to merge.');
  }

  if (!GEMINI_API_KEY) {
    return fallbackToHuggingFace(references, prompt);
  }

  const imageParts = await Promise.all(references.map((ref) => urlToInlineImage(ref.url)));

  const annotatedPrompt = [
    prompt.trim(),
    '',
    'Reference images provided below, in this order:',
    ...references.map((ref, i) => `${i + 1}. ${ref.label}`),
  ].join('\n');

  let lastError: Error = new Error('Gemini image generation failed.');

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    let response: Response;
    try {
      response = await callGemini(annotatedPrompt, imageParts);
    } catch {
      return fallbackToHuggingFace(references, prompt);
    }

    if (response.status === 429) {
      const detail = await response.text().catch(() => '');
      lastError = new GeminiRateLimitError(detail);
      if (attempt < MAX_RETRIES) {
        const backoff = BASE_DELAY_MS * 2 ** attempt;
        const jitter = Math.random() * 0.4 * backoff;
        await sleep(backoff + jitter);
        continue;
      }
      console.warn('Gemini quota exhausted, falling back to Hugging Face:', lastError.message);
      return fallbackToHuggingFace(references, prompt);
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.warn(`Gemini failed (${response.status}), falling back to Hugging Face:`, detail);
      return fallbackToHuggingFace(references, prompt);
    }

    const json = await response.json();
    const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> =
      json?.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find((p) => p.inlineData?.data);

    if (!imagePart?.inlineData) {
      console.warn('Gemini returned no image, falling back to Hugging Face.');
      return fallbackToHuggingFace(references, prompt);
    }

    const { mimeType, data } = imagePart.inlineData;
    return `data:${mimeType};base64,${data}`;
  }

  return fallbackToHuggingFace(references, prompt);
}