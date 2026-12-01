// LOCATION: src/pages/Orders.tsx   (REPLACE the existing file)
import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronRight, PackageSearch, Search, SlidersHorizontal, Star, Timer, X, Zap } from 'lucide-react-native';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { AppShell } from '../components/layout';
import { ReviewBlock } from '../components/OrderReviewSheet';
import { StarRating } from '../components/RepFeedbackWidgets';
import { useOrders, STAGES } from '../contexts/OrderContext';
import { useOffers } from '../contexts/OffersContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { designs } from '../data/designs';
import { resolveCatalogImage } from '../lib/catalogImages';
import { useStageText } from '../lib/orderStages';
import {
  CATEGORY_OPTIONS, DATE_OPTIONS, EMPTY_FILTERS, STATUS_OPTIONS, TYPE_OPTIONS,
  activeFilterCount, applyFilters, isCurrent, monthKey, orderTypeLabel, orderTypeOf, searchOrders, sortNewest, timeLeft,
  type OrderFilters, type StatusFilter,
} from '../lib/orderFilters';
import type { DesignCategory, Order, OrderType } from '../types';
import { C, gld, ink, roy, shadow } from '../theme';
import { Badge, Button, Field, Hairline, Sheet, Txt } from '../ui';

type Tab = 'current' | 'previous' | 'history' | 'reviews' | 'offers';
const TABS: { key: Tab; label: string }[] = [
  { key: 'current', label: 'Current' },
  { key: 'previous', label: 'Previous' },
  { key: 'history', label: 'Order History' },
  { key: 'reviews', label: 'Ratings & Reviews' },
  { key: 'offers', label: 'Flash Offers' },
];

const toggle = <T,>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/* ----------------------------- small pieces ----------------------------- */

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: on ? C.gold : roy(0.12), backgroundColor: on ? gld(0.15) : '#fff' }}>
      <Txt style={{ fontSize: 13, fontWeight: on ? '600' : '400', color: on ? C.goldDark : ink(0.65) }}>{label}</Txt>
    </Pressable>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 20 }}>
      <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.4, textTransform: 'uppercase', color: ink(0.5), marginBottom: 10 }}>{title}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>
    </View>
  );
}

