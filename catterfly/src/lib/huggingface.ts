/**
 * Thin client around Hugging Face's Inference Providers for text-to-image
 * generation (used as the fallback when Gemini is unavailable).
 *
 * React Native differences vs. the web version: there is no
 * URL.createObjectURL, so we ask the SDK for a `data:` URL directly.
 *
 * SECURITY NOTE: EXPO_PUBLIC_* variables are bundled into the app, so the token
 * is visible to anyone who unpacks the app. Fine for a prototype — before
 * shipping, proxy these calls through a small backend that holds the token.
 */
import { InferenceClient } from '@huggingface/inference';

const HF_MODEL = 'black-forest-labs/FLUX.1-schnell';
const HF_TOKEN = process.env.EXPO_PUBLIC_HF_API_TOKEN as string | undefined;

export interface HFImageResult {
  /** a data: URL you can drop straight into <Image source={{ uri }} /> */
  imageUrl: string;
}

export class HuggingFaceError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'HuggingFaceError';
    this.status = status;
  }
}

let client: InferenceClient | null = null;
function getClient(): InferenceClient {
  if (!HF_TOKEN) {
    throw new HuggingFaceError(
      'Missing EXPO_PUBLIC_HF_API_TOKEN — add it to your .env file and restart Expo (npx expo start -c).',
    );
  }
  if (!client) client = new InferenceClient(HF_TOKEN);
  return client;
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function generateImage(prompt: string, opts: { retries?: number } = {}): Promise<HFImageResult> {
  const { retries = 2 } = opts;
  const hf = getClient();
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // `outputType: 'dataUrl'` avoids Blob/ObjectURL, which React Native lacks.
      const result = await (hf as any).textToImage(
        { model: HF_MODEL, inputs: prompt },
        { outputType: 'dataUrl' },
      );
      if (typeof result !== 'string') throw new HuggingFaceError('Unexpected response from Hugging Face.');
      return { imageUrl: result };
    } catch (err) {
      lastError = err;
      const message = err instanceof Error ? err.message : String(err);
      const isTransient = /loading|503|overloaded|timeout/i.test(message);
      if (isTransient && attempt < retries) {
        await sleep(1500 * (attempt + 1));
        continue;
      }
      break;
    }
  }
  throw lastError instanceof Error
    ? new HuggingFaceError(lastError.message)
    : new HuggingFaceError('Unknown error generating image via Hugging Face.');
}
