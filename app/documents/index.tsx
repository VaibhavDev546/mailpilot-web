import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { FileText, Trash2, Upload } from 'lucide-react-native';
import { Banner, Button, Card, EmptyState, ErrorState, Loading, Screen, ScreenHeader, SectionTitle, columnStyle } from '@/components/ui';
import { colors, fonts } from '@/constants';
import { useDeleteDocument, useDocuments, useUploadDocument } from '@/hooks/queries';
import { errMsg, formatBytes, formatDate } from '@/utils/format';

export default function Documents() {
  const q = useDocuments();
  const upload = useUploadDocument();
  const del = useDeleteDocument();
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string }>();

  const pick = async () => {
    setMsg(undefined);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.oasis.opendocument.text',
          'application/rtf',
          'text/rtf',
          'text/plain',
        ],
        copyToCacheDirectory: true,
      });
      if (res.canceled) return;
      const f = res.assets[0];
      await upload.mutateAsync({ uri: f.uri, name: f.name, mimeType: f.mimeType ?? 'application/octet-stream', size: f.size });
      setMsg({ tone: 'success', text: `${f.name} uploaded.` });
    } catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  };
  const remove = (id: string, name: string) => Alert.alert('Delete document?', name, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: async () => { setMsg(undefined); try { await del.mutateAsync(id); } catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); } } },
  ]);

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching} contentStyle={columnStyle}>
      <ScreenHeader eyebrow="Library" title="Documents" subtitle="Resumes and cover letters attached to campaigns" />
      {!!msg && <Banner tone={msg.tone} text={msg.text} />}
      <Card style={{ alignItems: 'center', paddingVertical: 28, borderStyle: 'dashed', borderColor: colors.borderStrong }}>
        <View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
          <Upload size={20} color={colors.ink} />
        </View>
        <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 15.5, fontWeight: '600', letterSpacing: -0.2 }}>Upload a document</Text>
        <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, marginTop: 4, textAlign: 'center', maxWidth: 360 }}>PDF, Word or text. The backend stores the file and its original name.</Text>
        <Button title="Choose file" icon={<Upload size={15} color="#FFFDF8" />} onPress={pick} loading={upload.isPending} style={{ marginTop: 16 }} />
      </Card>

      <SectionTitle>Your documents</SectionTitle>
      {q.isLoading ? <Loading /> : q.isError ? <ErrorState message={errMsg(q.error)} onRetry={() => q.refetch()} /> : (q.data ?? []).length === 0 ? (
        <EmptyState title="No documents yet" text="Upload a resume or cover letter to attach it to campaigns." />
      ) : (
        q.data!.map((d) => (
          <Card key={d.id} style={{ padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
              <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
                <FileText size={19} color={colors.ink} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ color: colors.text, fontFamily: fonts.sans, fontWeight: '600', fontSize: 15, letterSpacing: -0.1 }} numberOfLines={1}>{d.name}</Text>
                <Text style={{ color: colors.faint, fontFamily: fonts.mono, fontSize: 10.5, marginTop: 3 }} numberOfLines={1}>{formatBytes(d.sizeBytes)} · {d.mimeType} · {formatDate(d.createdAt).toUpperCase()}</Text>
              </View>
              <Pressable onPress={() => remove(d.id, d.name)} style={{ padding: 9 }} accessibilityLabel={`Delete ${d.name}`} accessibilityRole="button"><Trash2 size={17} color={colors.error} /></Pressable>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
