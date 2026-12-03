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
  OcCardHeader,
  OcCardTitle,
} from '@onetrust/onecore/card';
import {
  type ColumnDef,
  columnFacetingFeature,
  columnFilteringFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  injectTable,
  ocDataGridSelection,
  OcDataGrid,
  OcDataGridBulkBar,
  OcDataGridCellDef,
  OcDataGridColumnMenu,
  OcDataGridFooter,
  OcDataGridNoResultsDef,
  OcDataGridSearch,
  OcDataGridToolbar,
  ocFilterFnOneOf,
  ocSelectColumn,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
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
import { OcMenu, OcMenuItem, OcMenuTrigger } from '@onetrust/onecore/menu';
import { OcProgress } from '@onetrust/onecore/progress';
import { OcSeparator } from '@onetrust/onecore/separator';
import {
  OcToggleButtonGroup,
  OcToggleButtonGroupItem,
} from '@onetrust/onecore/toggle-button-group';
import {
  JURISDICTIONS,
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
import { PlatformPulse } from './platform-pulse';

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

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  globalFilteringFeature,
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  filterFns: { includesString: filterFn_includesString, oneOf: ocFilterFnOneOf },
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  columnVisibilityFeature,
  columnSizingFeature,
  rowSelectionFeature,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const select = { filterFn: 'oneOf', meta: { oc: { filter: 'select' } } } as const;

const COLUMNS: ColumnDef<typeof features, QueueRequest, any>[] = [
  ocSelectColumn<typeof features, QueueRequest>(),
  { id: 'id', accessorKey: 'id', header: 'ID', size: 104 },
  { id: 'requester', accessorKey: 'requester', header: 'Requester', minSize: 200, size: 230, meta: { oc: { rowHeader: true } } },
  { id: 'type', accessorKey: 'type', header: 'Type', size: 130, enableGlobalFilter: false },
  { id: 'jurisdiction', accessorKey: 'jurisdiction', header: 'Jurisdiction', size: 130, enableGlobalFilter: false, ...select },
  { id: 'received', accessorKey: 'receivedOn', header: 'Received', size: 120, sortFn: 'basic', enableGlobalFilter: false },
  { id: 'sla', accessorKey: 'daysLeft', header: 'SLA', size: 110, sortFn: 'basic', enableGlobalFilter: false },
  { id: 'status', accessorKey: 'status', header: 'Status', size: 130, enableGlobalFilter: false, ...select },
  { id: 'assignee', accessorKey: 'assignee', header: 'Assignee', size: 160, ...select },
];

const ASSIGNEES = [...new Set(QUEUE.map((r) => r.assignee))].sort();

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
    PlatformPulse,
    OcAlert,
    OcAvatar,
    OcBadge,
    OcButton,
    OcCard,
    OcCardHeader,
    OcCardTitle,
    OcCardDescription,
    OcCardContent,
    OcDataGrid,
    OcDataGridBulkBar,
    OcDataGridCellDef,
    OcDataGridColumnMenu,
    OcDataGridFooter,
    OcDataGridNoResultsDef,
    OcDataGridSearch,
    OcDataGridToolbar,
    OcDialog,
    OcDialogTrigger,
    OcDialogHeader,
    OcDialogTitle,
    OcDialogDescription,
    OcIcon,
    OcMenu,
    OcMenuItem,
    OcMenuTrigger,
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
  /** The queue, held here so bulk reassignment can change it. */
  readonly #requests = signal<readonly QueueRequest[]>(QUEUE);
  protected readonly rows = computed(() => {
    const f = this.filter();
    const all = this.#requests();
    return f === 'all' ? [...all] : all.filter((r) => r.type === f);
  });
  protected readonly queue = injectTable(() => ({
    features,
    columns: COLUMNS,
    data: this.rows(),
    getRowId: (row: QueueRequest) => row.id,
    globalFilterFn: 'includesString',
    initialState: {
      // Most urgent first.
      sorting: [{ id: 'sla', desc: false }],
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { assignee: false },
    },
  }));
  protected readonly selection = ocDataGridSelection(this.queue);
  protected readonly assignees = ASSIGNEES;

  /** Bulk action: assign the selected requests (or every matching one, after "Select all"). */
  protected assign(person: string): void {
    const sel = this.selection();
    let ids: Set<string>;
    if (sel.mode === 'rows') {
      ids = new Set(sel.rowIds);
    } else {
      const excluded = new Set(sel.excludedRowIds);
      ids = new Set(
        this.queue
          .getPrePaginatedRowModel()
          .rows.map((r) => r.id)
          .filter((id) => !excluded.has(id)),
      );
    }
    this.#requests.update((all) => all.map((r) => (ids.has(r.id) ? { ...r, assignee: person } : r)));
    this.queue.resetRowSelection();
  }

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
  protected readonly typeFill = TYPE_FILL;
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
