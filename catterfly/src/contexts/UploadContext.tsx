import { createContext, useContext, useState, type ReactNode } from 'react';
import * as ImageManipulator from 'expo-image-manipulator';

export interface UploadedImage {
  id: string;
  name: string;
  /** base64-encoded image data (no data: prefix) */
  data: string;
  /** e.g. "image/jpeg", "image/png" */
  mediaType: string;
}

/** A picked photo, as handed over by expo-image-picker. */
export interface PickedPhoto {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  width?: number;
  height?: number;
}

interface UploadState {
  images: UploadedImage[];
  analyzing: boolean;
  analysisResult: string | null;
  error: string | null;
  addImages: (photos: PickedPhoto[]) => Promise<void>;
  removeImage: (id: string) => void;
  runAnalysis: () => void;
  reset: () => void;
}

const UploadContext = createContext<UploadState | undefined>(undefined);

// This app uses Ollama's 'moondream' vision model exclusively (~1.8GB).
const OLLAMA_VLM_MODEL = 'moondream';

// IMPORTANT (mobile): "localhost" on a phone is the phone itself. Point this at the
// computer running Ollama, e.g. EXPO_PUBLIC_OLLAMA_URL=http://192.168.1.20:11434
// and start Ollama with OLLAMA_HOST=0.0.0.0 so it accepts LAN connections.
const OLLAMA_URL = (process.env.EXPO_PUBLIC_OLLAMA_URL as string | undefined) ?? 'http://localhost:11434';

// moondream internally resizes to a small fixed resolution anyway, so we downscale
// big phone photos to this longest edge before sending.
const MAX_IMAGE_DIMENSION = 1024;

// Downscales (if needed) and re-encodes a picked photo as JPEG base64.
async function photoToBase64(photo: PickedPhoto): Promise<{ data: string; mediaType: string }> {
  const longest = Math.max(photo.width ?? 0, photo.height ?? 0);
  const actions: ImageManipulator.Action[] =
    longest > MAX_IMAGE_DIMENSION
      ? [{ resize: (photo.width ?? 0) >= (photo.height ?? 0) ? { width: MAX_IMAGE_DIMENSION } : { height: MAX_IMAGE_DIMENSION } }]
      : [];
  const result = await ImageManipulator.manipulateAsync(photo.uri, actions, {
    compress: 0.85,
    format: ImageManipulator.SaveFormat.JPEG,
    base64: true,
  });
  return { data: result.base64 ?? '', mediaType: 'image/jpeg' };
}

