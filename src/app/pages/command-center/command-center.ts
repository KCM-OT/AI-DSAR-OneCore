import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OcAlert } from '@onetrust/onecore/alert';
import { OcAvatar } from '@onetrust/onecore/avatar';
import { OcBadge, type OcBadgeColor } from '@onetrust/onecore/badge';
import { OcButton } from '@onetrust/onecore/button';
import {
  OcCard,
  OcCardContent,
  OcCardDescription,
  OcCardFooter,
  OcCardHeader,
  OcCardTitle,
} from '@onetrust/onecore/card';
import {
  type ColumnDef,
  injectTable,
  OcDataGrid,
  OcDataGridCellDef,
  tableFeatures,
} from '@onetrust/onecore/data-grid';
import {
  OcDialog,
  OcDialogDescription,
  OcDialogHeader,
  OcDialogTitle,
  OcDialogTrigger,
} from '@onetrust/onecore/dialog';
import { OcIcon } from '@onetrust/onecore/icon';
import { OcProgress } from '@onetrust/onecore/progress';
import { OcSeparator } from '@onetrust/onecore/separator';
import {
  OcToggleButtonGroup,
  OcToggleButtonGroupItem,
} from '@onetrust/onecore/toggle-button-group';
import {
  JURISDICTIONS,
  OPEN_TOTAL,
  QUEUE,
  QUEUE_FILTERS,
  QUICK_ACTIONS,
  type QueueRequest,
  type RequestStatus,
  type RequestType,
  REQUEST_TYPES,
  SLA_PERFORMANCE,
  SLA_WARNING,
  STATS,
} from '../../data/command-center';
import { PageHeader } from '../../shell/page-header';
import { DonutChart, type DonutSlice } from './donut-chart';
import { KpiChat } from './kpi-chat';

// One hue per request type, shared by the badges and the Request Types donut. This order (blue,
// pink, yellow, purple) passes the dataviz colour-blind validator on a light surface; the Figma's
// own hues did not. Keep it.
const TYPE_COLOR: Record<RequestType, OcBadgeColor> = {
  Access: 'blue',
  Erasure: 'pink',
  Portability: 'amber',
  Rectification: 'purple',
};
const TYPE_FILL: Record<RequestType, string> = {
  Access: 'var(--oc-supportive-blue)',
  Erasure: 'var(--oc-supportive-pink)',
  Portability: 'var(--oc-supportive-yellow)',
  Rectification: 'var(--oc-supportive-purple)',
};

const features = tableFeatures({});

const COLUMNS: ColumnDef<typeof features, QueueRequest, any>[] = [
  { id: 'requester', accessorKey: 'requester', header: 'Requester' },
  { id: 'type', accessorKey: 'type', header: 'Type' },
  { id: 'jurisdiction', accessorKey: 'jurisdiction', header: 'Jurisdiction' },
  { id: 'received', accessorKey: 'received', header: 'Received' },
  { id: 'sla', accessorKey: 'daysLeft', header: 'SLA' },
  { id: 'status', accessorKey: 'status', header: 'Status' },
];

// Command center (/command-center), from the DSR 2026 Figma frame "Privacy Rights"
// (node 485:12624): SLA warning, four stats, the request queue beside request types, then SLA
// performance beside jurisdictions and quick actions.
@Component({
  selector: 'app-command-center',
  imports: [
    RouterLink,
    PageHeader,
    DonutChart,
    KpiChat,
    OcAlert,
    OcAvatar,
    OcBadge,
    OcButton,
    OcCard,
    OcCardHeader,
    OcCardTitle,
    OcCardDescription,
    OcCardContent,
    OcCardFooter,
    OcDataGrid,
    OcDataGridCellDef,
    OcDialog,
    OcDialogTrigger,
    OcDialogHeader,
    OcDialogTitle,
    OcDialogDescription,
    OcIcon,
    OcProgress,
    OcSeparator,
    OcToggleButtonGroup,
    OcToggleButtonGroupItem,
  ],
  templateUrl: './command-center.html',
  styleUrl: './command-center.scss',
})
export class CommandCenter {
  protected readonly warning = SLA_WARNING;
  protected readonly showWarning = signal(true);
  protected readonly stats = STATS;

  /** A click anywhere on a KPI card opens its chat, as its button does (mouse only; keyboard uses the button). */
  protected openFromCard(event: MouseEvent): void {
    const card = event.currentTarget as HTMLElement;
    const button = card.querySelector<HTMLButtonElement>('.kpi-ask');
    if (button && !button.contains(event.target as Node)) button.click();
  }

  // ---- Request queue
  protected readonly filters = QUEUE_FILTERS;
  protected readonly filter = signal<RequestType | 'all'>('all');
  protected readonly rows = computed(() => {
    const f = this.filter();
    return f === 'all' ? [...QUEUE] : QUEUE.filter((r) => r.type === f);
  });
  protected readonly queue = injectTable(() => ({
    features,
    columns: COLUMNS,
    data: this.rows(),
    getRowId: (row: QueueRequest) => row.id,
  }));
  protected readonly openTotal = OPEN_TOTAL;
  protected readonly typeColor = TYPE_COLOR;

  protected statusColor(r: QueueRequest): OcBadgeColor {
    const byStatus: Record<RequestStatus, OcBadgeColor> = {
      New: 'purple',
      'In Progress': 'info',
      // The Figma shows the last day in red and earlier urgent requests in amber.
      Urgent: r.daysLeft <= 1 ? 'destructive' : 'warning',
    };
    return byStatus[r.status];
  }

  protected setFilter(value: readonly unknown[]): void {
    if (value[0]) this.filter.set(value[0] as RequestType | 'all');
  }

  // ---- Breakdowns
  protected readonly requestTypes = REQUEST_TYPES.map((t) => ({ ...t, color: TYPE_FILL[t.type] }));
  protected readonly typeSlices: readonly DonutSlice[] = this.requestTypes.map((t) => ({
    label: t.label,
    value: t.count,
    color: t.color,
  }));
  protected readonly sla = SLA_PERFORMANCE;
  protected readonly jurisdictions = JURISDICTIONS;
  protected readonly quickActions = QUICK_ACTIONS;
}
