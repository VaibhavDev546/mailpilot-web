import React, { useEffect, useState } from 'react';
import { Linking, Switch, Text, View } from 'react-native';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Banner, Button, Card, Chip, ChipRow, FormInput, Input, KeyValue, Loading, MockBanner, Screen, ScreenHeader, SectionTitle, columnStyle, useWide } from '@/components/ui';
import { API_URL, colors, DATA_SOURCE, fonts } from '@/constants';
import { useConnectGmail, useDisconnectGmail, useHealth, useSettings, useTestMailgun, useUpdateSettings } from '@/hooks/queries';
import type { SettingsPatch } from '@/repositories/types';
import { tokenStore } from '@/services';
import { errMsg } from '@/utils/format';

const int = (min: number, max: number, label: string) => z.string().regex(/^\d+$/, `${label} must be a whole number`).refine((v) => +v >= min && +v <= max, `${label} must be ${min}–${max}`);
const schema = z.object({
  senderName: z.string().trim().max(120, 'Your name must be 120 characters or fewer'),
  signature: z.string().max(2000, 'Signature must be 2,000 characters or fewer'),
  replyToEmail: z.string().trim().email('Enter a valid reply-to email').or(z.literal('')),
  mailgunDomain: z.string().trim().max(253, 'Domain is too long'),
  mailgunSenderEmail: z.string().trim().email('Enter a valid sender email').or(z.literal('')),
  timezone: z.string().trim().min(1, 'Enter a time zone'),
  sendWindowStartHour: int(0, 23, 'Start hour'),
  sendWindowEndHour: int(1, 24, 'End hour'),
  defaultFollowUpDays: int(1, 60, 'Follow-up delay'),
  dailySendLimit: int(1, 500, 'Daily limit'),
  sendIntervalSeconds: int(5, 3600, 'Send interval'),
});
type V = z.infer<typeof schema>;

