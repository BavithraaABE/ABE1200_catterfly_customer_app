import React, { useMemo, useState } from 'react';
import { RefreshCcw, Sparkles, SlidersHorizontal } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { DesignThumb } from '../components/catalog';
import { useAIRecommendation } from '../contexts/AIRecommendationContext';
import { useCatalogue } from '../contexts/CatalogueContext';
import { useUser } from '../contexts/UserContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import type { Design, DesignCategory } from '../types';
import { C, gld, ink, roy } from '../theme';
import { Badge, Button, Card, Txt } from '../ui';

type CategoryChoice = 'All' | DesignCategory;

const BODY_SHAPE_GUIDANCE: Record<string, string[]> = {
  'Hourglass': ['defined waist', 'wrap', 'fitted', 'peplum', 'V-neck', 'sweetheart'],
  'Pear / Triangle': ['A-line', 'flared', 'boat neck', 'wide neckline', 'statement sleeve'],
  'Apple / Round': ['empire', 'A-line', 'V-neck', 'straight', 'flowy'],
  'Rectangle': ['peplum', 'layered', 'ruffle', 'belted', 'sweetheart', 'boat neck'],
  'Inverted Triangle': ['V-neck', 'U-neck', 'flared', 'A-line', 'simple sleeve'],
};

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: active ? C.gold : roy(0.14), backgroundColor: active ? gld(0.18) : '#fff', marginRight: 7, marginBottom: 7 }}>
      <Txt style={{ fontSize: 11, fontWeight: active ? '700' : '500', color: active ? C.goldDark : ink(0.65) }}>{label}</Txt>
    </Pressable>
  );
}

function unique(values: (string | undefined)[]) {
  return Array.from(new Set(values.filter((v): v is string => !!v && v.trim().length > 0))).sort((a, b) => a.localeCompare(b));
}

function bodyShapeScore(design: Design, shape?: string) {
  const cues = BODY_SHAPE_GUIDANCE[shape ?? ''] ?? [];
  if (!cues.length) return 0;
  const haystack = [design.name, design.suitableGarment, design.neck, design.sleeve, design.style?.join(' '), design.tags.join(' ')].filter(Boolean).join(' ').toLowerCase();
  return cues.reduce((score, cue) => score + (haystack.includes(cue.toLowerCase()) ? 2 : 0), 0);
}

