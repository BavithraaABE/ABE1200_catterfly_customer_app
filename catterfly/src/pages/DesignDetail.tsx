// LOCATION: src/pages/DesignDetail.tsx   (REPLACE the existing file)
// CHANGE: catalogue Chudi designs show their material ID (e.g. CF-MC-01) as the title and Design ID instead of the descriptive name.
import React, { useEffect, useState } from 'react';
import { Heart, Share2 } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { Page } from '../components/layout';
import { DesignThumb, DesignGallery } from '../components/catalog';
import { useCatalogue } from '../contexts/CatalogueContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useMaterials } from '../contexts/MaterialContext';
import { fabricCatalogue } from '../data/customize';
import { isSelectable } from '../lib/materialCatalogue';
import { shareDesignLink } from '../lib/shareDesign';
import { chudiMaterialId, designLabel } from '../lib/designLabel';
import { useNavigate, useParams } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Badge, Button, Txt } from '../ui';

export default function DesignDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { designs } = useCatalogue();
  const { selectDesign, addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { t } = useLanguage();
  const { materials, status: materialStatus } = useMaterials();
  const [toast, setToast] = useState<string | null>(null);
  const design = designs.find((d) => d.id === id);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2000);
    return () => clearTimeout(timer);
  }, [toast]);

  if (!design) return null;

  const startOrder = () => {
    selectDesign(design);
    navigate('/serviceability');
  };
  const handleAddToCart = () => {
    addToCart(design);
    setToast(t('addedToCart'));
  };
  // Share = app-generated link only (text + link, never the catalogue image).
  const handleShare = async () => {
    const result = await shareDesignLink(design);
    if (result === 'copied') setToast(t('linkCopied'));
    else if (result === 'failed') setToast(t('shareFailed'));
  };
  const wishlisted = isWishlisted(design.id);

  // Recommended materials come from the live Admin catalogue: never show one that was removed, flag ones that are out of stock.
  const recommended = (design.recommendedFabricIds ?? [])
    .map((fid) => {
      const variants = materials.filter((m) => m.fabricId === fid);
      const name = variants[0]?.fabricType ?? fabricCatalogue.find((f) => f.id === fid)?.name ?? fid;
      if (materialStatus !== 'ready') return { fid, name, state: 'unknown' as const };
      if (variants.length === 0) return null; // no longer in the catalogue
      return { fid, name, state: variants.some(isSelectable) ? ('in' as const) : ('out' as const) };
    })
    .filter((x): x is { fid: string; name: string; state: 'in' | 'out' | 'unknown' } => !!x);

  const infoRows: { label: string; content: React.ReactNode }[] = [];
  if (design.designCode) infoRows.push({ label: 'Design ID', content: <Txt mono style={{ fontSize: 13, fontWeight: '700', letterSpacing: 0.4 }}>{design.category === 'Chudi' && !design.isCustom ? chudiMaterialId(design) : design.designCode}</Txt> });
  if (design.suitableGarment) infoRows.push({ label: 'Suitable Garment', content: <Txt style={{ fontSize: 13, fontWeight: '600' }}>{design.suitableGarment}</Txt> });
  if (recommended.length > 0) {
    infoRows.push({
      label: 'Recommended Material',
      content: (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {recommended.map((r) => (
            <View key={r.fid} style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: r.state === 'out' ? 'rgba(239,68,68,0.08)' : roy(0.08) }}>
              <Txt style={{ fontSize: 11, fontWeight: '500', color: r.state === 'out' ? C.red : C.royal }}>{r.name}{r.state === 'out' ? ' · Out of Stock' : ''}</Txt>
            </View>
          ))}
        </View>
      ),
    });
  }
  if (design.availableOptions?.length) {
    infoRows.push({
      label: 'Available Options',
      content: (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {design.availableOptions.map((o) => (
            <View key={o} style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: gld(0.14) }}>
              <Txt style={{ fontSize: 11, fontWeight: '500', color: C.goldDark }}>{o}</Txt>
            </View>
          ))}
        </View>
      ),
    });
  }

  return (
    <Page
      header={
        <View>
          {toast && (
            <View style={{ position: 'absolute', top: -8, alignSelf: 'center', zIndex: 50, borderRadius: 999, backgroundColor: C.royalDark, paddingHorizontal: 16, paddingVertical: 8 }}>
              <Txt style={{ color: '#fdf6ec', fontSize: 12, fontWeight: '500' }}>{toast}</Txt>
            </View>
          )}
          <TopHeaderRow title={t('designDetailTitle')} onShare={design.isCustom ? undefined : handleShare} />
        </View>
      }
      bottom={
        <View style={{ gap: 10 }}>
          <Button fullWidth onPress={startOrder}>
            {design.category === 'Chudi' ? 'Start Customization' : t('designDetailOrderThis')}
          </Button>
          <Button fullWidth variant="outline" onPress={handleAddToCart}>{t('addToCart')}</Button>
        </View>
      }
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 }}
    >
      <View>
        {design.images ? <DesignGallery design={design} /> : <DesignThumb design={design} style={{ height: 288, width: '100%' }} />}
        <Pressable
          onPress={() => toggleWishlist(design)}
          style={{ position: 'absolute', bottom: 12, right: 12, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' }}
        >
          <Heart size={16} color={C.blush} fill={wishlisted ? C.blush : 'transparent'} />
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 }}>
        <Badge tone="royal">{design.category}</Badge>
        {design.aiPick && <Badge tone="gold">{t('designDetailAiRecommended')}</Badge>}
        {design.trending && <Badge tone="blush">{t('designDetailTrending')}</Badge>}
      </View>
      <Txt display style={{ fontSize: 20, fontWeight: '600', marginTop: 12 }}>{designLabel(design)}</Txt>
      <Txt style={{ color: C.goldDark, fontSize: 18, fontWeight: '700', marginTop: 4 }}>₹{design.price.toLocaleString('en-IN')}</Txt>
      <Txt style={{ fontSize: 14, color: ink(0.6), lineHeight: 21, marginTop: 12 }}>{t('designDetailDescription')}</Txt>
      {infoRows.length > 0 && (
        <View style={{ marginTop: 18, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.08), padding: 14, gap: 14 }}>
          {infoRows.map((r) => (
            <View key={r.label} style={{ gap: 6 }}>
              <Txt style={{ fontSize: 11, color: ink(0.5), letterSpacing: 0.4 }}>{r.label}</Txt>
              {r.content}
            </View>
          ))}
        </View>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
        {design.tags.map((tag) => (
          <View key={tag} style={{ borderRadius: 999, backgroundColor: 'rgba(184,87,122,0.1)', paddingHorizontal: 12, paddingVertical: 4 }}>
            <Txt style={{ fontSize: 11, color: C.blush }}>{tag}</Txt>
          </View>
        ))}
      </View>
    </Page>
  );
}

function TopHeaderRow({ title, onShare }: { title: string; onShare?: () => void }) {
  const navigate = useNavigate();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: 'rgba(253,246,236,0.95)', borderBottomWidth: 1, borderBottomColor: roy(0.08) }}>
      <BackBtn onPress={() => navigate(-1)} />
      <Txt display style={{ fontSize: 16, fontWeight: '600' }}>{title}</Txt>
      {onShare ? (
        <Pressable onPress={onShare} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
          <Share2 size={16} color={C.royal} />
        </Pressable>
      ) : (
        <View style={{ width: 36, height: 36 }} />
      )}
    </View>
  );
}
import { BackButton as BackBtn } from '../components/layout';