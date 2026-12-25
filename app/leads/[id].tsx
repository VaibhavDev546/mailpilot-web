import React, { useEffect, useState } from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ExternalLink, Trash2 } from 'lucide-react-native';
import { Badge, Banner, Button, Card, Chip, ChipRow, DateField, EmptyState, ErrorState, Input, KeyValue, ListRow, Loading, Screen, SectionTitle, columnStyle } from '@/components/ui';
import { colors, fonts, leadStatusColor, LEAD_STATUSES } from '@/constants';
import { reminderMessage, useDeleteLead, useLead, useMessages, useSetFollowUp, useUpdateLead } from '@/hooks/queries';
import type { LeadStatus } from '@/types';
import { errMsg, formatDate, formatDateTime } from '@/utils/format';

const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('');

export default function LeadDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const q = useLead(id);
  const msgs = useMessages(id);
  const update = useUpdateLead();
  const del = useDeleteLead();
  const follow = useSetFollowUp();
  const [notes, setNotes] = useState('');
  const [fu, setFu] = useState('');
  const [info, setInfo] = useState<{ tone: 'success' | 'error'; text: string }>();

  useEffect(() => {
    if (q.data) { setNotes(q.data.notes ?? ''); setFu(q.data.nextFollowUpAt ?? ''); }
  }, [q.data]);

  if (q.isLoading) return <Loading />;
  if (q.isError || !q.data) return <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />;
  const lead = q.data;
  const tone = leadStatusColor[lead.status];

  const patch = async (p: Parameters<typeof update.mutateAsync>[0]['patch'], ok: string) => {
    setInfo(undefined);
    try { await update.mutateAsync({ id: lead.id, patch: p }); setInfo({ tone: 'success', text: ok }); } catch (e) { setInfo({ tone: 'error', text: errMsg(e) }); }
  };
  const open = (u?: string) => { if (u) Linking.openURL(u).catch(() => setInfo({ tone: 'error', text: 'Could not open that link.' })); };
  const saveFollow = async () => {
    setInfo(undefined);
    try { const r = await follow.mutateAsync({ lead, date: fu }); setInfo({ tone: 'success', text: reminderMessage(r.reminder) }); } catch (e) { setInfo({ tone: 'error', text: errMsg(e) }); }
  };
  const remove = () => Alert.alert('Delete lead?', `${lead.recruiterName} will be removed.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { try { await del.mutateAsync(lead.id); router.back(); } catch (e) { setInfo({ tone: 'error', text: errMsg(e) }); } } },
  ]);

  return (
    <Screen onRefresh={() => { q.refetch(); msgs.refetch(); }} refreshing={q.isRefetching} contentStyle={columnStyle}>
      {!!info && <Banner tone={info.tone} text={info.text} />}
      <Card style={{ padding: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 12, backgroundColor: tone + '14', borderWidth: 1, borderColor: tone + '3D', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: tone, fontFamily: fonts.mono, fontSize: 15, fontWeight: '600', letterSpacing: 0.6 }}>{initials(lead.recruiterName)}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text role="heading" aria-level={1} style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 24, fontWeight: '700', letterSpacing: -0.6, lineHeight: 28 }}>{lead.recruiterName}</Text>
            <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 14, marginTop: 4 }}>
              {lead.companyName}{lead.jobTitle ? ` · ${lead.jobTitle}` : ''}
            </Text>
          </View>
          <Badge label={lead.status} color={tone} />
        </View>
        <View style={{ marginTop: 16, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
          <KeyValue k="Email" v={lead.email} />
          <KeyValue k="Last contacted" v={lead.lastContactedAt ? formatDate(lead.lastContactedAt) : '—'} />
          <KeyValue k="Next follow-up" v={lead.nextFollowUpAt ? formatDate(lead.nextFollowUpAt) : '—'} />
        </View>
        {(lead.companyWebsite || lead.jobUrl || lead.linkedinUrl) && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {!!lead.companyWebsite && <Button small variant="secondary" title="Website" icon={<ExternalLink size={14} color={colors.ink} />} onPress={() => open(lead.companyWebsite)} />}
            {!!lead.jobUrl && <Button small variant="secondary" title="Job posting" icon={<ExternalLink size={14} color={colors.ink} />} onPress={() => open(lead.jobUrl)} />}
            {!!lead.linkedinUrl && <Button small variant="secondary" title="LinkedIn" icon={<ExternalLink size={14} color={colors.ink} />} onPress={() => open(lead.linkedinUrl)} />}
          </View>
        )}
      </Card>

      <SectionTitle>Status</SectionTitle>
      <ChipRow>
        {LEAD_STATUSES.map((s: LeadStatus) => (
          <Chip key={s} label={s} color={leadStatusColor[s]} active={lead.status === s} onPress={() => lead.status !== s && patch({ status: s }, `Status set to ${s}.`)} />
        ))}
      </ChipRow>
      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        <Button
          small
          variant="secondary"
          title="Mark contacted today"
          icon={<Check size={14} color={colors.ink} />}
          onPress={() => patch({ lastContactedAt: new Date().toISOString(), ...(lead.status === 'New' ? { status: 'Contacted' as const } : {}) }, 'Marked as contacted.')}
          loading={update.isPending}
        />
      </View>

      <SectionTitle>Follow-up reminder</SectionTitle>
      <Card>
        <DateField label="Follow-up date" value={fu} onChange={setFu} />
        <View style={{ flexDirection: 'row' }}>
          <Button title="Save follow-up" onPress={saveFollow} loading={follow.isPending} />
        </View>
      </Card>

      <SectionTitle>Notes</SectionTitle>
      <Card>
        <Input value={notes} onChangeText={setNotes} multiline placeholder="Add notes about this lead" style={{ marginBottom: 12, minHeight: 104 }} />
        <View style={{ flexDirection: 'row' }}>
          <Button small variant="secondary" title="Save notes" disabled={notes === (lead.notes ?? '')} onPress={() => patch({ notes: notes.trim() || undefined }, 'Notes saved.')} loading={update.isPending} />
        </View>
      </Card>

      <SectionTitle>Email history</SectionTitle>
      <Card>
        {msgs.isLoading ? <Loading /> : msgs.isError ? <ErrorState message={errMsg(msgs.error)} onRetry={() => msgs.refetch()} /> : (msgs.data ?? []).length === 0 ? (
          <EmptyState title="No emails yet" text="Emails sent to or received from this lead will appear here." />
        ) : (
          [...(msgs.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((m) => (
            <ListRow key={m.id} bold={m.direction === 'inbound' && !m.read} title={m.subject || '(no subject)'} subtitle={`${m.direction === 'inbound' ? 'Received' : 'Sent'} · ${m.status} · ${formatDateTime(m.createdAt)}`} onPress={m.direction === 'inbound' ? () => router.push(`/replies/${m.id}`) : undefined} />
          ))
        )}
      </Card>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <Button title="Edit" variant="secondary" onPress={() => router.push(`/leads/edit?id=${lead.id}`)} style={{ flex: 1 }} />
        <Button title="Delete" variant="danger" icon={<Trash2 size={15} color={colors.error} />} onPress={remove} loading={del.isPending} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}
