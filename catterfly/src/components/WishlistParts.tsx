// LOCATION: src/components/WishlistParts.tsx   (REPLACE the existing file)
// CHANGE: catalogue Chudi items show their material ID instead of the descriptive name.
// Building blocks for pages/Wishlist.tsx: item card, collection picker / form sheets, filter sheet, collection card.
import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Folder, FolderPlus, Plus, Share2, Tag, Trash2, X, Pencil } from 'lucide-react-native';
import type { Design, DesignCategory } from '../types';
import { DesignThumb } from './catalog';
import { PRICE_BANDS } from '../contexts/CatalogueContext';
import { MAX_COLLECTIONS, type CollectionResult, type WishlistCollection, type WishlistEntry } from '../contexts/WishlistContext';
import { categories as allCategories } from '../data/designs';
import { bestSaving, formatRemaining, type DesignOffer, type StockState } from '../lib/wishlistInfo';
import { useLanguage } from '../contexts/LanguageContext';
import { SUGGESTION_KEYS, useWishlistText, type WishlistText } from '../lib/wishlistText';
import { C, GOLD_GRADIENT, gld, ink, rgba, roy, shadow } from '../theme';
import { Button, Card, Field, Sheen, Sheet, Toggle, Txt } from '../ui';
import { designLabel } from '../lib/designLabel';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/* ------------------------------------------------------------------ */
/* Small shared bits                                                   */
/* ------------------------------------------------------------------ */

export function Chip({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress: () => void; icon?: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: 999,
        paddingHorizontal: 14,
        paddingVertical: 8,
        backgroundColor: selected ? C.royal : '#fff',
        borderWidth: selected ? 0 : 1,
        borderColor: roy(0.15),
      }}
    >
      {icon}
      <Txt style={{ fontSize: 12, fontWeight: '500', color: selected ? C.goldLight : ink(0.7) }}>{label}</Txt>
    </Pressable>
  );
}

function IconBtn({ onPress, label, children, size = 30 }: { onPress: () => void; label: string; children: React.ReactNode; size?: number }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.12), alignItems: 'center', justifyContent: 'center' }}
    >
      {children}
    </Pressable>
  );
}

function SheetHeader({ title, subtitle, onClose }: { title: string; subtitle?: string; onClose: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Txt display style={{ fontSize: 16, fontWeight: '600' }}>{title}</Txt>
        {subtitle ? <Txt numberOfLines={1} style={{ fontSize: 12, color: ink(0.5), marginTop: 2 }}>{subtitle}</Txt> : null}
      </View>
      <Pressable onPress={onClose} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
        <X size={14} color={ink(0.5)} />
      </Pressable>
    </View>
  );
}

function errorText(x: WishlistText, reason: 'empty' | 'duplicate' | 'limit') {
  return reason === 'empty' ? x('errEmpty') : reason === 'duplicate' ? x('errDuplicate') : x('errLimit', { n: MAX_COLLECTIONS });
}

export function countLabel(x: WishlistText, n: number) {
  return x(n === 1 ? 'itemOne' : 'itemMany', { n });
}

function StockBadge({ stock }: { stock: StockState }) {
  const x = useWishlistText();
  const cfg = {
    in_stock: { label: x('inStock'), fg: C.emerald, bg: rgba(C.emerald, 0.1) },
    low_stock: { label: x('fewLeft'), fg: '#b45309', bg: 'rgba(245,158,11,0.15)' },
    out_of_stock: { label: x('outOfStock'), fg: C.red, bg: 'rgba(239,68,68,0.1)' },
    checking: { label: x('checkingStock'), fg: ink(0.5), bg: ink(0.06) },
  }[stock];
  return (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, backgroundColor: cfg.bg }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: cfg.fg }} />
      <Txt style={{ fontSize: 10.5, fontWeight: '600', color: cfg.fg }}>{cfg.label}</Txt>
    </View>
  );
}

function offerLabel(x: WishlistText, o: DesignOffer) {
  if (o.kind === 'percent') return x('percentOff', { n: o.value });
  if (o.kind === 'flat') return x('flatOff', { n: o.value.toLocaleString('en-IN') });
  return x('freeDelivery');
}

/* ------------------------------------------------------------------ */
/* Wishlist item card                                                  */
/* ------------------------------------------------------------------ */

const MAX_OFFER_CHIPS = 2;

