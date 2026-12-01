// LOCATION: src/pages/OrderReview.tsx   (REPLACE the existing file)
// CHANGE: lists the reference designs the customer uploaded in the customisation steps, with the "CATTERFLY will review uploaded designs" notice.
import React from 'react';
import { MapPin, Ruler, Truck, Palette } from 'lucide-react-native';
import { View } from 'react-native';
import { Page } from '../components/layout';
import { DesignThumb } from '../components/catalog';
import { useCart } from '../contexts/CartContext';
import { summarizeUpload, useDesignStudio } from '../contexts/DesignStudioContext';
import { REFERENCE_DISCLAIMER, REVIEW_NOTICE, STUDIO_CATEGORIES } from '../data/designStudio';
import { useMeasurement } from '../contexts/MeasurementContext';
import { useUser } from '../contexts/UserContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, gld, ink, roy } from '../theme';
import { Button, Card, Txt } from '../ui';

export default function OrderReview() {
  const navigate = useNavigate();
  const { selectedDesign } = useCart();
  const { booking: latestBooking, confirmedMeasurements } = useMeasurement();
  // a rejected appointment does not count as a booked measurement
  const booking = latestBooking && latestBooking.status !== 'rejected' ? latestBooking : null;
  const { addresses } = useUser();
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0];
  const { t, language } = useLanguage();
  const studio = useDesignStudio();
  const studioUploads = STUDIO_CATEGORIES.filter((c) => studio.hasUpload(c.key));

  if (!selectedDesign) {
    return (
      <Page title={t('orderReviewTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 40, alignItems: 'center' }}>
        <Txt style={{ fontSize: 14, color: ink(0.5), textAlign: 'center' }}>{t('orderReviewNoDesign')}</Txt>
        <Button style={{ marginTop: 16 }} onPress={() => navigate('/designs')}>{t('orderReviewBrowseDesigns')}</Button>
      </Page>
    );
  }

  return (
    <Page
      title={t('orderReviewTitle')}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 }}
      bottom={<Button fullWidth onPress={() => navigate('/checkout')}>{t('orderReviewProceedCheckout')}</Button>}
    >
      <Card style={{ flexDirection: 'row', gap: 12 }}>
        <DesignThumb design={selectedDesign} style={{ width: 80, height: 96 }} />
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 14, fontWeight: '600' }}>{selectedDesign.name}</Txt>
          <Txt style={{ fontSize: 12, color: ink(0.5) }}>{selectedDesign.category}</Txt>
          <Txt style={{ fontSize: 14, fontWeight: '600', color: C.goldDark, marginTop: 4 }}>₹{selectedDesign.price.toLocaleString('en-IN')}</Txt>
        </View>
      </Card>

      <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ruler size={16} color={C.goldDark} />
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 14, fontWeight: '500' }}>{booking ? t('orderReviewMeasurementBooked') : confirmedMeasurements.length > 0 ? confirmedMeasurements.map((m) => m.name).join(', ') : t('orderReviewMeasurementPending')}</Txt>
          {booking && <Txt style={{ fontSize: 11, color: ink(0.45) }}>{booking.date} · {booking.timeSlot}</Txt>}
          {booking?.status === 'pending' && (
            <Txt style={{ fontSize: 11, color: C.goldDark, marginTop: 2 }}>{language === 'ta' ? 'நிர்வாகியின் ஒப்புதலுக்காக காத்திருக்கிறது' : 'Awaiting admin approval'}</Txt>
          )}
        </View>
      </Card>

      {/* Uploaded design references (neck / sleeve / top / pant) — reviewed by CATTERFLY before final confirmation */}
      {studio.needsReview && (
        <Card style={{ marginTop: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Palette size={16} color={C.goldDark} />
            <Txt style={{ flex: 1, fontSize: 14, fontWeight: '500' }}>Your uploaded designs</Txt>
          </View>
          {studioUploads.map((c) => (
            <View key={c.key} style={{ marginTop: 8, marginLeft: 28 }}>
              <Txt style={{ fontSize: 10, fontWeight: '600', letterSpacing: 1, textTransform: 'uppercase', color: C.goldDark }}>{c.title}</Txt>
              <Txt style={{ fontSize: 12, color: ink(0.65), marginTop: 1 }}>{summarizeUpload(c.key, studio.entries[c.key])}</Txt>
            </View>
          ))}
          <View style={{ marginTop: 12, borderRadius: 10, backgroundColor: gld(0.12), padding: 10 }}>
            <Txt style={{ fontSize: 11, color: ink(0.7), lineHeight: 16 }}>{REVIEW_NOTICE} {REFERENCE_DISCLAIMER}</Txt>
          </View>
        </Card>
      )}

      {defaultAddress && (
        <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <MapPin size={16} color={C.goldDark} />
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 14, fontWeight: '500' }}>{defaultAddress.label}</Txt>
            <Txt style={{ fontSize: 11, color: ink(0.45) }}>{defaultAddress.line1}, {defaultAddress.city} - {defaultAddress.pincode}</Txt>
          </View>
        </Card>
      )}

      <Card style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Truck size={16} color={C.goldDark} />
        <Txt style={{ fontSize: 14 }}>{t('orderReviewEstDelivery')}</Txt>
      </Card>

      <View style={{ marginTop: 24, gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt style={{ fontSize: 14, color: ink(0.6) }}>{t('orderReviewItemTotal')}</Txt>
          <Txt style={{ fontSize: 14, color: ink(0.6) }}>₹{selectedDesign.price.toLocaleString('en-IN')}</Txt>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt style={{ fontSize: 14, color: ink(0.6) }}>{t('orderReviewStitchingDelivery')}</Txt>
          <Txt style={{ fontSize: 14, color: ink(0.6) }}>{t('orderReviewIncluded')}</Txt>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 8, borderTopWidth: 1, borderTopColor: roy(0.1) }}>
          <Txt style={{ fontSize: 14, fontWeight: '600' }}>{t('orderReviewTotal')}</Txt>
          <Txt style={{ fontSize: 14, fontWeight: '600' }}>₹{selectedDesign.price.toLocaleString('en-IN')}</Txt>
        </View>
      </View>
    </Page>
  );
}