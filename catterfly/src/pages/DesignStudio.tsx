// LOCATION: src/pages/DesignStudio.tsx   (NEW file)
// DESIGN CUSTOMISATION – DESIGN STUDIO hub. Opened right after the customer confirms their measurements.
// Entered from (a) Serviceability -> "Made-to-Measure Atelier" for a catalogue Chudi (state.next = 'measurement': Continue -> measurements), or
// (b) after the measurement is confirmed (Continue -> Order Review).
// Four independent categories (Neck · Sleeve · Top/Kurti · Pant/Bottom); each opens /design-studio/:category where the customer
// picks from the CATTERFLY catalogue (Option A) or uploads their own reference design (Option B). Continue -> Order Review.
import React, { useState } from 'react';
import { Check, ChevronRight, Info, Layers, Scissors, Shirt, Sparkles, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { CatalogImage, DesignThumb } from '../components/catalog';
import { summarizeEntry, useAfterStudio, useDesignStudio } from '../contexts/DesignStudioContext';
import { useCart } from '../contexts/CartContext';
import { useLocation, useNavigate } from '../nav/router';
import { REFERENCE_DISCLAIMER, REVIEW_NOTICE, STUDIO_CATEGORIES, type StudioCategoryKey } from '../data/designStudio';
import { C, gld, ink, roy, shadow } from '../theme';
import { Button, Card, Txt } from '../ui';

const ICONS: Record<StudioCategoryKey, LucideIcon> = { neck: Sparkles, sleeve: Scissors, top: Shirt, bottom: Layers };

export default function DesignStudio() {
  const navigate = useNavigate();
  const { selectedDesign } = useCart();
  const location = useLocation();
  const { entries, isDone, doneCount, needsReview, markReviewed } = useDesignStudio();
  // opened before measurements (Made-to-Measure Atelier)? then Continue goes on to the measurement options
  const afterStudio = useAfterStudio(); // Chudi -> AI preview, others -> Order Review
  const beforeMeasurement = (location.state as { next?: string } | undefined)?.next === 'measurement';
  const [ack, setAck] = useState(false);

  // uploaded references must be acknowledged as "reference only" before the order moves on
  const blocked = needsReview && !ack;

  const bottom = (
    <View style={{ gap: 8 }}>
      <Button fullWidth disabled={blocked} onPress={() => { markReviewed(); navigate(beforeMeasurement ? '/measurement-choice' : afterStudio); }}>
        {doneCount > 0 ? (beforeMeasurement ? 'Save designs & continue to measurements' : 'Save designs & continue') : 'Skip for now'}
      </Button>
      {blocked && <Txt style={{ fontSize: 10.5, color: C.goldDark, textAlign: 'center' }}>Please acknowledge the note on uploaded designs to continue.</Txt>}
    </View>
  );

  return (
    <Page title="Design Studio" contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 }} bottom={bottom}>
      <Txt style={{ fontSize: 10, fontWeight: '700', letterSpacing: 1.6, color: C.goldDark }}>DESIGN CUSTOMISATION</Txt>
      <Txt display style={{ fontSize: 20, fontWeight: '700', color: C.royal, marginTop: 4 }}>Style your garment</Txt>
      <Txt style={{ fontSize: 12.5, color: ink(0.55), lineHeight: 18, marginTop: 6 }}>
        {beforeMeasurement ? 'Choose the design details for your made-to-measure garment, then we will take your measurements.' : 'Your measurements are confirmed. Now choose the design details.'} Each section is independent — customise only what you need.
      </Txt>

      {selectedDesign && (
        <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <DesignThumb design={selectedDesign} style={{ width: 52, height: 64 }} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 10, fontWeight: '700', letterSpacing: 1.2, color: C.goldDark }}>MADE-TO-MEASURE</Txt>
            <Txt numberOfLines={2} style={{ fontSize: 13.5, fontWeight: '600', marginTop: 2 }}>{selectedDesign.name}</Txt>
          </View>
        </Card>
      )}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, marginBottom: 14 }}>
        <View style={{ flex: 1, height: 4, borderRadius: 3, backgroundColor: roy(0.1), overflow: 'hidden' }}>
          <View style={{ height: 4, width: `${(doneCount / STUDIO_CATEGORIES.length) * 100}%`, backgroundColor: C.gold }} />
        </View>
        <Txt style={{ fontSize: 11, fontWeight: '700', color: C.goldDark }}>{doneCount}/{STUDIO_CATEGORIES.length} done</Txt>
      </View>

      <View style={{ gap: 12 }}>
        {STUDIO_CATEGORIES.map((c) => {
          const Icon = ICONS[c.key];
          const e = entries[c.key];
          const done = isDone(c.key);
          return (
            <Pressable key={c.key} onPress={() => navigate(`/design-studio/${c.key}`)}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: done ? 1.5 : 0, borderColor: done ? C.emerald : 'transparent' }}>
                <View style={{ width: 58, height: 70, borderRadius: 12, overflow: 'hidden', backgroundColor: gld(0.1), alignItems: 'center', justifyContent: 'center' }}>
                  {done && e.method === 'catalogue' && e.catalogue ? (
                    <CatalogImage image={e.catalogue.image} fit="cover" style={{ width: '100%', height: '100%' }} />
                  ) : (
                    <Icon size={22} color={C.goldDark} strokeWidth={1.5} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontSize: 14, fontWeight: '700', color: C.royal }}>{c.title}</Txt>
                  <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 1 }}>{c.subtitle}</Txt>
                  <Txt numberOfLines={2} style={{ fontSize: 11.5, fontWeight: '600', marginTop: 5, color: done ? C.emerald : ink(0.35) }}>
                    {done ? summarizeEntry(c.key, e) : 'Not selected yet'}
                  </Txt>
                </View>
                {done ? (
                  <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.emerald, alignItems: 'center', justifyContent: 'center' }}><Check size={13} color="#fff" /></View>
                ) : (
                  <ChevronRight size={16} color={ink(0.3)} />
                )}
              </Card>
            </Pressable>
          );
        })}
      </View>

      {needsReview && (
        <View style={[{ marginTop: 18, borderRadius: 14, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: gld(0.5), padding: 14 }, shadow(2, C.royal, 0.05)]}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Info size={15} color={C.goldDark} style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 12, fontWeight: '700', color: C.royalDark }}>Your uploaded designs will be reviewed</Txt>
              <Txt style={{ fontSize: 11.5, color: ink(0.65), lineHeight: 17, marginTop: 3 }}>{REFERENCE_DISCLAIMER} {REVIEW_NOTICE}</Txt>
            </View>
          </View>
          <Pressable onPress={() => setAck((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: ack }} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 12 }}>
            <View style={{ width: 19, height: 19, borderRadius: 5, borderWidth: 1.5, borderColor: ack ? C.emerald : roy(0.35), backgroundColor: ack ? C.emerald : '#fff', alignItems: 'center', justifyContent: 'center' }}>
              {ack ? <Check size={13} color="#fff" /> : null}
            </View>
            <Txt style={{ flex: 1, fontSize: 11.5, fontWeight: '600', color: C.royalDark }}>I understand these are reference images only</Txt>
          </Pressable>
        </View>
      )}
    </Page>
  );
}