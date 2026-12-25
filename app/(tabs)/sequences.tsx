import React from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Badge, Card, EmptyState, ErrorState, Fab, Loading, ScreenHeader, st } from '@/components/ui';
import { colors, fonts, sequenceStatusColor } from '@/constants';
import { useSequences } from '@/hooks/queries';
import { cap, errMsg, formatDateTime } from '@/utils/format';

export default function SequencesTab() {
  const router = useRouter();
  const q = useSequences();
  return (
    <SafeAreaView style={st.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader
        eyebrow="Automation"
        title="Sequences"
        subtitle="Timed follow-ups, run by the backend"
      />
      {q.isLoading ? <Loading /> : q.isError ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : (
        <FlatList
          contentContainerStyle={{ paddingBottom: 110, paddingTop: 6, flexGrow: 1 }}
          data={q.data}
          keyExtractor={(s) => s.id}
          refreshing={q.isRefetching}
          onRefresh={() => q.refetch()}
          ListEmptyComponent={<EmptyState title="No sequences yet" text="Chain an enquiry and timed follow-ups, then enroll leads." actionLabel="Create sequence" onAction={() => router.push('/sequences/edit')} />}
          renderItem={({ item: s }) => (
            <Card onPress={() => router.push(`/sequences/${s.id}`)} style={{ padding: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 16.5, fontWeight: '600', letterSpacing: -0.25, flex: 1 }} numberOfLines={1}>{s.name}</Text>
                <Badge label={cap(s.status)} color={sequenceStatusColor[s.status]} />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 }}>
                {s.steps.map((step, i) => (
                  <React.Fragment key={step.id}>
                    {i > 0 && <View style={{ width: 10, height: 1, backgroundColor: colors.borderStrong }} />}
                    <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: colors.ink, fontFamily: fonts.mono, fontSize: 10.5, fontWeight: '600' }}>{i + 1}</Text>
                    </View>
                  </React.Fragment>
                ))}
                <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 12.5, marginLeft: 6 }}>{s.steps.length} step{s.steps.length === 1 ? '' : 's'}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                <Text style={{ color: colors.muted, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.8 }}>{s.enrolledLeadIds.length} ENROLLED</Text>
                {!!s.nextRunAt && (
                  <Text style={{ color: colors.muted, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.5 }} numberOfLines={1}>NEXT {formatDateTime(s.nextRunAt).toUpperCase()}</Text>
                )}
              </View>
            </Card>
          )}
        />
      )}
      {(q.data ?? []).length > 0 && <Fab label="New sequence" onPress={() => router.push('/sequences/edit')} />}
    </SafeAreaView>
  );
}
