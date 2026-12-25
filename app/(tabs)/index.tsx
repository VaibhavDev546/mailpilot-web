import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, FileUp, Plus, Send } from 'lucide-react-native';
import { Badge, Banner, Button, Card, IconButton, ListRow, Loading, MockBanner, Screen, ScreenHeader, SectionTitle, StatCard, useWide } from '@/components/ui';
import { campaignStatusColor, CLOSED_STATUSES, colors, fonts } from '@/constants';
import { useCampaigns, useLeads, useMessages, useNotifications } from '@/hooks/queries';
import { cap, errMsg, formatDate, formatDateTime, isDueByToday } from '@/utils/format';

export default function Home() {
  const router = useRouter();
  const wide = useWide(900);
  const leads = useLeads();
  const campaigns = useCampaigns();
  const messages = useMessages();
  const notifs = useNotifications();

  const refetchAll = () => Promise.all([leads.refetch(), campaigns.refetch(), messages.refetch(), notifs.refetch()]);
  const refreshing = leads.isRefetching || campaigns.isRefetching || messages.isRefetching;
  const error = leads.error ?? campaigns.error ?? messages.error;
  const loading = leads.isLoading || messages.isLoading;

  const L = leads.data ?? [];
  const M = messages.data ?? [];
  const open = L.filter((l) => !CLOSED_STATUSES.includes(l.status));
  const stat = (n: number) => (loading || error ? '—' : n);
  const dueToday = open.filter((l) => isDueByToday(l.nextFollowUpAt)).length;
  const awaiting = L.filter((l) => l.status === 'Contacted').length;
  const sentCount = M.filter((m) => m.direction === 'outbound' && m.status === 'sent').length;
  const upcoming = open.filter((l) => l.nextFollowUpAt).sort((a, b) => a.nextFollowUpAt!.localeCompare(b.nextFollowUpAt!)).slice(0, 5);
  const replies = M.filter((m) => m.direction === 'inbound').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const recentCampaigns = (campaigns.data ?? []).slice(0, 3);
  const unread = (notifs.data ?? []).filter((n) => !n.read).length;

  const now = new Date();
  const todayLabel = now.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  const heroTitle = loading ? 'Loading your desk…' : error ? 'Could not load your desk' : dueToday > 0 ? `${dueToday} follow-up${dueToday === 1 ? '' : 's'} due today` : 'You are all caught up';
  const heroSub = error
    ? 'Pull down to retry the connection to your backend.'
    : `${open.length} open lead${open.length === 1 ? '' : 's'} · ${awaiting} awaiting a reply · ${sentCount} email${sentCount === 1 ? '' : 's'} sent`;
  const colStyle = (flex: number): ViewStyle => (wide ? { flex, minWidth: 0 } : { width: '100%' });

  return (
    <Screen edges={['top', 'left', 'right']} onRefresh={refetchAll} refreshing={refreshing} contentStyle={{ paddingTop: 0 }}>
      <ScreenHeader
        eyebrow="Outreach desk"
        title="MailPilot"
        subtitle="Your job outreach at a glance"
        right={
          <IconButton onPress={() => router.push('/notifications')} label="Notifications">
            <View style={{ position: 'relative' }}>
              <Bell color={colors.ink} size={19} />
              {unread > 0 && (
                <View style={{ position: 'absolute', top: -10, right: -13, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFFDF8', fontSize: 9.5, fontWeight: '700' }}>{unread > 9 ? '9+' : unread}</Text>
                </View>
              )}
            </View>
          </IconButton>
        }
      />
      <MockBanner />
      {!!error && <Banner tone="error" text={`Could not load data. ${errMsg(error)} Pull down to retry.`} />}

      <View style={hs.hero}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 20 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={hs.heroEyebrow}>{todayLabel} · Today&apos;s dispatch</Text>
            <Text style={hs.heroTitle}>{heroTitle}</Text>
            <Text style={hs.heroSub}>{heroSub}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 22 }}>
              <Button title="New campaign" icon={<Send size={15} color="#FFFDF8" />} onPress={() => router.push('/campaigns/new')} />
              <Button title="Add lead" variant="light" icon={<Plus size={15} color={colors.onInk} />} onPress={() => router.push('/leads/edit')} />
              <Button title="Resume" variant="light" icon={<FileUp size={15} color={colors.onInk} />} onPress={() => router.push('/documents')} />
            </View>
          </View>
          {wide && (
            <View style={hs.stamp}>
              <Text style={hs.stampTop}>MAILPILOT</Text>
              <Text style={hs.stampDay}>{now.getDate()}</Text>
              <Text style={hs.stampMonth}>{now.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</Text>
            </View>
          )}
        </View>
      </View>

      <Card style={hs.statsCard}>
        <StatCard first label="Total leads" value={stat(L.length)} />
        <StatCard label="Emails sent" value={stat(sentCount)} />
        <StatCard label="Replies received" value={stat(M.filter((m) => m.direction === 'inbound').length)} color={colors.success} />
        <StatCard label="Awaiting response" value={stat(awaiting)} color={colors.warning} />
        <StatCard label="Follow-ups due" value={stat(dueToday)} color={colors.accentLight} />
      </Card>

      {loading ? <Loading label="Loading your desk…" /> : (
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 24, alignItems: 'flex-start', marginTop: 4 }}>
          <View style={colStyle(1.1)}>
            <SectionTitle>Upcoming follow-ups</SectionTitle>
            <Card style={{ paddingVertical: 4 }}>
              {upcoming.length === 0 ? (
                <Text style={hs.emptyText}>No follow-ups scheduled. Add one from a lead to keep the thread warm.</Text>
              ) : (
                upcoming.map((l) => (
                  <ListRow
                    key={l.id}
                    title={l.recruiterName}
                    subtitle={`${l.companyName}${l.jobTitle ? ` · ${l.jobTitle}` : ''}`}
                    onPress={() => router.push(`/leads/${l.id}`)}
                    right={<Text style={{ color: isDueByToday(l.nextFollowUpAt) ? colors.warning : colors.muted, fontFamily: fonts.mono, fontSize: 11 }}>{formatDate(l.nextFollowUpAt)}</Text>}
                  />
                ))
              )}
            </Card>

            <SectionTitle right={<Pressable onPress={() => router.push('/campaigns')} accessibilityRole="link"><Text style={hs.linkText}>All campaigns</Text></Pressable>}>
              Recent campaigns
            </SectionTitle>
            <Card style={{ paddingVertical: 4 }}>
              {recentCampaigns.length === 0 ? (
                <Text style={hs.emptyText}>No campaigns yet. Pick a few leads, write one email and send or schedule it.</Text>
              ) : (
                recentCampaigns.map((c) => (
                  <ListRow
                    key={c.id}
                    title={c.name}
                    subtitle={`${c.recipientCount ?? c.recipients.length} recipients · ${formatDate(c.createdAt)}`}
                    onPress={() => router.push(`/campaigns/${c.id}`)}
                    right={<Badge label={cap(c.status)} color={campaignStatusColor[c.status]} />}
                  />
                ))
              )}
            </Card>
          </View>

          <View style={colStyle(0.9)}>
            <SectionTitle right={<Pressable onPress={() => router.push('/replies')} accessibilityRole="link"><Text style={hs.linkText}>All replies</Text></Pressable>}>
              Recent recruiter replies
            </SectionTitle>
            <Card style={{ paddingVertical: 4 }}>
              {replies.length === 0 ? (
                <Text style={hs.emptyText}>No replies yet. Replies appear after the backend syncs your mailbox.</Text>
              ) : (
                replies.map((m) => (
                  <ListRow
                    key={m.id}
                    bold={!m.read}
                    title={m.subject || '(no subject)'}
                    subtitle={`${m.fromEmail} · ${formatDateTime(m.createdAt)}`}
                    onPress={() => router.push(`/replies/${m.id}`)}
                    right={!m.read ? <View style={hs.dot} /> : undefined}
                  />
                ))
              )}
            </Card>
          </View>
        </View>
      )}
    </Screen>
  );
}

