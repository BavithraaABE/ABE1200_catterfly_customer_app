// LOCATION: src/components/ZoomableImageModal.tsx   (NEW file)
// Full-screen image viewer with zoom: pinch (iOS), +/- buttons and double-tap (iOS + Android), drag to pan, swipe between photos.
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Minus, Plus, X } from 'lucide-react-native';
import { ProtectedImage } from './catalog';
import { resolveCatalogImage } from '../lib/catalogImages';
import { C } from '../theme';
import { Txt } from '../ui';

const LEVELS = [1, 1.75, 2.5, 3.5];

function ZoomPage({ image, w, h, level, onDoubleTap }: { image: string; w: number; h: number; level: number; onDoubleTap: () => void }) {
  // bundled catalogue filename, or a direct URI (https / file / data) such as an AI-generated preview
  const src = /^(https?:|file:|data:|content:)/i.test(image) ? { uri: image } : resolveCatalogImage(image);
  const last = useRef(0);
  const tap = () => {
    const now = Date.now();
    if (now - last.current < 280) onDoubleTap();
    last.current = now;
  };
  const size = { width: w * level, height: h * level };
  return (
    <View style={{ width: w, height: h }}>
      {/* iOS gets native pinch via maximumZoomScale; everywhere the level buttons / double-tap resize the image inside a pannable frame */}
      <ScrollView horizontal bounces={false} showsHorizontalScrollIndicator={false} contentContainerStyle={{ minWidth: w }} scrollEnabled={level > 1} nestedScrollEnabled>
        <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={{ minHeight: h, justifyContent: 'center' }} scrollEnabled={level > 1} nestedScrollEnabled maximumZoomScale={Platform.OS === 'ios' ? 4 : 1} minimumZoomScale={1}>
          <Pressable onPress={tap}>
            {src ? <ProtectedImage source={src} resizeMode="contain" style={size} /> : <View style={size} />}
          </Pressable>
        </ScrollView>
      </ScrollView>
    </View>
  );
}

export function ZoomableImageModal({ images, startIndex = 0, visible, onClose }: { images: string[]; startIndex?: number; visible: boolean; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(startIndex);
  const [level, setLevel] = useState(0); // index into LEVELS
  const pager = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (visible) {
      setIndex(startIndex);
      setLevel(0);
      setTimeout(() => pager.current?.scrollTo({ x: startIndex * width, animated: false }), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, startIndex]);

  const zoomIn = () => setLevel((l) => Math.min(LEVELS.length - 1, l + 1));
  const zoomOut = () => setLevel((l) => Math.max(0, l - 1));
  const toggle = () => setLevel((l) => (l === 0 ? 2 : 0));
  const btn = { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center' as const, justifyContent: 'center' as const };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#0b0610' }}>
        <ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          scrollEnabled={level === 0}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => { setIndex(Math.round(e.nativeEvent.contentOffset.x / width)); setLevel(0); }}
        >
          {images.map((img, i) => (
            <ZoomPage key={`${img}-${i}`} image={img} w={width} h={height} level={i === index ? LEVELS[level] : 1} onDoubleTap={toggle} />
          ))}
        </ScrollView>

        <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: 'space-between' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 48, paddingHorizontal: 16 }}>
            <Txt style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>{images.length > 1 ? `${index + 1} / ${images.length}` : ''}</Txt>
            <Pressable onPress={onClose} accessibilityLabel="Close" style={btn}><X size={20} color="#fff" /></Pressable>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, paddingBottom: 40 }}>
            <Pressable onPress={zoomOut} accessibilityLabel="Zoom out" disabled={level === 0} style={[btn, { opacity: level === 0 ? 0.4 : 1 }]}><Minus size={20} color="#fff" /></Pressable>
            <Txt style={{ color: C.goldLight, fontSize: 12, fontWeight: '600', minWidth: 40, textAlign: 'center' }}>{`${LEVELS[level]}×`}</Txt>
            <Pressable onPress={zoomIn} accessibilityLabel="Zoom in" disabled={level === LEVELS.length - 1} style={[btn, { opacity: level === LEVELS.length - 1 ? 0.4 : 1 }]}><Plus size={20} color="#fff" /></Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}