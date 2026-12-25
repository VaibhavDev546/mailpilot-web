import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Copy, Trash2 } from 'lucide-react-native';
import { Banner, Button, Card, EmptyState, ErrorState, Fab, Loading, Screen, ScreenHeader, columnStyle } from '@/components/ui';
import { colors, fonts, STARTER_TEMPLATES } from '@/constants';
import { useCreateTemplate, useDeleteTemplate, useTemplates } from '@/hooks/queries';
import { errMsg } from '@/utils/format';

export default function Templates() {
  const router = useRouter();
  const q = useTemplates();
  const create = useCreateTemplate();
  const del = useDeleteTemplate();
  const [err, setErr] = useState<string>();

  const addStarters = async () => {
    setErr(undefined);
    try { for (const t of STARTER_TEMPLATES) await create.mutateAsync(t); } catch (e) { setErr(errMsg(e)); }
  };
  const duplicate = async (t: { name: string; subject: string; body: string }) => {
    setErr(undefined);
    try { await create.mutateAsync({ name: `${t.name} (copy)`, subject: t.subject, body: t.body }); } catch (e) { setErr(errMsg(e)); }
  };
  const remove = (id: string, name: string) => Alert.alert('Delete template?', name, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { setErr(undefined); try { await del.mutateAsync(id); } catch (e) { setErr(errMsg(e)); } } },
  ]);

  const hasTemplates = (q.data ?? []).length > 0;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <View style={{ flex: 1, ...columnStyle }}>
        <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching} contentStyle={{ paddingBottom: 100 }}>
          <ScreenHeader eyebrow="Library" title="Templates" subtitle="Reusable messages with personalization variables" />
          {!!err && <Banner tone="error" text={err} />}
          {q.isLoading ? <Loading /> : q.isError ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : !hasTemplates ? (
            <>
              <EmptyState title="No templates yet" text="Create your own, or add three editable starters: enquiry, follow-up and final follow-up." actionLabel="Create template" onAction={() => router.push('/templates/edit')} />
              <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
                <Button variant="secondary" title="Add starter templates" onPress={addStarters} loading={create.isPending} />
              </View>
            </>
          ) : (
            q.data!.map((t) => (
              <Card key={t.id} onPress={() => router.push(`/templates/edit?id=${t.id}`)} style={{ padding: 16 }}>
                <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 16.5, fontWeight: '600', letterSpacing: -0.25 }}>{t.name}</Text>
                <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 13.5, marginTop: 5 }} numberOfLines={1}>{t.subject}</Text>
                <Text style={{ color: colors.faint, fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, marginTop: 5 }} numberOfLines={2}>{t.body}</Text>
                <View style={{ flexDirection: 'row', gap: 18, marginTop: 12, paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.border }}>
                  <Pressable onPress={() => duplicate(t)} accessibilityRole="button" style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Copy size={14} color={colors.ink} /><Text style={{ color: colors.ink, fontFamily: fonts.sans, fontSize: 13, fontWeight: '500' }}>Duplicate</Text></Pressable>
                  <Pressable onPress={() => remove(t.id, t.name)} accessibilityRole="button" style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Trash2 size={14} color={colors.error} /><Text style={{ color: colors.error, fontFamily: fonts.sans, fontSize: 13, fontWeight: '500' }}>Delete</Text></Pressable>
                </View>
              </Card>
            ))
          )}
        </Screen>
        {hasTemplates && <Fab label="New template" onPress={() => router.push('/templates/edit')} />}
      </View>
    </SafeAreaView>
  );
}
