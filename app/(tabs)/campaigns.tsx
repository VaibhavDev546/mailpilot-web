import React from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Badge, Card, EmptyState, ErrorState, Fab, Loading, ScreenHeader, st } from '@/components/ui';
import { campaignStatusColor, colors, fonts } from '@/constants';
import { useCampaigns } from '@/hooks/queries';
import { cap, errMsg, formatDate } from '@/utils/format';

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <View>
      <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 17, fontWeight: '600', letterSpacing: -0.3 }}>{value}</Text>
      <Text style={{ color: colors.faint, fontFamily: fonts.mono, fontSize: 9, letterSpacing: 0.9, textTransform: 'uppercase', marginTop: 1 }}>{label}</Text>
    </View>
  );
}

export default function CampaignsTab() {
  const router = useRouter();
  const q = useCampaigns();
  return (
    <SafeAreaView style={st.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader
        eyebrow="Broadcasts"
        title="Campaigns"
        subtitle={q.data ? `${q.data.length} campaign${q.data.length === 1 ? '' : 's'} · one email, many recruiters` : 'One email, many recruiters'}
      />
      {q.isLoading ? <Loading /> : q.isError ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : (
        <FlatList
          contentContainerStyle={{ paddingBottom: 110, paddingTop: 6, flexGrow: 1 }}
          data={q.data}
          keyExtractor={(c) => c.id}
          refreshing={q.isRefetching}
          onRefresh={() => q.refetch()}
          ListEmptyComponent={<EmptyState title="No campaigns yet" text="Pick leads, write one email, and send or schedule it." actionLabel="Create campaign" onAction={() => router.push('/campaigns/new')} />}
          renderItem={({ item: c }) => (
            <Card onPress={() => router.push(`/campaigns/${c.id}`)} style={{ padding: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 16.5, fontWeight: '600', letterSpacing: -0.25, flex: 1 }} numberOfLines={1}>{c.name}</Text>
                <Badge label={cap(c.status)} color={campaignStatusColor[c.status]} />
              </View>
              <Text style={{ color: colors.faint, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.8, marginTop: 6 }}>
                {c.recipientCount ?? c.recipients.length} RECIPIENT{(c.recipientCount ?? c.recipients.length) === 1 ? '' : 'S'} · CREATED {formatDate(c.createdAt).toUpperCase()}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 24, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                <Metric label="Sent" value={c.stats.sent} />
                <Metric label="Bounced" value={c.stats.bounced} />
                <Metric label="Replied" value={c.stats.replied} />
                {c.batches.some((b) => b.scheduledAt) && (
                  <Text style={{ marginLeft: 'auto', color: colors.muted, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.5 }} numberOfLines={1}>
                    {c.batches.filter((b) => b.scheduledAt).length} SCHEDULED BATCH{c.batches.filter((b) => b.scheduledAt).length === 1 ? '' : 'ES'}
                  </Text>
                )}
              </View>
            </Card>
          )}
        />
      )}
      {(q.data ?? []).length > 0 && <Fab label="New campaign" onPress={() => router.push('/campaigns/new')} />}
    </SafeAreaView>
  );
}
