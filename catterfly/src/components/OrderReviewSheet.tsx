// LOCATION: src/components/OrderReviewSheet.tsx   (NEW file)
import React, { useState } from 'react';
import { MessageSquare, Pencil, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { StarRating } from './RepFeedbackWidgets';
import { useOrders } from '../contexts/OrderContext';
import type { Order } from '../types';
import { C, gld, ink, roy } from '../theme';
import { Button, Field, Sheet, Txt } from '../ui';

const RATING_WORDS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

/** Bottom sheet where the customer rates a delivered outfit (1-5 stars) and optionally writes a review. */
export function ReviewSheet({ order, onClose }: { order: Order; onClose: () => void }) {
  const { submitReview } = useOrders();
  const [rating, setRating] = useState(order.review?.rating ?? 0);
  const [comment, setComment] = useState(order.review?.comment ?? '');

  const save = () => {
    if (rating < 1) return;
    submitReview(order.id, { rating, comment: comment.trim() || undefined });
    onClose();
  };

  return (
    <Sheet visible onClose={onClose}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
        <View style={{ flex: 1 }}>
          <Txt display style={{ fontSize: 18, fontWeight: '600' }}>{order.review ? 'Edit your review' : 'Rate your outfit'}</Txt>
          <Txt numberOfLines={1} style={{ fontSize: 12, color: ink(0.5), marginTop: 2 }}>{order.designName} · #{order.id}</Txt>
        </View>
        <Pressable onPress={onClose} accessibilityLabel="Close" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: roy(0.05), alignItems: 'center', justifyContent: 'center' }}>
          <X size={15} color={ink(0.5)} />
        </Pressable>
      </View>

      <View style={{ alignItems: 'center', paddingVertical: 8 }}>
        <StarRating value={rating} onChange={setRating} size={36} />
        <Txt style={{ fontSize: 12, fontWeight: '600', color: C.goldDark, marginTop: 8, height: 18 }}>{RATING_WORDS[rating]}</Txt>
      </View>

      <Txt style={{ fontSize: 11, letterSpacing: 1.1, textTransform: 'uppercase', color: ink(0.5), marginBottom: 6, marginTop: 8 }}>Your review (optional)</Txt>
      <Field value={comment} onChangeText={setComment} placeholder="How were the fit, stitching and finishing?" multiline maxLength={500} style={{ minHeight: 96 }} />
      <Txt style={{ fontSize: 11, color: ink(0.35), textAlign: 'right', marginTop: 4 }}>{comment.length}/500</Txt>

      <Button fullWidth style={{ marginTop: 14 }} disabled={rating < 1} onPress={save}>{order.review ? 'Update review' : 'Submit review'}</Button>
    </Sheet>
  );
}

/** Shows the customer's review of a delivered order, or a "Rate & review" button if they haven't written one yet. */
export function ReviewBlock({ order, compact }: { order: Order; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  if (order.stage !== 'Delivered') return null;
  return (
    <>
      {order.review ? (
        <View style={{ borderRadius: 14, backgroundColor: 'rgba(253,246,236,0.7)', borderWidth: 1, borderColor: gld(0.25), padding: 12, marginTop: compact ? 10 : 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <StarRating value={order.review.rating} size={15} readOnly />
            <Pressable onPress={() => setOpen(true)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Pencil size={12} color={C.goldDark} />
              <Txt style={{ fontSize: 11, fontWeight: '600', color: C.goldDark }}>Edit</Txt>
            </Pressable>
          </View>
          {!!order.review.comment && <Txt style={{ fontSize: 12, color: ink(0.7), marginTop: 8, lineHeight: 18 }}>{order.review.comment}</Txt>}
        </View>
      ) : (
        <Button variant="outline" fullWidth style={{ marginTop: compact ? 10 : 16 }} onPress={() => setOpen(true)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <MessageSquare size={15} color={C.royal} />
            <Txt style={{ color: C.royal, fontSize: 14, fontWeight: '500' }}>Rate &amp; review</Txt>
          </View>
        </Button>
      )}
      {open && <ReviewSheet order={order} onClose={() => setOpen(false)} />}
    </>
  );
}