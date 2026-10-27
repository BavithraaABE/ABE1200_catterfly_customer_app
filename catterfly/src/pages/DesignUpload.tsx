import React from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Crown, ImageIcon, ImagePlus, Sparkles, X } from 'lucide-react-native';
import { Image, Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { useUpload, type PickedPhoto } from '../contexts/UploadContext';
import { useLanguage } from '../contexts/LanguageContext';
import { C, gld, ink, shadow } from '../theme';
import { Button, Hairline, Spinner, Txt } from '../ui';

async function pickFrom(source: 'camera' | 'gallery'): Promise<PickedPhoto[]> {
  const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return [];
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.9, allowsMultipleSelection: source === 'gallery' };
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (result.canceled) return [];
  return result.assets.map((a) => ({ uri: a.uri, fileName: a.fileName, mimeType: a.mimeType, width: a.width, height: a.height }));
}

export default function DesignUpload() {
  const { images, analyzing, analysisResult, error, addImages, removeImage, runAnalysis } = useUpload();
  const { t } = useLanguage();

  const pick = async (source: 'camera' | 'gallery') => {
    const photos = await pickFrom(source);
    if (photos.length) await addImages(photos);
  };

  const UploadTile = ({ icon: Icon, label, onPress }: { icon: any; label: string; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      style={{ flex: 1, height: 128, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: gld(0.4), backgroundColor: gld(0.05), alignItems: 'center', justifyContent: 'center', gap: 10 }}
    >
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={17} color={C.goldDark} />
      </View>
      <Txt style={{ fontSize: 12, fontWeight: '500', color: ink(0.6) }}>{label}</Txt>
    </Pressable>
  );

  return (
    <Page title={t('designUploadTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 40 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
          <Crown size={13} color="#fff" />
        </View>
        <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.5, textTransform: 'uppercase', color: C.goldDark }}>{t('designUploadCuratedBy')}</Txt>
      </View>
      <Txt style={{ fontSize: 14, color: ink(0.6), lineHeight: 21 }}>
        {t('designUploadIntroPart1')} <Txt style={{ color: C.goldDark, fontWeight: '600' }}>{t('designUploadIntroHighlight')}</Txt>.
      </Txt>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 24 }}>
        <Hairline colors={['transparent', gld(0.4)]} style={{ flex: 1 }} />
        <Sparkles size={11} color={gld(0.7)} />
        <Hairline colors={[gld(0.4), 'transparent']} style={{ flex: 1 }} />
      </View>

      <View style={{ marginTop: 24 }}>
        <Txt style={{ fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, color: ink(0.4), marginBottom: 10 }}>{t('designUploadAddPhoto')}</Txt>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <UploadTile icon={Camera} label={t('designUploadCamera')} onPress={() => pick('camera')} />
          <UploadTile icon={ImagePlus} label={t('designUploadGallery')} onPress={() => pick('gallery')} />
        </View>
      </View>

      {images.length > 0 && (
        <View style={{ marginTop: 28 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Txt style={{ fontSize: 11, fontWeight: '600', textTransform: 'uppercase', color: ink(0.4) }}>
              {images.length} {images.length === 1 ? t('designUploadPhotoSingular') : t('designUploadPhotoPlural')} {t('designUploadAdded')}
            </Txt>
            <Txt style={{ fontSize: 11, fontWeight: '500', color: gld(0.8) }}>{t('designUploadReadyForAnalysis')}</Txt>
          </View>
          <View style={{ gap: 8 }}>
            {images.map((img) => (
              <View key={img.id} style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.1), paddingHorizontal: 14, paddingVertical: 12 }, shadow(2, C.royal, 0.06)]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 12, overflow: 'hidden', backgroundColor: gld(0.1), alignItems: 'center', justifyContent: 'center' }}>
                    {img.data ? (
                      <Image source={{ uri: `data:${img.mediaType};base64,${img.data}` }} style={{ width: '100%', height: '100%' }} />
                    ) : (
                      <ImageIcon size={15} color={C.goldDark} />
                    )}
                  </View>
                  <Txt numberOfLines={1} style={{ fontSize: 14, flexShrink: 1 }}>{img.name}</Txt>
                </View>
                <Pressable onPress={() => removeImage(img.id)} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }}>
                  <X size={15} color={ink(0.4)} />
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={{ marginTop: 32 }}>
        <Button fullWidth disabled={images.length === 0 || analyzing} onPress={runAnalysis}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {analyzing ? <Spinner size={14} width={2} color="#fff" /> : <Sparkles size={14} color="rgba(255,255,255,0.9)" />}
            <Txt style={{ color: analyzing ? '#fff' : undefined, fontWeight: '600', fontSize: 15 }}>{analyzing ? t('designUploadAnalyzing') : t('designUploadRunAnalysis')}</Txt>
          </View>
        </Button>
      </View>

      {error && (
        <View style={{ marginTop: 16, borderRadius: 12, backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca', paddingHorizontal: 16, paddingVertical: 12 }}>
          <Txt style={{ fontSize: 13, color: '#b91c1c' }}>{error}</Txt>
        </View>
      )}

      {analysisResult && (
        <View style={[{ marginTop: 24, borderRadius: 20, backgroundColor: gld(0.06), borderWidth: 1, borderColor: gld(0.4), padding: 20 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={13} color="#fff" />
            </View>
            <Txt style={{ fontSize: 12, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase' }}>{t('designUploadAiStyleAnalysis')}</Txt>
          </View>
          <Txt style={{ fontSize: 14, color: ink(0.7), lineHeight: 21 }}>{analysisResult}</Txt>
        </View>
      )}
    </Page>
  );
}
