/**
 * Small helper that asks a Hugging Face-hosted LLM to summarize a Design
 * into a handful of short style tags (e.g. "Purple", "Embroidered",
 * "Traditional"). Used by AIRecommendationContext to keep the "why we
 * picked this for you" tags fresh as the hero recommendation changes.
 *
 * Same security note as src/lib/huggingface.ts: for production, put your
 * HF token behind a backend route instead of calling the API directly
 * from the browser.
 */

import type { Design } from '../types';

const HF_TEXT_MODEL = 'mistralai/Mistral-7B-Instruct-v0.3';
// NOTE: same router migration as src/lib/huggingface.ts — the old
// api-inference.huggingface.co endpoint is retired.
const HF_TEXT_ENDPOINT = `https://router.huggingface.co/hf-inference/models/${HF_TEXT_MODEL}`;

const HF_TOKEN = process.env.EXPO_PUBLIC_HF_API_TOKEN as string | undefined;

export async function generateStyleTags(design: Design): Promise<string[]> {
  if (!HF_TOKEN) return [];

  const prompt = buildPrompt(design);

  const response = await fetch(HF_TEXT_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${HF_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs: prompt,
      parameters: { max_new_tokens: 40, temperature: 0.4, return_full_text: false },
      options: { wait_for_model: true },
    }),
  });

  if (!response.ok) {
    throw new Error(`Hugging Face text request failed (${response.status})`);
  }

  const data = await response.json();
  const text: string = Array.isArray(data) ? data[0]?.generated_text ?? '' : data?.generated_text ?? '';

  return parseTags(text);
}

function buildPrompt(design: Design) {
  const existingTags = design.tags?.length ? design.tags.join(', ') : 'none listed';

  return (
    `Describe this clothing design in exactly 3 short style tags (one or two words each), ` +
    `comma-separated, nothing else. Design name: "${design.name}". ` +
    `Category: ${design.category}. ` +
    `Price: ₹${design.price}. ` +
    `Existing tags: ${existingTags}.`
  );
}

function parseTags(raw: string): string[] {
  return raw
    .split(',')
    .map((t) => t.trim().replace(/^["'.\s]+|["'.\s]+$/g, ''))
    .filter((t) => t.length > 0 && t.length < 20)
    .slice(0, 4);
}