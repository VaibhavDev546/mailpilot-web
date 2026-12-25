import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useRouter } from 'expo-router';
import { Bell, FileUp, Plus, RotateCw, Send } from 'lucide-react-native';
import { campaignStatusColor, CLOSED_STATUSES, DATA_SOURCE } from '@/constants';
import { useCampaigns, useLeads, useMessages, useNotifications } from '@/hooks/queries';
import { cap, errMsg, formatDate, formatDateTime, isDueByToday } from '@/utils/format';

export default function Home() {
  const router = useRouter();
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
  const replied = M.filter((m) => m.direction === 'inbound').length;
  const sentCount = M.filter((m) => m.direction === 'outbound' && m.status === 'sent').length;
  const upcoming = open.filter((l) => l.nextFollowUpAt).sort((a, b) => a.nextFollowUpAt!.localeCompare(b.nextFollowUpAt!)).slice(0, 5);
  const replies = M.filter((m) => m.direction === 'inbound').sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const recentCampaigns = (campaigns.data ?? []).slice(0, 3);
  const unread = (notifs.data ?? []).filter((n) => !n.read).length;

  const now = new Date();
  const todayLabel = now.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  const heroTitle = loading ? 'Loading your desk…' : error ? 'Could not load your desk' : dueToday > 0 ? `${dueToday} follow-up${dueToday === 1 ? '' : 's'} due today` : 'You are all caught up';
  const heroSub = error
    ? 'Refresh to retry the connection to your backend.'
    : `${open.length} open lead${open.length === 1 ? '' : 's'} · ${awaiting} awaiting a reply · ${sentCount} email${sentCount === 1 ? '' : 's'} sent`;

  const stats = [
    { label: 'Total leads', value: stat(L.length) },
    { label: 'Emails sent', value: stat(sentCount) },
    { label: 'Replies received', value: stat(replied), tone: 'text-success' },
    { label: 'Awaiting response', value: stat(awaiting), tone: 'text-warning' },
    { label: 'Follow-ups due', value: stat(dueToday), tone: 'text-accent-light', span: true },
  ];

  return (
    <div className="-mx-[var(--page-x)] min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-[var(--page-x)]">
      <div className="pt-6 pb-4">
        <header className="flex items-start gap-4 pb-[18px] pt-[26px]">
          <div className="min-w-0 flex-1">
            <p className="mb-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.13em] text-accent-light">Outreach desk</p>
            <h1 className="text-[34px] font-bold leading-[38px] tracking-[-0.032em] text-ink">MailPilot</h1>
            <p className="mt-1 text-sm leading-[21px] text-muted">Your job outreach at a glance</p>
          </div>
          <div className="flex shrink-0 items-center gap-2 pt-0.5">
            <IconButton label="Refresh dashboard" onClick={() => { void refetchAll(); }}>
              <RotateCw size={17} className={refreshing ? 'animate-spin' : undefined} />
            </IconButton>
            <IconButton label="Notifications" onClick={() => router.push('/notifications')}>
              <span className="relative">
                <Bell size={19} />
                {unread > 0 && (
                  <span className="absolute -right-[13px] -top-2.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-accent px-1 font-sans text-[9.5px] font-bold leading-none text-card">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </span>
            </IconButton>
          </div>
        </header>

        {DATA_SOURCE === 'mock' && (
          <p className="mb-3.5 rounded-[10px] border border-blue/25 bg-blue-bg px-3.5 py-[11px] text-[13px] font-medium leading-[19px] text-blue">
            Mock mode: data lives in memory only, is not sent anywhere, and resets when the app restarts. Set <code className="font-mono text-xs">EXPO_PUBLIC_DATA_SOURCE=api</code> to use the backend.
          </p>
        )}
        {!!error && (
          <p className="mb-3.5 rounded-[10px] border border-error/25 bg-error-bg px-3.5 py-[11px] text-[13px] font-medium leading-[19px] text-error">
            Could not load data. {errMsg(error)} Refresh to retry.
          </p>
        )}

        <section className="relative overflow-hidden rounded-[18px] bg-ink p-[26px] text-on-ink">
          <div className="flex items-start gap-5">
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[10px] uppercase tracking-[1.6px] text-on-ink-muted">{todayLabel} · Today&apos;s dispatch</p>
              <h2 className="mt-3 max-w-[520px] text-[30px] font-semibold leading-[35px] tracking-[-0.03em] text-on-ink">{heroTitle}</h2>
              <p className="mt-2 text-[13.5px] leading-5 text-on-ink-muted">{heroSub}</p>
              <div className="mt-[22px] flex flex-wrap gap-2.5">
                <ActionButton label="New campaign" icon={<Send size={15} />} onClick={() => router.push('/campaigns/new')} />
                <ActionButton label="Add lead" tone="light" icon={<Plus size={15} />} onClick={() => router.push('/leads/edit')} />
                <ActionButton label="Resume" tone="light" icon={<FileUp size={15} />} onClick={() => router.push('/documents')} />
              </div>
            </div>
            <div className="hidden h-24 w-24 shrink-0 -rotate-[8deg] flex-col items-center justify-center rounded-full border-[1.5px] border-dashed border-on-ink/45 min-[900px]:flex" aria-hidden="true">
              <span className="font-mono text-[8.5px] tracking-[1.3px] text-on-ink-muted">MAILPILOT</span>
              <span className="my-0.5 text-[26px] font-semibold leading-[30px] tracking-[-0.5px] text-on-ink">{now.getDate()}</span>
              <span className="font-mono text-[8.5px] uppercase tracking-[1.3px] text-on-ink-muted">
                {now.toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
              </span>
            </div>
          </div>
        </section>

        <dl className="mt-3.5 grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-line bg-line min-[900px]:grid-cols-5">
          {stats.map((s) => (
            <div key={s.label} className={`min-w-0 bg-card px-3.5 py-3.5${s.span ? ' col-span-2 min-[900px]:col-span-1' : ''}`}>
              <dt className="font-mono text-[9px] font-medium uppercase leading-[13px] tracking-[0.05em] text-muted min-[900px]:min-h-[26px]">{s.label}</dt>
              <dd className={`mt-1.5 text-[32px] font-bold leading-none tracking-[-0.04em] ${s.tone ?? 'text-ink'}`}>{s.value}</dd>
            </div>
          ))}
        </dl>

        {loading ? (
          <DeskLoading />
        ) : (
          <div className="mt-1 grid items-start gap-x-6 min-[900px]:grid-cols-[1.1fr_0.9fr] min-[1280px]:grid-cols-[1.15fr_1fr_0.85fr]">
            <div className="min-w-0 min-[1280px]:contents">
              <div className="min-w-0">
                <SectionHeading title="Upcoming follow-ups" />
                <Card>
                  {upcoming.length === 0 ? (
                    <EmptyText>No follow-ups scheduled. Add one from a lead to keep the thread warm.</EmptyText>
                  ) : (
                    upcoming.map((l) => (
                      <RowLink
                        key={l.id}
                        to={`/leads/${l.id}`}
                        title={l.recruiterName}
                        subtitle={`${l.companyName}${l.jobTitle ? ` · ${l.jobTitle}` : ''}`}
                        right={
                          <span className={`shrink-0 font-mono text-[11px] ${isDueByToday(l.nextFollowUpAt) ? 'text-warning' : 'text-muted'}`}>
                            {formatDate(l.nextFollowUpAt)}
                          </span>
                        }
                      />
                    ))
                  )}
                </Card>
              </div>

              <div className="min-w-0">
                <SectionHeading title="Recent campaigns" linkTo="/campaigns" linkLabel="All campaigns" />
                <Card>
                  {recentCampaigns.length === 0 ? (
                    <EmptyText>No campaigns yet. Pick a few leads, write one email and send or schedule it.</EmptyText>
                  ) : (
                    recentCampaigns.map((c) => (
                      <RowLink
                        key={c.id}
                        to={`/campaigns/${c.id}`}
                        title={c.name}
                        subtitle={`${c.recipientCount ?? c.recipients.length} recipients · ${formatDate(c.createdAt)}`}
                        right={<StatusBadge label={cap(c.status)} color={campaignStatusColor[c.status]} />}
                      />
                    ))
                  )}
                </Card>
              </div>
            </div>

            <div className="min-w-0">
              <SectionHeading title="Recruiter replies" linkTo="/replies" linkLabel="All replies" />
              <Card>
                {replies.length === 0 ? (
                  <EmptyText>No replies yet. Replies appear after the backend syncs your mailbox.</EmptyText>
                ) : (
                  replies.map((m) => (
                    <RowLink
                      key={m.id}
                      to={`/replies/${m.id}`}
                      title={m.subject || '(no subject)'}
                      subtitle={`${m.fromEmail} · ${formatDateTime(m.createdAt)}`}
                      bold={!m.read}
                      right={!m.read ? <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Unread" /> : undefined}
                    />
                  ))
                )}
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid h-[42px] w-[42px] cursor-pointer place-items-center rounded-[10px] border border-line bg-card text-ink transition-colors hover:border-line-strong hover:bg-card-alt"
    >
      {children}
    </button>
  );
}

function ActionButton({
  label, icon, onClick, tone = 'primary',
}: { label: string; icon: ReactNode; onClick: () => void; tone?: 'primary' | 'light' }) {
  const palette = tone === 'primary'
    ? 'border-accent bg-accent text-card hover:border-accent-light hover:bg-accent-light'
    : 'border-on-ink/35 bg-transparent text-on-ink hover:bg-on-ink/10';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border px-[18px] py-3 font-sans text-[14.5px] font-semibold tracking-[-0.002em] transition-colors ${palette}`}
    >
      {icon}
      {label}
    </button>
  );
}

function SectionHeading({ title, linkTo, linkLabel }: { title: string; linkTo?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 mt-[26px] flex items-center gap-3">
      <h2 className="shrink-0 whitespace-nowrap font-mono text-[10.5px] font-semibold uppercase tracking-[0.115em] text-muted">{title}</h2>
      <span className="h-px min-w-3 flex-1 bg-line" aria-hidden="true" />
      {linkTo && linkLabel && (
        <Link to={linkTo} className="shrink-0 whitespace-nowrap font-mono text-[10.5px] font-semibold uppercase tracking-[0.085em] text-accent-light no-underline hover:underline">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden rounded-[14px] border border-line bg-card px-[18px] py-1">{children}</div>;
}

function RowLink({
  to, title, subtitle, right, bold,
}: { to: string; title: string; subtitle?: string; right?: ReactNode; bold?: boolean }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 border-b border-line py-3 text-left no-underline transition-opacity last:border-b-0 hover:opacity-70"
    >
      <span className="min-w-0 flex-1">
        <span className={`block truncate font-sans text-[15px] tracking-[-0.006em] text-ink ${bold ? 'font-bold' : 'font-semibold'}`}>{title}</span>
        {!!subtitle && <span className="mt-0.5 line-clamp-2 block font-sans text-[13px] leading-[19px] text-muted">{subtitle}</span>}
      </span>
      {right}
    </Link>
  );
}

function StatusBadge({ label, color }: { label: string; color: string }) {
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-[3px] font-mono text-[9.5px] font-semibold uppercase tracking-[0.07em]"
      style={{ color, backgroundColor: `${color}14`, borderColor: `${color}3D` }}
    >
      <span className="h-[5px] w-[5px] rounded-full" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

function EmptyText({ children }: { children: ReactNode }) {
  return <p className="py-3 font-sans text-[13.5px] leading-5 text-muted">{children}</p>;
}

function DeskLoading() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-9">
      <span className="h-7 w-7 animate-spin rounded-full border-2 border-line border-t-accent" aria-hidden="true" />
      <p className="font-sans text-sm text-muted">Loading your desk…</p>
    </div>
  );
}