export default function SettingsScreen() {
  const wide = useWide(720);
  const q = useSettings();
  const health = useHealth();
  const save = useUpdateSettings();
  const connect = useConnectGmail();
  const disconnect = useDisconnectGmail();
  const testMailgun = useTestMailgun();
  const [sendOnWeekends, setSendOnWeekends] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string }>();
  const [token, setToken] = useState('');
  const [hasToken, setHasToken] = useState(false);
  const [sendingProvider, setSendingProvider] = useState<'GMAIL' | 'MAILGUN'>('GMAIL');
  const [replyProvider, setReplyProvider] = useState<'GMAIL' | 'MAILGUN' | 'BOTH'>('GMAIL');
  const [mailgunApiKey, setMailgunApiKey] = useState('');
  const [mailgunSigningKey, setMailgunSigningKey] = useState('');
  const [clearMailgunApiKey, setClearMailgunApiKey] = useState(false);
  const [clearMailgunSigningKey, setClearMailgunSigningKey] = useState(false);
  const { control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<V>({
    resolver: zodResolver(schema),
    defaultValues: { senderName: '', signature: '', replyToEmail: '', mailgunDomain: '', mailgunSenderEmail: '', timezone: 'UTC', sendWindowStartHour: '9', sendWindowEndHour: '18', defaultFollowUpDays: '5', dailySendLimit: '50', sendIntervalSeconds: '20' },
  });

  useEffect(() => {
    tokenStore.get().then((t) => setHasToken(!!t)).catch((error: unknown) => {
      setMsg({ tone: 'error', text: `Could not read the saved API token. ${errMsg(error)}` });
    });
  }, []);
  useEffect(() => {
    if (q.data) {
      const s = q.data;
      reset({
        senderName: s.senderName,
        signature: s.signature,
        replyToEmail: s.replyToEmail,
        mailgunDomain: s.mailgunDomain,
        mailgunSenderEmail: s.mailgunSenderEmail,
        timezone: s.timezone,
        sendWindowStartHour: String(s.sendWindowStartHour),
        sendWindowEndHour: String(s.sendWindowEndHour),
        defaultFollowUpDays: String(s.defaultFollowUpDays),
        dailySendLimit: String(s.dailySendLimit),
        sendIntervalSeconds: String(s.sendIntervalSeconds),
      });
      setSendOnWeekends(s.sendOnWeekends);
      setSendingProvider(s.sendingProvider);
      setReplyProvider(s.replyProvider);
    }
  }, [q.data, reset]);

  const gmail = q.data?.gmail;

  const onSave = handleSubmit(async (v) => {
    setMsg(undefined);
    try {
      await save.mutateAsync({
        senderName: v.senderName.trim(),
        signature: v.signature,
        replyToEmail: v.replyToEmail.trim(),
        mailgunDomain: v.mailgunDomain.trim(),
        mailgunSenderEmail: v.mailgunSenderEmail.trim(),
        sendingProvider,
        replyProvider,
        timezone: v.timezone.trim(),
        sendWindowStartHour: +v.sendWindowStartHour,
        sendWindowEndHour: +v.sendWindowEndHour,
        sendOnWeekends,
        defaultFollowUpDays: +v.defaultFollowUpDays,
        dailySendLimit: +v.dailySendLimit,
        sendIntervalSeconds: +v.sendIntervalSeconds,
        ...((mailgunApiKey.trim() || clearMailgunApiKey) ? { mailgunApiKey: clearMailgunApiKey ? '' : mailgunApiKey.trim() } : {}),
        ...((mailgunSigningKey.trim() || clearMailgunSigningKey) ? { mailgunSigningKey: clearMailgunSigningKey ? '' : mailgunSigningKey.trim() } : {}),
      } satisfies SettingsPatch);
      setMailgunApiKey('');
      setMailgunSigningKey('');
      setClearMailgunApiKey(false);
      setClearMailgunSigningKey(false);
      setMsg({ tone: 'success', text: 'Settings saved.' });
    } catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  });

  const doConnect = async () => {
    setMsg(undefined);
    try {
      const { authUrl } = await connect.mutateAsync(undefined as never);
      await Linking.openURL(authUrl);
      setMsg({ tone: 'success', text: 'Finish signing in with Google in your browser, then return here and pull to refresh.' });
    } catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  };
  const doDisconnect = async () => {
    setMsg(undefined);
    try { await disconnect.mutateAsync(undefined as never); setMsg({ tone: 'success', text: 'Gmail disconnected.' }); } catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  };
  const doTestMailgun = async () => {
    setMsg(undefined);
    try {
      await testMailgun.mutateAsync(undefined as never);
      setMsg({ tone: 'success', text: 'Mailgun connection verified.' });
    } catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  };
  const copyWebhookUrl = async (url: string) => {
    try {
      if (!navigator.clipboard) throw new Error('Clipboard access is unavailable in this browser.');
      await navigator.clipboard.writeText(url);
      setMsg({ tone: 'success', text: 'Webhook URL copied.' });
    } catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  };
  const saveToken = async () => {
    try {
      if (token.trim()) { await tokenStore.set(token.trim()); setHasToken(true); }
      else { await tokenStore.clear(); setHasToken(false); }
      setToken('');
      setMsg({ tone: 'success', text: 'API token updated on this device.' });
      void health.refetch();
      void q.refetch();
    }
    catch (e) { setMsg({ tone: 'error', text: errMsg(e) }); }
  };

  const fieldWrap = { width: wide ? '48.5%' : '100%' } as const;
  const inputSurface = { backgroundColor: colors.bg } as const;

  return (
    <Screen onRefresh={() => { q.refetch(); health.refetch(); }} refreshing={q.isRefetching} contentStyle={columnStyle}>
      <ScreenHeader eyebrow="Workspace" title="Settings" subtitle="Sender identity, sending rules and connections" />
      <MockBanner />
      {!!msg && <Banner tone={msg.tone} text={msg.text} />}

      {q.isLoading && <Loading />}
      {q.isError && <Banner tone="error" text={`${errMsg(q.error)} Save or update your API token below, then retry.`} />}

      {q.data && (
        <>
          <SectionTitle>Sender</SectionTitle>
          <Card>
            <FormInput control={control} name="senderName" label="Your name" error={errors.senderName?.message} autoCapitalize="words" />
            <FormInput control={control} name="replyToEmail" label="Reply-to email (optional)" error={errors.replyToEmail?.message} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
            <FormInput control={control} name="signature" label="Email signature" error={errors.signature?.message} multiline style={{ marginBottom: 0, ...inputSurface }} />
          </Card>

          <SectionTitle>Sending rules</SectionTitle>
          <Card>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
              <View style={fieldWrap}>
                <FormInput control={control} name="timezone" label="IANA time zone" error={errors.timezone?.message} autoCapitalize="none" placeholder="e.g. Asia/Kolkata" />
              </View>
              <View style={fieldWrap}>
                <FormInput control={control} name="sendWindowStartHour" label="Send window start hour (0–23)" error={errors.sendWindowStartHour?.message} keyboardType="number-pad" />
              </View>
              <View style={fieldWrap}>
                <FormInput control={control} name="sendWindowEndHour" label="Send window end hour (1–24)" error={errors.sendWindowEndHour?.message} keyboardType="number-pad" />
              </View>
              <View style={fieldWrap}>
                <FormInput control={control} name="defaultFollowUpDays" label="Default follow-up delay (days)" error={errors.defaultFollowUpDays?.message} keyboardType="number-pad" />
              </View>
              <View style={fieldWrap}>
                <FormInput control={control} name="dailySendLimit" label="Daily sending limit" error={errors.dailySendLimit?.message} keyboardType="number-pad" />
              </View>
              <View style={fieldWrap}>
                <FormInput control={control} name="sendIntervalSeconds" label="Send interval (seconds)" error={errors.sendIntervalSeconds?.message} keyboardType="number-pad" />
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 14.5, flex: 1 }}>Send on weekends</Text>
              <Switch value={sendOnWeekends} onValueChange={setSendOnWeekends} trackColor={{ true: colors.accent, false: colors.borderStrong }} thumbColor={colors.card} activeThumbColor={colors.card} />
            </View>
          </Card>
          <SectionTitle>Mailgun</SectionTitle>
          <Card>
            <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 13, marginBottom: 10 }}>
              Choose where MailPilot sends outgoing messages. API credentials are encrypted by the backend and never sent back to the app.
            </Text>
            <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 13, marginBottom: 7 }}>Sending provider</Text>
            <ChipRow>
              <Chip label="Gmail" active={sendingProvider === 'GMAIL'} onPress={() => setSendingProvider('GMAIL')} />
              <Chip label="Mailgun" active={sendingProvider === 'MAILGUN'} onPress={() => setSendingProvider('MAILGUN')} />
            </ChipRow>
            <FormInput control={control} name="mailgunDomain" label="Sending domain" error={errors.mailgunDomain?.message} placeholder="mg.example.com" autoCapitalize="none" autoCorrect={false} />
            <FormInput control={control} name="mailgunSenderEmail" label="Sender email" error={errors.mailgunSenderEmail?.message} placeholder="hello@mg.example.com" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
            <Input label="Mailgun API key" value={mailgunApiKey} onChangeText={setMailgunApiKey} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder={q.data.mailgunApiKeySet ? 'Saved securely; enter a new key to replace' : 'Enter a private API key'} />
            <KeyValue k="API key status" v={clearMailgunApiKey ? 'Will be removed when saved' : q.data.mailgunApiKeySet ? 'Saved securely' : 'Not set'} />
            {q.data.mailgunApiKeySet && (
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                <Button small variant="secondary" title={clearMailgunApiKey ? 'Keep API key' : 'Remove API key'} onPress={() => setClearMailgunApiKey(!clearMailgunApiKey)} />
              </View>
            )}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button variant="secondary" title="Test connection" onPress={doTestMailgun} loading={testMailgun.isPending} disabled={!q.data.mailgunConfigured} style={{ flex: 1 }} />
            </View>
          </Card>

          <SectionTitle>Replies</SectionTitle>
          <Card>
            <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 13, marginBottom: 10 }}>
              Choose which inboxes MailPilot checks for replies. Select both to use Gmail sync and receive replies through Mailgun.
            </Text>
            <ChipRow>
              <Chip label="Gmail" active={replyProvider === 'GMAIL'} onPress={() => setReplyProvider('GMAIL')} />
              <Chip label="Mailgun" active={replyProvider === 'MAILGUN'} onPress={() => setReplyProvider('MAILGUN')} />
              <Chip label="Both" active={replyProvider === 'BOTH'} onPress={() => setReplyProvider('BOTH')} />
            </ChipRow>
            <Input label="Mailgun webhook signing key" value={mailgunSigningKey} onChangeText={setMailgunSigningKey} secureTextEntry autoCapitalize="none" autoCorrect={false} placeholder={q.data.mailgunSigningKeySet ? 'Saved securely; enter a new key to replace' : 'Find this in Mailgun webhook settings'} />
            <KeyValue k="Signing key status" v={clearMailgunSigningKey ? 'Will be removed when saved' : q.data.mailgunSigningKeySet ? 'Saved securely' : 'Not set'} />
            {q.data.mailgunSigningKeySet && (
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                <Button small variant="secondary" title={clearMailgunSigningKey ? 'Keep signing key' : 'Remove signing key'} onPress={() => setClearMailgunSigningKey(!clearMailgunSigningKey)} />
              </View>
            )}
            {!q.data.publicApiUrlConfigured && (
              <Text style={{ color: colors.warning, fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, marginBottom: 10 }}>
                Configure PUBLIC_API_URL on the backend before adding these webhook URLs to Mailgun.
              </Text>
            )}
            <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 13, marginTop: 4 }}>Delivery events webhook</Text>
            <KeyValue k="URL" v={q.data.mailgunEventsWebhookUrl} />
            <View style={{ flexDirection: 'row', marginBottom: 12 }}>
              <Button small variant="secondary" title="Copy events URL" onPress={() => void copyWebhookUrl(q.data.mailgunEventsWebhookUrl)} disabled={!q.data.publicApiUrlConfigured} />
            </View>
            <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, marginBottom: 10 }}>
              Add this URL in Mailgun under Webhooks for permanent failures and complaints. These events update bounced recipients.
            </Text>
            <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 13 }}>Inbound replies webhook</Text>
            <KeyValue k="URL" v={q.data.mailgunInboundWebhookUrl} />
            <View style={{ flexDirection: 'row', marginBottom: 12 }}>
              <Button small variant="secondary" title="Copy inbound URL" onPress={() => void copyWebhookUrl(q.data.mailgunInboundWebhookUrl)} disabled={!q.data.publicApiUrlConfigured} />
            </View>
            <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18 }}>
              Add a Mailgun Route that forwards incoming messages to this URL. Set PUBLIC_API_URL on the backend to show absolute webhook URLs here.
            </Text>
          </Card>

          <View style={{ flexDirection: 'row', marginBottom: 8 }}>
            <Button title="Save all settings" onPress={onSave} loading={isSubmitting || save.isPending} />
          </View>

          <SectionTitle>Gmail</SectionTitle>
          <Card>
            <KeyValue k="Status" v={gmail?.connected ? 'Connected' : 'Not connected'} />
            {!!gmail?.email && <KeyValue k="Account" v={gmail.email} />}
            <Text style={{ color: colors.faint, fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18, marginTop: 8, marginBottom: 14 }}>
              Sign-in happens in your browser through the backend. Google tokens and client secrets never reach this app.
            </Text>
            <View style={{ flexDirection: 'row' }}>
              {gmail?.connected ? (
                <Button variant="danger" title="Disconnect Gmail" onPress={doDisconnect} loading={disconnect.isPending} />
              ) : (
                <Button title="Connect Gmail" onPress={doConnect} loading={connect.isPending} />
              )}
            </View>
          </Card>
        </>
      )}

      <SectionTitle>Backend</SectionTitle>
      <Card>
        <KeyValue k="Data source" v={DATA_SOURCE === 'api' ? 'Real API' : 'Mock (in memory)'} />
        <KeyValue k="API URL" v={API_URL || 'Not set'} />
        <KeyValue k="Connection" v={health.isLoading ? 'Checking…' : health.isError ? `Unreachable: ${errMsg(health.error)}` : 'Reachable'} />
        <KeyValue k="API token" v={hasToken ? 'Saved on this device' : 'None'} />
        <View style={{ height: 10 }} />
        <Input label="Set API token (leave empty and save to remove)" value={token} onChangeText={setToken} secureTextEntry autoCapitalize="none" autoCorrect={false} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button small variant="secondary" title="Save token" onPress={saveToken} style={{ flex: 1 }} />
          <Button small variant="secondary" title="Recheck" onPress={() => health.refetch()} style={{ flex: 1 }} />
        </View>
      </Card>
    </Screen>
  );
}