/** Bottom sheet with the four filters: order status, date, garment category, order type. */
function FilterSheet({ value, onApply, onClose }: { value: OrderFilters; onApply: (f: OrderFilters) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<OrderFilters>(value);
  const st = useStageText();
  const statusLabel = (s: StatusFilter) => (s === 'Payment pending' ? 'Payment pending' : st.label(s));
  return (
    <Sheet visible onClose={onClose} maxHeight={0.9}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <Txt display style={{ fontSize: 18, fontWeight: '600' }}>Filters</Txt>
        <Pressable onPress={onClose} accessibilityLabel="Close" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
          <X size={15} color={ink(0.5)} />
        </Pressable>
      </View>

      <FilterGroup title="Order status">
        {STATUS_OPTIONS.map((s) => (
          <Chip key={s} label={statusLabel(s)} on={draft.statuses.includes(s)} onPress={() => setDraft((d) => ({ ...d, statuses: toggle(d.statuses, s) }))} />
        ))}
      </FilterGroup>

      <FilterGroup title="Date">
        {DATE_OPTIONS.map((o) => (
          <Chip key={o.key} label={o.label} on={draft.date === o.key} onPress={() => setDraft((d) => ({ ...d, date: o.key }))} />
        ))}
      </FilterGroup>

      <FilterGroup title="Garment category">
        {CATEGORY_OPTIONS.map((c: DesignCategory) => (
          <Chip key={c} label={c} on={draft.categories.includes(c)} onPress={() => setDraft((d) => ({ ...d, categories: toggle(d.categories, c) }))} />
        ))}
      </FilterGroup>

      <FilterGroup title="Order type">
        {TYPE_OPTIONS.map((o) => (
          <Chip key={o.key} label={o.label} on={draft.types.includes(o.key as OrderType)} onPress={() => setDraft((d) => ({ ...d, types: toggle(d.types, o.key as OrderType) }))} />
        ))}
      </FilterGroup>

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
        <View style={{ flex: 1 }}>
          <Button variant="outline" fullWidth onPress={() => setDraft(EMPTY_FILTERS)}>Reset</Button>
        </View>
        <View style={{ flex: 1.4 }}>
          <Button fullWidth onPress={() => { onApply(draft); onClose(); }}>
            {activeFilterCount(draft) > 0 ? `Apply (${activeFilterCount(draft)})` : 'Apply'}
          </Button>
        </View>
      </View>
    </Sheet>
  );
}

function Thumb({ order }: { order: Order }) {
  const d = designs.find((x) => x.name === order.designName);
  const src = d?.images?.full ? resolveCatalogImage(d.images.full) : undefined;
  return src ? (
    <Image source={src} style={{ width: 64, height: 78, borderRadius: 12 }} resizeMode="cover" />
  ) : (
    <View style={{ width: 64, height: 78, borderRadius: 12, backgroundColor: gld(0.15) }} />
  );
}

/* ------------------------------ order card ------------------------------ */

function OrderCard({ order, mode }: { order: Order; mode: 'current' | 'previous' }) {
  const navigate = useNavigate();
  const st = useStageText();
  const unpaid = order.paymentStatus === 'pending';
  const idx = STAGES.indexOf(order.stage);
  const matched = designs.find((x) => x.name === order.designName);
  return (
    <View style={[{ borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: unpaid ? C.gold : roy(0.05), padding: 14, overflow: 'hidden' }, shadow(2, '#000', 0.06)]}>
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, backgroundColor: mode === 'current' ? C.gold : C.emerald }} />
      <Pressable onPress={() => navigate(unpaid ? `/pay/${order.id}` : `/order-tracking/${order.id}`)} style={{ flexDirection: 'row', gap: 12, paddingLeft: 4 }}>
        <Thumb order={order} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt display numberOfLines={1} style={{ fontSize: 15, fontWeight: '600' }}>{order.designName}</Txt>
          <Txt style={{ fontSize: 11, color: ink(0.4), marginTop: 3 }}>
            <Txt style={{ fontSize: 11, color: gld(0.8), fontWeight: '600' }}>#{order.id}</Txt> · {order.placedOn}
          </Txt>
          <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 2 }}>{order.category} · {orderTypeLabel(orderTypeOf(order))}</Txt>
          <View style={{ marginTop: 8, flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
            <Badge tone={mode === 'previous' ? 'royal' : 'gold'}>{st.label(order.stage)}</Badge>
            {unpaid && <Badge tone="blush">Payment pending</Badge>}
          </View>
        </View>
        <View style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <ChevronRight size={16} color={ink(0.3)} />
          <Txt style={{ fontSize: 14, fontWeight: '700', color: C.goldDark }}>₹{order.amount.toLocaleString('en-IN')}</Txt>
        </View>
      </Pressable>

      {mode === 'current' && (
        <View style={{ marginTop: 12, paddingLeft: 4 }}>
          <View style={{ height: 5, borderRadius: 3, backgroundColor: roy(0.1), overflow: 'hidden' }}>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: C.royal, width: `${((Math.max(idx, 0) + 1) / STAGES.length) * 100}%` }} />
          </View>
          <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 5 }}>
            {st.ui('step', { n: Math.max(idx, 0) + 1, total: STAGES.length })}{order.expectedDelivery ? ` · Expected ${order.expectedDelivery}` : ''}
          </Txt>
        </View>
      )}

      {unpaid && (
        <Pressable onPress={() => navigate(`/pay/${order.id}`)} style={{ marginTop: 12, marginLeft: 4, borderRadius: 999, backgroundColor: C.royal, paddingVertical: 11, alignItems: 'center' }}>
          <Txt style={{ color: C.goldLight, fontSize: 13, fontWeight: '600' }}>Pay now · ₹{order.amount.toLocaleString('en-IN')}</Txt>
        </Pressable>
      )}

      {mode === 'current' && !unpaid && (
        <Pressable onPress={() => navigate(`/order-tracking/${order.id}`)} style={{ marginTop: 12, marginLeft: 4, borderRadius: 999, borderWidth: 1, borderColor: gld(0.5), paddingVertical: 10, alignItems: 'center' }}>
          <Txt style={{ color: C.goldDark, fontSize: 13, fontWeight: '600' }}>Track order</Txt>
        </Pressable>
      )}

      {mode === 'previous' && (
        <View style={{ paddingLeft: 4 }}>
          <ReviewBlock order={order} compact />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
            <Pressable onPress={() => navigate(`/order-tracking/${order.id}`)} style={{ flex: 1, borderRadius: 999, borderWidth: 1, borderColor: roy(0.15), paddingVertical: 10, alignItems: 'center' }}>
              <Txt style={{ color: C.royal, fontSize: 13, fontWeight: '500' }}>View details</Txt>
            </Pressable>
            {matched && (
              <Pressable onPress={() => navigate(`/designs/${matched.id}`)} style={{ flex: 1, borderRadius: 999, backgroundColor: C.royal, paddingVertical: 10, alignItems: 'center' }}>
                <Txt style={{ color: C.goldLight, fontSize: 13, fontWeight: '600' }}>Buy again</Txt>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

/* ---------------------------------- page ---------------------------------- */

export default function Orders() {
  const navigate = useNavigate();
  const { orders } = useOrders();
  const { offers, appliedCode, applyCode } = useOffers();
  const { t } = useLanguage();
  const st = useStageText();

  const [tab, setTab] = useState<Tab>('current');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<OrderFilters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [offerMsg, setOfferMsg] = useState<string | null>(null);

  // ticks once a second only while the Flash Offers tab is open
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (tab !== 'offers') return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [tab]);

  const filterCount = activeFilterCount(filters);
  const refine = (list: Order[]) => sortNewest(applyFilters(searchOrders(list, query), filters));

  const current = useMemo(
    // unpaid orders first, so the customer never has to hunt for what to pay
    () => refine(orders.filter(isCurrent)).sort((a, b) => Number(b.paymentStatus === 'pending') - Number(a.paymentStatus === 'pending')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orders, query, filters],
  );
  const previous = useMemo(() => refine(orders.filter((o) => !isCurrent(o))), [orders, query, filters]); // eslint-disable-line react-hooks/exhaustive-deps
  const history = useMemo(() => refine(orders), [orders, query, filters]); // eslint-disable-line react-hooks/exhaustive-deps
  const delivered = previous;
  const toReview = delivered.filter((o) => !o.review);
  const reviewed = delivered.filter((o) => !!o.review);
  const allReviewed = orders.filter((o) => o.review);
  const avg = allReviewed.length ? allReviewed.reduce((s, o) => s + (o.review?.rating ?? 0), 0) / allReviewed.length : 0;

  const flash = offers.filter((o) => o.flash && o.expiresAt && timeLeft(o.expiresAt, now));

  const counts: Record<Tab, number | undefined> = {
    current: orders.filter(isCurrent).length,
    previous: orders.filter((o) => !isCurrent(o)).length,
    history: orders.length,
    reviews: orders.filter((o) => !isCurrent(o) && !o.review).length || undefined,
    offers: flash.length || undefined,
  };

  const showSearch = tab !== 'offers';
  const refining = !!query.trim() || filterCount > 0;

  const empty = (title: string, sub: string) => (
    <View style={{ alignItems: 'center', paddingVertical: 64 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: gld(0.1), borderWidth: 1, borderColor: gld(0.2), alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
        <PackageSearch size={24} color={ink(0.3)} strokeWidth={1.5} />
      </View>
      <Txt display style={{ fontSize: 16, color: ink(0.7), marginBottom: 4 }}>{refining ? 'No orders match' : title}</Txt>
      <Txt style={{ fontSize: 14, color: ink(0.4), textAlign: 'center', maxWidth: 240, lineHeight: 20 }}>{refining ? 'Try a different search or clear your filters.' : sub}</Txt>
      {refining && (
        <Button variant="outline" style={{ marginTop: 16 }} onPress={() => { setQuery(''); setFilters(EMPTY_FILTERS); }}>Clear search &amp; filters</Button>
      )}
    </View>
  );

  const statusLabel = (s: StatusFilter) => (s === 'Payment pending' ? s : st.label(s));
  const activeChips: { key: string; label: string; remove: () => void }[] = [
    ...filters.statuses.map((s) => ({ key: `s-${s}`, label: statusLabel(s), remove: () => setFilters((f) => ({ ...f, statuses: f.statuses.filter((x) => x !== s) })) })),
    ...(filters.date !== 'any' ? [{ key: 'date', label: DATE_OPTIONS.find((d) => d.key === filters.date)?.label ?? '', remove: () => setFilters((f) => ({ ...f, date: 'any' as const })) }] : []),
    ...filters.categories.map((c) => ({ key: `c-${c}`, label: c, remove: () => setFilters((f) => ({ ...f, categories: f.categories.filter((x) => x !== c) })) })),
    ...filters.types.map((ty) => ({ key: `t-${ty}`, label: orderTypeLabel(ty), remove: () => setFilters((f) => ({ ...f, types: f.types.filter((x) => x !== ty) })) })),
  ];

  /* ------------ tab bodies ------------ */
  let body: React.ReactNode = null;

  if (tab === 'current') {
    body = current.length === 0
      ? empty('No current orders', 'Orders that are being stitched will show up here.')
      : <View style={{ gap: 14 }}>{current.map((o) => <OrderCard key={o.id} order={o} mode="current" />)}</View>;
  } else if (tab === 'previous') {
    body = previous.length === 0
      ? empty('No previous orders', 'Delivered orders will appear here.')
      : <View style={{ gap: 14 }}>{previous.map((o) => <OrderCard key={o.id} order={o} mode="previous" />)}</View>;
  } else if (tab === 'history') {
    // every order ever placed, grouped by month
    const groups: { month: string; items: Order[] }[] = [];
    history.forEach((o) => {
      const k = monthKey(o);
      const g = groups.find((x) => x.month === k);
      if (g) g.items.push(o);
      else groups.push({ month: k, items: [o] });
    });
    body = history.length === 0
      ? empty('No orders yet', 'Everything you order will be listed here.')
      : (
        <View>
          {groups.map((g) => (
            <View key={g.month} style={{ marginBottom: 18 }}>
              <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase', color: C.goldDark, marginBottom: 8 }}>{g.month}</Txt>
              <View style={{ borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.05), overflow: 'hidden' }}>
                {g.items.map((o, i) => (
                  <Pressable key={o.id} onPress={() => navigate(o.paymentStatus === 'pending' ? `/pay/${o.id}` : `/order-tracking/${o.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: roy(0.06) }}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt numberOfLines={1} style={{ fontSize: 14, fontWeight: '600' }}>{o.designName}</Txt>
                      <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 2 }}>#{o.id} · {o.placedOn} · {o.category}</Txt>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <Txt style={{ fontSize: 13, fontWeight: '700', color: C.goldDark }}>₹{o.amount.toLocaleString('en-IN')}</Txt>
                      <Txt style={{ fontSize: 11, color: o.stage === 'Delivered' ? C.emerald : ink(0.5), fontWeight: '600' }}>{st.label(o.stage)}</Txt>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
        </View>
      );
  } else if (tab === 'reviews') {
    body = (
      <View>
        <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: gld(0.25), padding: 16, marginBottom: 18 }, shadow(2, '#000', 0.05)]}>
          <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: gld(0.15), alignItems: 'center', justifyContent: 'center' }}>
            <Star size={22} color={C.gold} fill={C.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt display style={{ fontSize: 18, fontWeight: '600' }}>{allReviewed.length ? `${avg.toFixed(1)} average` : 'No reviews yet'}</Txt>
            <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 2 }}>
              {allReviewed.length} review{allReviewed.length === 1 ? '' : 's'} · {orders.filter((o) => !isCurrent(o) && !o.review).length} waiting for your rating
            </Txt>
          </View>
        </View>

        {toReview.length === 0 && reviewed.length === 0 && empty('Nothing to rate yet', 'Once an order is delivered you can rate and review it here.')}

        {toReview.length > 0 && (
          <View style={{ marginBottom: 12 }}>
            <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase', color: C.goldDark, marginBottom: 8 }}>Waiting for your review</Txt>
            <View style={{ gap: 12 }}>
              {toReview.map((o) => (
                <View key={o.id} style={{ borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.05), padding: 14 }}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Thumb order={o} />
                    <View style={{ flex: 1 }}>
                      <Txt numberOfLines={1} style={{ fontSize: 14, fontWeight: '600' }}>{o.designName}</Txt>
                      <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 2 }}>#{o.id} · Delivered {o.stageDates?.Delivered ?? o.placedOn}</Txt>
                    </View>
                  </View>
                  <ReviewBlock order={o} compact />
                </View>
              ))}
            </View>
          </View>
        )}

        {reviewed.length > 0 && (
          <View>
            <Txt style={{ fontSize: 11, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase', color: C.goldDark, marginBottom: 8 }}>Your reviews</Txt>
            <View style={{ gap: 12 }}>
              {reviewed.map((o) => (
                <View key={o.id} style={{ borderRadius: 18, backgroundColor: '#fff', borderWidth: 1, borderColor: roy(0.05), padding: 14 }}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Thumb order={o} />
                    <View style={{ flex: 1 }}>
                      <Txt numberOfLines={1} style={{ fontSize: 14, fontWeight: '600' }}>{o.designName}</Txt>
                      <Txt style={{ fontSize: 11, color: ink(0.45), marginTop: 2, marginBottom: 6 }}>#{o.id} · {o.placedOn}</Txt>
                      <StarRating value={o.review?.rating ?? 0} size={14} readOnly />
                    </View>
                  </View>
                  <ReviewBlock order={o} compact />
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  } else {
    body = (
      <View>
        <Txt style={{ fontSize: 12, color: ink(0.5), marginBottom: 12 }}>Limited-time offers — grab them before the timer runs out.</Txt>
        {flash.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 64 }}>
            <Zap size={28} color={ink(0.25)} />
            <Txt style={{ fontSize: 14, color: ink(0.45), marginTop: 12, textAlign: 'center' }}>No flash offers right now. Check back soon!</Txt>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {flash.map((o) => {
              const left = timeLeft(o.expiresAt as number, now);
              const applied = appliedCode === o.code;
              return (
                <View key={o.id} style={[{ borderRadius: 20, backgroundColor: C.royal, padding: 16, overflow: 'hidden' }, shadow(6, C.royalDark, 0.2)]}>
                  <View style={{ position: 'absolute', top: -30, right: -30, width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(233,201,141,0.15)' }} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <Zap size={14} color={C.goldLight} fill={C.goldLight} />
                    <Txt style={{ fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase', fontWeight: '700', color: C.goldLight }}>Flash offer</Txt>
                  </View>
                  <Txt display style={{ color: '#fdf6ec', fontSize: 18, fontWeight: '600' }}>{o.title}</Txt>
                  <Txt style={{ color: 'rgba(253,246,236,0.65)', fontSize: 12, marginTop: 2 }}>{o.description} · Code {o.code}</Txt>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 10, paddingVertical: 6 }}>
                      <Timer size={13} color={C.goldLight} />
                      <Txt style={{ fontSize: 12, fontWeight: '700', color: C.goldLight }}>Ends in {left}</Txt>
                    </View>
                    <Pressable
                      onPress={() => setOfferMsg(applyCode(o.code).message)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, backgroundColor: applied ? '#ecfdf5' : C.goldLight, paddingHorizontal: 16, paddingVertical: 8 }}
                    >
                      {applied && <Check size={12} color={C.emerald} />}
                      <Txt style={{ fontSize: 12, fontWeight: '700', color: applied ? C.emerald : C.royalDark }}>{applied ? 'Applied' : 'Apply'}</Txt>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
        {!!offerMsg && <Txt style={{ fontSize: 12, color: C.goldDark, textAlign: 'center', marginTop: 14 }}>{offerMsg}</Txt>}
        <Pressable onPress={() => navigate('/offers')} style={{ alignSelf: 'center', marginTop: 18 }}>
          <Txt style={{ fontSize: 13, fontWeight: '600', color: C.goldDark }}>See all offers &amp; rewards</Txt>
        </Pressable>
      </View>
    );
  }

  return (
    <AppShell header={null} contentStyle={{ paddingHorizontal: 20, paddingTop: 60, paddingBottom: 24 }}>
      <Txt style={{ fontSize: 10, letterSpacing: 3, textTransform: 'uppercase', color: C.gold, fontWeight: '600', marginBottom: 6 }}>{t('ordersEyebrow' as any)}</Txt>
      <Txt display style={{ fontSize: 24, fontWeight: '600' }}>{t('myOrders')}</Txt>
      <Hairline colors={[gld(0.6), gld(0.2), 'transparent']} style={{ marginTop: 12 }} />

      {/* Search + filters */}
      {showSearch && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 }}>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Field
              value={query}
              onChangeText={setQuery}
              placeholder="Search by order ID, design or category"
              returnKeyType="search"
              autoCorrect={false}
              radius={999}
              style={{ paddingLeft: 42, paddingRight: query ? 40 : 16 }}
            />
            <View pointerEvents="none" style={{ position: 'absolute', left: 15 }}>
              <Search size={16} color={ink(0.4)} />
            </View>
            {!!query && (
              <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search" style={{ position: 'absolute', right: 14 }}>
                <X size={16} color={ink(0.45)} />
              </Pressable>
            )}
          </View>
          <Pressable onPress={() => setShowFilters(true)} accessibilityLabel="Filters" style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: filterCount ? C.royal : '#fff', borderWidth: 1, borderColor: filterCount ? C.royal : roy(0.12), alignItems: 'center', justifyContent: 'center' }}>
            <SlidersHorizontal size={17} color={filterCount ? C.goldLight : C.royal} />
            {filterCount > 0 && (
              <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                <Txt style={{ fontSize: 10, fontWeight: '700', color: '#fff' }}>{filterCount}</Txt>
              </View>
            )}
          </Pressable>
        </View>
      )}

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 14 }}>
        {TABS.map((tb) => {
          const on = tab === tb.key;
          const n = counts[tb.key];
          return (
            <Pressable key={tb.key} onPress={() => setTab(tb.key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: on ? C.royal : '#fff', borderWidth: 1, borderColor: on ? C.royal : roy(0.12) }}>
              {tb.key === 'offers' && <Zap size={12} color={on ? C.goldLight : C.goldDark} fill={on ? C.goldLight : 'transparent'} />}
              <Txt style={{ fontSize: 13, fontWeight: on ? '600' : '500', color: on ? C.goldLight : ink(0.65) }}>{tb.label}</Txt>
              {n !== undefined && (
                <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: on ? gld(0.25) : gld(0.18), alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
                  <Txt style={{ fontSize: 10, fontWeight: '700', color: on ? C.goldLight : C.goldDark }}>{n}</Txt>
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Active filters */}
      {showSearch && activeChips.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
          {activeChips.map((c) => (
            <Pressable key={c.key} onPress={c.remove} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, backgroundColor: gld(0.15), paddingHorizontal: 12, paddingVertical: 6 }}>
              <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark }}>{c.label}</Txt>
              <X size={12} color={C.goldDark} />
            </Pressable>
          ))}
          <Pressable onPress={() => setFilters(EMPTY_FILTERS)} style={{ justifyContent: 'center', paddingHorizontal: 6 }}>
            <Txt style={{ fontSize: 12, fontWeight: '600', color: C.blush }}>Clear all</Txt>
          </Pressable>
        </ScrollView>
      )}

      {body}

      {showFilters && <FilterSheet value={filters} onApply={setFilters} onClose={() => setShowFilters(false)} />}
    </AppShell>
  );
}