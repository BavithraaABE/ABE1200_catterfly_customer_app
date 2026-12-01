// LOCATION: src/components/TailoringAvailability.tsx   (REPLACE the existing file)
// CHANGE (15.1 Save & Resume): the gate now also shows a "Resume your saved design" card when the customer left this Shop & Stitch flow
//   midway (draft saved by lib/shopStitchDraft.ts). Resume / Start fresh. While tailoring is full or paused the draft is kept safe and the
//   customer is told they can resume once stitching reopens (they can still buy the material without stitching).
// 1) <TailoringAvailabilityCard>  — shows tailoring availability + delivery timeline (managed by Admin). When stitching is not
//    available it explains why and offers "Buy material without stitching".
// 2) withTailoringGate(Flow, category) — wraps a Shop & Stitch flow (Custom Chudi / Kurti / Blouse). The customer sees the
//    tailoring availability FIRST and can only continue into the design steps when stitching is available.
//    Material-only purchase is never blocked by this.
import React, { useEffect, useState, type ComponentType } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { CheckCircle2, Clock, PauseCircle, RotateCcw, Scissors } from 'lucide-react-native';
import { Page } from './layout';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTailoring } from '../contexts/TailoringCapacityContext';
import { deliveryLabel, type TailoringInfo } from '../lib/tailoringCapacity';
import { draftSummary, setResumeDraft, useShopStitchDraft, type ShopStitchDraft } from '../lib/shopStitchDraft'; // NEW: save & resume
import { useNavigate, useSearchParams } from '../nav/router';
import { C, ink, roy } from '../theme';
import { Button, Txt } from '../ui';

const fmtDate = (iso?: string) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
};

/** Customer-facing wording for each state. */
export function tailoringCopy(i: TailoringInfo, ta: boolean) {
  const resume = fmtDate(i.resumeOn);
  const note = (ta && i.noteTa ? i.noteTa : i.note) ?? '';
  switch (i.state) {
    case 'open':
      return { tone: '#16845b', Icon: CheckCircle2, title: ta ? 'தையல் சேவை கிடைக்கும்' : 'Tailoring is available', body: note || (ta ? 'உங்கள் ஆர்டரை தைக்க எங்களிடம் இடம் உள்ளது.' : 'We have room to stitch your order.') };
    case 'limited':
      return {
        tone: '#b7791f', Icon: Clock, title: ta ? 'தையல் இடங்கள் குறைவு' : 'Tailoring slots are filling up',
        body: note || (ta ? `இன்னும் ${i.slotsLeft ?? 'சில'} இடங்கள் மட்டுமே உள்ளன.` : `Only ${i.slotsLeft ?? 'a few'} stitching slot${i.slotsLeft === 1 ? '' : 's'} left — book soon.`),
      };
    case 'full':
      return {
        tone: '#c2414b', Icon: Scissors, title: ta ? 'தையல் இடங்கள் தற்போது நிரம்பிவிட்டன' : 'Tailoring is fully booked right now',
        body: note || (ta ? 'எங்கள் தையல் குழு முழு கொள்ளளவில் உள்ளது. துணியை தைக்காமல் வாங்கலாம் — துணி கையிருப்பில் உள்ளது.' : 'Our tailors are at full capacity at the moment. You can still buy the material without stitching — fabric stock is not affected.') + (resume ? (ta ? ` தையல் மீண்டும் தொடங்கும் தேதி: ${resume}.` : ` Stitching is expected to reopen around ${resume}.`) : ''),
      };
    case 'paused':
      return {
        tone: '#c2414b', Icon: PauseCircle, title: ta ? 'தையல் சேவை தற்காலிகமாக நிறுத்தப்பட்டுள்ளது' : 'Tailoring is temporarily paused',
        body: note || (ta ? 'தையல் சேவை தற்காலிகமாக கிடைக்கவில்லை. துணியை தைக்காமல் வாங்கலாம்.' : 'Stitching is temporarily unavailable. You can still buy the material without stitching.') + (resume ? (ta ? ` மீண்டும் தொடங்கும் தேதி: ${resume}.` : ` Expected back around ${resume}.`) : ''),
      };
    default:
      return {
        tone: '#6b7280', Icon: Clock, title: ta ? 'தையல் கிடைப்பதை சரிபார்க்க முடியவில்லை' : 'Can’t confirm tailoring availability',
        body: ta ? 'இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும். துணியை தைக்காமல் வாங்குவதில் எந்த தடையும் இல்லை.' : 'Please check your connection and try again. Buying material without stitching is not affected.',
      };
  }
}

