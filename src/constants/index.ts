import type { CampaignStatus, LeadStatus, SequenceStatus } from '@/types';

export const fonts = {
  sans: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
};

export const colors = {
  bg: '#F4F1E9',
  paper: '#F4F1E9',
  card: '#FFFDF8',
  cardAlt: '#EAE5D9',
  border: '#E2DCCF',
  borderStrong: '#CEC6B5',
  text: '#141C2E',
  ink: '#141C2E',
  inkSoft: '#24304A',
  onInk: '#F4F1E9',
  onInkMuted: '#A9B0C0',
  muted: '#5C6373',
  faint: '#7C8290',
  accent: '#D7362B',
  accentLight: '#B32A20',
  accentBg: '#FBE8E5',
  blue: '#1F4E8C',
  blueBg: '#E8EEF7',
  success: '#1E7A52',
  successBg: '#E4F2EB',
  warning: '#A96500',
  warningBg: '#FBF0D9',
  error: '#C0282F',
  errorBg: '#FBE7E6',
};

export const LEAD_STATUSES: LeadStatus[] = ['New', 'Contacted', 'Replied', 'Interview', 'Rejected', 'Hired', 'Archived'];
export const CLOSED_STATUSES: LeadStatus[] = ['Rejected', 'Hired', 'Archived'];

export const leadStatusColor: Record<LeadStatus, string> = {
  New: '#1F4E8C',
  Contacted: '#0E7490',
  Replied: '#1E7A52',
  Interview: '#6D3FA0',
  Rejected: '#C0282F',
  Hired: '#8A5A00',
  Archived: '#6F7585',
};

export const campaignStatusColor: Record<CampaignStatus, string> = {
  draft: '#6F7585',
  scheduled: '#1F4E8C',
  queued: '#A96500',
  sending: '#D7362B',
  completed: '#1E7A52',
  paused: '#A96500',
  cancelled: '#6F7585',
  failed: '#C0282F',
};

export const sequenceStatusColor: Record<SequenceStatus, string> = {
  draft: '#6F7585',
  active: '#1E7A52',
  paused: '#A96500',
  stopped: '#6F7585',
};

export const TEMPLATE_VARIABLES = ['name', 'firstName', 'email', 'companyName', 'companyWebsite', 'jobTitle', 'jobUrl', 'linkedInUrl', 'senderName'] as const;

export const DATA_SOURCE: 'mock' | 'api' = process.env.EXPO_PUBLIC_DATA_SOURCE === 'api' ? 'api' : 'mock';
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

/** Created only when the user taps "Add starter templates". Never seeded automatically. */
export const STARTER_TEMPLATES = [
  {
    name: 'Initial job enquiry',
    subject: 'Enquiry: {{jobTitle}} at {{companyName}}',
    body: 'Hi {{firstName}},\n\nI came across the {{jobTitle}} opening at {{companyName}} ({{jobUrl}}) and would love to be considered. My resume is attached for your review.\n\nThanks for your time,\n{{senderName}}',
  },
  {
    name: 'Follow-up',
    subject: 'Re: Enquiry: {{jobTitle}} at {{companyName}}',
    body: "Hi {{firstName}},\n\nJust following up on my earlier note about the {{jobTitle}} role at {{companyName}}. I'd be glad to share anything else that would help.\n\nBest,\n{{senderName}}",
  },
  {
    name: 'Final follow-up',
    subject: 'Closing the loop: {{jobTitle}} at {{companyName}}',
    body: "Hi {{firstName}},\n\nI wanted to check in one last time about the {{jobTitle}} role at {{companyName}}. If the position is filled or not a fit, no problem at all, and I'd appreciate being kept in mind for future openings.\n\nThank you,\n{{senderName}}",
  },
];
