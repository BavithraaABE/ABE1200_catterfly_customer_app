// LOCATION: src/pages/Wishlist.tsx   (REPLACE the existing file)
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Folder, FolderPlus, Heart, Pencil, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react-native';
import { AppShell } from '../components/layout';
import {
  Chip,
  CollectionCard,
  CollectionFormSheet,
  CollectionPickerSheet,
  EMPTY_WISHLIST_FILTERS,
  WishlistFilterSheet,
  WishlistItemCard,
  wishlistFilterCount,
  type WishlistFilters,
} from '../components/WishlistParts';
import { PRICE_BANDS } from '../contexts/CatalogueContext';
import { useCart } from '../contexts/CartContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useMaterials } from '../contexts/MaterialContext';
import { useOffers } from '../contexts/OffersContext';
import { useWishlist, type CollectionResult, type WishlistCollection } from '../contexts/WishlistContext';
import { offersFor, stockOf } from '../lib/wishlistInfo';
import { shareDesignLink } from '../lib/shareDesign';
import { useWishlistText } from '../lib/wishlistText';
import { useNavigate } from '../nav/router';
import type { Design } from '../types';
import { C, ink, rgba, roy, shadow } from '../theme';
import { Button, Field, Grid, Txt } from '../ui';

type Tab = 'items' | 'collections';

/** Native confirm dialog (Alert.alert does nothing on Expo web, so fall back to window.confirm there). */
function confirmAction(title: string, message: string, confirmText: string, cancelText: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    const ok = (globalThis as any).confirm?.(`${title}\n\n${message}`);
    if (ok) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: cancelText, style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
}

