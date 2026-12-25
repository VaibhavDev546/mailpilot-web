import React from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, ChevronRight, FileText, Inbox, LayoutTemplate, Settings as Cog } from 'lucide-react-native';
import { Card, MockBanner, Screen, ScreenHeader } from '@/components/ui';
import { colors, fonts } from '@/constants';
import { useMessages, useNotifications } from '@/hooks/queries';

export default function More() {
  const router = useRouter();
  const msgs = useMessages();
  const notifs = useNotifications();
  const unreadReplies = (msgs.data ?? []).filter((m) => m.direction === 'inbound' && !m.read).length;
  const unreadNotifs = (notifs.data ?? []).filter((n) => !n.read).length;
  const items = [
    { label: 'Replies', desc: 'Messages from recruiters', icon: Inbox, to: '/replies', count: unreadReplies },
    { label: 'Templates', desc: 'Reusable outreach messages', icon: LayoutTemplate, to: '/templates', count: 0 },
    { label: 'Documents', desc: 'Resumes and attachments', icon: FileText, to: '/documents', count: 0 },
    { label: 'Notifications', desc: 'Follow-up and send alerts', icon: Bell, to: '/notifications', count: unreadNotifs },
    { label: 'Settings', desc: 'Sender, sending window, Gmail', icon: Cog, to: '/settings', count: 0 },
  ];
  return (
    <Screen edges={['top', 'left', 'right']} contentStyle={{ paddingTop: 0 }}>
      <ScreenHeader eyebrow="Library & account" title="More" subtitle="Everything outside the main pipeline" />
      <MockBanner />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {items.map((it) => (
          <Card key={it.label} onPress={() => router.push(it.to as any)} style={{ flexGrow: 1, flexBasis: 280, padding: 16, marginBottom: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
              <View style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
                <it.icon size={19} color={colors.ink} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 15.5, fontWeight: '600', letterSpacing: -0.2 }}>{it.label}</Text>
                <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 12.5, marginTop: 2 }} numberOfLines={1}>{it.desc}</Text>
              </View>
              {it.count > 0 && (
                <View style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFFDF8', fontFamily: fonts.mono, fontSize: 10, fontWeight: '600' }}>{it.count}</Text>
                </View>
              )}
              <ChevronRight size={18} color={colors.faint} />
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
