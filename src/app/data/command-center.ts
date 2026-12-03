// Mock data for the Command center (/command-center), from the DSR 2026 Figma frame
// "Privacy Rights" (node 485:12624).

export type RequestType = 'Access' | 'Erasure' | 'Portability' | 'Rectification';
export type RequestStatus = 'New' | 'In Progress' | 'Urgent';

export interface Stat {
  value: string;
  label: string;
  detail: string;
}

export interface QueueRequest {
  id: string;
  requester: string;
  initial: string;
  type: RequestType;
  jurisdiction: string;
  received: string;
  /** Days left before the SLA deadline. */
  daysLeft: number;
  /** Share of the SLA window already used, 0–100. */
  slaUsed: number;
  status: RequestStatus;
}

export interface Share {
  label: string;
  count: number;
  /** 0–100, for the bar. */
  pct: number;
}

export const SLA_WARNING = {
  count: 12,
  title: '12 requests approaching their 30-day SLA deadline',
  description: 'The earliest is due in 3 days.',
};

export const STATS: readonly Stat[] = [
  { value: '47', label: 'Open Requests', detail: '↑8 received this week' },
  { value: '12', label: 'Approaching SLA', detail: 'due within 5 days' },
  { value: '22d', label: 'Avg Response Time', detail: 'vs 30-day target (GDPR)' },
  { value: '38', label: 'Completed This Month', detail: '94% on-time rate' },
];

export const OPEN_TOTAL = 47;

export const QUEUE_FILTERS: readonly { value: RequestType | 'all'; label: string; count: number }[] = [
  { value: 'all', label: 'All', count: 47 },
  { value: 'Access', label: 'Access', count: 21 },
  { value: 'Erasure', label: 'Erasure', count: 13 },
  { value: 'Portability', label: 'Portability', count: 7 },
  { value: 'Rectification', label: 'Rectify', count: 6 },
];

export const QUEUE: readonly QueueRequest[] = [
  { id: 'r1', requester: 'jane.doe@gmail.com', initial: 'J', type: 'Access', jurisdiction: 'GDPR', received: 'May 8', daysLeft: 24, slaUsed: 20, status: 'In Progress' },
  { id: 'r2', requester: 'm.johnson@outlook.com', initial: 'M', type: 'Erasure', jurisdiction: 'CCPA', received: 'May 10', daysLeft: 3, slaUsed: 93, status: 'Urgent' },
  { id: 'r3', requester: 'priya.s@work.io', initial: 'P', type: 'Portability', jurisdiction: 'GDPR', received: 'May 11', daysLeft: 18, slaUsed: 40, status: 'In Progress' },
  { id: 'r4', requester: 'anon-ref-4471', initial: 'A', type: 'Rectification', jurisdiction: 'PIPEDA', received: 'May 12', daysLeft: 26, slaUsed: 13, status: 'New' },
  { id: 'r5', requester: 'lee.w@company.com', initial: 'L', type: 'Access', jurisdiction: 'GDPR', received: 'May 13', daysLeft: 1, slaUsed: 97, status: 'Urgent' },
];

export const REQUEST_TYPES: readonly (Share & { type: RequestType })[] = [
  { type: 'Access', label: 'Access (SAR)', count: 21, pct: 45 },
  { type: 'Erasure', label: 'Erasure', count: 13, pct: 28 },
  { type: 'Portability', label: 'Portability', count: 7, pct: 15 },
  { type: 'Rectification', label: 'Rectification', count: 6, pct: 13 },
];

export const SLA_PERFORMANCE = {
  completed: 38,
  onTime: 36,
  overdue: 2,
  onTimePct: 94,
  avgByType: [
    { label: 'Access', value: '22d' },
    { label: 'Erasure', value: '18d' },
    { label: 'Portability', value: '26d' },
  ],
};

export const JURISDICTIONS: readonly Share[] = [
  { label: 'GDPR (EU)', count: 29, pct: 62 },
  { label: 'CCPA (California)', count: 11, pct: 24 },
  { label: 'PIPEDA (Canada)', count: 4, pct: 8 },
  { label: 'Other', count: 3, pct: 6 },
];

export const QUICK_ACTIONS: readonly string[] = [
  'Start Fulfilment',
  'Send ID Verification',
  'Request Extension',
  'Generate Response',
];