const hs = StyleSheet.create({
  hero: { backgroundColor: colors.ink, borderRadius: 18, padding: 26, marginBottom: 14, overflow: 'hidden' },
  heroEyebrow: { color: colors.onInkMuted, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1.6, textTransform: 'uppercase' },
  heroTitle: { color: colors.onInk, fontFamily: fonts.sans, fontSize: 30, fontWeight: '600', letterSpacing: -1, lineHeight: 35, marginTop: 12, maxWidth: 520 },
  heroSub: { color: colors.onInkMuted, fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 20, marginTop: 8 },
  stamp: { width: 96, height: 96, borderRadius: 48, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(244,241,233,0.45)', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  stampTop: { color: colors.onInkMuted, fontFamily: fonts.mono, fontSize: 8.5, letterSpacing: 1.3 },
  stampDay: { color: colors.onInk, fontFamily: fonts.sans, fontSize: 26, fontWeight: '600', letterSpacing: -0.5, lineHeight: 30, marginVertical: 2 },
  stampMonth: { color: colors.onInkMuted, fontFamily: fonts.mono, fontSize: 8.5, letterSpacing: 1.3, textTransform: 'uppercase' },
  statsCard: { paddingVertical: 14, paddingHorizontal: 0, flexDirection: 'row', flexWrap: 'wrap', marginBottom: 2 },
  linkText: { color: colors.accentLight, fontFamily: fonts.mono, fontSize: 10.5, fontWeight: '600', letterSpacing: 0.9, textTransform: 'uppercase' },
  emptyText: { color: colors.muted, fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 20, paddingVertical: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
});
