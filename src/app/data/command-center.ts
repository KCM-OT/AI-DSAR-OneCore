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
  /** Display date, e.g. "May 8". */
  received: string;
  /** ISO date, for sorting. */
  receivedOn: string;
  /** Days left before the SLA deadline. */
  daysLeft: number;
  /** Share of the SLA window already used, 0–100. */
  slaUsed: number;
  status: RequestStatus;
  assignee: string;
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


/**
 * The queue's saved views (the view menu, top left of its toolbar). Request types are views, not
 * filters; the filter row is kept for narrowing a view further. `group` splits the menu.
 */
export type QueueView = 'all' | RequestType | 'mine' | 'due' | 'urgent';
export const QUEUE_VIEWS: readonly { id: QueueView; label: string; group: 'type' | 'work' }[] = [
  { id: 'all', label: 'All requests', group: 'type' },
  { id: 'Access', label: 'Access requests', group: 'type' },
  { id: 'Erasure', label: 'Erasure requests', group: 'type' },
  { id: 'Portability', label: 'Portability requests', group: 'type' },
  { id: 'Rectification', label: 'Rectification requests', group: 'type' },
  { id: 'mine', label: 'Assigned to me', group: 'work' },
  { id: 'due', label: 'Due within 5 days', group: 'work' },
  { id: 'urgent', label: 'Urgent', group: 'work' },
];
/** The signed-in user, for "Assigned to me". */
export const CURRENT_USER = 'Amara Reyes';

/**
 * "Received" as MM/DD/YYYY hh:mm AM. The mock rows carry only a date, so the time is derived from
 * the request number: stable, and different from row to row.
 */
export function formatReceived(r: Pick<QueueRequest, 'id' | 'receivedOn'>): string {
  const [y, m, d] = r.receivedOn.split('-');
  const n = Number(r.id.split('-')[1]);
  const h24 = 8 + ((n * 7) % 10);
  const min = String((n * 13) % 60).padStart(2, '0');
  const h12 = String(((h24 + 11) % 12) + 1).padStart(2, '0');
  return `${m}/${d}/${y} ${h12}:${min} ${h24 < 12 ? 'AM' : 'PM'}`;
}