export function WishlistItemCard({
  entry,
  collectionNames,
  stock,
  offers,
  now,
  inCart,
  onOpen,
  onAddToCart,
  onViewCart,
  onAddToCollection,
  onShare,
  onDelete,
  onCopyCode,
}: {
  entry: WishlistEntry;
  collectionNames: string[];
  stock: StockState;
  offers: DesignOffer[];
  now: number;
  inCart: boolean;
  onOpen: () => void;
  onAddToCart: () => void;
  onViewCart: () => void;
  onAddToCollection: () => void;
  onShare: () => void;
  onDelete: () => void;
  onCopyCode: (code: string) => void;
}) {
  const x = useWishlistText();
  const { t } = useLanguage();
  const d = entry.design;
  const out = stock === 'out_of_stock';
  const saving = bestSaving(offers);
  const bestWithSaving = offers.find((o) => o.saving > 0);
  const shown = offers.slice(0, MAX_OFFER_CHIPS);
  const hidden = offers.length - shown.length;
  const soonest = shown.filter((o) => o.endsAt).sort((a, b) => (a.endsAt ?? 0) - (b.endsAt ?? 0))[0];

  const pill = (icon: React.ReactNode, label: string, onPress: () => void, danger?: boolean) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${d.name}`}
      style={({ pressed }) => ({
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: 999,
        paddingVertical: 9,
        borderWidth: 1,
        borderColor: danger ? 'rgba(239,68,68,0.3)' : roy(0.15),
        backgroundColor: pressed ? roy(0.05) : '#fff',
      })}
    >
      {icon}
      <Txt style={{ fontSize: 11.5, fontWeight: '600', color: danger ? C.red : C.royal }}>{label}</Txt>
    </Pressable>
  );

  return (
    <Card padded={false} style={{ padding: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable onPress={onOpen} style={{ width: 104, height: 136 }}>
          <DesignThumb design={d} style={{ width: '100%', height: '100%', opacity: out ? 0.55 : 1 }} />
        </Pressable>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Pressable onPress={onOpen}>
            <Txt numberOfLines={2} style={{ fontSize: 14, fontWeight: '600', lineHeight: 19 }}>{designLabel(d)}</Txt>
          </Pressable>
          <Txt numberOfLines={1} style={{ fontSize: 11, color: ink(0.5), marginTop: 2 }}>
            {d.category}
            {d.designCode ? ` · ${d.designCode}` : ''}
          </Txt>

          <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
            <Txt style={{ fontSize: 16, fontWeight: '700', color: C.goldDark }}>{inr(d.price - saving)}</Txt>
            {saving > 0 && <Txt style={{ fontSize: 12, color: ink(0.4), textDecorationLine: 'line-through' }}>{inr(d.price)}</Txt>}
          </View>
          {saving > 0 && bestWithSaving && (
            <Txt style={{ fontSize: 10.5, color: C.emerald, fontWeight: '600' }}>{x('withCode', { code: bestWithSaving.offer.code })}</Txt>
          )}

          <View style={{ marginTop: 6 }}>
            <StockBadge stock={stock} />
          </View>
        </View>
      </View>

      {offers.length > 0 && (
        <View style={{ marginTop: 10 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
            {shown.map((o) => (
              <Pressable
                key={o.offer.id}
                onPress={() => onCopyCode(o.offer.code)}
                accessibilityLabel={`${o.offer.code} ${offerLabel(x, o)}`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: rgba(C.blush, 0.1), borderWidth: 1, borderColor: rgba(C.blush, 0.3), maxWidth: '100%' }}
              >
                <Tag size={11} color={C.blush} />
                <Txt numberOfLines={1} style={{ fontSize: 10.5, fontWeight: '700', color: C.blush }}>
                  {o.offer.code} · {offerLabel(x, o)}
                </Txt>
              </Pressable>
            ))}
            {hidden > 0 && <Txt style={{ fontSize: 11, color: ink(0.5), fontWeight: '600' }}>{x('moreOffers', { n: hidden })}</Txt>}
          </View>
          {soonest?.endsAt ? (
            <Txt style={{ fontSize: 10.5, color: C.red, fontWeight: '500', marginTop: 4 }}>{x('endsIn', { time: formatRemaining(soonest.endsAt - now) })}</Txt>
          ) : null}
        </View>
      )}

      {collectionNames.length > 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 10 }}>
          <Folder size={11} color={ink(0.4)} />
          <Txt numberOfLines={1} style={{ flex: 1, fontSize: 11, color: ink(0.5) }}>
            {x('inCollections', { names: collectionNames.join(', ') })}
          </Txt>
        </View>
      )}

      {/* Add to Cart */}
      <View style={{ marginTop: 12 }}>
        {out ? (
          <View style={{ borderRadius: 999, paddingVertical: 11, alignItems: 'center', backgroundColor: ink(0.07) }}>
            <Txt style={{ fontSize: 13, fontWeight: '600', color: ink(0.4) }}>{x('outOfStock')}</Txt>
          </View>
        ) : inCart ? (
          <Pressable onPress={onViewCart} style={{ borderRadius: 999, paddingVertical: 11, alignItems: 'center', borderWidth: 1, borderColor: C.goldDark, backgroundColor: gld(0.1) }}>
            <Txt style={{ fontSize: 13, fontWeight: '600', color: C.goldDark }}>✓  {x('viewCart')}</Txt>
          </Pressable>
        ) : (
          <Pressable onPress={onAddToCart} accessibilityRole="button" style={({ pressed }) => [{ borderRadius: 999, overflow: 'hidden', transform: [{ scale: pressed ? 0.98 : 1 }] }, shadow(5, C.gold, 0.45)]}>
            <LinearGradient colors={GOLD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} locations={[0, 0.55, 1]} style={{ paddingVertical: 11, alignItems: 'center' }}>
              <Txt style={{ fontSize: 13, fontWeight: '600', letterSpacing: 0.3 }}>{t('addToCart')}</Txt>
            </LinearGradient>
            <Sheen />
          </Pressable>
        )}
      </View>

      {/* Individual actions: Add to Collection · Share · Delete */}
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
        {pill(<FolderPlus size={14} color={C.royal} />, x('actCollection'), onAddToCollection)}
        {!d.isCustom && pill(<Share2 size={14} color={C.royal} />, x('actShare'), onShare)}
        {pill(<Trash2 size={14} color={C.red} />, x('actDelete'), onDelete, true)}
      </View>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Collection name input + quick-add chips (shared by both sheets)     */
/* ------------------------------------------------------------------ */

function SuggestionChips({ existingNames, onPick }: { existingNames: string[]; onPick: (name: string) => void }) {
  const x = useWishlistText();
  const taken = new Set(existingNames.map((n) => n.toLowerCase()));
  const options = SUGGESTION_KEYS.map((k) => x(k)).filter((n) => !taken.has(n.toLowerCase()));
  if (options.length === 0) return null;
  return (
    <View style={{ marginTop: 14 }}>
      <Txt style={{ fontSize: 11, color: ink(0.5), marginBottom: 8, letterSpacing: 0.4 }}>{x('quickAdd')}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((n) => (
          <Chip key={n} label={n} onPress={() => onPick(n)} icon={<Plus size={12} color={ink(0.5)} />} />
        ))}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Add to Collection sheet (per item)                                  */
/* ------------------------------------------------------------------ */

export function CollectionPickerSheet({
  design,
  collections,
  counts,
  memberIds,
  onToggle,
  onCreate,
  onClose,
}: {
  design: Design;
  collections: WishlistCollection[];
  counts: Record<string, number>;
  memberIds: string[];
  onToggle: (collectionId: string) => void;
  /** Creates the collection AND puts this design in it. */
  onCreate: (name: string) => CollectionResult;
  onClose: () => void;
}) {
  const x = useWishlistText();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const create = (raw: string) => {
    const r = onCreate(raw);
    if (r.ok) {
      setName('');
      setError(null);
    } else {
      setError(errorText(x, r.reason));
    }
  };

  return (
    <Sheet visible onClose={onClose}>
      <SheetHeader title={x('addToCollectionTitle')} subtitle={design.name} onClose={onClose} />

      {collections.length > 0 && (
        <View style={{ gap: 8 }}>
          {collections.map((c) => {
            const on = memberIds.includes(c.id);
            return (
              <Pressable
                key={c.id}
                onPress={() => onToggle(c.id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1, borderColor: on ? C.goldDark : roy(0.12), backgroundColor: on ? gld(0.08) : '#fff', paddingHorizontal: 14, paddingVertical: 12 }}
              >
                <Folder size={18} color={on ? C.goldDark : C.royal} />
                <View style={{ flex: 1 }}>
                  <Txt numberOfLines={1} style={{ fontSize: 14, fontWeight: '600' }}>{c.name}</Txt>
                  <Txt style={{ fontSize: 11, color: ink(0.45) }}>{countLabel(x, counts[c.id] ?? 0)}</Txt>
                </View>
                <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.goldDark : '#fff', borderWidth: on ? 0 : 1.5, borderColor: ink(0.2) }}>
                  {on && <Check size={13} color="#fff" />}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: collections.length ? 18 : 0, marginBottom: 8, letterSpacing: 0.4 }}>{x('createNew')}</Txt>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Field
          value={name}
          onChangeText={(v) => {
            setName(v);
            setError(null);
          }}
          placeholder={x('collectionName')}
          maxLength={30}
          returnKeyType="done"
          onSubmitEditing={() => create(name)}
          invalid={!!error}
          boxStyle={{ flex: 1 }}
          style={{ flex: 1 }}
        />
        <Pressable
          onPress={() => create(name)}
          accessibilityLabel={x('newCollection')}
          style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center' }}
        >
          <Plus size={20} color={C.goldLight} />
        </Pressable>
      </View>
      {error && <Txt style={{ fontSize: 12, color: C.red, marginTop: 6 }}>{error}</Txt>}

      <SuggestionChips existingNames={collections.map((c) => c.name)} onPick={create} />

      <View style={{ marginTop: 22 }}>
        <Button fullWidth onPress={onClose}>{x('done')}</Button>
      </View>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Create / rename collection sheet (Collections tab)                  */
/* ------------------------------------------------------------------ */

export function CollectionFormSheet({
  mode,
  initialName = '',
  existingNames,
  onSubmit,
  onClose,
}: {
  mode: 'create' | 'rename';
  initialName?: string;
  existingNames: string[];
  onSubmit: (name: string) => CollectionResult;
  onClose: () => void;
}) {
  const x = useWishlistText();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);

  const submit = (raw: string) => {
    const r = onSubmit(raw);
    if (!r.ok) setError(errorText(x, r.reason));
  };

  return (
    <Sheet visible onClose={onClose}>
      <SheetHeader title={mode === 'create' ? x('newCollection') : x('renameCollection')} onClose={onClose} />
      <Field
        value={name}
        onChangeText={(v) => {
          setName(v);
          setError(null);
        }}
        placeholder={x('collectionName')}
        maxLength={30}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => submit(name)}
        invalid={!!error}
      />
      {error && <Txt style={{ fontSize: 12, color: C.red, marginTop: 6 }}>{error}</Txt>}
      {mode === 'create' && <SuggestionChips existingNames={existingNames} onPick={submit} />}
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 22 }}>
        <View style={{ flex: 1 }}>
          <Button variant="outline" fullWidth onPress={onClose}>{x('cancel')}</Button>
        </View>
        <View style={{ flex: 1 }}>
          <Button fullWidth onPress={() => submit(name)}>{x('save')}</Button>
        </View>
      </View>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Collection card (Collections tab)                                   */
/* ------------------------------------------------------------------ */

export function CollectionCard({
  collection,
  covers,
  count,
  onOpen,
  onRename,
  onDelete,
}: {
  collection: WishlistCollection;
  covers: Design[];
  count: number;
  onOpen: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  const x = useWishlistText();
  const cells = covers.slice(0, 4);
  return (
    <Card padded={false} onPress={onOpen} style={{ overflow: 'hidden' }}>
      <View style={{ height: 118, backgroundColor: roy(0.05), flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.length === 0 ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Folder size={30} color={gld(0.7)} />
          </View>
        ) : (
          cells.map((d, i) => {
            // 1 cover = full; 2 = side by side; 3-4 = 2x2
            const w = cells.length === 1 ? '100%' : '50%';
            const h = cells.length <= 2 ? '100%' : '50%';
            return (
              <View key={d.id + i} style={{ width: w, height: h, borderWidth: cells.length > 1 ? 0.5 : 0, borderColor: '#fff' }}>
                <DesignThumb design={d} style={{ width: '100%', height: '100%', borderRadius: 0 }} />
              </View>
            );
          })
        )}
      </View>
      <View style={{ padding: 12 }}>
        <Txt numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '600' }}>{collection.name}</Txt>
        <Txt style={{ fontSize: 11, color: ink(0.5), marginTop: 1 }}>{countLabel(x, count)}</Txt>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
          <IconBtn onPress={onRename} label={x('renameCollection')}>
            <Pencil size={13} color={C.royal} />
          </IconBtn>
          <IconBtn onPress={onDelete} label={x('deleteCollectionTitle')}>
            <Trash2 size={13} color={C.red} />
          </IconBtn>
        </View>
      </View>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Filter & sort sheet                                                 */
/* ------------------------------------------------------------------ */

export type SortKey = 'recent' | 'priceLow' | 'priceHigh' | 'name';
export type AvailabilityFilter = 'all' | 'available' | 'out';

export interface WishlistFilters {
  availability: AvailabilityFilter;
  categories: DesignCategory[];
  price: string[]; // PRICE_BANDS ids
  offersOnly: boolean;
  sort: SortKey;
}

export const EMPTY_WISHLIST_FILTERS: WishlistFilters = { availability: 'all', categories: [], price: [], offersOnly: false, sort: 'recent' };

/** Number of active filters (sorting is not counted). */
export const wishlistFilterCount = (f: WishlistFilters) => (f.availability !== 'all' ? 1 : 0) + f.categories.length + f.price.length + (f.offersOnly ? 1 : 0);

export function WishlistFilterSheet({
  value,
  resultCount,
  onChange,
  onReset,
  onClose,
}: {
  value: WishlistFilters;
  resultCount: number;
  onChange: (next: WishlistFilters) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const x = useWishlistText();
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((i) => i !== v) : [...list, v]);

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={{ marginBottom: 20 }}>
      <Txt style={{ fontSize: 12, fontWeight: '600', color: ink(0.55), letterSpacing: 0.4, marginBottom: 10 }}>{title}</Txt>
      {children}
    </View>
  );
  const Row = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;

  const sorts: { key: SortKey; label: string }[] = [
    { key: 'recent', label: x('sortRecent') },
    { key: 'priceLow', label: x('sortPriceLow') },
    { key: 'priceHigh', label: x('sortPriceHigh') },
    { key: 'name', label: x('sortName') },
  ];
  const avail: { key: AvailabilityFilter; label: string }[] = [
    { key: 'all', label: x('all') },
    { key: 'available', label: x('available') },
    { key: 'out', label: x('outOfStock') },
  ];

  return (
    <Sheet visible onClose={onClose}>
      <SheetHeader title={x('filterTitle')} onClose={onClose} />

      <Section title={x('sortBy')}>
        <Row>
          {sorts.map((s) => (
            <Chip key={s.key} label={s.label} selected={value.sort === s.key} onPress={() => onChange({ ...value, sort: s.key })} />
          ))}
        </Row>
      </Section>

      <Section title={x('availability')}>
        <Row>
          {avail.map((a) => (
            <Chip key={a.key} label={a.label} selected={value.availability === a.key} onPress={() => onChange({ ...value, availability: a.key })} />
          ))}
        </Row>
      </Section>

      <Section title={x('category')}>
        <Row>
          {allCategories.map((c) => (
            <Chip key={c} label={c} selected={value.categories.includes(c)} onPress={() => onChange({ ...value, categories: toggle(value.categories, c) })} />
          ))}
        </Row>
      </Section>

      <Section title={x('price')}>
        <Row>
          {PRICE_BANDS.map((b) => (
            <Chip key={b.id} label={b.label} selected={value.price.includes(b.id)} onPress={() => onChange({ ...value, price: toggle(value.price, b.id) })} />
          ))}
        </Row>
      </Section>

      <Section title={x('offers')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt style={{ fontSize: 13, color: ink(0.7) }}>{x('onlyWithOffers')}</Txt>
          <Toggle checked={value.offersOnly} onChange={() => onChange({ ...value, offersOnly: !value.offersOnly })} label={x('onlyWithOffers')} />
        </View>
      </Section>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
        <View style={{ flex: 1 }}>
          <Button variant="outline" fullWidth onPress={onReset}>{x('reset')}</Button>
        </View>
        <View style={{ flex: 1.6 }}>
          <Button fullWidth onPress={onClose}>{x('showItems', { n: resultCount })}</Button>
        </View>
      </View>
    </Sheet>
  );
}