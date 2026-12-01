// LOCATION: src/components/MaterialCard.tsx   (NEW file)
// Product card for Shop Materials. Four actions on every card:
//   1. View Product        -> /materials/:id
//   2. Add to Wishlist     -> heart on the image (saved as the same Chudi-material Design the cart uses)
//   3. View Offers         -> bottom sheet: MRP discount + every live offer that applies to this material
//   4. Check Availability  -> bottom sheet that forces a LIVE stock re-fetch and shows the result
// Stock is shown three ways — In Stock / Low Stock / Out of Stock — and an Out-of-Stock material is dimmed and can never be
// taken further than "view": the card has no buy action, and the availability sheet only offers "View product" when stock is confirmed.
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Check, Heart, RefreshCw, Tag } from 'lucide-react-native';
import { CatalogImage } from './catalog';
import { Sheet, Txt } from '../ui';
import { useMaterials } from '../contexts/MaterialContext';
import { useOffers } from '../contexts/OffersContext';
import { useWishlist } from '../contexts/WishlistContext';
import { availabilityOf, materialToDesign, type Availability, type Material } from '../lib/materialCatalogue';
import { discountPct, printTypeOf } from '../lib/materialSearch';
import { offerBenefit } from '../lib/offerRules';
import { C, gld, ink, roy } from '../theme';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const unitOf = (m: Material) => m.priceUnit.replace(/^per /, '');

export const STOCK_UI: Record<Availability, { label: string; fg: string; bg: string }> = {
  in_stock: { label: 'In Stock', fg: '#16845b', bg: 'rgba(22,132,91,0.12)' },
  low_stock: { label: 'Low Stock', fg: '#b45309', bg: 'rgba(245,158,11,0.18)' },
  out_of_stock: { label: 'Out of Stock', fg: '#c2414b', bg: 'rgba(194,65,75,0.12)' },
};

function stockDetail(m: Material, a: Availability) {
  const u = unitOf(m);
  if (a === 'out_of_stock') return 'Currently unavailable';
  if (a === 'low_stock') return `Only ${m.quantity} ${u}${m.quantity === 1 ? '' : 's'} left`;
  return 'Ready to ship';
}