// All 47 open requests, oldest first. The counts match the rest of the page: 21 access, 13
// erasure, 7 portability, 6 rectification; 29 GDPR, 11 CCPA, 4 PIPEDA, 3 other (LGPD, VCDPA);
// 12 due within 5 days. The five rows from the Figma keep their values. "Today" is May 14; SLA
// windows are 30 days (GDPR, PIPEDA), 45 (CCPA, VCDPA) and 15 (LGPD).
export const QUEUE: readonly QueueRequest[] = [
  { id: 'DSR-4170', requester: 'emma.lopez@icloud.com', initial: 'E', type: 'Erasure', jurisdiction: 'CCPA', received: 'Apr 2', receivedOn: '2026-04-02', daysLeft: 3, slaUsed: 93, status: 'Urgent', assignee: 'Amara Reyes' },
  { id: 'DSR-4171', requester: 'ava.patel@work.io', initial: 'A', type: 'Rectification', jurisdiction: 'VCDPA', received: 'Apr 3', receivedOn: '2026-04-03', daysLeft: 4, slaUsed: 91, status: 'Urgent', assignee: 'Daniel Kim' },
  { id: 'DSR-4172', requester: 'sofia.rossi@yahoo.com', initial: 'S', type: 'Access', jurisdiction: 'CCPA', received: 'Apr 4', receivedOn: '2026-04-04', daysLeft: 5, slaUsed: 89, status: 'Urgent', assignee: 'Priya Nair' },
  { id: 'DSR-4173', requester: 'omar.h@gmail.com', initial: 'O', type: 'Portability', jurisdiction: 'CCPA', received: 'Apr 6', receivedOn: '2026-04-06', daysLeft: 7, slaUsed: 84, status: 'In Progress', assignee: 'Tomás Ruiz' },
  { id: 'DSR-4174', requester: 'rosa.l@outlook.com', initial: 'R', type: 'Erasure', jurisdiction: 'CCPA', received: 'Apr 9', receivedOn: '2026-04-09', daysLeft: 10, slaUsed: 78, status: 'In Progress', assignee: 'Hannah Cole' },
  { id: 'DSR-4175', requester: 'ines.c@gmail.com', initial: 'I', type: 'Access', jurisdiction: 'CCPA', received: 'Apr 10', receivedOn: '2026-04-10', daysLeft: 11, slaUsed: 76, status: 'In Progress', assignee: 'Amara Reyes' },
  { id: 'DSR-4176', requester: 'aisha.b@icloud.com', initial: 'A', type: 'Rectification', jurisdiction: 'CCPA', received: 'Apr 13', receivedOn: '2026-04-13', daysLeft: 14, slaUsed: 69, status: 'In Progress', assignee: 'Daniel Kim' },
  { id: 'DSR-4177', requester: 'olivia.martin@work.io', initial: 'O', type: 'Access', jurisdiction: 'LGPD', received: 'May 1', receivedOn: '2026-05-01', daysLeft: 2, slaUsed: 87, status: 'Urgent', assignee: 'Priya Nair' },
  { id: 'DSR-4178', requester: 'noah.k@icloud.com', initial: 'N', type: 'Access', jurisdiction: 'GDPR', received: 'Apr 16', receivedOn: '2026-04-16', daysLeft: 2, slaUsed: 93, status: 'Urgent', assignee: 'Tomás Ruiz' },
  { id: 'DSR-4179', requester: 'maya.c@outlook.com', initial: 'M', type: 'Access', jurisdiction: 'CCPA', received: 'Apr 17', receivedOn: '2026-04-17', daysLeft: 18, slaUsed: 60, status: 'In Progress', assignee: 'Hannah Cole' },
  { id: 'DSR-4180', requester: 'liam.chen@work.io', initial: 'L', type: 'Rectification', jurisdiction: 'GDPR', received: 'Apr 18', receivedOn: '2026-04-18', daysLeft: 4, slaUsed: 87, status: 'Urgent', assignee: 'Amara Reyes' },
  { id: 'DSR-4181', requester: 'lucas.m@yahoo.com', initial: 'L', type: 'Access', jurisdiction: 'PIPEDA', received: 'Apr 18', receivedOn: '2026-04-18', daysLeft: 4, slaUsed: 87, status: 'Urgent', assignee: 'Daniel Kim' },
  { id: 'DSR-4182', requester: 'carlos.r@outlook.com', initial: 'C', type: 'Erasure', jurisdiction: 'CCPA', received: 'Apr 18', receivedOn: '2026-04-18', daysLeft: 19, slaUsed: 58, status: 'In Progress', assignee: 'Priya Nair' },
  { id: 'DSR-4183', requester: 'ethan.b@mail.de', initial: 'E', type: 'Access', jurisdiction: 'GDPR', received: 'Apr 19', receivedOn: '2026-04-19', daysLeft: 5, slaUsed: 83, status: 'Urgent', assignee: 'Tomás Ruiz' },
  { id: 'DSR-4184', requester: 'mia.fischer@yahoo.com', initial: 'M', type: 'Access', jurisdiction: 'GDPR', received: 'Apr 19', receivedOn: '2026-04-19', daysLeft: 5, slaUsed: 83, status: 'Urgent', assignee: 'Hannah Cole' },
  { id: 'DSR-4185', requester: 'mateo.g@icloud.com', initial: 'M', type: 'Portability', jurisdiction: 'LGPD', received: 'May 4', receivedOn: '2026-05-04', daysLeft: 5, slaUsed: 67, status: 'Urgent', assignee: 'Amara Reyes' },
  { id: 'DSR-4186', requester: 'yuki.t@work.io', initial: 'Y', type: 'Portability', jurisdiction: 'CCPA', received: 'Apr 19', receivedOn: '2026-04-19', daysLeft: 20, slaUsed: 56, status: 'In Progress', assignee: 'Daniel Kim' },
  { id: 'DSR-4187', requester: 'ravi.k@yahoo.com', initial: 'R', type: 'Erasure', jurisdiction: 'GDPR', received: 'Apr 20', receivedOn: '2026-04-20', daysLeft: 6, slaUsed: 80, status: 'In Progress', assignee: 'Priya Nair' },
  { id: 'DSR-4188', requester: 'zoe.walsh@gmail.com', initial: 'Z', type: 'Access', jurisdiction: 'GDPR', received: 'Apr 22', receivedOn: '2026-04-22', daysLeft: 8, slaUsed: 73, status: 'In Progress', assignee: 'Tomás Ruiz' },
  { id: 'DSR-4189', requester: 'anon-ref-4502', initial: 'A', type: 'Access', jurisdiction: 'GDPR', received: 'Apr 22', receivedOn: '2026-04-22', daysLeft: 8, slaUsed: 73, status: 'In Progress', assignee: 'Hannah Cole' },
  { id: 'DSR-4190', requester: 'anon-ref-4519', initial: 'A', type: 'Erasure', jurisdiction: 'GDPR', received: 'Apr 25', receivedOn: '2026-04-25', daysLeft: 11, slaUsed: 63, status: 'In Progress', assignee: 'Amara Reyes' },
  { id: 'DSR-4191', requester: 'jack.t@gmail.com', initial: 'J', type: 'Erasure', jurisdiction: 'GDPR', received: 'Apr 26', receivedOn: '2026-04-26', daysLeft: 12, slaUsed: 60, status: 'In Progress', assignee: 'Daniel Kim' },
  { id: 'DSR-4192', requester: 'daniel.r@yahoo.com', initial: 'D', type: 'Access', jurisdiction: 'CCPA', received: 'Apr 27', receivedOn: '2026-04-27', daysLeft: 28, slaUsed: 38, status: 'In Progress', assignee: 'Priya Nair' },
  { id: 'DSR-4193', requester: 'lena.m@work.io', initial: 'L', type: 'Erasure', jurisdiction: 'GDPR', received: 'Apr 29', receivedOn: '2026-04-29', daysLeft: 15, slaUsed: 50, status: 'In Progress', assignee: 'Tomás Ruiz' },
  { id: 'DSR-4194', requester: 'nora.j@proton.me', initial: 'N', type: 'Access', jurisdiction: 'GDPR', received: 'May 1', receivedOn: '2026-05-01', daysLeft: 17, slaUsed: 43, status: 'In Progress', assignee: 'Hannah Cole' },
  { id: 'DSR-4195', requester: 'lucia.d@proton.me', initial: 'L', type: 'Access', jurisdiction: 'PIPEDA', received: 'May 1', receivedOn: '2026-05-01', daysLeft: 17, slaUsed: 43, status: 'In Progress', assignee: 'Amara Reyes' },
  { id: 'DSR-4196', requester: 'tom.h@proton.me', initial: 'T', type: 'Portability', jurisdiction: 'GDPR', received: 'May 2', receivedOn: '2026-05-02', daysLeft: 18, slaUsed: 40, status: 'In Progress', assignee: 'Daniel Kim' },
  { id: 'DSR-4197', requester: 'kai.m@mail.de', initial: 'K', type: 'Access', jurisdiction: 'GDPR', received: 'May 2', receivedOn: '2026-05-02', daysLeft: 18, slaUsed: 40, status: 'In Progress', assignee: 'Priya Nair' },
  { id: 'DSR-4198', requester: 'arjun.n@work.io', initial: 'A', type: 'Erasure', jurisdiction: 'GDPR', received: 'May 4', receivedOn: '2026-05-04', daysLeft: 20, slaUsed: 33, status: 'In Progress', assignee: 'Tomás Ruiz' },
  { id: 'DSR-4199', requester: 'leo.schmidt@yahoo.com', initial: 'L', type: 'Access', jurisdiction: 'GDPR', received: 'May 5', receivedOn: '2026-05-05', daysLeft: 21, slaUsed: 30, status: 'In Progress', assignee: 'Hannah Cole' },
  { id: 'DSR-4200', requester: 'elena.v@gmail.com', initial: 'E', type: 'Access', jurisdiction: 'GDPR', received: 'May 5', receivedOn: '2026-05-05', daysLeft: 21, slaUsed: 30, status: 'In Progress', assignee: 'Amara Reyes' },
  { id: 'DSR-4201', requester: 'david.f@proton.me', initial: 'D', type: 'Access', jurisdiction: 'GDPR', received: 'May 5', receivedOn: '2026-05-05', daysLeft: 21, slaUsed: 30, status: 'In Progress', assignee: 'Daniel Kim' },
  { id: 'DSR-4202', requester: 'freya.n@work.io', initial: 'F', type: 'Access', jurisdiction: 'GDPR', received: 'May 7', receivedOn: '2026-05-07', daysLeft: 23, slaUsed: 23, status: 'In Progress', assignee: 'Priya Nair' },
  { id: 'DSR-4203', requester: 'jane.doe@gmail.com', initial: 'J', type: 'Access', jurisdiction: 'GDPR', received: 'May 8', receivedOn: '2026-05-08', daysLeft: 24, slaUsed: 20, status: 'In Progress', assignee: 'Tomás Ruiz' },
  { id: 'DSR-4204', requester: 'chloe.dubois@proton.me', initial: 'C', type: 'Rectification', jurisdiction: 'GDPR', received: 'May 8', receivedOn: '2026-05-08', daysLeft: 24, slaUsed: 20, status: 'New', assignee: 'Hannah Cole' },
  { id: 'DSR-4205', requester: 'samuel.a@outlook.com', initial: 'S', type: 'Erasure', jurisdiction: 'GDPR', received: 'May 9', receivedOn: '2026-05-09', daysLeft: 25, slaUsed: 17, status: 'New', assignee: 'Amara Reyes' },
  { id: 'DSR-4206', requester: 'm.johnson@outlook.com', initial: 'M', type: 'Erasure', jurisdiction: 'CCPA', received: 'May 10', receivedOn: '2026-05-10', daysLeft: 3, slaUsed: 93, status: 'Urgent', assignee: 'Daniel Kim' },
  { id: 'DSR-4207', requester: 'felix.w@yahoo.com', initial: 'F', type: 'Erasure', jurisdiction: 'GDPR', received: 'May 10', receivedOn: '2026-05-10', daysLeft: 26, slaUsed: 13, status: 'New', assignee: 'Priya Nair' },
  { id: 'DSR-4208', requester: 'priya.s@work.io', initial: 'P', type: 'Portability', jurisdiction: 'GDPR', received: 'May 11', receivedOn: '2026-05-11', daysLeft: 18, slaUsed: 40, status: 'In Progress', assignee: 'Tomás Ruiz' },
  { id: 'DSR-4209', requester: 'isla.k@mail.de', initial: 'I', type: 'Erasure', jurisdiction: 'PIPEDA', received: 'May 11', receivedOn: '2026-05-11', daysLeft: 27, slaUsed: 10, status: 'New', assignee: 'Hannah Cole' },
  { id: 'DSR-4210', requester: 'grace.o@icloud.com', initial: 'G', type: 'Rectification', jurisdiction: 'GDPR', received: 'May 11', receivedOn: '2026-05-11', daysLeft: 27, slaUsed: 10, status: 'New', assignee: 'Amara Reyes' },
  { id: 'DSR-4211', requester: 'amelia.s@proton.me', initial: 'A', type: 'Erasure', jurisdiction: 'GDPR', received: 'May 11', receivedOn: '2026-05-11', daysLeft: 27, slaUsed: 10, status: 'New', assignee: 'Daniel Kim' },
  { id: 'DSR-4212', requester: 'anon-ref-4471', initial: 'A', type: 'Rectification', jurisdiction: 'PIPEDA', received: 'May 12', receivedOn: '2026-05-12', daysLeft: 26, slaUsed: 13, status: 'New', assignee: 'Priya Nair' },
  { id: 'DSR-4213', requester: 'hannah.lee@mail.de', initial: 'H', type: 'Access', jurisdiction: 'GDPR', received: 'May 12', receivedOn: '2026-05-12', daysLeft: 28, slaUsed: 7, status: 'New', assignee: 'Tomás Ruiz' },
  { id: 'DSR-4214', requester: 'ben.o@yahoo.com', initial: 'B', type: 'Portability', jurisdiction: 'GDPR', received: 'May 12', receivedOn: '2026-05-12', daysLeft: 28, slaUsed: 7, status: 'New', assignee: 'Hannah Cole' },
  { id: 'DSR-4215', requester: 'lee.w@company.com', initial: 'L', type: 'Access', jurisdiction: 'GDPR', received: 'May 13', receivedOn: '2026-05-13', daysLeft: 1, slaUsed: 97, status: 'Urgent', assignee: 'Amara Reyes' },
  { id: 'DSR-4216', requester: 'owen.p@outlook.com', initial: 'O', type: 'Portability', jurisdiction: 'GDPR', received: 'May 13', receivedOn: '2026-05-13', daysLeft: 29, slaUsed: 3, status: 'New', assignee: 'Daniel Kim' },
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

// ---- Platform pulse: the simulated live view of requests moving through the platform.

export interface PulseChannel {
  id: string;
  label: string;
  /** Relative share of new requests that arrive through this channel. */
  weight: number;
}

export type PulseHealth = 'success' | 'warning';

export interface PulseStage {
  id: string;
  label: string;
  health: PulseHealth;
  /** Requests handled at this stage today, before the animation adds to it. */
  today: number;
}

/** Where data subjects send requests from: web forms, the Privacy Agent and other intake. */
export const PULSE_CHANNELS: readonly PulseChannel[] = [
  { id: 'webform', label: 'Web forms', weight: 4 },
  { id: 'agent', label: 'Privacy Agent', weight: 3 },
  { id: 'email', label: 'Email', weight: 2 },
  { id: 'api', label: 'Intake API', weight: 1 },
];

/** The stages every request passes through. Identity checks are running slow. */
export const PULSE_STAGES: readonly PulseStage[] = [
  { id: 'intake', label: 'Intake', health: 'success', today: 14 },
  { id: 'verify', label: 'Verify identity', health: 'warning', today: 12 },
  { id: 'collect', label: 'Collect data', health: 'success', today: 11 },
  { id: 'respond', label: 'Review & respond', health: 'success', today: 10 },
  { id: 'delivered', label: 'Delivered', health: 'success', today: 9 },
];

/** Where responses go back to the data subject. */
export const PULSE_OUTPUTS: readonly PulseChannel[] = [
  { id: 'portal', label: 'Secure portal', weight: 3 },
  { id: 'email', label: 'Email', weight: 1 },
];

// ---- Why Verify identity is slower than usual (the Platform pulse details drawer).

export interface VerifyMetric {
  label: string;
  value: string;
  /** The usual value, for comparison. */
  usual: string;
}

export interface VerifyCause {
  id: string;
  title: string;
  detail: string;
  /** Requests waiting at Verify identity for this reason. */
  count: number;
}

export interface VerifyWaiting {
  id: string;
  type: RequestType;
  requester: string;
  /** How long it has waited at Verify identity. */
  waiting: string;
  cause: VerifyCause['id'];
}

export interface VerifyAction {
  id: 'remind' | 'fallback' | 'provider';
  label: string;
  detail: string;
  /** Shown once the action has run. */
  done: string;
  /** The event the pulse logs when the action runs. */
  logged: string;
}

export const VERIFY_SLOWDOWN = {
  summary:
    'Requests are taking 2.6 days to verify today, against a usual 0.9 days. Most are waiting on data subjects, not on your team.',
  since: 'Started Dec 7, 2026',
  metrics: [
    { label: 'Median time to verify', value: '2.6 days', usual: '0.9 days' },
    { label: 'Waiting now', value: '9', usual: '3' },
    { label: 'Passed on first try', value: '71%', usual: '88%' },
  ] as readonly VerifyMetric[],
  causes: [
    {
      id: 'unanswered',
      title: 'Verification emails not answered',
      detail:
        'Data subjects haven’t opened the verification link. Three of the five went to Outlook addresses, where delivery has been delayed since Dec 7.',
      count: 5,
    },
    {
      id: 'document',
      title: 'ID documents rejected',
      detail: 'Uploads were blurred or expired, so the data subject was asked to send a new photo.',
      count: 3,
    },
    {
      id: 'provider',
      title: 'Document check service running slow',
      detail: 'The ID document service is answering in about 40 seconds, against a usual 4, and one check timed out.',
      count: 1,
    },
  ] as readonly VerifyCause[],
  waiting: [
    { id: 'DSR-4174', type: 'Erasure', requester: 'rosa.l@outlook.com', waiting: '3 days', cause: 'unanswered' },
    { id: 'DSR-4179', type: 'Access', requester: 'maya.c@outlook.com', waiting: '3 days', cause: 'unanswered' },
    { id: 'DSR-4182', type: 'Erasure', requester: 'carlos.r@outlook.com', waiting: '2 days', cause: 'unanswered' },
    { id: 'DSR-4175', type: 'Access', requester: 'ines.c@gmail.com', waiting: '2 days', cause: 'unanswered' },
    { id: 'DSR-4172', type: 'Access', requester: 'sofia.rossi@yahoo.com', waiting: '1 day', cause: 'unanswered' },
    { id: 'DSR-4183', type: 'Access', requester: 'ethan.b@mail.de', waiting: '2 days', cause: 'document' },
    { id: 'DSR-4176', type: 'Rectification', requester: 'aisha.b@icloud.com', waiting: '1 day', cause: 'document' },
    { id: 'DSR-4173', type: 'Portability', requester: 'omar.h@gmail.com', waiting: '1 day', cause: 'document' },
    { id: 'DSR-4181', type: 'Access', requester: 'lucas.m@yahoo.com', waiting: '6 hours', cause: 'provider' },
  ] as readonly VerifyWaiting[],
  actions: [
    {
      id: 'remind',
      label: 'Send reminders',
      detail: 'Email the five data subjects again, from the portal’s sending address rather than the shared inbox.',
      done: 'Reminders sent to 5 data subjects',
      logged: 'Verify identity: reminders sent to 5 data subjects',
    },
    {
      id: 'fallback',
      label: 'Offer a one-time code',
      detail: 'Let the three people whose documents were rejected verify with a code sent to their email instead.',
      done: 'One-time codes offered to 3 data subjects',
      logged: 'Verify identity: one-time codes offered to 3 data subjects',
    },
    {
      id: 'provider',
      label: 'Retry the timed-out check',
      detail: 'Run DSR-4181’s document check again now that the service has recovered.',
      done: 'Check retried for DSR-4181',
      logged: 'Verify identity: document check retried for DSR-4181',
    },
  ] as readonly VerifyAction[],
};

// ---- What each healthy Platform pulse stage is doing (its details drawer). Verify identity has
// its own drawer, VERIFY_SLOWDOWN above.

export interface StageRequest {
  id: string;
  type: RequestType;
  requester: string;
  /** What's happening to it at this stage. */
  note: string;
}

export interface StageDetails {
  /** Matches a PULSE_STAGES id. */
  id: string;
  title: string;
  summary: string;
  metrics: readonly VerifyMetric[];
  breakdown: { title: string; rows: readonly { label: string; count: number; note?: string }[] };
  requests: { title: string; rows: readonly StageRequest[] };
}

export const STAGE_DETAILS: readonly StageDetails[] = [
  {
    id: 'intake',
    title: 'Intake',
    summary:
      'All four channels are flowing normally. New requests are logged, checked for duplicates and acknowledged within a minute.',
    metrics: [
      { label: 'Acknowledged within 1 min', value: '98%', usual: '97%' },
      { label: 'Duplicates caught', value: '2', usual: '1–2 a day' },
      { label: 'Sorted by the Privacy Agent', value: '100%', usual: '100%' },
    ],
    breakdown: {
      title: 'Arrivals by channel today',
      rows: [
        { label: 'Web forms', count: 6 },
        { label: 'Privacy Agent', count: 4 },
        { label: 'Email', count: 3 },
        { label: 'Intake API', count: 1 },
      ],
    },
    requests: {
      title: 'Just arrived',
      rows: [
        { id: 'DSR-4199', type: 'Access', requester: 'leo.schmidt@yahoo.com', note: 'Web form · acknowledged' },
        { id: 'DSR-4198', type: 'Erasure', requester: 'arjun.n@work.io', note: 'Privacy Agent · acknowledged' },
        { id: 'DSR-4197', type: 'Access', requester: 'kai.m@mail.de', note: 'Email · acknowledged' },
      ],
    },
  },
  {
    id: 'collect',
    title: 'Collect data',
    summary:
      'Data is being gathered from all four connected systems, and every one is answering normally. Collection is a little faster than usual.',
    metrics: [
      { label: 'Median time to collect', value: '4.1 hours', usual: '4.5 hours' },
      { label: 'Systems answering', value: '4 of 4', usual: '4 of 4' },
      { label: 'Collecting now', value: '5', usual: '4–6' },
    ],
    breakdown: {
      title: 'Records found today, by system',
      rows: [
        { label: 'Salesforce', count: 38, note: 'Customer records' },
        { label: 'Zendesk', count: 24, note: 'Tickets and transcripts' },
        { label: 'Marketo', count: 17, note: 'Marketing profiles' },
        { label: 'Internal warehouse', count: 11, note: 'Transactions and rewards' },
      ],
    },
    requests: {
      title: 'Collecting now',
      rows: [
        { id: 'DSR-4184', type: 'Access', requester: 'mia.fischer@yahoo.com', note: '3 of 4 systems done' },
        { id: 'DSR-4185', type: 'Portability', requester: 'mateo.g@icloud.com', note: '2 of 4 systems done' },
        { id: 'DSR-4187', type: 'Erasure', requester: 'ravi.k@yahoo.com', note: 'Deleting in Marketo' },
        { id: 'DSR-4188', type: 'Access', requester: 'zoe.walsh@gmail.com', note: '1 of 4 systems done' },
        { id: 'DSR-4190', type: 'Erasure', requester: 'anon-ref-4519', note: 'Deleting in Salesforce' },
      ],
    },
  },
  {
    id: 'respond',
    title: 'Review & respond',
    summary:
      'Responses are being reviewed on time. The Privacy Agent drafts each one and redacts third-party data, then a reviewer approves it.',
    metrics: [
      { label: 'Median time in review', value: '6 hours', usual: '7 hours' },
      { label: 'Approved first time', value: '92%', usual: '90%' },
      { label: 'Awaiting review', value: '4', usual: '3–5' },
    ],
    breakdown: {
      title: 'Awaiting review, by reviewer',
      rows: [
        { label: 'Amara Reyes', count: 2 },
        { label: 'Daniel Kim', count: 1 },
        { label: 'Priya Nair', count: 1 },
      ],
    },
    requests: {
      title: 'Awaiting review',
      rows: [
        { id: 'DSR-4191', type: 'Erasure', requester: 'jack.t@gmail.com', note: 'Amara Reyes · draft ready' },
        { id: 'DSR-4192', type: 'Access', requester: 'daniel.r@yahoo.com', note: 'Amara Reyes · 2 redactions to check' },
        { id: 'DSR-4193', type: 'Erasure', requester: 'lena.m@work.io', note: 'Daniel Kim · draft ready' },
        { id: 'DSR-4194', type: 'Access', requester: 'nora.j@proton.me', note: 'Priya Nair · draft ready' },
      ],
    },
  },
  {
    id: 'delivered',
    title: 'Delivered',
    summary:
      'Responses are reaching data subjects. Nothing has bounced today, and most secure portal links are opened within a day.',
    metrics: [
      { label: 'Opened within 24 hours', value: '84%', usual: '80%' },
      { label: 'Bounced', value: '0', usual: '0–1 a day' },
      { label: 'Closed within SLA', value: '94%', usual: '93%' },
    ],
    breakdown: {
      title: 'Delivered today, by method',
      rows: [
        { label: 'Secure portal', count: 7 },
        { label: 'Email', count: 2 },
      ],
    },
    requests: {
      title: 'Delivered most recently',
      rows: [
        { id: 'DSR-4195', type: 'Access', requester: 'lucia.d@proton.me', note: 'Secure portal · opened' },
        { id: 'DSR-4196', type: 'Portability', requester: 'tom.h@proton.me', note: 'Secure portal · not opened yet' },
        { id: 'DSR-4186', type: 'Portability', requester: 'yuki.t@work.io', note: 'Email · sent' },
      ],
    },
  },
];
