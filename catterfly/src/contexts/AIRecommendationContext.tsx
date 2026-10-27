import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { designs as seedDesigns } from '../data/designs';
import type { Design } from '../types';
import { generateStyleTags } from '../lib/huggingfaceText';

interface AIState {
  hero: Design;
  moreLikeThis: Design[];
  styleTags: string[];
  /** true while the AI is (re)computing styleTags for the current hero */
  tagsLoading: boolean;
  refreshPicks: () => void;
}

const FALLBACK_TAGS = ['Purple', 'Embroidered', 'Traditional'];

const AIRecommendationContext = createContext<AIState | undefined>(undefined);

export function AIRecommendationProvider({ children }: { children: ReactNode }) {
  const picks = useMemo(() => seedDesigns.filter((d) => d.aiPick), []);
  const [heroIndex, setHeroIndex] = useState(0);

  const hero = picks[heroIndex % picks.length];
  const moreLikeThis = picks.filter((_, i) => i !== heroIndex % picks.length);

  const [styleTags, setStyleTags] = useState<string[]>(FALLBACK_TAGS);
  const [tagsLoading, setTagsLoading] = useState(false);

  // Whenever the hero pick changes, ask a Hugging Face model to describe
  // it in 3-4 short style tags. Falls back to the static tags on any
  // failure (no token, rate limit, offline) so the UI is never blocked.
  useEffect(() => {
    if (!hero) return;
    let cancelled = false;
    setTagsLoading(true);

    generateStyleTags(hero)
      .then((tags) => {
        if (!cancelled && tags.length > 0) setStyleTags(tags);
      })
      .catch(() => {
        if (!cancelled) setStyleTags(FALLBACK_TAGS);
      })
      .finally(() => {
        if (!cancelled) setTagsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hero]);

  const refreshPicks = () => setHeroIndex((i) => i + 1);

  return (
    <AIRecommendationContext.Provider
      value={{ hero, moreLikeThis, styleTags, tagsLoading, refreshPicks }}
    >
      {children}
    </AIRecommendationContext.Provider>
  );
}

export function useAIRecommendation() {
  const ctx = useContext(AIRecommendationContext);
  if (!ctx) throw new Error('useAIRecommendation must be used within AIRecommendationProvider');
  return ctx;
}
