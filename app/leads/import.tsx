import React, { useState } from 'react';
import { Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Download, FileSpreadsheet, Upload } from 'lucide-react-native';
import { Banner, Button, Card, Screen, ScreenHeader, SectionTitle, columnStyle } from '@/components/ui';
import { colors, fonts } from '@/constants';
import { useExportLeads, useImportLeads, useLeads } from '@/hooks/queries';
import type { LeadInput } from '@/repositories/types';
import { csvToLeads } from '@/utils/csv';
import { errMsg } from '@/utils/format';

export default function ImportExport() {
  const leads = useLeads();
  const importer = useImportLeads();
  const exporter = useExportLeads();
  const [parsed, setParsed] = useState<{ file: string; leads: LeadInput[]; errors: string[] }>();
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string }>();

  const pick = async () => {
    setMsg(undefined); setParsed(undefined);
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (res.canceled) return;
      const f = res.assets[0];
      const text = await FileSystem.readAsStringAsync(f.uri);
      setParsed({ file: f.name, ...csvToLeads(text) });
    } catch (e) { setMsg({ tone: 'error', text: `Could not read the file. ${errMsg(e)}` }); }
  };

  const runImport = async () => {
    if (!parsed) return;
    try {
      const r = await importer.mutateAsync(parsed.leads);
      setMsg({ tone: 'success', text: `Imported ${r.created} lead(s). Skipped ${r.skipped} with an existing email.` });
      setParsed(undefined);
    } catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  };

  const exportCsv = async () => {
    setMsg(undefined);
    try {
      if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
      const path = `${FileSystem.cacheDirectory}mailpilot-leads.csv`;
      const csv = await exporter.mutateAsync();
      await FileSystem.writeAsStringAsync(path, csv);
      await Sharing.shareAsync(path, { mimeType: 'text/csv', dialogTitle: 'Export leads' });
    } catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  };

  return (
    <Screen contentStyle={columnStyle}>
      <ScreenHeader eyebrow="Contacts" title="Import & export" subtitle="Move your lead book in and out as CSV." />
      {!!msg && <Banner tone={msg.tone} text={msg.text} />}
      <SectionTitle>Import from CSV</SectionTitle>
      <Card>
        <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 20, marginBottom: 14 }}>
          First row must be headers. Required columns: name, email, company. Optional: website, jobTitle, jobUrl, linkedin, status, notes, nextFollowUp (YYYY-MM-DD). Existing emails are skipped.
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <Button title="Choose CSV file" variant="secondary" icon={<Upload size={15} color={colors.ink} />} onPress={pick} />
        </View>
        {!!parsed && (
          <View style={{ marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
              <FileSpreadsheet size={17} color={colors.ink} />
              <Text style={{ color: colors.text, fontFamily: fonts.mono, fontSize: 12.5, fontWeight: '500' }} numberOfLines={1}>{parsed.file}</Text>
            </View>
            <Text style={{ color: colors.success, fontFamily: fonts.sans, fontSize: 13.5, fontWeight: '600', marginTop: 8 }}>{parsed.leads.length} valid row(s)</Text>
            {parsed.errors.length > 0 && (
              <Text style={{ color: colors.warning, fontFamily: fonts.sans, marginTop: 6, fontSize: 13, lineHeight: 19 }}>
                {parsed.errors.length} row(s) skipped:{'\n'}{parsed.errors.slice(0, 8).join('\n')}{parsed.errors.length > 8 ? '\n…' : ''}
              </Text>
            )}
            <View style={{ flexDirection: 'row', marginTop: 14 }}>
              <Button title={`Import ${parsed.leads.length} lead(s)`} onPress={runImport} disabled={parsed.leads.length === 0} loading={importer.isPending} />
            </View>
          </View>
        )}
      </Card>
      <SectionTitle>Export</SectionTitle>
      <Card>
        <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 20, marginBottom: 14 }}>
          {leads.data ? `${leads.data.length} lead(s) will be exported as CSV.` : 'Loading leads…'}
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <Button title="Export leads" variant="secondary" icon={<Download size={15} color={colors.ink} />} onPress={exportCsv} disabled={!leads.data || leads.data.length === 0} />
        </View>
      </Card>
    </Screen>
  );
}