export default function Wishlist() {
  const navigate = useNavigate();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const x = useWishlistText();
  const { addToCart, isInCart } = useCart();
  const { offers } = useOffers();
  const { materials, status: materialStatus } = useMaterials();
  const {
    entries,
    collections,
    removeFromWishlist,
    createCollection,
    renameCollection,
    deleteCollection,
    addToCollection,
    toggleInCollection,
  } = useWishlist();

  const [tab, setTab] = useState<Tab>('items');
  const [activeCollection, setActiveCollection] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<WishlistFilters>(EMPTY_WISHLIST_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [pickerFor, setPickerFor] = useState<Design | null>(null);
  const [form, setForm] = useState<{ mode: 'create' } | { mode: 'rename'; collection: WishlistCollection } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());

  // Keeps flash-offer countdowns (and expiry) honest while the screen is open.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  // The open collection may have been deleted.
  useEffect(() => {
    if (activeCollection && !collections.some((c) => c.id === activeCollection)) setActiveCollection(null);
  }, [collections, activeCollection]);

  const activeCol = collections.find((c) => c.id === activeCollection) ?? null;

  /* ---- derived data ---- */

  const rows = useMemo(
    () =>
      entries.map((entry) => ({
        entry,
        stock: stockOf(entry.design, materials, materialStatus),
        offers: offersFor(entry.design, offers, now),
      })),
    [entries, materials, materialStatus, offers, now],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const bands = PRICE_BANDS.filter((b) => filters.price.includes(b.id));
    const list = rows.filter(({ entry, stock, offers: o }) => {
      const d = entry.design;
      if (activeCollection && !entry.collectionIds.includes(activeCollection)) return false;
      if (needle) {
        const hay = [d.name, d.designCode, d.category, d.suitableGarment, d.neck, d.sleeve, ...d.tags, ...(d.occasions ?? []), ...(d.style ?? [])];
        if (!hay.some((h) => !!h && h.toLowerCase().includes(needle))) return false;
      }
      if (filters.availability === 'available' && stock === 'out_of_stock') return false;
      if (filters.availability === 'out' && stock !== 'out_of_stock') return false;
      if (filters.categories.length && !filters.categories.includes(d.category)) return false;
      if (bands.length && !bands.some((b) => d.price >= b.min && (b.max === null || d.price < b.max))) return false;
      if (filters.offersOnly && o.length === 0) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      switch (filters.sort) {
        case 'priceLow':
          return a.entry.design.price - b.entry.design.price;
        case 'priceHigh':
          return b.entry.design.price - a.entry.design.price;
        case 'name':
          return a.entry.design.name.localeCompare(b.entry.design.name);
        default:
          return b.entry.addedAt - a.entry.addedAt; // newest first
      }
    });
  }, [rows, query, filters, activeCollection]);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of entries) for (const id of e.collectionIds) m[id] = (m[id] ?? 0) + 1;
    return m;
  }, [entries]);

  const nameOf = useCallback((id: string) => collections.find((c) => c.id === id)?.name, [collections]);

  const filterCount = wishlistFilterCount(filters);
  const hasNarrowing = filterCount > 0 || query.trim().length > 0;

  /* ---- actions ---- */

  const showToast = (m: string) => setToast(m);

  const openDesign = (d: Design) => {
    if (d.isMaterialPurchase && d.materialId) navigate(`/materials/${encodeURIComponent(d.materialId)}`);
    else if (!d.isCustom) navigate(`/designs/${d.id}`); // customer-built designs have no catalogue page
  };

  const handleAddToCart = (d: Design) => {
    addToCart(d);
    showToast(t('addedToCart'));
  };

  const handleShare = async (d: Design) => {
    const result = await shareDesignLink(d);
    if (result === 'copied') showToast(t('linkCopied'));
    else if (result === 'failed') showToast(t('shareFailed'));
  };

  const handleDelete = (d: Design) =>
    confirmAction(x('removeTitle'), x('removeMsg', { name: d.name }), x('delete'), x('cancel'), () => {
      removeFromWishlist(d.id);
      showToast(x('itemRemoved'));
    });

  const handleCopyCode = async (code: string) => {
    try {
      await Clipboard.setStringAsync(code);
      showToast(x('codeCopied', { code }));
    } catch {
      /* clipboard unavailable — nothing to do */
    }
  };

  const handleDeleteCollection = (c: WishlistCollection) =>
    confirmAction(x('deleteCollectionTitle'), x('deleteCollectionMsg', { name: c.name }), x('delete'), x('cancel'), () => {
      deleteCollection(c.id);
      showToast(x('collectionDeleted'));
    });

  const openCollection = (id: string) => {
    setActiveCollection(id);
    setTab('items');
  };

  // Picker: create a collection and put the design straight into it.
  const createFromPicker = (name: string): CollectionResult => {
    const r = createCollection(name);
    if (r.ok && pickerFor) {
      addToCollection(pickerFor, r.collection.id);
      showToast(x('addedTo', { name: r.collection.name }));
    }
    return r;
  };

  const submitForm = (name: string): CollectionResult => {
    if (!form) return { ok: false, reason: 'empty' };
    const r = form.mode === 'create' ? createCollection(name) : renameCollection(form.collection.id, name);
    if (r.ok) {
      showToast(form.mode === 'create' ? x('collectionCreated') : x('collectionRenamed'));
      setForm(null);
    }
    return r;
  };

  const clearAllNarrowing = () => {
    setQuery('');
    setFilters((f) => ({ ...EMPTY_WISHLIST_FILTERS, sort: f.sort }));
  };

  const pickerMemberIds = pickerFor ? entries.find((e) => e.design.id === pickerFor.id)?.collectionIds ?? [] : [];

  /* ---- pieces ---- */

  const tabBtn = (id: Tab, label: string, count: number) => {
    const on = tab === id;
    return (
      <Pressable
        key={id}
        onPress={() => setTab(id)}
        accessibilityRole="tab"
        accessibilityState={{ selected: on }}
        style={{ flex: 1, borderRadius: 999, paddingVertical: 9, alignItems: 'center', backgroundColor: on ? C.royal : 'transparent' }}
      >
        <Txt style={{ fontSize: 13, fontWeight: '600', color: on ? C.goldLight : ink(0.55) }}>
          {label} ({count})
        </Txt>
      </Pressable>
    );
  };

  const searchRow = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Field value={query} onChangeText={setQuery} placeholder={x('searchPlaceholder')} returnKeyType="search" radius={999} style={{ paddingLeft: 40, paddingRight: 38 }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 14 }}>
          <Search size={16} color={ink(0.4)} />
        </View>
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel={x('cancel')} style={{ position: 'absolute', right: 12 }}>
            <X size={16} color={ink(0.45)} />
          </Pressable>
        )}
      </View>
      <Pressable
        onPress={() => setFilterOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={x('filterTitle')}
        style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: filterCount > 0 ? C.royal : '#fff', borderWidth: 1, borderColor: filterCount > 0 ? C.royal : roy(0.15), alignItems: 'center', justifyContent: 'center' }}
      >
        <SlidersHorizontal size={18} color={filterCount > 0 ? C.goldLight : C.royal} />
        {filterCount > 0 && (
          <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
            <Txt style={{ fontSize: 10, fontWeight: '700', color: C.royalDark }}>{filterCount}</Txt>
          </View>
        )}
      </Pressable>
    </View>
  );

  const emptyWishlist = (
    <View style={{ alignItems: 'center', paddingTop: 56, paddingBottom: 40, paddingHorizontal: 24 }}>
      <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: rgba(C.blush, 0.1), alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', ...shadow(6, C.blush, 0.25) }}>
          <Heart size={30} color={C.blush} />
        </View>
      </View>
      <Txt display style={{ fontSize: 18, fontWeight: '600', marginTop: 22, textAlign: 'center' }}>{t('wishlistEmpty')}</Txt>
      <Txt style={{ fontSize: 13, color: ink(0.5), marginTop: 8, textAlign: 'center', lineHeight: 20 }}>{x('emptyHint')}</Txt>
      <Button style={{ marginTop: 24 }} onPress={() => navigate('/designs')}>{x('browse')}</Button>
      <Pressable onPress={() => setForm({ mode: 'create' })} hitSlop={8} style={{ marginTop: 16 }}>
        <Txt style={{ fontSize: 12.5, fontWeight: '600', color: C.goldDark }}>+ {x('newCollection')}</Txt>
      </Pressable>
    </View>
  );

  const itemsTab = (
    <>
      {/* collection chips (hidden until something is saved) */}
      {entries.length > 0 && (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, marginTop: 14, marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, alignItems: 'center' }}>
        <Chip label={`${x('allChip')} (${entries.length})`} selected={activeCollection === null} onPress={() => setActiveCollection(null)} />
        {collections.map((c) => (
          <Chip key={c.id} label={`${c.name} (${counts[c.id] ?? 0})`} selected={activeCollection === c.id} onPress={() => setActiveCollection(c.id)} icon={<Folder size={12} color={activeCollection === c.id ? C.goldLight : ink(0.5)} />} />
        ))}
        <Chip label={x('newChip')} onPress={() => setForm({ mode: 'create' })} icon={<Plus size={12} color={ink(0.5)} />} />
      </ScrollView>
      )}

      {/* manage the open collection */}
      {activeCol && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, borderRadius: 14, borderWidth: 1, borderColor: roy(0.1), backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 10 }}>
          <Folder size={16} color={C.goldDark} />
          <Txt numberOfLines={1} style={{ flex: 1, fontSize: 13.5, fontWeight: '600' }}>{activeCol.name}</Txt>
          <Pressable onPress={() => setForm({ mode: 'rename', collection: activeCol })} hitSlop={8} accessibilityLabel={x('renameCollection')}>
            <Pencil size={16} color={C.royal} />
          </Pressable>
          <Pressable onPress={() => handleDeleteCollection(activeCol)} hitSlop={8} accessibilityLabel={x('deleteCollectionTitle')}>
            <Trash2 size={16} color={C.red} />
          </Pressable>
        </View>
      )}

      {entries.length === 0 ? (
        emptyWishlist
      ) : visible.length === 0 ? (
        <View style={{ alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 }}>
          <Search size={28} color={ink(0.2)} />
          <Txt style={{ fontSize: 13, color: ink(0.5), marginTop: 12, textAlign: 'center', lineHeight: 19 }}>
            {activeCol && !hasNarrowing ? x('collectionEmpty') : x('noResults')}
          </Txt>
          {hasNarrowing && (
            <Button variant="outline" style={{ marginTop: 16 }} onPress={clearAllNarrowing}>{x('clearFilters')}</Button>
          )}
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 10 }}>
            <Txt style={{ fontSize: 12, color: ink(0.5) }}>{x('savedCount', { n: visible.length })}</Txt>
            {hasNarrowing && (
              <Pressable onPress={clearAllNarrowing} hitSlop={8}>
                <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{x('clearFilters')}</Txt>
              </Pressable>
            )}
          </View>
          <View style={{ gap: 14 }}>
            {visible.map(({ entry, stock, offers: o }) => (
              <WishlistItemCard
                key={entry.design.id}
                entry={entry}
                collectionNames={entry.collectionIds.map(nameOf).filter((n): n is string => !!n)}
                stock={stock}
                offers={o}
                now={now}
                inCart={isInCart(entry.design.id)}
                onOpen={() => openDesign(entry.design)}
                onAddToCart={() => handleAddToCart(entry.design)}
                onViewCart={() => navigate('/cart')}
                onAddToCollection={() => setPickerFor(entry.design)}
                onShare={() => handleShare(entry.design)}
                onDelete={() => handleDelete(entry.design)}
                onCopyCode={handleCopyCode}
              />
            ))}
          </View>
        </>
      )}
    </>
  );

  const collectionsTab = (
    <View style={{ marginTop: 16 }}>
      {collections.length === 0 ? (
        <View style={{ alignItems: 'center', paddingVertical: 50, paddingHorizontal: 24 }}>
          <FolderPlus size={32} color={ink(0.2)} />
          <Txt style={{ fontSize: 14, color: ink(0.55), marginTop: 12, fontWeight: '600' }}>{x('collectionsEmptyTitle')}</Txt>
          <Txt style={{ fontSize: 12, color: ink(0.4), marginTop: 4, textAlign: 'center', lineHeight: 18 }}>{x('collectionsEmptyHint')}</Txt>
          <Button style={{ marginTop: 18 }} onPress={() => setForm({ mode: 'create' })}>{x('newCollection')}</Button>
        </View>
      ) : (
        <Grid cols={2} gap={12}>
          {[
            ...collections.map((c) => (
              <CollectionCard
                key={c.id}
                collection={c}
                covers={entries.filter((e) => e.collectionIds.includes(c.id)).slice(-4).map((e) => e.design)}
                count={counts[c.id] ?? 0}
                onOpen={() => openCollection(c.id)}
                onRename={() => setForm({ mode: 'rename', collection: c })}
                onDelete={() => handleDeleteCollection(c)}
              />
            )),
            <Pressable
              key="__new"
              onPress={() => setForm({ mode: 'create' })}
              accessibilityRole="button"
              style={{ minHeight: 190, borderRadius: 20, borderWidth: 1.5, borderStyle: 'dashed', borderColor: roy(0.25), alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: roy(0.03) }}
            >
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.royal, alignItems: 'center', justifyContent: 'center', ...shadow(4, C.royal, 0.25) }}>
                <Plus size={20} color={C.goldLight} />
              </View>
              <Txt style={{ fontSize: 12.5, fontWeight: '600', color: C.royal }}>{x('newCollection')}</Txt>
            </Pressable>,
          ]}
        </Grid>
      )}
    </View>
  );

  return (
    <AppShell
      title={t('wishlistTitle')}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 }}
      overlay={
        toast ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 84 + insets.bottom, alignItems: 'center', zIndex: 50 }}>
            <View style={{ borderRadius: 999, backgroundColor: C.royalDark, paddingHorizontal: 16, paddingVertical: 9, maxWidth: '86%' }}>
              <Txt style={{ color: '#fdf6ec', fontSize: 12, fontWeight: '500', textAlign: 'center' }}>{toast}</Txt>
            </View>
          </View>
        ) : undefined
      }
    >
      {searchRow}

      <View style={{ flexDirection: 'row', gap: 4, marginTop: 14, padding: 4, borderRadius: 999, backgroundColor: roy(0.06) }}>
        {tabBtn('items', x('tabItems'), entries.length)}
        {tabBtn('collections', x('tabCollections'), collections.length)}
      </View>

      {tab === 'items' ? itemsTab : collectionsTab}

      {filterOpen && (
        <WishlistFilterSheet
          value={filters}
          resultCount={visible.length}
          onChange={setFilters}
          onReset={() => setFilters(EMPTY_WISHLIST_FILTERS)}
          onClose={() => setFilterOpen(false)}
        />
      )}

      {pickerFor && (
        <CollectionPickerSheet
          design={pickerFor}
          collections={collections}
          counts={counts}
          memberIds={pickerMemberIds}
          onToggle={(id) => toggleInCollection(pickerFor, id)}
          onCreate={createFromPicker}
          onClose={() => setPickerFor(null)}
        />
      )}

      {form && (
        <CollectionFormSheet
          mode={form.mode}
          initialName={form.mode === 'rename' ? form.collection.name : ''}
          existingNames={collections.map((c) => c.name)}
          onSubmit={submitForm}
          onClose={() => setForm(null)}
        />
      )}
    </AppShell>
  );
}