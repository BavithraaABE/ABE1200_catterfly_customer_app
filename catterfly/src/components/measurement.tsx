// LOCATION: src/components/measurement.tsx   (REPLACE the existing file)
import React, { useEffect, useId, useMemo, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { ChevronRight, Info, Ruler, X } from 'lucide-react-native';
import { GARMENT_ORDER, garmentInfo, standardSizeChart, type GarmentFieldDef } from '../data/measurementFields';
import { diagramPoints, diagramViewBox, easeNote, extraReferences, measurementTips, pointInstructions, type Side } from '../data/measurementGuideExtras';
import type { GarmentType } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { C, fontFor, gld, ink, roy, shadow } from '../theme';
import { Glow, IconCircle, Sheet, Txt } from '../ui';

/* Elegant faceless croquis silhouettes (ported 1:1 from GarmentBodyDiagram.tsx) */
const HEAD = 'M91,38 C91,44 90,48 89,52 C96,56 104,56 111,52 C110,48 109,44 109,38 Z';
const BLOUSE_BODY =
  'M100,58 C110,52 120,50 132,50 C142,52 149,57 152,64 C157,72 160,80 160,88 ' +
  'C159,97 157,105 154,112 C151,119 148,126 146,132 C141,131 136,129 132,128 ' +
  'C130,117 129,102 132,88 C128,100 122,112 118,136 C121,148 122,160 122,172 ' +
  'C118,177 110,180 100,180 C90,180 82,177 78,172 C78,160 79,148 82,136 ' +
  'C78,112 72,100 68,88 C71,102 70,117 68,128 C64,129 59,131 54,132 ' +
  'C52,126 49,119 46,112 C43,105 41,97 40,88 C40,80 43,72 48,64 ' +
  'C51,57 58,52 68,50 C80,50 90,52 100,58 Z';
const PANT_BODY =
  'M100,20 C116,20 130,20 136,22 C138,30 142,40 144,52 C146,66 142,80 138,92 ' +
  'C136,120 134,150 134,180 C137,220 140,260 140,300 C139,308 138,316 136,322 ' +
  'C129,324 121,324 114,320 C112,290 110,240 110,200 C109,193 108,187 108,180 ' +
  'C106,150 104,120 106,92 C103,105 100,118 100,130 C100,118 97,105 94,92 ' +
  'C96,120 94,150 92,180 C92,187 91,193 90,200 C90,240 88,290 86,320 ' +
  'C79,324 71,324 64,322 C62,316 61,308 60,300 C60,260 63,220 66,180 ' +
  'C66,150 64,120 62,92 C58,80 54,66 56,52 C58,40 62,30 64,22 C70,20 84,20 100,20 Z';
const CHUDI_BODICE =
  'M100,58 C110,52 120,50 132,50 C141,52 147,57 150,64 C154,72 156,80 156,88 ' +
  'C155,97 152,106 148,114 C145,124 142,134 140,142 C136,143 132,143 128,142 ' +
  'C127,132 126,118 128,104 C122,116 116,128 118,140 C130,148 142,160 150,178 ' +
  'C157,196 160,216 158,236 C156,242 152,246 146,248 C130,252 114,254 100,254 ' +
  'C86,254 70,252 54,248 C48,246 44,242 42,236 C40,216 43,196 50,178 ' +
  'C58,160 70,148 82,140 C84,128 78,116 72,104 C74,118 73,132 72,142 ' +
  'C68,143 64,143 60,142 C58,134 55,124 52,114 C48,106 45,97 44,88 ' +
  'C44,80 46,72 50,64 C53,57 59,52 68,50 C80,50 90,52 100,58 Z';
const CHUDI_LEG_RIGHT =
  'M100,236 C108,240 114,246 116,254 C120,268 121,282 120,296 C119,326 118,356 116,378 C115,384 112,388 107,389 L102,388 C103,360 104,320 103,290 C102,270 101,250 100,236 Z';
const CHUDI_LEG_LEFT =
  'M100,236 C92,240 86,246 84,254 C80,268 79,282 80,296 C81,326 82,356 84,378 C85,384 88,388 93,389 L98,388 C97,360 96,320 97,290 C98,270 99,250 100,236 Z';

const G_STROKE = '#C9A15A';

export function GarmentBodyDiagram({
  garment,
  side,
  fields,
  activePoint,
  onPointTap,
  width = 160,
}: {
  garment: GarmentType;
  side: Side;
  fields: GarmentFieldDef[];
  activePoint?: number;
  onPointTap?: (point: number) => void;
  /** rendered width in px; height follows the garment's aspect ratio */
  width?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { w, h } = diagramViewBox[garment];
  const points = diagramPoints[garment].filter((p) => p.side === side);
  void fields;
  const fillId = `gbFill${uid}`;
  const skinId = `gbSkin${uid}`;
  const fill = `url(#${fillId})`;

  return (
    <Svg width={width} height={(width * h) / w} viewBox={`0 0 ${w} ${h}`}>
      <Defs>
        <SvgGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#FCF1EA" />
          <Stop offset="100%" stopColor="#F6DEE7" />
        </SvgGradient>
        <SvgGradient id={skinId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#F7DCE4" />
          <Stop offset="100%" stopColor="#F1CBD9" />
        </SvgGradient>
      </Defs>

      {garment === 'blouse' && (
        <G>
          <Ellipse cx="100" cy="26" rx="12.5" ry="15.5" fill={fill} stroke={G_STROKE} strokeWidth="1.5" />
          <Path d={HEAD} fill={fill} stroke={G_STROKE} strokeWidth="1.5" />
          <Path d={BLOUSE_BODY} fill={fill} stroke={G_STROKE} strokeWidth="1.7" strokeLinejoin="round" />
          {side === 'front' ? (
            <>
              <Path d="M89,53 C94,59 106,59 111,53" fill="none" stroke={G_STROKE} strokeWidth="1.1" opacity={0.55} />
              <Path d="M84,74 C79,102 79,140 84,170" fill="none" stroke={G_STROKE} strokeWidth="0.7" opacity={0.3} />
              <Path d="M116,74 C121,102 121,140 116,170" fill="none" stroke={G_STROKE} strokeWidth="0.7" opacity={0.3} />
            </>
          ) : (
            <>
              <Path d="M100,58 C93,66 93,78 100,86 C107,78 107,66 100,58 Z" fill="#FDF6EC" stroke={G_STROKE} strokeWidth="1" opacity={0.85} />
              <Path d="M100,86 L100,168" fill="none" stroke={G_STROKE} strokeWidth="0.7" opacity={0.3} strokeDasharray="1.5 2.5" />
              <Circle cx="100" cy="98" r="1.1" fill={G_STROKE} opacity={0.5} />
              <Circle cx="100" cy="118" r="1.1" fill={G_STROKE} opacity={0.5} />
            </>
          )}
        </G>
      )}

      {garment === 'top' && (
        <G>
          <Ellipse cx="100" cy="26" rx="12.5" ry="15.5" fill={fill} stroke={G_STROKE} strokeWidth="1.5" />
          <Path d={HEAD} fill={fill} stroke={G_STROKE} strokeWidth="1.5" />
          <Path d={CHUDI_BODICE} fill={fill} stroke={G_STROKE} strokeWidth="1.7" strokeLinejoin="round" />
          {side === 'front' ? (
            <>
              <Path d="M89,53 C94,59 106,59 111,53" fill="none" stroke={G_STROKE} strokeWidth="1.1" opacity={0.55} />
              <Path d="M100,58 L100,248" fill="none" stroke={G_STROKE} strokeWidth="0.6" opacity={0.22} strokeDasharray="1.5 2.5" />
              <Path d="M84,74 C80,92 80,112 84,134" fill="none" stroke={G_STROKE} strokeWidth="0.7" opacity={0.3} />
              <Path d="M116,74 C120,92 120,112 116,134" fill="none" stroke={G_STROKE} strokeWidth="0.7" opacity={0.3} />
            </>
          ) : (
            <>
              <Path d="M100,58 C93,66 93,78 100,86 C107,78 107,66 100,58 Z" fill="#FDF6EC" stroke={G_STROKE} strokeWidth="1" opacity={0.85} />
              <Path d="M100,86 L100,248" fill="none" stroke={G_STROKE} strokeWidth="0.6" opacity={0.22} strokeDasharray="1.5 2.5" />
            </>
          )}
        </G>
      )}

      {garment === 'pant' && (
        <G>
          <Path d={PANT_BODY} fill={fill} stroke={G_STROKE} strokeWidth="1.7" strokeLinejoin="round" />
          {side === 'front' ? (
            <>
              <Path d="M74,24 C71,80 69,140 69,180" fill="none" stroke={G_STROKE} strokeWidth="0.7" opacity={0.28} />
              <Path d="M126,24 C129,80 131,140 131,180" fill="none" stroke={G_STROKE} strokeWidth="0.7" opacity={0.28} />
              <Path d="M76,180 C76,240 78,290 80,318" fill="none" stroke={G_STROKE} strokeWidth="0.6" opacity={0.22} />
              <Path d="M124,180 C124,240 122,290 120,318" fill="none" stroke={G_STROKE} strokeWidth="0.6" opacity={0.22} />
            </>
          ) : (
            <>
              <Path d="M66,26 C80,34 120,34 134,26" fill="none" stroke={G_STROKE} strokeWidth="0.9" opacity={0.4} />
              <Path d="M100,20 L100,128" fill="none" stroke={G_STROKE} strokeWidth="0.7" opacity={0.3} strokeDasharray="1.5 2.5" />
            </>
          )}
        </G>
      )}

      {garment === 'chudi' && (
        <G>
          <Path d={CHUDI_LEG_LEFT} fill={`url(#${skinId})`} stroke={G_STROKE} strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={CHUDI_LEG_RIGHT} fill={`url(#${skinId})`} stroke={G_STROKE} strokeWidth="1.3" strokeLinejoin="round" />
          <Ellipse cx="100" cy="26" rx="12.5" ry="15.5" fill={fill} stroke={G_STROKE} strokeWidth="1.5" />
          <Path d={HEAD} fill={fill} stroke={G_STROKE} strokeWidth="1.5" />
          <Path d={CHUDI_BODICE} fill={fill} stroke={G_STROKE} strokeWidth="1.7" strokeLinejoin="round" />
          {side === 'front' ? (
            <>
              <Path d="M89,53 C94,59 106,59 111,53" fill="none" stroke={G_STROKE} strokeWidth="1.1" opacity={0.55} />
              <Path d="M100,58 L100,248" fill="none" stroke={G_STROKE} strokeWidth="0.6" opacity={0.22} strokeDasharray="1.5 2.5" />
              <Path d="M84,74 C80,92 80,112 84,134" fill="none" stroke={G_STROKE} strokeWidth="0.7" opacity={0.3} />
              <Path d="M116,74 C120,92 120,112 116,134" fill="none" stroke={G_STROKE} strokeWidth="0.7" opacity={0.3} />
            </>
          ) : (
            <>
              <Path d="M100,58 C93,66 93,78 100,86 C107,78 107,66 100,58 Z" fill="#FDF6EC" stroke={G_STROKE} strokeWidth="1" opacity={0.85} />
              <Path d="M64,58 C50,90 46,140 58,180 C66,206 78,222 92,232" fill="none" stroke={G_STROKE} strokeWidth="1.1" opacity={0.4} strokeLinecap="round" />
              <Path d="M52,238 C58,244 66,248 74,250" fill="none" stroke={G_STROKE} strokeWidth="1" opacity={0.4} strokeLinecap="round" />
            </>
          )}
        </G>
      )}

      {points.map((p) => {
        const active = p.point === activePoint;
        return (
          <G key={`${p.side}-${p.point}`} x={p.x} y={p.y} onPress={onPointTap ? () => onPointTap(p.point) : undefined}>
            {active && (
              <>
                <Circle r="13" fill="#D4A661" opacity={0.16} />
                <Circle r="9.5" fill="#D4A661" opacity={0.22} />
              </>
            )}
            <Circle r="7.5" fill={active ? '#D4A661' : '#FFFFFF'} stroke={active ? '#A97C3F' : '#D4A661'} strokeWidth={active ? 1.4 : 1.3} />
            <SvgText
              textAnchor="middle"
              y="3"
              fontSize="8.5"
              fontWeight="bold"
              fontFamily={fontFor(700, false)}
              fill={active ? '#FFFFFF' : '#A97C3F'}
            >
              {String(p.point)}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

/* ------------------------------------------------------------------ */

function PointVideo({ source }: { source: number }) {
  const player = useVideoPlayer(source, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return <VideoView player={player} nativeControls={false} contentFit="cover" style={{ width: '100%', height: '100%' }} />;
}

export function GarmentPointIllustration({
  garment,
  field,
  fields,
  height = 240,
}: {
  garment: GarmentType;
  field: GarmentFieldDef;
  fields: GarmentFieldDef[];
  height?: number;
}) {
  const info = garmentInfo[garment];
  const [boxW, setBoxW] = useState(0);
  return (
    <View
      onLayout={(e) => setBoxW(e.nativeEvent.layout.width)}
      style={{ height, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}
    >
      <LinearGradient colors={['#FDF6EC', '#FBEAEF', '#F8E2E9']} locations={[0, 0.55, 1]} start={{ x: 0.3, y: 0 }} end={{ x: 0.7, y: 1 }} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      {field.video ? (
        <PointVideo key={field.video} source={field.video} />
      ) : (
        <>
          <Glow color={C.gold} opacity={0.25} size={130} style={{ top: -40, left: -40 }} />
          <Glow color={C.blush} opacity={0.2} size={130} style={{ bottom: -48, right: -32 }} />
          <GarmentBodyDiagram garment={garment} side={field.side} fields={fields} activePoint={field.point} width={Math.min(height * 0.62, boxW * 0.6 || 120)} />
          <View style={[{ position: 'absolute', top: 10, left: 10, minWidth: 28, height: 28, paddingHorizontal: 6, borderRadius: 14, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }, shadow(3, C.goldDark, 0.5)]}>
            <Txt style={{ fontSize: 12, fontWeight: '700', color: '#fff' }}>{field.point}</Txt>
          </View>
          <View style={{ position: 'absolute', bottom: 10, left: 10, right: 10, borderRadius: 999, backgroundColor: 'rgba(38,5,48,0.8)', paddingHorizontal: 12, paddingVertical: 6 }}>
            <Txt style={{ fontSize: 10, fontWeight: '600', color: C.goldLight, textTransform: 'uppercase', letterSpacing: 1.4, textAlign: 'center' }}>
              {info.title} · {field.side} view
            </Txt>
          </View>
        </>
      )}
    </View>
  );
}

export function MeasurementGuideDiagram({ garment, fields, activeKey }: { garment: GarmentType; fields: GarmentFieldDef[]; activeKey?: string }) {
  const info = garmentInfo[garment];
  const activeField = fields.find((f) => f.key === activeKey);
  return (
    <View style={[{ borderRadius: 22, backgroundColor: '#fff', padding: 16, borderWidth: 1, borderColor: gld(0.12) }, shadow(8, C.royal, 0.16)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <Ruler size={12} color={C.goldDark} />
        <Txt style={{ fontSize: 12, fontWeight: '600' }}>{info.title} measurement guide</Txt>
      </View>
      <Txt style={{ fontSize: 11, color: ink(0.5), lineHeight: 17 }}>Use a soft measuring tape, keep it snug and not tight.</Txt>
      {activeField && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, backgroundColor: gld(0.1), borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
          <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
            <Txt style={{ fontSize: 11, fontWeight: '700', color: '#fff' }}>{activeField.point}</Txt>
          </View>
          <Txt style={{ fontSize: 12, flex: 1 }}>
            Now let's measure your <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{activeField.shortLabel}</Txt>
          </Txt>
        </View>
      )}
    </View>
  );
}

export function GarmentTypeSelect({
  onSelect,
  fieldsByGarment,
}: {
  onSelect: (g: GarmentType) => void;
  fieldsByGarment: Record<GarmentType, GarmentFieldDef[]>;
}) {
  const ORDER: GarmentType[] = GARMENT_ORDER;
  return (
    <View>
      <Txt style={{ fontSize: 11, letterSpacing: 2.2, textTransform: 'uppercase', color: C.goldDark, fontWeight: '600' }}>Self Measurement</Txt>
      <Txt display style={{ fontSize: 24, fontWeight: '600', marginTop: 6 }}>What are you measuring for?</Txt>
      <Txt style={{ fontSize: 14, color: ink(0.5), marginTop: 6, lineHeight: 22 }}>Choose a garment and we'll walk you through the exact points to measure.</Txt>
      <View style={{ marginTop: 24, gap: 14 }}>
        {ORDER.map((type, i) => {
          const info = garmentInfo[type];
          return (
            <Pressable
              key={type}
              onPress={() => onSelect(type)}
              style={({ pressed }) => [
                { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 22, backgroundColor: '#fff', padding: 16, borderWidth: 1, borderColor: gld(0.1), overflow: 'hidden', transform: [{ scale: pressed ? 0.98 : 1 }] },
                shadow(8, C.royal, 0.22),
              ]}
            >
              <Glow color={C.gold} opacity={0.2} size={96} style={{ top: -24, right: -24 }} />
              <View style={{ width: 64, height: 72, borderRadius: 16, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: gld(0.28) }}>
                <LinearGradient colors={['#FDF6EC', '#FBEAEF']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', width: '100%', height: '100%' }} />
                <GarmentBodyDiagram garment={type} side="front" fields={fieldsByGarment[type] ?? []} width={type === 'blouse' ? 44 : 34} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Txt display style={{ fontSize: 15, fontWeight: '700' }}>{info.title}</Txt>
                  <View style={{ backgroundColor: gld(0.12), borderRadius: 999, paddingHorizontal: 6, paddingVertical: 2 }}>
                    <Txt style={{ fontSize: 9, fontWeight: '700', color: C.goldDark, letterSpacing: 0.5 }}>{String(i + 1).padStart(2, '0')}</Txt>
                  </View>
                </View>
                <Txt style={{ fontSize: 12, color: ink(0.55), marginTop: 4, lineHeight: 17 }}>{info.subtitle}</Txt>
              </View>
              <IconCircle size={32} bg={gld(0.1)}>
                <ChevronRight size={15} color={C.goldDark} />
              </IconCircle>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function SheetTitle({ icon = true, title, onClose }: { icon?: boolean; title: string; onClose: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
        {icon && (
          <IconCircle size={32} bg={gld(0.15)}>
            <Ruler size={14} color={C.goldDark} />
          </IconCircle>
        )}
        <Txt display style={{ fontSize: 16, fontWeight: '600', flexShrink: 1 }}>{title}</Txt>
      </View>
      <Pressable onPress={onClose} accessibilityLabel="Close" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
        <X size={15} color={ink(0.5)} />
      </Pressable>
    </View>
  );
}

export function SizeChartModal({ onClose }: { onClose: () => void }) {
  const { t } = useLanguage();
  const cols = ['sizeChartSize', 'sizeChartBust', 'sizeChartWaist', 'sizeChartHip'] as const;
  return (
    <Sheet visible onClose={onClose}>
      <SheetTitle title={t('sizeChartTitle')} onClose={onClose} />
      <Txt style={{ fontSize: 12, color: ink(0.45), marginBottom: 16 }}>{t('sizeChartSubtitle')}</Txt>
      <View style={{ borderRadius: 16, borderWidth: 1, borderColor: gld(0.25), overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', backgroundColor: roy(0.04) }}>
          {cols.map((c, i) => (
            <Txt key={c} style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 12, fontWeight: '600', color: ink(0.7), textTransform: 'uppercase', textAlign: i === 0 ? 'left' : 'right' }}>
              {t(c)}
            </Txt>
          ))}
        </View>
        {standardSizeChart.map((row, i) => (
          <View key={row.size} style={{ flexDirection: 'row', backgroundColor: i % 2 === 1 ? 'rgba(253,246,236,0.6)' : '#fff' }}>
            <Txt style={{ flex: 1, padding: 12, fontWeight: '600' }}>{row.size}</Txt>
            {[row.bust, row.waist, row.hip].map((v, j) => (
              <Txt key={j} style={{ flex: 1, padding: 12, textAlign: 'right', color: ink(0.7) }}>{v}"</Txt>
            ))}
          </View>
        ))}
      </View>
      <Txt style={{ fontSize: 11, color: ink(0.4), marginTop: 12, lineHeight: 17 }}>{t('sizeChartNote')}</Txt>
    </Sheet>
  );
}

export function GuideImageModal({ garment, onClose }: { garment: GarmentType; onClose: () => void }) {
  const info = garmentInfo[garment];
  const [ratio, setRatio] = useState(1);
  useEffect(() => {
    if (info.guideImage) {
      const src = Image.resolveAssetSource(info.guideImage as any);
      if (src?.width && src?.height) setRatio(src.width / src.height);
    }
  }, [info.guideImage]);
  return (
    <Sheet visible onClose={onClose} maxHeight={0.88}>
      <SheetTitle title={`${info.title} Measurement Guide`} onClose={onClose} />
      {info.guideImage ? (
        <View style={{ borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: gld(0.25) }}>
          <Image source={info.guideImage} resizeMode="contain" style={{ width: '100%', aspectRatio: ratio }} />
        </View>
      ) : null}
      <Txt style={{ fontSize: 11, color: ink(0.4), marginTop: 12, lineHeight: 17 }}>All measurements are used with 0.5" ease added for comfort.</Txt>
    </Sheet>
  );
}

export function MeasurementGuideModal({
  garment,
  fields,
  initialPoint,
  onClose,
}: {
  garment: GarmentType;
  fields: GarmentFieldDef[];
  initialPoint?: number;
  onClose: () => void;
}) {
  const info = garmentInfo[garment];
  const initialSide: Side = fields.find((f) => f.point === initialPoint)?.side ?? (diagramPoints[garment][0]?.side || 'front');
  const [side, setSide] = useState<Side>(initialSide);
  const [activePoint, setActivePoint] = useState<number | undefined>(initialPoint);
  const [showTips, setShowTips] = useState(false);
  const sides: Side[] = useMemo(() => Array.from(new Set(diagramPoints[garment].map((p) => p.side))), [garment]);
  const visible = fields.filter((f) => f.side === side).sort((a, b) => a.point - b.point);

  return (
    <Sheet visible onClose={onClose} maxHeight={0.92}>
      <SheetTitle title={`${info.title} measurement guide`} onClose={onClose} />
      {sides.length > 1 && (
        <View style={{ flexDirection: 'row', alignSelf: 'flex-start', borderRadius: 999, backgroundColor: roy(0.05), padding: 4 }}>
          {sides.map((s) => (
            <Pressable key={s} onPress={() => setSide(s)} style={{ paddingHorizontal: 20, paddingVertical: 6, borderRadius: 999, backgroundColor: side === s ? C.gold : 'transparent' }}>
              <Txt style={{ fontSize: 12, fontWeight: '600', textTransform: 'capitalize', color: side === s ? '#fff' : ink(0.5) }}>{s}</Txt>
            </Pressable>
          ))}
        </View>
      )}

      <View style={{ marginTop: 12, borderRadius: 16, backgroundColor: 'rgba(253,246,236,0.6)', borderWidth: 1, borderColor: gld(0.2), paddingVertical: 16, alignItems: 'center' }}>
        <GarmentBodyDiagram garment={garment} side={side} fields={fields} activePoint={activePoint} onPointTap={setActivePoint} width={garment === 'blouse' ? 170 : garment === 'top' ? 150 : 130} />
      </View>
      <Txt style={{ fontSize: 11, textAlign: 'center', color: ink(0.4), marginTop: 8 }}>Tap a number on the figure to jump to that measurement</Txt>

      <View style={{ marginTop: 16, gap: 8 }}>
        {visible.map((field) => {
          const active = field.point === activePoint;
          return (
            <Pressable
              key={field.key}
              onPress={() => setActivePoint(field.point)}
              style={{ flexDirection: 'row', gap: 12, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, borderColor: active ? C.gold : gld(0.15), backgroundColor: active ? gld(0.1) : '#fff' }}
            >
              <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? C.gold : gld(0.15) }}>
                <Txt style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : C.goldDark }}>{field.point}</Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 14, fontWeight: '600' }}>{field.label}</Txt>
                <Txt style={{ fontSize: 12.5, color: ink(0.6), marginTop: 2, lineHeight: 19 }}>{pointInstructions[garment]?.[field.point] ?? field.label}</Txt>
              </View>
            </Pressable>
          );
        })}
      </View>

      {extraReferences[garment]?.length > 0 && (
        <View style={{ marginTop: 20, borderRadius: 16, borderWidth: 1, borderColor: gld(0.15), backgroundColor: 'rgba(253,246,236,0.5)', padding: 14 }}>
          <Txt style={{ fontSize: 12, fontWeight: '600', color: ink(0.7), marginBottom: 8 }}>Extra reference (optional)</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {extraReferences[garment].map((r) => (
              <View key={r.title} style={{ width: '48%', borderRadius: 12, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: gld(0.1) }}>
                <Txt style={{ fontSize: 12, fontWeight: '600' }}>{r.title}</Txt>
                <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 2, lineHeight: 15 }}>{r.note}</Txt>
              </View>
            ))}
          </View>
        </View>
      )}

      <Pressable onPress={() => setShowTips((v) => !v)} style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Info size={13} color={C.goldDark} />
        <Txt style={{ fontSize: 12, fontWeight: '600', color: ink(0.7), flex: 1 }}>Measurement tips</Txt>
        <Txt style={{ fontSize: 11, fontWeight: '600', color: C.goldDark }}>{showTips ? 'Hide' : 'Show'}</Txt>
      </Pressable>
      {showTips && (
        <View style={{ marginTop: 8, gap: 6 }}>
          {measurementTips.map((tip) => (
            <View key={tip} style={{ flexDirection: 'row', gap: 8 }}>
              <Txt style={{ color: C.goldDark }}>•</Txt>
              <Txt style={{ fontSize: 12, color: ink(0.6), lineHeight: 19, flex: 1 }}>{tip}</Txt>
            </View>
          ))}
        </View>
      )}
      <Txt style={{ fontSize: 11, color: ink(0.4), marginTop: 16, lineHeight: 17 }}>{easeNote}</Txt>
    </Sheet>
  );
}