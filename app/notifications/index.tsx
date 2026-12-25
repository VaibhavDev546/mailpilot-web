import React from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { AlertTriangle, Bell, CheckCircle2, Mail, PauseCircle } from 'lucide-react-native';
import { Button, EmptyState, ErrorState, Loading, ScreenHeader, columnStyle } from '@/components/ui';
import { colors, fonts } from '@/constants';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '@/hooks/queries';
import type { AppNotification } from '@/types';
import { errMsg, formatDateTime } from '@/utils/format';

const icon = (t: AppNotification['type']) => {
  switch (t) {
    case 'follow_up_due': return <Bell size={18} color={colors.warning} />;
    case 'reply_received': return <Mail size={18} color={colors.success} />;
    case 'campaign_completed': return <CheckCircle2 size={18} color={colors.blue} />;
    case 'send_failure': return <AlertTriangle size={18} color={colors.error} />;
    case 'sequence_paused': return <PauseCircle size={18} color={colors.warning} />;
    case 'campaign_failed':
    case 'sequence_failed':
    case 'email_bounced': return <AlertTriangle size={18} color={colors.error} />;
    case 'gmail_disconnected':
    case 'system': return <Bell size={18} color={colors.warning} />;
  }
};
const route = (t: NonNullable<AppNotification['target']>) => ({ lead: `/leads/${t.id}`, campaign: `/campaigns/${t.id}`, sequence: `/sequences/${t.id}`, reply: `/replies/${t.id}` }[t.type]);

export default function Notifications() {
  const router = useRouter();
  const q = useNotifications();
  const read = useMarkNotificationRead();
  const readAll = useMarkAllNotificationsRead();
  if (q.isLoading) return <Loading />;
  if (q.isError) return <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />;
  const items = [...(q.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const unread = items.filter((n) => !n.read).length;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <View style={{ flex: 1, ...columnStyle }}>
        <ScreenHeader
          eyebrow="Activity"
          title="Notifications"
          subtitle={unread > 0 ? `${unread} unread update${unread === 1 ? '' : 's'}` : 'You are up to date'}
          right={unread > 0 ? <Button small variant="secondary" title={`Mark all ${unread} as read`} onPress={() => readAll.mutate()} loading={readAll.isPending} /> : undefined}
        />
        <FlatList
          contentContainerStyle={{ paddingTop: 6, paddingBottom: 64, flexGrow: 1 }}
          data={items}
          keyExtractor={(n) => n.id}
          refreshing={q.isRefetching}
          onRefresh={() => q.refetch()}
          ListEmptyComponent={<EmptyState title="No notifications" text="Follow-ups, replies, campaign results and failures will show up here." />}
          renderItem={({ item: n }) => (
            <Pressable
              onPress={() => { if (!n.read) read.mutate(n.id); if (n.target) router.push(route(n.target) as any); }}
              accessibilityRole="button"
              style={({ pressed }) => [{
                flexDirection: 'row', gap: 12, padding: 14, marginBottom: 10, borderRadius: 14, borderWidth: 1,
                borderColor: n.read ? colors.border : colors.accent + '66',
                backgroundColor: n.read ? colors.card : colors.accentBg,
              }, pressed && { opacity: 0.82 }]}
            >
              <View style={{ width: 36, height: 36, borderRadius: 9, backgroundColor: n.read ? colors.cardAlt : colors.card, alignItems: 'center', justifyContent: 'center' }}>{icon(n.type)}</View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 14.5, fontWeight: n.read ? '500' : '600', flex: 1 }}>{n.title}</Text>
                  {!n.read && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent }} />}
                </View>
                {!!n.body && <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, marginTop: 3 }}>{n.body}</Text>}
                <Text style={{ color: colors.faint, fontFamily: fonts.mono, fontSize: 10.5, letterSpacing: 0.4, marginTop: 6 }}>{formatDateTime(n.createdAt)}</Text>
              </View>
            </Pressable>
          )}
        />
      </View>
    </SafeAreaView>
  );
}
