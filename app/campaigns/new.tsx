import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Banner, Button, Card, Checkbox, Chip, ChipRow, DateField, EmptyState, Input, KeyValue, ListRow, Screen, ScreenHeader, SectionTitle, columnStyle } from '@/components/ui';
import { colors, fonts, TEMPLATE_VARIABLES } from '@/constants';
import { useCampaign, useCreateCampaign, useDocuments, useLeads, useSettings, useTemplates, useUpdateCampaign, useUploadDocument } from '@/hooks/queries';
import { emptyDraft, useUi, WizardDraft } from '@/store/ui';
import { clearDraft, loadDraft, saveDraft } from '@/utils/drafts';
import { errMsg, formatDateTime, formatBytes } from '@/utils/format';
import { buildVars, render, unresolved } from '@/utils/template';

const STEPS = ['Details', 'Message', 'Attachments', 'Preview', 'Delivery', 'Review'];

const monoMeta = { color: colors.accentLight, fontFamily: fonts.mono, fontSize: 10.5, fontWeight: '600', letterSpacing: 0.9, textTransform: 'uppercase' } as const;
const hint = { color: colors.faint, fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, marginTop: 8 } as const;

export default function NewCampaign() {
  const router = useRouter();
  const { from, edit } = useLocalSearchParams<{ from?: string; edit?: string }>();
  const { draft, setDraft, resetDraft } = useUi();
  const leads = useLeads();
  const templates = useTemplates();
  const docs = useDocuments();
  const settings = useSettings();
  const source = useCampaign(from);
  const editing = useCampaign(edit);
  const create = useCreateCampaign();
  const update = useUpdateCampaign();
  const upload = useUploadDocument();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string>();
  const [note, setNote] = useState<string>();
  const [saved, setSaved] = useState<WizardDraft | null>(null);
  const [focus, setFocus] = useState<'subject' | 'body'>('body');
  const [idx, setIdx] = useState(0);
  const [search, setSearch] = useState('');
  const [templatePicker, setTemplatePicker] = useState(false);
  const applied = useRef(false);

  useEffect(() => {
    if (!from && !edit) resetDraft();
    if (!from) loadDraft<WizardDraft>('campaign').then((d) => d && setSaved(d)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (edit && editing.data && !applied.current) {
      applied.current = true;
      const c = editing.data;
      setDraft({ name: c.name, leadIds: c.recipients.map((r) => r.leadId), templateId: c.templateId, subject: c.subject, body: c.body, attachmentIds: c.attachmentIds, batches: c.batches.map((b) => ({ id: b.id, name: b.name, leadIds: b.leadIds, scheduledAt: b.scheduledAt })) });
    }
  }, [edit, editing.data, setDraft]);

  useEffect(() => {
    if (from && source.data && !applied.current) {
      applied.current = true;
      const c = source.data;
      setDraft({ name: `${c.name} (copy)`, leadIds: c.recipients.map((r) => r.leadId), templateId: c.templateId, subject: c.subject, body: c.body, attachmentIds: c.attachmentIds, batches: [] });
    }
  }, [from, source.data, setDraft]);

  const allLeads = leads.data ?? [];
  const selected = useMemo(() => allLeads.filter((l) => draft.leadIds.includes(l.id)), [allLeads, draft.leadIds]);
  const filtered = allLeads.filter((l) => {
    const s = search.trim().toLowerCase();
    return !s || [l.recruiterName, l.companyName, l.email].some((v) => v.toLowerCase().includes(s));
  });
  const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  const validate = (s: number): string | undefined => {
    if (s === 0) { if (!draft.name.trim()) return 'Enter a campaign name.'; if (draft.leadIds.length === 0) return 'Select at least one lead.'; }
    if (s === 1) { if (!draft.subject.trim()) return 'Enter a subject.'; if (!draft.body.trim()) return 'Enter a message body.'; }
    if (s === 3 && Object.keys(missing).length > 0) return 'Fill in every template value for all recipients before continuing.';
    if (s === 4) {
      const assignments = draft.batches.flatMap((b) => b.leadIds);
      if (draft.batches.length === 0) return 'Add at least one batch.';
      if (draft.batches.some((b) => b.leadIds.length === 0)) return 'Add at least one recipient to every batch or remove the empty batch.';
      if (new Set(assignments).size !== assignments.length || selected.some((l) => !assignments.includes(l.id)) || assignments.some((id) => !draft.leadIds.includes(id))) return 'Assign every selected recipient to exactly one batch.';
      if (draft.batches.some((b) => b.scheduledAt && (!Number.isFinite(new Date(b.scheduledAt).getTime()) || new Date(b.scheduledAt).getTime() <= Date.now() + 30_000))) return 'Choose a batch time at least 30 seconds in the future.';
    }
    return undefined;
  };
  const next = () => { const e = validate(step); setError(e); if (!e) { setNote(undefined); setStep(step + 1); } };
  const back = () => { setError(undefined); setStep(step - 1); };

  const insertVar = (v: string) => setDraft({ [focus]: `${draft[focus]}{{${v}}}` } as Partial<WizardDraft>);
  const applyTemplate = (id?: string) => {
    const t = templates.data?.find((x) => x.id === id);
    setDraft(t ? { templateId: t.id, subject: t.subject, body: t.body } : { templateId: undefined });
  };

  const saveForLater = async () => {
    try { await saveDraft('campaign', draft); setNote('Draft saved on this device.'); } catch (e) { setError(errMsg(e)); }
  };

  const submit = async () => {
    for (let s = 0; s <= 4; s++) { const e = validate(s); if (e) { setError(e); setStep(s); return; } }
    setError(undefined);
    try {
      const input = {
        name: draft.name.trim(), leadIds: draft.leadIds, templateId: draft.templateId, subject: draft.subject, body: draft.body,
        attachmentIds: draft.attachmentIds, batches: draft.batches.map((b) => ({ name: b.name, leadIds: b.leadIds, scheduledAt: b.scheduledAt })),
      };
      if (edit) {
        const c = await update.mutateAsync({ id: edit, input });
        await clearDraft('campaign').catch(() => {});
        resetDraft();
        router.replace(`/campaigns/${c.id}`);
      } else {
        const c = await create.mutateAsync(input);
        await clearDraft('campaign').catch(() => {});
        resetDraft();
        router.replace(`/campaigns/${c.id}`);
      }
    } catch (e) { setError(errMsg(e)); }
  };

  const lead = selected[Math.min(idx, Math.max(selected.length - 1, 0))];
  const vars = buildVars(lead, settings.data);
  const missing = useMemo(() => {
    const out: Record<string, string[]> = {};
    selected.forEach((l) => {
      const v = buildVars(l, settings.data);
      const m = [...new Set([...unresolved(draft.subject, v), ...unresolved(draft.body, v)])];
      if (m.length) out[l.id] = m;
    });
    return out;
  }, [selected, draft.subject, draft.body, settings.data]);
  const limit = settings.data?.dailySendLimit;

  useEffect(() => {
    if (step === 4 && draft.batches.length === 0 && draft.leadIds.length > 0) {
      setDraft({ batches: [{ id: `batch-${Date.now()}`, name: 'Batch 1', leadIds: [...draft.leadIds], scheduledAt: null }] });
    }
  }, [step, draft.batches.length, draft.leadIds, setDraft]);

  return (
    <Screen contentStyle={columnStyle}>
      <ScreenHeader
        eyebrow="Campaign wizard"
        title={edit ? 'Edit campaign' : 'New campaign'}
        subtitle="Pick leads, write once, review every personalized copy before it goes out."
      />
      {saved && !from && !edit && (
        <Banner tone="info" text="You have an unfinished campaign draft on this device." />
      )}
      {saved && !from && !edit && (
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          <Button small title="Restore draft" onPress={() => { setDraft({ ...emptyDraft, ...saved, batches: saved.batches ?? [] }); setSaved(null); }} />
          <Button small variant="secondary" title="Discard" onPress={() => { clearDraft('campaign').catch(() => {}); setSaved(null); }} />
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 5, marginBottom: 18 }}>
        {STEPS.map((label, i) => <View key={label} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? colors.accent : colors.border }} />)}
      </View>
      <Text style={{ color: colors.accentLight, fontFamily: fonts.mono, fontSize: 10.5, fontWeight: '500', letterSpacing: 1.3, textTransform: 'uppercase' }}>Step {step + 1} of {STEPS.length}</Text>
      <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 24, fontWeight: '700', letterSpacing: -0.6, marginTop: 6, marginBottom: 16 }}>{STEPS[step]}</Text>
      {!!error && <Banner tone="error" text={error} />}
      {!!note && <Banner tone="success" text={note} />}

      {step === 0 && (
        <>
          <Input label="Campaign name" value={draft.name} onChangeText={(name) => setDraft({ name })} placeholder="e.g. Backend roles, October" />
          <SectionTitle right={<Text style={monoMeta}>{draft.leadIds.length} selected</Text>}>Recipients</SectionTitle>
          <Input value={search} onChangeText={setSearch} placeholder="Search leads" style={{ marginBottom: 0 }} />
          <View style={{ flexDirection: 'row', gap: 8, marginVertical: 10 }}>
            <Button small variant="secondary" title="Select shown" onPress={() => setDraft({ leadIds: [...new Set([...draft.leadIds, ...filtered.map((l) => l.id)])] })} />
            <Button small variant="secondary" title="Clear" onPress={() => setDraft({ leadIds: [] })} />
          </View>
          {leads.isLoading ? <Text style={{ color: colors.muted }}>Loading leads…</Text> : leads.isError ? <Banner tone="error" text={errMsg(leads.error)} /> : allLeads.length === 0 ? (
            <EmptyState title="No leads to select" text="Add leads first, then come back." actionLabel="Add lead" onAction={() => router.push('/leads/edit')} />
          ) : (
            <Card>
              {filtered.map((l) => (
                <ListRow key={l.id} title={l.recruiterName} subtitle={`${l.companyName} · ${l.status}`} onPress={() => setDraft({ leadIds: toggle(draft.leadIds, l.id) })} right={<Checkbox checked={draft.leadIds.includes(l.id)} />} />
              ))}
            </Card>
          )}
        </>
      )}

      {step === 1 && (
        <>
          <Text style={{ color: colors.muted, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Template</Text>
          <Button variant="secondary" title={templates.data?.find((t) => t.id === draft.templateId)?.name ?? 'Choose a template'} onPress={() => setTemplatePicker(true)} />
          <Modal visible={templatePicker} transparent animationType="fade" onRequestClose={() => setTemplatePicker(false)}>
            <Pressable onPress={() => setTemplatePicker(false)} style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'center', padding: 24 }}>
              <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: colors.card, borderRadius: 16, padding: 18, maxHeight: '75%' }}>
                <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 18, fontWeight: '700', marginBottom: 12 }}>Choose template</Text>
                <ScrollView>
                  <ListRow title="Write my own" onPress={() => { applyTemplate(undefined); setTemplatePicker(false); }} />
                  {(templates.data ?? []).map((t) => <ListRow key={t.id} title={t.name} subtitle={t.subject} onPress={() => { applyTemplate(t.id); setTemplatePicker(false); }} />)}
                </ScrollView>
                <Button title="Close" variant="secondary" onPress={() => setTemplatePicker(false)} style={{ marginTop: 10 }} />
              </Pressable>
            </Pressable>
          </Modal>
          {(templates.data ?? []).length === 0 && !templates.isLoading && <Text style={hint}>No templates yet. Create some under More → Templates.</Text>}
          <View style={{ height: 16 }} />
          <Input label="Subject" value={draft.subject} onChangeText={(subject) => setDraft({ subject })} onFocus={() => setFocus('subject')} />
          <Input label="Message" value={draft.body} onChangeText={(body) => setDraft({ body })} onFocus={() => setFocus('body')} multiline style={{ minHeight: 200 }} />
          <Text style={{ color: colors.muted, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Insert variable into {focus}</Text>
          <ChipRow>{TEMPLATE_VARIABLES.map((v) => <Chip key={v} label={`{{${v}}}`} onPress={() => insertVar(v)} />)}</ChipRow>
          <Text style={hint}>If you edit a saved template, the edited message is saved as a campaign-specific template.</Text>
        </>
      )}

      {step === 2 && (
        <>
          <View style={{ marginBottom: 12 }}><Button title="Upload document" variant="secondary" loading={upload.isPending} onPress={async () => {
            try {
              const picker = await import('expo-document-picker');
              const result = await picker.getDocumentAsync({ type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'], copyToCacheDirectory: true });
              if (!result.canceled) {
                const file = result.assets[0];
                const uploaded = await upload.mutateAsync({ uri: file.uri, name: file.name, mimeType: file.mimeType ?? 'application/octet-stream', size: file.size });
                setDraft({ attachmentIds: [...new Set([...draft.attachmentIds, uploaded.id])] });
              }
            } catch (e) { setError(errMsg(e)); }
          }} /></View>
          {docs.isLoading ? <Text style={{ color: colors.muted }}>Loading documents…</Text> : docs.isError ? <Banner tone="error" text={errMsg(docs.error)} /> : (docs.data ?? []).length === 0 ? (
            <EmptyState title="No documents uploaded" text="Upload a resume or cover letter, or continue without attachments." />
          ) : (
            <Card>
              {docs.data!.map((d) => (
                <ListRow key={d.id} title={d.name} subtitle={formatBytes(d.sizeBytes)} onPress={() => setDraft({ attachmentIds: toggle(draft.attachmentIds, d.id) })} right={<Checkbox checked={draft.attachmentIds.includes(d.id)} />} />
              ))}
            </Card>
          )}
          <Text style={hint}>Attachments are optional.</Text>
        </>
      )}

      {step === 3 && (
        <>
          {Object.keys(missing).length > 0 && <Banner text={`${Object.keys(missing).length} recipient(s) have empty values for some variables, shown as {{variable}}. Fill them in on the lead or in Settings, or edit the message.`} />}
          {selected.length > 1 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <Button small variant="secondary" title="Previous" onPress={() => setIdx(Math.max(0, idx - 1))} disabled={idx === 0} />
              <Text style={{ color: colors.muted, fontFamily: fonts.mono, fontSize: 11 }}>{idx + 1} of {selected.length}</Text>
              <Button small variant="secondary" title="Next" onPress={() => setIdx(Math.min(selected.length - 1, idx + 1))} disabled={idx >= selected.length - 1} />
            </View>
          )}
          {lead && (
            <Card style={{ padding: 20 }}>
              <Text style={{ color: colors.faint, fontFamily: fonts.mono, fontSize: 10.5, letterSpacing: 0.8 }}>TO · {lead.recruiterName.toUpperCase()} &lt;{lead.email}&gt;</Text>
              <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 19, fontWeight: '600', letterSpacing: -0.3, marginTop: 12, marginBottom: 12 }}>{render(draft.subject, vars)}</Text>
              <View style={{ height: 1, backgroundColor: colors.border, marginBottom: 14 }} />
              <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 23 }}>{render(draft.body, vars)}</Text>
              {draft.attachmentIds.length > 0 && <Text style={{ color: colors.muted, fontFamily: fonts.mono, fontSize: 10.5, letterSpacing: 0.8, marginTop: 16 }}>{draft.attachmentIds.length} ATTACHMENT(S)</Text>}
            </Card>
          )}
        </>
      )}

      {step === 4 && (
        <>
          <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 13.5, lineHeight: 20, marginBottom: 14 }}>Split recipients into batches. Each batch can send now or use its own date and time.</Text>
          {draft.batches.map((batch, batchIndex) => (
            <Card key={batch.id} style={{ padding: 16 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 17, fontWeight: '700' }}>Batch {batchIndex + 1}</Text>
                {draft.batches.length > 1 && <Button small variant="danger" title="Remove batch" onPress={() => setDraft({ batches: draft.batches.filter((b) => b.id !== batch.id) })} />}
              </View>
              <Input label="Batch name" value={batch.name} onChangeText={(name) => setDraft({ batches: draft.batches.map((b) => b.id === batch.id ? { ...b, name } : b) })} />
              <ChipRow>
                <Chip label="Send now" active={!batch.scheduledAt} onPress={() => setDraft({ batches: draft.batches.map((b) => b.id === batch.id ? { ...b, scheduledAt: null } : b) })} />
                <Chip label="Schedule" active={!!batch.scheduledAt} onPress={() => setDraft({ batches: draft.batches.map((b) => b.id === batch.id ? { ...b, scheduledAt: b.scheduledAt ?? new Date(Date.now() + 60 * 60_000).toISOString() } : b) })} />
              </ChipRow>
              {!!batch.scheduledAt && <DateField label="Batch send date and time" withTime value={batch.scheduledAt} onChange={(scheduledAt) => setDraft({ batches: draft.batches.map((b) => b.id === batch.id ? { ...b, scheduledAt: scheduledAt || null } : b) })} />}
              <SectionTitle right={<Text style={monoMeta}>{batch.leadIds.length} selected</Text>}>Recipients in this batch</SectionTitle>
              {selected.map((l) => (
                <ListRow key={`${batch.id}:${l.id}`} title={l.recruiterName} subtitle={l.email} onPress={() => setDraft({ batches: draft.batches.map((b) => b.id === batch.id
                  ? { ...b, leadIds: toggle(b.leadIds, l.id) }
                  : { ...b, leadIds: b.leadIds.filter((leadId) => leadId !== l.id) }) })} right={<Checkbox checked={batch.leadIds.includes(l.id)} />} />
              ))}
            </Card>
          ))}
          <Button title="Add batch" variant="secondary" disabled={draft.batches.length >= 50} onPress={() => setDraft({ batches: [...draft.batches, { id: `batch-${Date.now()}`, name: `Batch ${draft.batches.length + 1}`, leadIds: [], scheduledAt: null }] })} />
          <Text style={hint}>Assign each selected recipient to exactly one batch. Scheduled batches start at their selected local date and time, subject to your sending window and daily limit.</Text>
        </>
      )}

      {step === 5 && (
        <>
          {limit !== undefined && draft.leadIds.length > limit && <Banner text={`This campaign has ${draft.leadIds.length} recipients, above your daily sending limit of ${limit}. The backend may spread or hold sends.`} />}
          {settings.data?.sendingProvider === 'GMAIL' && !settings.data.gmail.connected && <Banner text="Gmail is not connected. Connect Gmail in Settings before sending." />}
          {settings.data?.sendingProvider === 'MAILGUN' && !settings.data.mailgunConfigured && <Banner text="Mailgun is not configured. Add its API key, domain, and sender email in Settings before sending." />}
          <Card>
            <KeyValue k="Name" v={draft.name} />
            <KeyValue k="Recipients" v={String(draft.leadIds.length)} />
            <KeyValue k="Subject" v={draft.subject} />
            <KeyValue k="Attachments" v={String(draft.attachmentIds.length)} />
            <KeyValue k="Batches" v={draft.batches.map((b) => `${b.name}: ${b.leadIds.length} · ${b.scheduledAt ? formatDateTime(b.scheduledAt) : 'Send now'}`).join(' | ')} />
          </Card>
          <Button title={edit ? 'Save batches' : 'Create campaign and batches'} onPress={submit} loading={create.isPending || update.isPending} style={{ alignSelf: 'flex-start', minWidth: 240 }} />
          <Text style={hint}>Nothing is shown as sent until the API confirms it.</Text>
        </>
      )}

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 22, maxWidth: 460 }}>
        {step > 0 && <Button title="Back" variant="secondary" onPress={back} style={{ flex: 1 }} />}
        {step < STEPS.length - 1 && <Button title="Next" onPress={next} style={{ flex: 1 }} />}
      </View>
      <Button title="Save draft on this device" variant="ghost" small onPress={saveForLater} style={{ alignSelf: 'center', marginTop: 10 }} />
    </Screen>
  );
}
