import React from 'react';
import { Heart } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { AppShell } from '../components/layout';
import { DesignThumb } from '../components/catalog';
import { useWishlist } from '../contexts/WishlistContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router';
import { C, ink } from '../theme';
import { Grid, Txt } from '../ui';

export default function Wishlist() {
  const navigate = useNavigate();
  const { items, toggleWishlist } = useWishlist();
  const { t } = useLanguage();

  return (
    <AppShell title={t('wishlistTitle')} contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}>
      {items.length === 0 ? (
        <View style={{ alignItems: 'center', paddingVertical: 80 }}>
          <Heart size={32} color={ink(0.2)} />
          <Txt style={{ fontSize: 14, color: ink(0.4), marginTop: 12 }}>{t('wishlistEmpty')}</Txt>
        </View>
      ) : (
        <Grid cols={2} gap={12}>
          {items.map((d) => (
            <View key={d.id}>
              <View>
                <Pressable onPress={() => navigate(`/designs/${d.id}`)}>
                  <DesignThumb design={d} style={{ height: 176, width: '100%' }} />
                </Pressable>
                <Pressable onPress={() => toggleWishlist(d)} style={{ position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center' }}>
                  <Heart size={14} color={C.blush} fill={C.blush} />
                </Pressable>
              </View>
              <Txt numberOfLines={1} style={{ fontSize: 12, fontWeight: '600', marginTop: 8 }}>{d.name}</Txt>
              <Txt style={{ fontSize: 12, color: C.goldDark, fontWeight: '700' }}>₹{d.price.toLocaleString('en-IN')}</Txt>
            </View>
          ))}
        </Grid>
      )}
    </AppShell>
  );
}
