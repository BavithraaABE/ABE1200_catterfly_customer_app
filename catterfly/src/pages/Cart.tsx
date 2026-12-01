import React, { useState } from 'react';
import { ChevronRight, ClipboardList, Eye, ShoppingCart, X } from 'lucide-react-native';
import { Alert, Image, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { resolveCatalogImage } from '../lib/catalogImages';
import type { Design } from '../types';
import { AppShell } from '../components/layout';
import { MaterialCartCard, StitchCartCard } from '../components/CartItemCards'; // NEW: item-level cards
import { cartItemKind, cartSummary } from '../lib/cartItems'; // NEW
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { useSummaryText } from '../lib/orderSummary';
import { C, ink, roy } from '../theme';
import { Button, Card, Sheet, Txt } from '../ui';

export default function Cart() {
  const navigate = useNavigate();
  const { items, updateQuantity, removeFromCart, selectDesign, setOrderMode, setMeasurementOption } = useCart();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [viewing, setViewing] = useState<Design | null>(null);
  const x = useSummaryText();
  // Tap menu: "View this design" / "View order summary"
  const [menuFor, setMenuFor] = useState<Design | null>(null);
  const openMenu = (d: Design) => setMenuFor(d);
  const summary = cartSummary(items);
  const confirmRemove = (d: Design) =>
    Alert.alert('Remove from cart?', d.name, [{ text: 'Keep', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => removeFromCart(d.id) }]);
  // Edit customisation: reopens the customise flow with THIS item's choices (and uploads) filled in. Catalogue designs reopen their design page.
  const editCustomisation = (d: Design) => (d.customSelection ? navigate(`/customize/chudi?edit=${encodeURIComponent(d.id)}`) : d.isCustom ? setViewing(d) : navigate(`/designs/${d.id}`));

  // Custom (customer-built) designs have no catalogue page, so show their own detail view.
  const openDesign = (d: Design) => (d.isCustom ? setViewing(d) : d.isMaterialPurchase && d.materialId ? navigate(`/materials/${d.materialId}`) : navigate(`/designs/${d.id}`));

  const orderNow = (designId: string) => {
    const item = items.find((i) => i.design.id === designId);
    if (!item) return;
    selectDesign(item.design); // resets the order mode ...
    // Material-only purchase: unstitched fabric is NOT tied to tailoring availability -> skip the serviceability check, go to Checkout.
    if (cartItemKind(item.design) === 'material') {
      setMeasurementOption(null);
      setOrderMode('material'); // ... so set "material only" afterwards
      navigate('/checkout');
      return;
    }
    navigate('/serviceability');
  };

  return (
    <AppShell title={t('cartTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}>
      {items.length === 0 ? (
        <View style={{ alignItems: 'center', paddingVertical: 80 }}>
          <ShoppingCart size={32} color={ink(0.2)} />
          <Txt style={{ fontSize: 14, color: ink(0.4), marginTop: 12 }}>{t('cartEmpty')}</Txt>
          <Button style={{ marginTop: 20 }} onPress={() => navigate('/designs')}>{t('homeExploreDesigns')}</Button>
        </View>
      ) : (
        <>
          <View style={{ borderRadius: 14, backgroundColor: roy(0.05), paddingHorizontal: 14, paddingVertical: 10, marginBottom: 12 }}>
            <Txt style={{ fontSize: 12, fontWeight: '700', color: C.royal }}>
              {items.length} item{items.length === 1 ? '' : 's'} · {summary.material} material only · {summary.stitch} with stitching
            </Txt>
            <Txt style={{ fontSize: 11, color: ink(0.55), marginTop: 2, lineHeight: 16 }}>One cart for everything. Stitching, measurements and design choices belong to each item separately.</Txt>
          </View>
          <View style={{ gap: 12 }}>
            {items.map((item) => {
              const d = item.design;
              return cartItemKind(d) === 'material' ? (
                <MaterialCartCard
                  key={d.id}
                  item={item}
                  onOpen={() => openDesign(d)}
                  onEdit={() => (d.materialId ? navigate(`/materials/${d.materialId}`) : openDesign(d))}
                  onRemove={() => confirmRemove(d)}
                  onQuantity={(n: number) => updateQuantity(d.id, n)}
                  onOrder={(blocked: boolean) => (blocked ? Alert.alert('Material not available', 'Please check this material’s availability or reduce the quantity before ordering.') : orderNow(d.id))}
                />
              ) : (
                <StitchCartCard
                  key={d.id}
                  item={item}
                  onOpen={() => openMenu(d)}
                  onEdit={() => editCustomisation(d)}
                  onRemove={() => confirmRemove(d)}
                  onOrder={() => orderNow(d.id)}
                />
              );
            })}
          </View>
          <Txt style={{ fontSize: 11, color: ink(0.4), textAlign: 'center', marginTop: 14 }}>{x('holdHint')}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, paddingHorizontal: 4 }}>
            <Txt style={{ fontSize: 14, color: ink(0.6) }}>{t('cartSubtotal')}</Txt>
            <Txt display style={{ fontSize: 18, fontWeight: '600' }}>₹{summary.total.toLocaleString('en-IN')}</Txt>
          </View>
        </>
      )}

      <Sheet visible={!!menuFor} onClose={() => setMenuFor(null)} scroll={false}>
        {menuFor && (
          <View style={{ gap: 10 }}>
            <Txt numberOfLines={1} style={{ fontSize: 15, fontWeight: '700', marginBottom: 4 }}>{menuFor.name}</Txt>
            <Pressable
              onPress={() => { const d = menuFor; setMenuFor(null); openDesign(d); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1, borderColor: roy(0.12), paddingHorizontal: 14, paddingVertical: 14 }}
            >
              <Eye size={18} color={C.royal} />
              <Txt style={{ flex: 1, fontSize: 14, fontWeight: '600' }}>{x('viewDesign')}</Txt>
              <ChevronRight size={16} color={ink(0.3)} />
            </Pressable>
            <Pressable
              onPress={() => { const d = menuFor; setMenuFor(null); navigate(`/order-summary/${d.id}`); }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1, borderColor: roy(0.12), paddingHorizontal: 14, paddingVertical: 14 }}
            >
              <ClipboardList size={18} color={C.royal} />
              <Txt style={{ flex: 1, fontSize: 14, fontWeight: '600' }}>{x('viewSummary')}</Txt>
              <ChevronRight size={16} color={ink(0.3)} />
            </Pressable>
            <Button variant="outline" fullWidth onPress={() => setMenuFor(null)}>{x('cancel')}</Button>
          </View>
        )}
      </Sheet>

      <Modal visible={!!viewing} animationType="slide" onRequestClose={() => setViewing(null)}>
        {viewing && (
          <View style={{ flex: 1, backgroundColor: C.ivory, paddingTop: insets.top }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 }}>
              <Txt numberOfLines={1} style={{ flex: 1, fontSize: 17, fontWeight: '700' }}>{viewing.name}</Txt>
              <Pressable onPress={() => setViewing(null)} accessibilityLabel={t('cartClose')} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.15), alignItems: 'center', justifyContent: 'center' }}>
                <X size={18} color={C.royal} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 100, gap: 16 }}>
              <Txt style={{ fontSize: 13, fontWeight: '700', color: ink(0.6) }}>{t('cartPreview')}</Txt>
              {(viewing.customImages?.length ? viewing.customImages : viewing.customImageUri ? [viewing.customImageUri] : []).map((uri, i) => (
                <Image key={i} source={{ uri }} resizeMode="cover" style={{ width: '100%', height: 420, borderRadius: 20, backgroundColor: ink(0.05) }} />
              ))}
              <Txt style={{ fontSize: 13, fontWeight: '700', color: ink(0.6), marginTop: 8 }}>{t('cartYourChoices')}</Txt>
              {viewing.customDetails?.map((d, i) => {
                const src = d.image ? resolveCatalogImage(d.image) : undefined;
                return (
                  <Card key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    {src ? <Image source={src} resizeMode="cover" style={{ width: 56, height: 56, borderRadius: 12 }} /> : null}
                    <View style={{ flex: 1 }}>
                      <Txt style={{ fontSize: 11, color: ink(0.5) }}>{d.label}</Txt>
                      <Txt style={{ fontSize: 14, fontWeight: '600' }}>{d.value}</Txt>
                    </View>
                  </Card>
                );
              })}
              <Txt style={{ fontSize: 16, fontWeight: '700', color: C.goldDark }}>₹{viewing.price.toLocaleString('en-IN')}</Txt>
            </ScrollView>
            <View style={{ position: 'absolute', left: 20, right: 20, bottom: insets.bottom + 16 }}>
              <Button fullWidth onPress={() => { const d = viewing; setViewing(null); orderNow(d.id); }}>{t('cartOrderThis')}</Button>
            </View>
          </View>
        )}
      </Modal>
    </AppShell>
  );
}