export function UploadProvider({ children }: { children: ReactNode }) {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addImages = async (photos: PickedPhoto[]) => {
    const converted = await Promise.all(
      photos.map(async (f, i) => {
        const { data, mediaType } = await photoToBase64(f);
        return {
          id: `${Date.now()}-${i}`,
          name: f.fileName ?? `photo-${Date.now()}-${i}.jpg`,
          data,
          mediaType,
        };
      })
    );
    setImages((prev) => [...prev, ...converted]);
  };

  const removeImage = (id: string) => setImages((prev) => prev.filter((i) => i.id !== id));

  // Makes one call to Ollama (moondream) and returns the trimmed response text.
  // Throws if the HTTP call fails, or if the model's output looks unusable
  // (near-empty / punctuation-only, e.g. "!!!").
  const callOllamaOnce = async (prompt: string): Promise<string> => {
    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: OLLAMA_VLM_MODEL,
        prompt,
        images: images.map((img) => img.data),
        stream: false,
        options: {
          // Lower temperature = less randomness = far fewer of the
          // "collapses to garbage" cases small VLMs are prone to.
          temperature: 0.2,
        },
      }),
    });

    if (!response.ok) {
      // Ollama puts the real reason (e.g. "model 'moondream' not found") in
      // the response body — surface that instead of just the status code.
      let detail = '';
      try {
        const errBody = await response.json();
        detail = errBody?.error ?? '';
      } catch {
        // body wasn't JSON, ignore
      }
      throw new Error(detail || `Ollama error: ${response.status}`);
    }

    const responseData = await response.json();
    const resultText = (responseData.response ?? '').trim();

    // TEMP DEBUG: log the raw output so we can see exactly what the model
    // returned, even when it gets rejected as "unusable".
    console.log('[Ollama raw response]', JSON.stringify(resultText));

    // moondream (and small VLMs generally) occasionally collapse to
    // near-empty punctuation-only output instead of an actual description.
    // Treat that as a failure.
    const looksLikeRealAnswer = resultText.replace(/[^a-zA-Z]/g, '').length >= 15;
    if (!looksLikeRealAnswer) {
      throw new Error('unusable-response');
    }

    return resultText;
  };

  const runAnalysis = async () => {
    if (images.length === 0) return;

    setAnalyzing(true);
    setAnalysisResult(null);
    setError(null);

    try {
      // moondream follows short, direct prompts much more reliably than
      // long multi-part instructions — packing in 5+ requirements at once
      // tends to produce near-empty output like "!!!".
      const prompt =
        'Describe this blouse/garment design in detail: its neckline, embroidery or embellishment ' +
        '(zari, sequin, thread work, or plain), sleeve style, fabric texture, and overall silhouette. ' +
        'Then say which tailoring line it best fits: Bridal, Casual, Party Wear, or Everyday.';

      // Local Ollama moondream model (`ollama pull moondream`).
      // Ollama's /api/generate accepts raw base64 image strings (no data: prefix,
      // no media_type field) via the `images` array — every uploaded photo is
      // sent alongside the single text prompt in one call.
      let resultText: string;
      try {
        resultText = await callOllamaOnce(prompt);
      } catch (firstErr) {
        // If the model produced unusable output (not a connection/server
        // error), silently retry once before bothering the user with it.
        if (firstErr instanceof Error && firstErr.message === 'unusable-response') {
          resultText = await callOllamaOnce(prompt);
        } else {
          throw firstErr;
        }
      }

      setAnalysisResult(resultText);
    } catch (err) {
      console.error('Analysis failed:', err);
      const message = err instanceof Error ? err.message : '';

      if (message === 'unusable-response') {
        // Happened twice in a row (initial try + retry) — genuinely unlucky.
        setError(
          'The local model returned an unusable response twice in a row. Try running the analysis ' +
            'again, or try a different photo.'
        );
      } else if (message.toLowerCase().includes('not found')) {
        // Server responded but doesn't have the model pulled yet.
        setError(`Model "${OLLAMA_VLM_MODEL}" isn't pulled yet. Run: ollama pull ${OLLAMA_VLM_MODEL}`);
      } else if (message.startsWith('Ollama error:') || message) {
        // Server reached and responded, but rejected the request for some
        // other reason — show Ollama's own message.
        setError(`Local vision model error: ${message}`);
      } else {
        // fetch() itself failed — couldn't connect at all.
        setError(
          'Could not reach the local vision model at ' + OLLAMA_URL + '. Make sure Ollama is running on your computer (OLLAMA_HOST=0.0.0.0 ollama serve), your phone is on the same Wi-Fi, and EXPO_PUBLIC_OLLAMA_URL points to your computer\'s LAN IP. ' +
            `and that "${OLLAMA_VLM_MODEL}" is pulled (\`ollama pull ${OLLAMA_VLM_MODEL}\`).`
        );
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const reset = () => {
    setImages([]);
    setAnalysisResult(null);
    setError(null);
  };

  return (
    <UploadContext.Provider
      value={{ images, analyzing, analysisResult, error, addImages, removeImage, runAnalysis, reset }}
    >
      {children}
    </UploadContext.Provider>
  );
}

export function useUpload() {
  const ctx = useContext(UploadContext);
  if (!ctx) throw new Error('useUpload must be used within UploadProvider');
  return ctx;
}