export function TailoringAvailabilityCard({ info, loading, onBuyMaterial, onRetry }: { info: TailoringInfo; loading?: boolean; onBuyMaterial?: () => void; onRetry?: () => void }) {
  const { language } = useLanguage();
  const ta = language === 'ta';
  if (loading) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, borderWidth: 1, borderColor: roy(0.1), backgroundColor: '#fff', padding: 14 }}>
        <ActivityIndicator color={C.royal} />
        <Txt style={{ fontSize: 13, color: ink(0.6) }}>{ta ? 'தையல் கிடைப்பதை சரிபார்க்கிறோம்…' : 'Checking tailoring availability…'}</Txt>
      </View>
    );
  }
  const c = tailoringCopy(info, ta);
  const delivery = info.canStitch ? deliveryLabel(info, ta) : '';
  return (
    <View style={{ borderRadius: 16, borderWidth: 1.5, borderColor: c.tone, backgroundColor: '#fff', padding: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <c.Icon size={20} color={c.tone} />
        <Txt style={{ flex: 1, fontSize: 14, fontWeight: '700', color: c.tone }}>{c.title}</Txt>
      </View>
      <Txt style={{ fontSize: 12.5, color: ink(0.65), lineHeight: 18, marginTop: 8 }}>{c.body}</Txt>
      {!!delivery && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
          <Clock size={13} color={C.goldDark} />
          <Txt style={{ fontSize: 12, fontWeight: '600', color: C.royalDark }}>{delivery}</Txt>
        </View>
      )}
      {!info.canStitch && (onBuyMaterial || (onRetry && info.state === 'unknown')) && (
        <View style={{ marginTop: 12, gap: 8 }}>
          {onBuyMaterial && (
            <Button fullWidth onPress={onBuyMaterial}>
              {ta ? 'தைக்காமல் துணி வாங்க' : 'Buy material without stitching'}
            </Button>
          )}
          {onRetry && info.state === 'unknown' && <Button fullWidth variant="outline" onPress={onRetry}>{ta ? 'மீண்டும் முயற்சி' : 'Try again'}</Button>}
        </View>
      )}
    </View>
  );
}

