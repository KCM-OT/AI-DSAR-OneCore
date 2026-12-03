// Mock data for the Command center (/command-center), from the DSR 2026 Figma frame
// "Privacy Rights" (node 485:12624).

export type RequestType = 'Access' | 'Erasure' | 'Portability' | 'Rectification';
export type RequestStatus = 'New' | 'In Progress' | 'Urgent';

export interface KpiAction {
  /** Suggestion chip text, also sent as the user's prompt. */
  label: string;
  /** The Privacy Agent's scripted reply. */
  reply: string;
}

export interface KpiChat {
  /** The Privacy Agent's opening message: the KPI task, then a question. */
  intro: string;
  actions: readonly KpiAction[];
}

export interface Stat {
  id: string;
  value: string;
  label: string;
  detail: string;
  chat: KpiChat;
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
  description: 'The earliest, lee.w@company.com (access, GDPR), is due in 1 day.',
};

// Each KPI card opens a Privacy Agent chat about that figure. The figures and names match the
// request queue below.
export const STATS: readonly Stat[] = [
  {
    id: 'open',
    value: '47',
    label: 'Open Requests',
    detail: '↑8 received this week',
    chat: {
      intro:
        'You have 47 open requests, 8 more than last week: 21 access, 13 erasure, 7 portability and 6 rectification. Most fall under GDPR (29), then CCPA (11) and PIPEDA (4). What would you like to do with the open queue?',
      actions: [
        {
          label: 'Triage the 8 new requests',
          reply:
            "I've sorted this week's 8 new requests. 5 are access requests under GDPR with verified identities, so they can go straight to fulfilment. 2 still need ID verification, including anon-ref-4471, a PIPEDA rectification. 1 looks like a duplicate of an open erasure request. Should I send the verification emails and route the 5 verified requests?",
        },
        {
          label: 'Find possible duplicates',
          reply:
            'I found 3 likely duplicates. The strongest match is a new erasure request from m.johnson@outlook.com, which matches an open CCPA erasure from the same address received on May 10. Merging them keeps one deadline and one response. Want me to merge the 3 pairs for your review?',
        },
        {
          label: 'Balance assignments across the team',
          reply:
            'Workload is uneven: 2 analysts hold 60% of open requests, including 7 of the 12 that are close to their deadline. Moving 6 access requests to the two analysts with the lightest load would bring everyone to between 8 and 11 requests. Should I propose those reassignments?',
        },
        {
          label: 'Summarise the queue by jurisdiction',
          reply:
            'GDPR: 29 requests (62%), 30-day deadline, 9 due within 10 days. CCPA: 11 requests (24%), 45-day deadline, mostly erasure. PIPEDA: 4 requests (8%), 30-day deadline. Other: 3 requests (6%) across LGPD and the Virginia CDPA. Would you like this as a shareable summary?',
        },
      ],
    },
  },
  {
    id: 'sla',
    value: '12',
    label: 'Approaching SLA',
    detail: 'due within 5 days',
    chat: {
      intro:
        '12 requests are due within the next 5 days. Two are critical: lee.w@company.com (access, GDPR) is due in 1 day, and m.johnson@outlook.com (erasure, CCPA) in 3 days. What would you like to do about these deadlines?',
      actions: [
        {
          label: 'Prioritise the 12 by risk',
          reply:
            "Here's the order I'd work them in. 1: lee.w@company.com, GDPR access, due in 1 day, data collection complete. 2: m.johnson@outlook.com, CCPA erasure, due in 3 days, 2 systems still to confirm deletion. 3 to 5: GDPR access requests due in 4 days, each waiting on one system export. The other 7 are on track. Should I flag the top 5 to their assignees?",
        },
        {
          label: 'Draft extension notices',
          reply:
            "GDPR allows a 2-month extension for complex requests if you tell the requester within the first month. 4 of the 12 qualify. I've drafted a notice for each that explains the reason and the new date. Nothing is sent yet. Do you want to review the drafts?",
        },
        {
          label: 'Escalate the 2 critical requests',
          reply:
            "I'll escalate lee.w@company.com and m.johnson@outlook.com to the privacy team lead, with each request's status, what's blocking it and the deadline. Should I send the escalation now?",
        },
        {
          label: 'Send reminders to assignees',
          reply:
            'The 12 requests sit with 5 assignees. I can send each of them one reminder that lists their requests, the deadlines and the next step for each. Should I send the reminders?',
        },
      ],
    },
  },
  {
    id: 'response',
    value: '22d',
    label: 'Avg Response Time',
    detail: 'vs 30-day target (GDPR)',
    chat: {
      intro:
        "Requests are taking 22 days on average, inside the 30-day GDPR target but 3 days slower than last month. Portability is the slowest at 26 days. What would you like to look into?",
      actions: [
        {
          label: 'Find what slows responses',
          reply:
            'Two steps account for most of the delay. Identity verification takes 6 days on average, because requesters reply slowly to the verification email. System exports take 9 days for portability requests, mostly waiting on the CRM and the data warehouse. Want me to suggest fixes for each?',
        },
        {
          label: 'Compare response time by type',
          reply:
            'Erasure: 18 days. Access: 22 days. Portability: 26 days, since it needs machine-readable exports from several systems. Rectification: 15 days. Portability has slowed the most, up 5 days on last month. Should I break portability down by system?',
        },
        {
          label: 'Suggest automations to cut time',
          reply:
            'Three changes would save the most time. Send an automatic verification reminder after 48 hours (about 3 days saved). Connect the CRM so exports start when a request is verified (about 4 days on access and portability). Pre-fill responses from templates (about 1 day). Together they could bring the average to about 15 days. Want me to draft the workflow changes?',
        },
        {
          label: 'Forecast next month',
          reply:
            "At this month's intake and staffing, I expect the average to rise to about 24 days, with 3 or 4 requests at risk of missing a deadline. Adding the CRM integration would keep it under 20. Should I add this forecast to the monthly report?",
        },
      ],
    },
  },
  {
    id: 'completed',
    value: '38',
    label: 'Completed This Month',
    detail: '94% on-time rate',
    chat: {
      intro:
        "You've completed 38 requests this month, 36 of them on time (94%). 2 were late. What would you like to do with this month's results?",
      actions: [
        {
          label: 'Review the 2 late requests',
          reply:
            "Both were CCPA erasure requests. One was 2 days late while a vendor confirmed deletion. The other was 4 days late after it sat unassigned for a week. Recording the reasons now helps if a regulator asks. Should I add these notes to each request's audit trail?",
        },
        {
          label: 'Draft a monthly report',
          reply:
            "I've drafted the report: 38 completed (94% on time), a 22-day average response time, the split by type and jurisdiction, and the 2 late requests with their causes. Want to review it before you share it?",
        },
        {
          label: 'Export an audit summary',
          reply:
            'I can export a summary of all 38 completed requests: received and completed dates, the regulation, how identity was verified, and what was sent to each requester. Which format do you want, PDF or CSV?',
        },
        {
          label: 'Compare with last month',
          reply:
            'Completed requests are up from 31 to 38 (+23%). The on-time rate is down from 97% to 94%. Average response time is 3 days slower. Erasure volume rose the most, up 40%. Should I add these trends to the monthly report?',
        },
      ],
    },
  },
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
