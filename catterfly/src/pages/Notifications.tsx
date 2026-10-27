// LOCATION: src/pages/Notifications.tsx   (REPLACE the existing file)
import React from 'react';
import { Bell, ChevronRight, Info, PackageCheck, Tag } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { AppShell } from '../components/layout';
import { useNotifications } from '../contexts/NotificationContext';
import { useLanguage, type TranslationKey } from '../contexts/LanguageContext';
import { useNavigate } from '../nav/router'; // NEW
import type { Notification } from '../types';
import { C, gld, ink, roy } from '../theme';
import { Txt } from '../ui';

const icons: Record<Notification['type'], typeof Bell> = { order: PackageCheck, offer: Tag, system: Info };

export default function Notifications() {
  const { notifications, markAsRead, markAllAsRead, unreadCount } = useNotifications();
  const { t } = useLanguage();
  const navigate = useNavigate(); // NEW

  return (
    <AppShell
      title={t('notificationsTitle')}
      right={unreadCount > 0 ? (
        <Pressable onPress={markAllAsRead}>
          <Txt style={{ fontSize: 11, fontWeight: '600', color: C.goldDark }}>{t('notificationsMarkAllRead')}</Txt>
        </Pressable>
      ) : undefined}
      contentStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 }}
    >
      <View style={{ gap: 10 }}>
        {notifications.map((n) => {
          const Icon = icons[n.type];
          // Translate when the notification carries keys; otherwise fall back to the stored English text.
          const title = n.titleKey ? t(n.titleKey as TranslationKey, n.params) : n.title;
          const body = n.bodyKey ? t(n.bodyKey as TranslationKey, n.params) : n.body;
          const time = n.timeKey ? t(n.timeKey as TranslationKey, n.timeParams) : n.time;
          return (
            <Pressable
              key={n.id}
              onPress={() => {
                markAsRead(n.id);
                if (n.link) navigate(n.link); // NEW: open the related screen (e.g. the pay screen)
              }}
              style={{ flexDirection: 'row', gap: 12, borderRadius: 16, padding: 16, borderWidth: 1, backgroundColor: n.read ? '#fff' : gld(0.08), borderColor: n.read ? roy(0.1) : gld(0.3) }}
            >
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: roy(0.1), alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={15} color={C.royal} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 14, fontWeight: '500' }}>{title}</Txt>
                <Txt style={{ fontSize: 12, color: ink(0.5), marginTop: 2 }}>{body}</Txt>
                <Txt style={{ fontSize: 10, color: ink(0.3), marginTop: 4 }}>{time}</Txt>
              </View>
              {n.link ? <ChevronRight size={16} color={ink(0.3)} style={{ alignSelf: 'center' }} /> : null}
              {!n.read && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.blush, marginTop: 4 }} />}
            </Pressable>
          );
        })}
      </View>
    </AppShell>
  );
}