/* ------------------------------------------------------------------ */
/* Offers sheet                                                        */
/* ------------------------------------------------------------------ */
function OffersSheet({ material, onClose }: { material: Material; onClose: () => void }) {
  const { offers } = useOffers();
  const off = discountPct(material);
  const now = Date.now();
  const rows = offers
    .filter((o) => !o.expiresAt || o.expiresAt > now)
    .map((o) => ({ offer: o, benefit: offerBenefit(o.code, material.price, 'Chudi') }))
    .filter((r) => r.benefit.lockedBy !== 'category');
  const empty = !(off > 0 && material.mrp) && rows.length === 0;

  return (
    <Sheet visible onClose={onClose}>
      <Txt display style={{ fontSize: 17, fontWeight: '600' }}>Offers</Txt>
      <Txt numberOfLines={1} style={{ fontSize: 12, color: ink(0.5), marginTop: 2, marginBottom: 14 }}>{material.name}</Txt>
      <View style={{ gap: 8 }}>
        {off > 0 && material.mrp ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, backgroundColor: gld(0.12), padding: 12 }}>
            <Tag size={16} color={C.goldDark} />
            <Txt style={{ flex: 1, fontSize: 12.5, color: C.royalDark }}>{`${off}% off MRP — you save ${inr(material.mrp - material.price)} per ${unitOf(material)}`}</Txt>
          </View>
        ) : null}
        {rows.map(({ offer, benefit }) => (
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
        {empty && <Txt style={{ textAlign: 'center', color: ink(0.5), fontSize: 12, paddingVertical: 18 }}>No offers on this material right now.</Txt>}
      </View>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Availability sheet — live re-check                                  */
/* ------------------------------------------------------------------ */
type CheckState = { state: 'checking' } | { state: 'done'; material: Material | null } | { state: 'error' };

function AvailabilitySheet({ material, onClose, onView }: { material: Material; onClose: () => void; onView: () => void }) {
  const { verifyMaterial, refresh } = useMaterials();
  const [check, setCheck] = useState<CheckState>({ state: 'checking' });

  const run = React.useCallback(async () => {
    setCheck({ state: 'checking' });
    const r = await verifyMaterial(material.id);
    if (r.ok) setCheck({ state: 'done', material: r.material });
    else if (r.reason === 'unavailable') setCheck({ state: 'error' });
    else setCheck({ state: 'done', material: r.material ?? null }); // out of stock (has material) or removed (null)
    void refresh();
  }, [material.id, verifyMaterial, refresh]);

  React.useEffect(() => { void run(); }, [run]);

  const live = check.state === 'done' ? check.material : null;
  const a: Availability | null = check.state === 'done' ? (live ? availabilityOf(live) : 'out_of_stock') : null;
  const ui = a ? STOCK_UI[a] : null;

  return (
    <Sheet visible onClose={onClose}>
      <Txt display style={{ fontSize: 17, fontWeight: '600' }}>Check availability</Txt>
      <Txt numberOfLines={1} style={{ fontSize: 12, color: ink(0.5), marginTop: 2, marginBottom: 16 }}>{material.name}</Txt>

      {check.state === 'checking' && (
        <View style={{ alignItems: 'center', paddingVertical: 26 }}>
          <ActivityIndicator color={C.goldDark} />
          <Txt style={{ color: ink(0.5), fontSize: 12, marginTop: 10 }}>Checking live stock…</Txt>
        </View>
      )}

      {check.state === 'error' && (
        <View style={{ alignItems: 'center', paddingVertical: 14 }}>
          <Txt style={{ color: C.royal, fontWeight: '700', fontSize: 14 }}>Can’t check stock right now</Txt>
          <Txt style={{ color: ink(0.55), fontSize: 12, textAlign: 'center', marginTop: 6 }}>We couldn’t confirm stock. Please check your connection and try again.</Txt>
          <Pressable onPress={() => void run()} style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.royal, borderRadius: 20, paddingHorizontal: 18, paddingVertical: 10 }}>
            <RefreshCw size={13} color="#fff" /><Txt style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>Try again</Txt>
          </Pressable>
        </View>
      )}

      {check.state === 'done' && ui && a && (
        <View>
          <View style={{ borderRadius: 16, backgroundColor: ui.bg, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: ui.fg, alignItems: 'center', justifyContent: 'center' }}>
              {a === 'out_of_stock' ? <Txt style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>×</Txt> : <Check size={18} color="#fff" />}
            </View>
            <View style={{ flex: 1 }}>
              <Txt style={{ color: ui.fg, fontSize: 15, fontWeight: '700' }}>{ui.label}</Txt>
              <Txt style={{ color: ink(0.6), fontSize: 12, marginTop: 2 }}>
                {live ? stockDetail(live, a) : 'This material is no longer in the catalogue'}
              </Txt>
            </View>
          </View>
          {live && a !== 'out_of_stock' && (
            <Txt style={{ color: ink(0.5), fontSize: 11, marginTop: 10 }}>{`${live.quantity} ${unitOf(live)}${live.quantity === 1 ? '' : 's'} available · checked just now`}</Txt>
          )}
          {a === 'out_of_stock' ? (
            <Txt style={{ color: ink(0.55), fontSize: 12, lineHeight: 18, marginTop: 12 }}>This material can’t be ordered right now. Save it to your wishlist and check back, or pick another colour.</Txt>
          ) : (
            <Pressable onPress={onView} style={{ marginTop: 16, backgroundColor: C.royal, borderRadius: 14, paddingVertical: 13, alignItems: 'center' }}>
              <Txt style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>View product</Txt>
            </Pressable>
          )}
        </View>
      )}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */
export function MaterialCard({ material, onView }: { material: Material; onView: () => void }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [sheet, setSheet] = useState<'offers' | 'availability' | null>(null);

  const availability = availabilityOf(material);
  const out = availability === 'out_of_stock';
  const ui = STOCK_UI[availability];
  const off = discountPct(material);
  const print = printTypeOf(material);
  const design = materialToDesign(material);
  const saved = isWishlisted(design.id);

  const action = { flex: 1, alignItems: 'center' as const, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: roy(0.14), backgroundColor: '#fff' };
  const actionText = { fontSize: 10, fontWeight: '600' as const, color: C.royal };

  return (
    <View style={{ width: '48%', flexGrow: 1, maxWidth: '49%', backgroundColor: '#fff', borderRadius: 15, overflow: 'hidden', borderWidth: 1, borderColor: out ? 'rgba(194,65,75,0.25)' : roy(0.08) }}>
      <Pressable onPress={onView} accessibilityLabel={`View ${material.name}`}>
        <View>
          <View style={{ opacity: out ? 0.45 : 1 }}>
            <CatalogImage image={material.image} alt={material.name} fit="cover" style={{ width: '100%', height: 155, backgroundColor: '#f4edf1' }} />
          </View>
          {off > 0 && !out && (
            <View style={{ position: 'absolute', top: 8, left: 8, backgroundColor: C.royal, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 }}>
              <Txt style={{ color: C.goldLight, fontSize: 9, fontWeight: '800' }}>{off}% OFF</Txt>
            </View>
          )}
          {out && (
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 62, alignItems: 'center' }}>
              <View style={{ backgroundColor: 'rgba(38,5,48,0.85)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 }}>
                <Txt style={{ color: '#fff', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 }}>OUT OF STOCK</Txt>
              </View>
            </View>
          )}
        </View>
      </Pressable>

      {/* Wishlist heart */}
      <Pressable
        onPress={() => toggleWishlist(design)}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={saved ? 'Remove from wishlist' : 'Add to wishlist'}
        style={{ position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' }}
      >
        <Heart size={16} color={saved ? C.red : C.royal} fill={saved ? C.red : 'transparent'} />
      </Pressable>

      <View style={{ padding: 10 }}>
        <Pressable onPress={onView}>
          <Txt numberOfLines={2} style={{ color: C.royal, fontSize: 11, fontWeight: '700', minHeight: 30 }}>{material.name}</Txt>
          <Txt numberOfLines={1} style={{ color: ink(0.45), fontSize: 9, marginTop: 3 }}>{[print, material.id.length <= 16 ? `ID ${material.id}` : ''].filter(Boolean).join(' · ')}</Txt>
          <Txt style={{ color: out ? ink(0.4) : C.goldDark, fontSize: 12, fontWeight: '700', marginTop: 5 }}>
            {inr(material.price)}
            {off > 0 && material.mrp ? <Txt style={{ color: ink(0.4), fontSize: 9.5, fontWeight: '400', textDecorationLine: 'line-through' }}>{`  ${inr(material.mrp)}`}</Txt> : null}
            <Txt style={{ color: ink(0.45), fontSize: 9, fontWeight: '400' }}> / {unitOf(material)}</Txt>
          </Txt>
        </Pressable>

        {/* Availability pill — text + dot, never colour alone */}
        <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: ui.bg, marginTop: 7 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: ui.fg }} />
          <Txt style={{ fontSize: 10, fontWeight: '700', color: ui.fg }}>
            {availability === 'low_stock' ? `Low Stock · ${material.quantity} left` : ui.label}
          </Txt>
        </View>

        {/* Actions */}
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
          <Pressable onPress={onView} accessibilityLabel={`View product ${material.name}`} style={[action, { backgroundColor: C.royal, borderColor: C.royal }]}>
            <Txt style={[actionText, { color: '#fff' }]}>View</Txt>
          </Pressable>
          <Pressable onPress={() => setSheet('offers')} accessibilityLabel="View offers" style={action}>
            <Txt style={actionText}>Offers</Txt>
          </Pressable>
        </View>
        <Pressable onPress={() => setSheet('availability')} accessibilityLabel="Check availability" style={[action, { flex: 0, marginTop: 6 }]}>
          <Txt style={actionText}>Check Availability</Txt>
        </Pressable>
      </View>

      {sheet === 'offers' && <OffersSheet material={material} onClose={() => setSheet(null)} />}
      {sheet === 'availability' && (
        <AvailabilitySheet material={material} onClose={() => setSheet(null)} onView={() => { setSheet(null); onView(); }} />
      )}
    </View>
  );
}