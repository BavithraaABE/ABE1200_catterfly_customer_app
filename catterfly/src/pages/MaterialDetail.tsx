// LOCATION: src/pages/MaterialDetail.tsx   (REPLACE the existing file)   — route /materials/:id
// CHANGE: tailoring availability (Admin-managed capacity + delivery timeline) is shown on this page and is independent of material stock.
//         CUSTOMISE & STITCH is only offered when tailoring is available; otherwise the customer is told why and BUY MATERIAL / ADD TO CART
//         stay fully available (material-only purchase never depends on tailoring capacity).
// Product page for one unstitched material from the live Material Catalogue (opened from Shop Materials).
// Shows: photos (tap to zoom), Material ID, name, fabric type, colour & print, border, top / bottom / dupatta, quantity & dimensions,
//        description, price + applicable offers, stock availability.
// Three clear purchase options (unified cart — one cart for all of them):
//   ADD TO CART         -> adds the material (material only) to the shared cart and stays on the page.
// Two clear purchase options:
//   BUY MATERIAL        -> adds the unstitched material to the cart and goes straight to checkout (no stitching, no measurements).
//   CUSTOMISE & STITCH  -> opens the Custom Chudi (Shop & Stitch) flow with this material already chosen: design -> measurements -> review.
import React, { useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { Maximize2, Minus, Plus, ShoppingBag, Tag } from 'lucide-react-native';
import { Page } from '../components/layout';
import { ProtectedImage } from '../components/catalog';
import { ZoomableImageModal } from '../components/ZoomableImageModal';
import { useCart } from '../contexts/CartContext';
import { useMaterials } from '../contexts/MaterialContext';
import { useOffers } from '../contexts/OffersContext';
import { useTailoring } from '../contexts/TailoringCapacityContext';
import { TailoringAvailabilityCard } from '../components/TailoringAvailability';
import { resolveCatalogImage } from '../lib/catalogImages';
import { availabilityOf, materialToDesign, type Material } from '../lib/materialCatalogue';
import { discountPct, fabricCategoryOf, printTypeOf } from '../lib/materialSearch';
import { offerBenefit } from '../lib/offerRules';
import { colorById } from '../data/colors';
import { useNavigate, useParams } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Badge, Button, Txt } from '../ui';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

function Gallery({ material }: { material: Material }) {
  const { width: winW } = useWindowDimensions();
  const w = winW - 40;
  const h = w * 1.05;
  const images = useMemo(() => Array.from(new Set([material.image, ...(material.images ?? [])].filter(Boolean))), [material]);
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const goTo = (i: number) => { setActive(i); scroller.current?.scrollTo({ x: i * w, animated: true }); };

  return (
    <View>
      <View style={{ width: w, height: h, borderRadius: 16, overflow: 'hidden', backgroundColor: '#f4edf1' }}>
        <ScrollView ref={scroller} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setActive(Math.round(e.nativeEvent.contentOffset.x / w))}>
          {images.map((img, i) => {
            const src = resolveCatalogImage(img);
            return (
              <Pressable key={`${img}-${i}`} onPress={() => setZoomOpen(true)} accessibilityLabel="Zoom image">
                {src ? <ProtectedImage source={src} resizeMode="cover" style={{ width: w, height: h }} /> : <View style={{ width: w, height: h }} />}
              </Pressable>
            );
          })}
        </ScrollView>
        <View pointerEvents="none" style={{ position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(38,5,48,0.7)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
          <Maximize2 size={11} color={C.goldLight} />
          <Txt style={{ color: C.goldLight, fontSize: 10, fontWeight: '600' }}>Tap to zoom</Txt>
        </View>
        {images.length > 1 && (
          <View pointerEvents="none" style={{ position: 'absolute', bottom: 8, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
            {images.map((_, i) => <View key={i} style={{ height: 6, width: i === active ? 16 : 6, borderRadius: 3, backgroundColor: i === active ? C.gold : 'rgba(255,255,255,0.7)' }} />)}
          </View>
        )}
      </View>
      {images.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12 }} contentContainerStyle={{ gap: 8, paddingBottom: 4 }}>
          {images.map((img, i) => (
            <Pressable key={`${img}-t${i}`} onPress={() => goTo(i)} style={{ width: 56, height: 56, borderRadius: 12, overflow: 'hidden', borderWidth: 2, borderColor: active === i ? C.gold : 'transparent' }}>
              {resolveCatalogImage(img) && <ProtectedImage source={resolveCatalogImage(img)} resizeMode="cover" style={{ width: '100%', height: '100%' }} />}
            </Pressable>
          ))}
        </ScrollView>
      )}
      <ZoomableImageModal images={images} startIndex={active} visible={zoomOpen} onClose={() => setZoomOpen(false)} />
    </View>
  );
}

