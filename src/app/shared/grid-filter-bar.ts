import { afterNextRender, Component, computed, ElementRef, inject, Injector, input, signal, viewChildren } from '@angular/core';
import { OcButton } from '@onetrust/onecore/button';
import { OcDataGridFilter } from '@onetrust/onecore/data-grid';
import { OcIcon } from '@onetrust/onecore/icon';
import { OcPopover, OcPopoverTrigger } from '@onetrust/onecore/popover';
import { OcTag } from '@onetrust/onecore/tag';

/** A column the filter bar offers, by grid column id. */
export interface GridFilterColumn {
  id: string;
  label: string;
  /** Text for one chosen value's tag; defaults to the value itself. */
  format?: (value: unknown) => string;
}

interface Chip {
  key: string;
  column: string;
  value: unknown;
  text: string;
}

/**
 * The filter row under a data grid's toolbar, after the DSAR table pattern ("+ Add filter", one
 * removable tag per chosen value, Hide, Clear all). OneCore's grid has the filters
 * (`oc-data-grid-filter`, the same ones as its header filters) but no row of active filters,
 * so this composes one from OneCore parts. Place it inside `oc-data-grid-toolbar` with the
 * toolbar class `has-filter-row` (see `styles.scss`), which puts it on a line of its own.
 * Each column needs `meta.oc.filter` and a matching filter function (DG-12).
 */
@Component({
  selector: 'app-grid-filter-bar',
  imports: [OcButton, OcDataGridFilter, OcIcon, OcPopover, OcPopoverTrigger, OcTag],
  template: `
    <button
      oc-button
      variant="tertiary"
      size="sm"
      class="add"
      [ocPopoverTrigger]="addPanel"
      placement="bottom-start"
    >
      <oc-icon slot="leading" name="plus" />
      Add filter
    </button>
    <ng-template #addPanel>
      <oc-popover aria-label="Add filter" [arrow]="false" class="panel">
        @for (f of columns(); track f.id) {
          <section>
            <h3>{{ f.label }}</h3>
            <oc-data-grid-filter [column]="f.id" />
          </section>
        }
      </oc-popover>
    </ng-template>

    @if (chips().length) {
      @if (!hidden()) {
        <div class="chips" role="list" aria-label="Active filters">
          @for (c of chips(); track c.key; let i = $index) {
            <oc-tag
              role="listitem"
              size="sm"
              removable
              [removeLabel]="'Remove ' + c.text + ' filter'"
              (remove)="remove(c, i)"
              >{{ c.text }}</oc-tag
            >
          }
        </div>
      }
      <span class="links">
        <button type="button" class="link" [attr.aria-expanded]="!hidden()" (click)="hidden.set(!hidden())">
          {{ hidden() ? 'Show ' + chips().length + (chips().length === 1 ? ' filter' : ' filters') : 'Hide' }}
        </button>
        <span class="sep" aria-hidden="true"></span>
        <button type="button" class="link" (click)="clearAll()">Clear all</button>
      </span>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--oc-spacing-2);
      min-width: 0;
    }

    .add {
      font-weight: var(--oc-font-weight-emphasis);
    }

    .chips {
      display: contents;
    }

    .links {
      display: inline-flex;
      align-items: center;
      gap: var(--oc-spacing-2);
      margin-inline-start: var(--oc-spacing-1);
    }

    .link {
      padding: 0;
      border: 0;
      background: none;
      color: var(--oc-accent);
      font: inherit;
      font-size: var(--oc-font-size-sm);
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }

      &:focus-visible {
        outline: 2px solid var(--oc-ring);
        outline-offset: 2px;
        border-radius: var(--oc-control-radius-sm);
      }
    }

    .sep {
      width: 1px;
      height: 14px;
      background: var(--oc-border);
    }

    .panel {
      display: flex;
      flex-direction: column;
      gap: var(--oc-spacing-4);
      max-height: 420px;
      min-width: 240px;
      overflow: auto;

      section {
        display: flex;
        flex-direction: column;
        gap: var(--oc-spacing-2);
      }

      h3 {
        margin: 0;
        font-size: var(--oc-font-size-sm);
        font-weight: var(--oc-font-weight-emphasis);
      }
    }
  `,
})
export class GridFilterBar {
  /** The grid's table (`injectTable` result). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly table = input.required<any>();
  readonly columns = input.required<readonly GridFilterColumn[]>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly #injector = inject(Injector);
  protected readonly hidden = signal(false);
  private readonly tags = viewChildren(OcTag);

  /** One tag per chosen value; a text filter shows as "Column: text". */
  protected readonly chips = computed<Chip[]>(() => {
    const t = this.table();
    return this.columns().flatMap((f) => {
      const v = t.getColumn(f.id)?.getFilterValue();
      if (Array.isArray(v)) {
        return v.map((x) => ({ key: `${f.id}:${x}`, column: f.id, value: x, text: f.format?.(x) ?? String(x) }));
      }
      if (v != null && v !== '') return [{ key: f.id, column: f.id, value: v, text: `${f.label}: ${v}` }];
      return [];
    });
  });

  protected remove(chip: Chip, index: number): void {
    const column = this.table().getColumn(chip.column);
    const v = column?.getFilterValue();
    if (Array.isArray(v)) {
      const rest = v.filter((x) => x !== chip.value);
      column.setFilterValue(rest.length ? rest : undefined);
    } else {
      column?.setFilterValue(undefined);
    }
    // The removed tag had focus: move it to the tag now in its place, else the one before.
    afterNextRender(
      () => {
        const tags = this.tags();
        if (tags.length) tags[Math.min(index, tags.length - 1)].focusRemove();
        else this.#host.nativeElement.querySelector<HTMLElement>('.add')?.focus();
      },
      { injector: this.#injector },
    );
  }


  protected clearAll(): void {
    for (const f of this.columns()) this.table().getColumn(f.id)?.setFilterValue(undefined);
    this.hidden.set(false);
    // The links go with the tags: focus "Add filter".
    this.#host.nativeElement.querySelector<HTMLElement>('.add')?.focus();
  }
}