export default function AIRecommend() {
  const navigate = useNavigate();
  const { refreshPicks } = useAIRecommendation();
  const { designs } = useCatalogue();
  const { user } = useUser();
  const { t } = useLanguage();

  const [category, setCategory] = useState<CategoryChoice>('All');
  const [style, setStyle] = useState('');
  const [neck, setNeck] = useState('');
  const [sleeve, setSleeve] = useState('');
  const shape = user.bodyShapeProfile?.category;
  const shapeGuidance = BODY_SHAPE_GUIDANCE[shape ?? ''] ?? [];

  const styles = useMemo(() => unique(designs.flatMap((d) => d.style ?? [])), [designs]);
  const necklines = useMemo(() => unique(designs.map((d) => d.neck)), [designs]);
  const sleeves = useMemo(() => unique(designs.map((d) => d.sleeve)), [designs]);

  const recommendations = useMemo(() => {
    return designs
      .filter((d) => category === 'All' || d.category === category)
      .filter((d) => !style || (d.style ?? []).includes(style) || d.tags.includes(style))
      .filter((d) => !neck || d.neck === neck)
      .filter((d) => !sleeve || d.sleeve === sleeve)
      .map((design) => ({ design, score: bodyShapeScore(design, shape) + (design.aiPick ? 1 : 0) }))
      .sort((a, b) => b.score - a.score || Number(!!b.design.trending) - Number(!!a.design.trending))
      .map((x) => x.design);
  }, [designs, category, style, neck, sleeve, shape]);

  const reset = () => { setCategory('All'); setStyle(''); setNeck(''); setSleeve(''); };

  return (
    <Page title={t('aiRecommendTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 32 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Sparkles size={16} color={C.goldDark} />
        <Txt style={{ flex: 1, fontSize: 12, color: ink(0.5) }}>{t('aiRecommendSubtitle')}</Txt>
        <Pressable onPress={refreshPicks} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <RefreshCcw size={13} color={C.goldDark} />
          <Txt style={{ fontSize: 11, fontWeight: '600', color: C.goldDark }}>Refresh</Txt>
        </Pressable>
      </View>

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <SlidersHorizontal size={16} color={C.goldDark} />
          <Txt display style={{ fontSize: 16, fontWeight: '600' }}>Personalise your design suggestions</Txt>
        </View>
        <Txt style={{ fontSize: 11, color: ink(0.48), marginTop: 5 }}>Choose a garment category and any style details you prefer. These choices narrow the catalogue suggestions.</Txt>

        <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royalDark, marginTop: 16, marginBottom: 8 }}>GARMENT CATEGORY</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {(['All', 'Blouse', 'Chudi', 'Kurti', 'Lehenga', 'Bridal'] as CategoryChoice[]).map((item) => <Chip key={item} label={item} active={category === item} onPress={() => setCategory(item)} />)}
        </View>

        <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royalDark, marginTop: 8, marginBottom: 8 }}>STYLE PREFERENCE</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Chip label="Any style" active={!style} onPress={() => setStyle('')} />
          {styles.map((item) => <Chip key={item} label={item} active={style === item} onPress={() => setStyle(style === item ? '' : item)} />)}
        </View>

        <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royalDark, marginTop: 8, marginBottom: 8 }}>NECKLINE</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Chip label="Any neckline" active={!neck} onPress={() => setNeck('')} />
          {necklines.map((item) => <Chip key={item} label={item} active={neck === item} onPress={() => setNeck(neck === item ? '' : item)} />)}
        </View>

        <Txt style={{ fontSize: 11, fontWeight: '700', color: C.royalDark, marginTop: 8, marginBottom: 8 }}>SLEEVE DESIGN</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Chip label="Any sleeve" active={!sleeve} onPress={() => setSleeve('')} />
          {sleeves.map((item) => <Chip key={item} label={item} active={sleeve === item} onPress={() => setSleeve(sleeve === item ? '' : item)} />)}
        </View>
        <Pressable onPress={reset} style={{ alignSelf: 'flex-end', paddingVertical: 6, paddingHorizontal: 4 }}>
          <Txt style={{ fontSize: 11, color: C.goldDark, fontWeight: '700' }}>Clear preferences</Txt>
        </Pressable>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Sparkles size={16} color={C.goldDark} />
          <Txt display style={{ fontSize: 15, fontWeight: '600' }}>Body-shape styling input</Txt>
          <Badge tone="gold">Optional</Badge>
        </View>
        {shape && shape !== 'Not applicable' ? (
          <>
            <Txt style={{ fontSize: 13, color: C.royalDark, fontWeight: '600', marginTop: 8 }}>Your saved estimate: {shape}</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.52), lineHeight: 17, marginTop: 4 }}>This estimate gives matching catalogue designs a relevance boost. Your selected category, style, neckline and sleeve preferences remain the main filters.</Txt>
          </>
        ) : (
          <Txt style={{ fontSize: 11, color: ink(0.52), lineHeight: 17, marginTop: 8 }}>No body-shape estimate is being used. You can still receive recommendations using your preferences and the available catalogue.</Txt>
        )}
        <Pressable onPress={() => navigate('/body-shape-suggestion')} style={{ alignSelf: 'flex-start', marginTop: 10 }}>
          <Txt style={{ fontSize: 11, color: C.goldDark, fontWeight: '700' }}>{shape ? 'Review body-shape suggestion' : 'Add optional body-shape suggestion'} →</Txt>
        </Pressable>
      </Card>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22 }}>
        <View style={{ flex: 1 }}>
          <Txt display style={{ fontSize: 17, fontWeight: '600' }}>Recommended from the catalogue</Txt>
          <Txt style={{ fontSize: 10, color: ink(0.45), marginTop: 3 }}>{recommendations.length} matching design{recommendations.length === 1 ? '' : 's'} available</Txt>
        </View>
      </View>

      {recommendations.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 12 }}>
          {recommendations.map((d) => (
            <Pressable key={d.id} onPress={() => navigate(`/designs/${d.id}`)} style={{ width: '31.5%' }}>
              <DesignThumb design={d} style={{ height: 118, width: '100%' }} />
              <Txt numberOfLines={2} style={{ fontSize: 10, color: ink(0.7), marginTop: 4 }}>{d.name}</Txt>
              <Txt style={{ fontSize: 10, fontWeight: '700', color: C.royal }}>₹{d.price.toLocaleString('en-IN')}</Txt>
              {bodyShapeScore(d, shape) > 0 && <Badge tone="gold">Shape match</Badge>}
            </Pressable>
          ))}
        </View>
      ) : (
        <Card style={{ marginTop: 12 }}>
          <Txt style={{ fontSize: 13, color: ink(0.65) }}>No catalogue designs match every selected preference. Try clearing one or more filters.</Txt>
        </Card>
      )}

      <View style={{ marginTop: 24 }}>
        <Button fullWidth variant="outline" onPress={() => navigate('/designs')}>Browse all catalogue designs</Button>
        <Txt style={{ fontSize: 10, color: ink(0.4), lineHeight: 16, marginTop: 9 }}>Recommendations are optional styling guidance only. You are always free to open and choose any design in the CATTERFLY catalogue, whether or not it is recommended for your estimated body shape.</Txt>
      </View>
    </Page>
  );
}
