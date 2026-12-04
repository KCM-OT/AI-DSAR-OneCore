import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OcAlert } from '@onetrust/onecore/alert';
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
  OcDataGridHeaderDef,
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
import { OcIconButton } from '@onetrust/onecore/icon-button';
import { OcMenu, OcMenuItem, OcMenuItemRadio, OcMenuRadioGroup, OcMenuSeparator, OcMenuTrigger } from '@onetrust/onecore/menu';
import { OcProgress } from '@onetrust/onecore/progress';
import { OcSeparator } from '@onetrust/onecore/separator';
import { OcStatus, type OcStatusIntent } from '@onetrust/onecore/status';
import {
  CURRENT_USER,
  formatReceived,
  JURISDICTIONS,
  QUEUE,
  QUEUE_VIEWS,
  type QueueView,
  QUICK_ACTIONS,
  type QueueRequest,
  type RequestStatus,
  type RequestType,
  REQUEST_TYPES,
  SLA_PERFORMANCE,
  SLA_WARNING,
  STATS,
} from '../../data/command-center';
import { downloadGridCsv } from '../../shared/grid-export';
import { GridFilterBar, type GridFilterColumn } from '../../shared/grid-filter-bar';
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
  // Row menu ("…"), after the checkbox as in the DSAR table pattern.
  { id: 'actions', header: 'Actions', size: 44, enableSorting: false, enableHiding: false },
  { id: 'id', accessorKey: 'id', header: 'ID', size: 100 },
  { id: 'requester', accessorKey: 'requester', header: 'Requester', minSize: 180, size: 200, meta: { oc: { rowHeader: true } } },
  { id: 'type', accessorKey: 'type', header: 'Type', size: 120, enableGlobalFilter: false },
  { id: 'jurisdiction', accessorKey: 'jurisdiction', header: 'Jurisdiction', size: 120, enableGlobalFilter: false, ...select },
  { id: 'received', accessorKey: 'receivedOn', header: 'Received', size: 180, sortFn: 'basic', enableGlobalFilter: false },
  { id: 'sla', accessorKey: 'daysLeft', header: 'SLA', size: 110, sortFn: 'basic', enableGlobalFilter: false },
  { id: 'status', accessorKey: 'status', header: 'Status', size: 120, enableGlobalFilter: false, ...select },
  { id: 'assignee', accessorKey: 'assignee', header: 'Assignee', size: 160, ...select },
];

/**
 * Columns the filter row offers ("+ Add filter"); each has a header filter too. Request type is
 * a saved view (`QUEUE_VIEWS`), so it isn't a filter.
 */
const FILTERS: readonly GridFilterColumn[] = [
  { id: 'jurisdiction', label: 'Jurisdiction' },
  { id: 'status', label: 'Status' },
  { id: 'assignee', label: 'Assignee' },
];

const STATUS_INTENT: Record<RequestStatus, OcStatusIntent> = {
  New: 'info',
  'In Progress': 'neutral',
  Urgent: 'warning',
};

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
    GridFilterBar,
    OcAlert,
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
    OcDataGridHeaderDef,
    OcDataGridNoResultsDef,
    OcDataGridSearch,
    OcDataGridToolbar,
    OcDialog,
    OcDialogTrigger,
    OcDialogHeader,
    OcDialogTitle,
    OcDialogDescription,
    OcIcon,
    OcIconButton,
    OcMenu,
    OcMenuItem,
    OcMenuItemRadio,
    OcMenuRadioGroup,
    OcMenuSeparator,
    OcMenuTrigger,
    OcProgress,
    OcSeparator,
    OcStatus,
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
  protected readonly typeViews = QUEUE_VIEWS.filter((v) => v.group === 'type');
  protected readonly workViews = QUEUE_VIEWS.filter((v) => v.group === 'work');
  protected readonly view = signal<QueueView>('all');
  protected readonly viewLabel = computed(() => QUEUE_VIEWS.find((v) => v.id === this.view())!.label);
  protected readonly filterColumns = FILTERS;
  /** The queue, held here so bulk reassignment can change it. */
  readonly #requests = signal<readonly QueueRequest[]>(QUEUE);
  protected readonly rows = computed(() => {
    const all = this.#requests();
    const view = this.view();
    switch (view) {
      case 'mine':
        return all.filter((r) => r.assignee === CURRENT_USER);
      case 'due':
        return all.filter((r) => r.daysLeft <= 5);
      case 'urgent':
        return all.filter((r) => r.status === 'Urgent');
      case 'all':
        return [...all];
      default:
        return all.filter((r) => r.type === view);
    }
  });
  /** Refresh: the grid's own "refetching" bar for a moment (the data is local). */
  protected readonly status = signal<'idle' | 'refetching'>('idle');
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

  protected refresh(): void {
    this.status.set('refetching');
    setTimeout(() => this.status.set('idle'), 800);
  }

  protected download(): void {
    downloadGridCsv(this.queue, 'request-queue.csv');
  }

  /** Row menu: assign one request. */
  protected assignOne(id: string, person: string): void {
    this.#requests.update((all) => all.map((r) => (r.id === id ? { ...r, assignee: person } : r)));
  }
  protected readonly currentUser = CURRENT_USER;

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
  protected readonly received = formatReceived;

  protected readonly statusIntent = STATUS_INTENT;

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
