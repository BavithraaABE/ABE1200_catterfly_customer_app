// LOCATION: src/components/DesignReferenceUpload.tsx   (NEW file)
// "Upload your own design" panel used inside a customisation step (Pattern / Neckline / Sleeve / Pant):
// reference images from the phone gallery + optional instructions, saved against the order, reviewed by CATTERFLY.
import React from 'react';
import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, Info, Trash2, X } from 'lucide-react-native';
import { Alert, Image, Pressable, View } from 'react-native';
import { useDesignStudio } from '../contexts/DesignStudioContext';
import { MAX_REFERENCES_PER_CATEGORY, REFERENCE_DISCLAIMER, REVIEW_NOTICE, studioCategory, type StudioCategoryKey } from '../data/designStudio';
import { C, gld, ink, shadow } from '../theme';
import { Field, Txt } from '../ui';

export function DesignReferenceUpload({ catKey }: { catKey: StudioCategoryKey }) {
  const studio = useDesignStudio();
  const cat = studioCategory(catKey);
  const e = studio.entries[catKey];
  const room = MAX_REFERENCES_PER_CATEGORY - e.references.length;

  const pickFromGallery = async () => {
    if (room <= 0) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Gallery access needed', 'Allow photo access in your phone settings to upload a design reference.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85, allowsMultipleSelection: true, selectionLimit: room });
    if (res.canceled) return;
    const added = studio.addReferences(catKey, res.assets.map((a) => ({ uri: a.uri, fileName: a.fileName })));
    if (added < res.assets.length) Alert.alert('Limit reached', `You can add up to ${MAX_REFERENCES_PER_CATEGORY} reference images for ${cat.short.toLowerCase()}.`);
  };

  return (
    <View>
      <View style={{ borderRadius: 14, backgroundColor: '#fffbeb', borderWidth: 1, borderColor: gld(0.5), padding: 13, flexDirection: 'row', gap: 8 }}>
        <Info size={15} color={C.goldDark} style={{ marginTop: 1 }} />
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 12, fontWeight: '700', color: C.royalDark }}>These are design references</Txt>
          <Txt style={{ fontSize: 11.5, color: ink(0.65), lineHeight: 17, marginTop: 3 }}>{REFERENCE_DISCLAIMER}</Txt>
          <Txt style={{ fontSize: 11.5, color: ink(0.65), lineHeight: 17, marginTop: 4 }}>{REVIEW_NOTICE}</Txt>
        </View>
      </View>

      <Txt style={{ fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, color: ink(0.4), marginTop: 18, marginBottom: 6 }}>
        Reference images ({e.references.length}/{MAX_REFERENCES_PER_CATEGORY})
      </Txt>
      <Txt style={{ fontSize: 11.5, color: ink(0.5), marginBottom: 10 }}>{cat.uploadHint}</Txt>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {e.references.map((r) => (
          <View key={r.id} style={[{ width: 98, height: 118, borderRadius: 14, overflow: 'hidden', backgroundColor: gld(0.1) }, shadow(2, C.royal, 0.1)]}>
            <Image source={{ uri: r.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            <Pressable onPress={() => studio.removeReference(catKey, r.id)} hitSlop={6} accessibilityLabel="Remove image" style={{ position: 'absolute', top: 5, right: 5, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(38,5,48,0.75)', alignItems: 'center', justifyContent: 'center' }}>
              <X size={13} color="#fff" />
            </Pressable>
          </View>
        ))}
        {room > 0 && (
          <Pressable onPress={pickFromGallery} style={{ width: 98, height: 118, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: gld(0.45), backgroundColor: gld(0.05), alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <ImagePlus size={20} color={C.goldDark} />
            <Txt style={{ fontSize: 11, fontWeight: '600', color: ink(0.55), textAlign: 'center' }}>Add from gallery</Txt>
          </Pressable>
        )}
      </View>

      <Txt style={{ fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, color: ink(0.4), marginTop: 22, marginBottom: 8 }}>Design instructions (optional)</Txt>
      <Field
        value={e.instructions}
        onChangeText={(v) => studio.setInstructions(catKey, v)}
        placeholder={`Anything the tailor should know about this ${cat.short.toLowerCase()}…`}
        multiline
        maxLength={400}
        style={{ minHeight: 96 }}
      />
      <Txt style={{ fontSize: 10.5, color: ink(0.4), textAlign: 'right', marginTop: 4 }}>{e.instructions.length}/400</Txt>

      {e.references.length > 0 && (
        <Pressable onPress={() => studio.clearReferences(catKey)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
          <Trash2 size={13} color={ink(0.45)} />
          <Txt style={{ fontSize: 11.5, color: ink(0.5), fontWeight: '600' }}>Remove all images</Txt>
        </Pressable>
      )}
    </View>
  );
}