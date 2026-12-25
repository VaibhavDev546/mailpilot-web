import React, { useMemo } from 'react';
import { FlatList, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowUpDown, Search } from 'lucide-react-native';
import { Chip, ChipRow, EmptyState, ErrorState, Fab, IconButton, Loading, ScreenHeader, st } from '@/components/ui';
import { LeadCard } from '@/components/LeadCard';
import { colors, fonts, LEAD_STATUSES, leadStatusColor } from '@/constants';
import { useLeads } from '@/hooks/queries';
import { useUi } from '@/store/ui';
import { errMsg } from '@/utils/format';

export default function LeadsTab() {
  const router = useRouter();
  const q = useLeads();
  const { leadSearch, leadStatus, setLeadSearch, setLeadStatus } = useUi();

  const data = useMemo(() => {
    const s = leadSearch.trim().toLowerCase();
    return (q.data ?? [])
      .filter((l) => (leadStatus === 'All' || l.status === leadStatus) && (!s || [l.recruiterName, l.email, l.companyName, l.jobTitle ?? ''].some((v) => v.toLowerCase().includes(s))))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [q.data, leadSearch, leadStatus]);

  return (
    <SafeAreaView style={st.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader
        eyebrow="Pipeline"
        title="Leads"
        subtitle={q.data ? `${q.data.length} contact${q.data.length === 1 ? '' : 's'} in your book` : 'Recruiters and hiring contacts'}
        right={
          <IconButton onPress={() => router.push('/leads/import')} label="Import or export leads">
            <ArrowUpDown color={colors.ink} size={18} />
          </IconButton>
        }
      />
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, paddingHorizontal: 13, marginBottom: 12 }}>
          <Search size={17} color={colors.faint} />
          <TextInput
            value={leadSearch}
            onChangeText={setLeadSearch}
            placeholder="Search name, company, email"
            placeholderTextColor={colors.faint}
            style={{ flex: 1, color: colors.text, paddingVertical: 11, paddingHorizontal: 2, fontSize: 15, fontFamily: fonts.sans }}
          />
        </View>
        <ChipRow>
          {(['All', ...LEAD_STATUSES] as const).map((s) => (
            <Chip key={s} label={s} color={s === 'All' ? undefined : leadStatusColor[s]} active={leadStatus === s} onPress={() => setLeadStatus(s)} />
          ))}
        </ChipRow>
      </View>

      {q.isLoading ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} />
      ) : (
        <FlatList
          style={{ marginTop: 8 }}
          contentContainerStyle={{ paddingBottom: 110, paddingTop: 8, flexGrow: 1 }}
          data={data}
          keyExtractor={(l) => l.id}
          renderItem={({ item }) => <LeadCard lead={item} onPress={() => router.push(`/leads/${item.id}`)} />}
          refreshing={q.isRefetching}
          onRefresh={() => q.refetch()}
          ListEmptyComponent={
            (q.data ?? []).length === 0 ? (
              <EmptyState title="No leads yet" text="Add a recruiter or company contact, or import a CSV." actionLabel="Add lead" onAction={() => router.push('/leads/edit')} />
            ) : (
              <EmptyState title="No matches" text="Try a different search or status filter." />
            )
          }
        />
      )}
      {(q.data ?? []).length > 0 && <Fab label="Add lead" onPress={() => router.push('/leads/edit')} />}
    </SafeAreaView>
  );
}