/** NEW (15.1): "Resume your saved design" — shown when the customer left this flow midway. */
export function ResumeDraftCard({ draft, canStitch, onResume, onDiscard }: { draft: ShopStitchDraft; canStitch: boolean; onResume: () => void; onDiscard: () => void }) {
  const { language } = useLanguage();
  const ta = language === 'ta';
  const sum = draftSummary(draft);
  const when = fmtDate(new Date(draft.updatedAt).toISOString());
  const where = sum.atReview ? (ta ? 'மதிப்பாய்வு படி' : 'review step') : sum.atMeasurement ? (ta ? 'அளவுகள் படி' : 'measurements step') : (ta ? 'வடிவமைப்பு படிகள்' : 'design steps');
  return (
    <View style={{ borderRadius: 16, borderWidth: 1.5, borderColor: C.gold, backgroundColor: '#fffbeb', padding: 14, marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <RotateCcw size={18} color={C.goldDark} />
        <Txt style={{ flex: 1, fontSize: 14, fontWeight: '700', color: C.royalDark }}>{ta ? 'சேமித்த வடிவமைப்பைத் தொடரவும்' : 'Resume your saved design'}</Txt>
      </View>
      <Txt style={{ fontSize: 12.5, color: ink(0.65), lineHeight: 18, marginTop: 8 }}>
        {ta
          ? `${when} அன்று நீங்கள் நிறுத்திய இடம்: ${where}. உங்கள் துணி, வடிவமைப்பு தேர்வுகள் மற்றும் அளவு விருப்பம் சேமிக்கப்பட்டுள்ளன.`
          : `You stopped at the ${where} on ${when}. Your material, design choices and measurement preference are saved.`}
      </Txt>
      {!!draft.materialName && <Txt style={{ fontSize: 12, fontWeight: '600', color: C.royalDark, marginTop: 6 }}>{(ta ? 'துணி: ' : 'Material: ') + draft.materialName}</Txt>}
      {!canStitch && (
        <Txt style={{ fontSize: 11.5, color: '#c2414b', lineHeight: 17, marginTop: 8 }}>
          {ta ? 'தையல் தற்போது கிடைக்கவில்லை — உங்கள் வடிவமைப்பு பாதுகாப்பாக உள்ளது; தையல் மீண்டும் தொடங்கியதும் தொடரலாம்.' : 'Tailoring isn’t available right now — your design is kept safe and you can resume as soon as stitching reopens.'}
        </Txt>
      )}
      <View style={{ marginTop: 12, gap: 8 }}>
        {canStitch && <Button fullWidth onPress={onResume}>{ta ? 'தொடரவும்' : 'Resume where I left off'}</Button>}
        <Button fullWidth variant="outline" onPress={onDiscard}>{ta ? 'புதிதாகத் தொடங்கவும்' : 'Start fresh'}</Button>
      </View>
    </View>
  );
}

/** Wraps a Shop & Stitch flow so the customer sees tailoring availability before the first design step. */
export function withTailoringGate(Flow: ComponentType, category: 'chudi' | 'kurti' | 'blouse') {
  function Gated() {
    const navigate = useNavigate();
    const { language } = useLanguage();
    const ta = language === 'ta';
    const [params] = useSearchParams();
    const { verifyTailoring } = useTailoring();
    const { selectedDesign, orderMode } = useCart();
    const [info, setInfo] = useState<TailoringInfo | null>(null);
    const [proceed, setProceed] = useState(false);
    const { draft, loaded: draftLoaded, clear: clearDraft } = useShopStitchDraft(category); // NEW (15.1)
    const editing = !!params.get('edit'); // changing an item already in the cart — the customer already got past this check
    const presetMaterial = params.get('material');
    // Came from Serviceability -> "Made-to-Measure Atelier": availability was shown (and re-checked here) already.
    const fromServiceability = selectedDesign?.category === 'Chudi' && !selectedDesign.isCustom && orderMode === 'stitch';

    const check = () => {
      setInfo(null);
      void verifyTailoring(category).then((r) => {
        setInfo(r);
        if (r.canStitch && fromServiceability) setProceed(true);
      });
    };
    useEffect(() => { setResumeDraft(category, null); if (!editing) check(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    // NEW (15.1): hand the saved draft to the flow and open it
    const resume = () => { if (!draft) return; setResumeDraft(category, draft); setProceed(true); };
    const startFresh = () => { clearDraft(); setResumeDraft(category, null); };

    if (editing || proceed) return <Flow />;

    const buyMaterial = () => navigate(presetMaterial ? `/materials/${encodeURIComponent(presetMaterial)}` : '/materials', { replace: true });
    return (
      <Page
        title={ta ? 'ஷாப் & ஸ்டிட்ச்' : 'Shop & Stitch'}
        contentStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 }}
        bottom={
          <View style={{ gap: 10 }}>
            {info?.canStitch && <Button fullWidth onPress={() => setProceed(true)}>{ta ? 'வடிவமைப்பைத் தொடர' : 'Continue to design'}</Button>}
            {info && !info.canStitch && <Button fullWidth variant="outline" onPress={() => navigate(-1)}>{ta ? 'பின் செல்' : 'Go back'}</Button>}
          </View>
        }
      >
        {draftLoaded && draft && !!info && <ResumeDraftCard draft={draft} canStitch={info.canStitch} onResume={resume} onDiscard={startFresh} />}
        <TailoringAvailabilityCard info={info ?? { category, state: 'unknown', canStitch: false }} loading={!info} onBuyMaterial={buyMaterial} onRetry={check} />
        <Txt style={{ fontSize: 11, color: ink(0.5), lineHeight: 16, marginTop: 14 }}>
          {ta ? 'தையல் இடங்கள் மற்றும் டெலிவரி காலம் CATTERFLY நிர்வாகத்தால் நிர்வகிக்கப்படுகிறது. துணி கையிருப்பு தனியாக சரிபார்க்கப்படுகிறது.' : 'Tailoring slots and delivery timelines are managed by CATTERFLY. Material stock is checked separately.'}
        </Txt>
      </Page>
    );
  }
  Gated.displayName = `TailoringGate(${category})`;
  return Gated;
}