export default function MaterialDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { materials, status, getMaterial, verifyMaterial } = useMaterials();
  const { offers } = useOffers();
  const { tailoringFor, verifyTailoring, status: tailoringStatus } = useTailoring();
  const { addToCart, updateQuantity, isInCart, items, selectDesign, setOrderMode, setMeasurementOption, clearCart } = useCart();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState<'buy' | 'cart' | 'stitch' | null>(null);
  const material = getMaterial(id);

  if (!material) {
    return (
      <Page title="Material Details" contentStyle={{ padding: 24, alignItems: 'center' }}>
        <Txt style={{ color: C.royal, fontWeight: '700', fontSize: 15, marginTop: 60 }}>
          {status === 'loading' ? 'Loading…' : status === 'unavailable' ? 'Materials temporarily unavailable' : 'This material is no longer available'}
        </Txt>
        <Button style={{ marginTop: 20 }} onPress={() => navigate('/materials', { replace: true })}>Back to materials</Button>
      </Page>
    );
  }

  const availability = availabilityOf(material);
  const out = availability === 'out_of_stock';
  const maxQty = Math.max(1, Math.min(material.quantity, 20));
  const quantity = Math.min(qty, maxQty);
  const unit = material.priceUnit.replace(/^per /, '');
  const off = discountPct(material);
  const total = material.price * quantity;
  const tailoring = tailoringFor('chudi');
  const canStitch = tailoring.canStitch;
  const colours = material.colourIds.map((cid) => colorById(cid)).filter(Boolean) as { id: string; name: string; hex: string }[];
  const stockColor = out ? '#c2414b' : availability === 'low_stock' ? '#b7791f' : '#16845b';
  const stockText = out ? 'Out of stock' : availability === 'low_stock' ? `Few left — only ${material.quantity} ${unit}${material.quantity === 1 ? '' : 's'}` : 'In stock';

  const now = Date.now();
  const offerRows = offers
    .filter((o) => !o.expiresAt || o.expiresAt > now)
    .map((o) => ({ offer: o, benefit: offerBenefit(o.code, total, 'Chudi') }))
    .filter((r) => r.benefit.lockedBy !== 'category');

  const rows: { label: string; value: string }[] = [
    { label: 'Material ID', value: material.id },
    { label: 'Fabric type', value: material.fabricType },
    { label: 'Fabric category', value: fabricCategoryOf(material) },
    { label: 'Design / print', value: printTypeOf(material) },
    ...(material.border ? [{ label: 'Border', value: material.border }] : []),
    ...(material.top ? [{ label: 'Top', value: material.top }] : []),
    ...(material.bottom ? [{ label: 'Bottom', value: material.bottom }] : []),
    ...(material.dupatta ? [{ label: 'Dupatta', value: material.dupatta }] : []),
    ...(material.dimensions ? [{ label: 'Dimensions', value: material.dimensions }] : []),
    ...(!out ? [{ label: 'Available quantity', value: `${material.quantity} ${unit}${material.quantity === 1 ? '' : 's'}` }] : []),
  ];

  // Live re-check right before committing: stock must exist AND cover the quantity asked for.
  const confirmStock = async (needed: number): Promise<boolean> => {
    const r = await verifyMaterial(material.id);
    if (!r.ok) {
      Alert.alert(
        r.reason === 'unavailable' ? 'Can’t check stock right now' : 'Material no longer available',
        r.reason === 'unavailable'
          ? 'We couldn’t confirm the material is in stock. Please check your connection and try again.'
          : `${r.material?.name ?? material.name} is ${r.reason === 'out_of_stock' ? 'out of stock' : 'no longer available'}.`,
      );
      return false;
    }
    if (r.material.quantity < needed) {
      setQty(Math.max(1, r.material.quantity));
      Alert.alert('Not enough stock', `Only ${r.material.quantity} ${unit}${r.material.quantity === 1 ? '' : 's'} left. We’ve updated your quantity.`);
      return false;
    }
    return true;
  };

  // BUY MATERIAL: unstitched fabric only. Goes through the same cart + checkout as every other order, with no measurements / stitching.
  const buyMaterial = async () => {
    if (busy || out) return;
    setBusy('buy');
    try {
      if (!(await confirmStock(quantity))) return; // live stock re-check
      const design = materialToDesign(material);
      if (isInCart(design.id)) updateQuantity(design.id, quantity);
      else addToCart(design, quantity);
      selectDesign(design); // resets the order mode ...
      setMeasurementOption(null);
      setOrderMode('material'); // ... so set "material only" afterwards
      navigate('/checkout');
    } finally {
      setBusy(null);
    }
  };

  // ADD TO CART (unified cart): puts this material in the one shared cart as a MATERIAL-ONLY line. Stitching is never added here;
  // the customer can still add other materials / customised garments and decide stitching per item.
  const addMaterialToCart = async () => {
    if (busy || out) return;
    setBusy('cart');
    try {
      const design = materialToDesign(material);
      const already = items.find((i) => i.design.id === design.id)?.quantity ?? 0;
      if (!(await confirmStock(already + quantity))) return;
      if (already > 0) updateQuantity(design.id, already + quantity);
      else addToCart(design, quantity);
      Alert.alert('Added to cart', `${material.name} (material only) is in your cart.`, [
        { text: 'Keep browsing', style: 'cancel' },
        { text: 'View cart', onPress: () => navigate('/cart') },
      ]);
    } finally {
      setBusy(null);
    }
  };

  // CUSTOMISE & STITCH: Shop & Stitch workflow (design choices -> measurements -> tailoring) with this material pre-selected.
  const customiseAndStitch = async () => {
    if (busy || out) return;
    setBusy('stitch');
    try {
      if (!(await confirmStock(1))) return;
      // Tailoring capacity is checked live and separately from fabric stock. If full / paused the customer keeps the material-only options.
      const tailoring = await verifyTailoring('chudi');
      if (!tailoring.canStitch) {
        Alert.alert(
          tailoring.state === 'unknown' ? 'Can’t check tailoring right now' : 'Tailoring unavailable',
          tailoring.state === 'unknown'
            ? 'We couldn’t confirm tailoring availability. You can try again, or buy the material without stitching.'
            : 'Our tailors can’t take new stitching orders right now. You can still buy this material without stitching.',
          [{ text: 'Not now', style: 'cancel' }, { text: 'Buy material only', onPress: () => void buyMaterial() }],
        );
        return;
      }
      clearCart(); // forget any earlier design / order mode so the flow starts clean
      navigate(`/customize/chudi?material=${encodeURIComponent(material.id)}`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Page
      title="Material Details"
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 }}
      bottom={
        <View style={{ gap: 10 }}>
          {out && <Txt style={{ textAlign: 'center', color: '#c2414b', fontSize: 12, fontWeight: '600' }}>This material is currently out of stock</Txt>}
          <View>
            <Button fullWidth disabled={out || !!busy} onPress={() => void buyMaterial()}>BUY MATERIAL</Button>
            <Txt style={{ textAlign: 'center', fontSize: 10.5, color: ink(0.5), marginTop: 4 }}>Unstitched fabric only · add to cart & checkout</Txt>
          </View>
          <View>
            <Button fullWidth variant="outline" disabled={out || !!busy} onPress={() => void addMaterialToCart()}>ADD TO CART</Button>
            <Txt style={{ textAlign: 'center', fontSize: 10.5, color: ink(0.5), marginTop: 4 }}>Material only · stitching can be requested separately</Txt>
          </View>
          <View>
            <Button fullWidth variant="outline" disabled={out || !!busy || (tailoringStatus === 'ready' && !canStitch)} onPress={() => void customiseAndStitch()}>CUSTOMISE & STITCH</Button>
            <Txt style={{ textAlign: 'center', fontSize: 10.5, color: tailoringStatus === 'ready' && !canStitch ? '#c2414b' : ink(0.5), marginTop: 4 }}>{tailoringStatus === 'ready' && !canStitch ? 'Tailoring unavailable right now — you can still buy the material' : 'Choose your design, measurements & tailoring'}</Txt>
          </View>
        </View>
      }
    >
      <Gallery material={material} />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 }}>
        <Badge tone="royal">{fabricCategoryOf(material)}</Badge>
        {off > 0 && <Badge tone="gold">{`${off}% OFF`}</Badge>}
      </View>
      <Txt display style={{ fontSize: 21, fontWeight: '600', marginTop: 12 }}>{material.name}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', marginTop: 6 }}>
        <Txt style={{ color: C.goldDark, fontSize: 20, fontWeight: '700' }}>{inr(material.price)}</Txt>
        <Txt style={{ color: ink(0.5), fontSize: 12 }}> / {unit}</Txt>
        {off > 0 && material.mrp ? <Txt style={{ color: ink(0.4), fontSize: 13, marginLeft: 8, textDecorationLine: 'line-through' }}>{inr(material.mrp)}</Txt> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: stockColor }} />
        <Txt style={{ color: stockColor, fontSize: 12.5, fontWeight: '600' }}>{stockText}</Txt>
      </View>

      {/* Tailoring availability — separate from fabric stock */}
      {!out && (
        <View style={{ marginTop: 14 }}>
          <Txt style={{ fontSize: 12, fontWeight: '700', color: ink(0.55), letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 8 }}>Tailoring</Txt>
          <TailoringAvailabilityCard info={tailoring} loading={tailoringStatus === 'loading'} onBuyMaterial={() => void buyMaterial()} />
        </View>
      )}

      {material.description ? <Txt style={{ fontSize: 14, color: ink(0.62), lineHeight: 21, marginTop: 14 }}>{material.description}</Txt> : null}

      {/* Details */}
      <View style={{ marginTop: 18, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.08), padding: 14, gap: 12 }}>
        {rows.map((r) => (
          <View key={r.label} style={{ flexDirection: 'row', gap: 12 }}>
            <Txt style={{ width: 112, fontSize: 11.5, color: ink(0.5) }}>{r.label}</Txt>
            <Txt style={{ flex: 1, fontSize: 13, fontWeight: '600', color: C.royalDark }} mono={r.label === 'Material ID'}>{r.value}</Txt>
          </View>
        ))}
        {colours.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Txt style={{ width: 112, fontSize: 11.5, color: ink(0.5) }}>Colour</Txt>
            <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {colours.map((c) => (
                <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: c.hex, borderWidth: 1, borderColor: roy(0.2) }} />
                  <Txt style={{ fontSize: 13, fontWeight: '600', color: C.royalDark }}>{c.name}</Txt>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Quantity */}
      {!out && (
        <View style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.08), padding: 14 }}>
          <View>
            <Txt style={{ fontSize: 13, fontWeight: '600' }}>Quantity</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 2 }}>{`${inr(total)} for ${quantity} set${quantity === 1 ? '' : 's'}`}</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Pressable onPress={() => setQty(Math.max(1, quantity - 1))} accessibilityLabel="Decrease quantity" style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: roy(0.2), alignItems: 'center', justifyContent: 'center', opacity: quantity <= 1 ? 0.4 : 1 }}><Minus size={15} color={C.royal} /></Pressable>
            <Txt style={{ fontSize: 15, fontWeight: '700', minWidth: 18, textAlign: 'center' }}>{quantity}</Txt>
            <Pressable onPress={() => setQty(Math.min(maxQty, quantity + 1))} accessibilityLabel="Increase quantity" style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: roy(0.2), alignItems: 'center', justifyContent: 'center', opacity: quantity >= maxQty ? 0.4 : 1 }}><Plus size={15} color={C.royal} /></Pressable>
          </View>
        </View>
      )}

      {/* Offers */}
      {(off > 0 || offerRows.length > 0) && (
        <View style={{ marginTop: 16 }}>
          <Txt style={{ fontSize: 12, fontWeight: '700', color: ink(0.55), letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 10 }}>Offers</Txt>
          <View style={{ gap: 8 }}>
            {off > 0 && material.mrp ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, backgroundColor: gld(0.12), padding: 12 }}>
                <Tag size={16} color={C.goldDark} />
                <Txt style={{ flex: 1, fontSize: 12.5, color: C.royalDark }}>{`${off}% off MRP — you save ${inr((material.mrp - material.price) * quantity)}`}</Txt>
              </View>
            ) : null}
            {offerRows.map(({ offer, benefit }) => (
              <View key={offer.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, borderWidth: 1, borderColor: roy(0.1), backgroundColor: '#fff', padding: 12, opacity: benefit.eligible ? 1 : 0.6 }}>
                <Tag size={16} color={C.royal} />
                <View style={{ flex: 1 }}>
                  <Txt style={{ fontSize: 12.5, fontWeight: '600', color: C.royalDark }}>{offer.title}</Txt>
                  <Txt style={{ fontSize: 11, color: ink(0.55), marginTop: 2 }}>
                    {benefit.eligible ? (benefit.freeShip ? 'Free delivery' : `Save ${inr(benefit.saving)}`) : `Add ${inr(benefit.shortBy)} more to unlock`} · use code {offer.code} at checkout
                  </Txt>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      <View style={{ marginTop: 18, flexDirection: 'row', gap: 10, alignItems: 'flex-start', padding: 12, borderRadius: 14, backgroundColor: '#f5edf2' }}>
        <ShoppingBag size={15} color={C.goldDark} style={{ marginTop: 1 }} />
        <Txt style={{ flex: 1, fontSize: 11, lineHeight: 16, color: ink(0.65) }}>You can buy this material on its own — stitching is optional. Choose “Customise & Stitch” only if you want it tailored.</Txt>
      </View>
      <View style={{ height: 4 }} />
    </Page>
  );
}