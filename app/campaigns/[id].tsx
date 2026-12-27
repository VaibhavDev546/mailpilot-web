import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Copy, Pencil, Trash2 } from 'lucide-react-native';
import { Badge, Banner, Button, Card, ErrorState, KeyValue, ListRow, Loading, Screen, SectionTitle, StatCard, columnStyle } from '@/components/ui';
import { campaignStatusColor, colors, fonts } from '@/constants';
import { useCampaign, useCampaignAction, useDeleteCampaign, useLeads, useMessages } from '@/hooks/queries';
import type { RecipientStatus } from '@/types';
import { cap, errMsg, formatDate, formatDateTime } from '@/utils/format';

const recColor: Record<RecipientStatus, string> = {
  pending: colors.faint, sending: colors.accent, sent: colors.success, bounced: colors.warning,
  replied: colors.blue, failed: colors.error, skipped: colors.muted, cancelled: colors.muted,
};

export default function CampaignDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const q = useCampaign(id);
  const leads = useLeads();
  const msgs = useMessages();
  const act = useCampaignAction();
  const del = useDeleteCampaign();
  const [err, setErr] = useState<string>();

  if (q.isLoading) return <Loading />;
  if (q.isError || !q.data) return <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />;
  const c = q.data;
  const name = (leadId: string) => leads.data?.find((l) => l.id === leadId)?.recruiterName ?? 'Unknown lead';
  const history = (msgs.data ?? []).filter((m) => m.campaignId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const canPause = ['scheduled', 'queued', 'sending'].includes(c.status);
  const canCancel = canPause || c.status === 'paused';

  const run = async (action: 'pause' | 'resume' | 'cancel') => {
    setErr(undefined);
    try { await act.mutateAsync({ id: c.id, action }); } catch (e) { setErr(errMsg(e)); }
  };
  const cancel = () => Alert.alert('Cancel campaign?', 'Emails not yet sent will not be sent.', [
    { text: 'Keep', style: 'cancel' }, { text: 'Cancel campaign', style: 'destructive', onPress: () => run('cancel') },
  ]);
  const remove = () => Alert.alert('Delete campaign permanently?', 'Campaign details and unsent recipient records will be deleted. Email history is retained.', [
    { text: 'Keep', style: 'cancel' },
    { text: 'Delete campaign', style: 'destructive', onPress: async () => {
      setErr(undefined);
      try { await del.mutateAsync(c.id); router.replace('/(tabs)/campaigns'); } catch (e) { setErr(errMsg(e)); }
    } },
  ]);

  return (
    <Screen onRefresh={() => { q.refetch(); msgs.refetch(); }} refreshing={q.isRefetching} contentStyle={columnStyle}>
      {!!err && <Banner tone="error" text={err} />}
      {c.status === 'queued' && <Banner text="Queued. No email is marked as sent until the backend confirms it." />}
      {c.status === 'scheduled' && <Banner tone="info" text="Scheduled. The backend sends it at the chosen time." />}
      <Card style={{ padding: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <Text role="heading" aria-level={1} style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 24, fontWeight: '700', letterSpacing: -0.6, flex: 1, lineHeight: 28 }}>{c.name}</Text>
          <Badge label={cap(c.status)} color={campaignStatusColor[c.status]} />
        </View>
        <View style={{ marginTop: 14, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
          <KeyValue k="Created" v={formatDate(c.createdAt)} />
          <KeyValue k="Recipients" v={String(c.recipientCount ?? c.recipients.length)} />
          <KeyValue k="Subject" v={c.subject} />
        </View>
      </Card>

      <SectionTitle>Batches</SectionTitle>
      <Card>
        {c.batches.map((batch) => (
          <ListRow key={batch.id} title={batch.name} subtitle={`${batch.leadIds.length} recipient(s) · ${batch.scheduledAt ? formatDateTime(batch.scheduledAt) : 'Send now'}`} right={<Badge label={cap(batch.status)} color={campaignStatusColor[batch.status]} />} />
        ))}
      </Card>

      <Card style={{ flexDirection: 'row', flexWrap: 'wrap', paddingVertical: 14, paddingHorizontal: 0 }}>
        <StatCard first label="Sent" value={c.stats.sent} color={colors.success} />
        <StatCard label="Bounced" value={c.stats.bounced} color={colors.warning} />
        <StatCard label="Replied" value={c.stats.replied} color={colors.blue} />
      </Card>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {['draft', 'scheduled'].includes(c.status) && <Button small variant="secondary" title="Edit" icon={<Pencil size={14} color={colors.ink} />} onPress={() => router.push(`/campaigns/new?edit=${c.id}`)} />}
        {canPause && <Button small variant="secondary" title="Pause" onPress={() => run('pause')} loading={act.isPending} />}
        {c.status === 'paused' && <Button small title="Resume" onPress={() => run('resume')} loading={act.isPending} />}
        {canCancel && <Button small variant="danger" title="Cancel" onPress={cancel} disabled={act.isPending} />}
        <Button small variant="secondary" title="Duplicate" icon={<Copy size={14} color={colors.ink} />} onPress={() => router.push(`/campaigns/new?from=${c.id}`)} />
        <Button small variant="danger" title="Delete" icon={<Trash2 size={14} color="#FFFDF8" />} onPress={remove} disabled={del.isPending || c.status === 'sending'} />
      </View>

      <SectionTitle>Recipients</SectionTitle>
      <Card>
        {c.recipients.map((r) => (
          <ListRow key={r.leadId} title={name(r.leadId)} subtitle={r.error} onPress={() => router.push(`/leads/${r.leadId}`)} right={<Badge label={cap(r.status)} color={recColor[r.status]} />} />
        ))}
      </Card>

      <SectionTitle>Email history</SectionTitle>
      <Card>
        {history.length === 0 ? <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 13.5, paddingVertical: 6 }}>No emails recorded for this campaign yet.</Text> : history.map((m) => (
          <ListRow key={m.id} title={m.subject || '(no subject)'} subtitle={`${m.toEmail} · ${m.status} · ${formatDateTime(m.createdAt)}`} />
        ))}
      </Card>
    </Screen>
  );
}
