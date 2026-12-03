import { Component, computed, input, signal } from '@angular/core';

export interface DonutSlice {
  label: string;
  value: number;
  /** A CSS colour, normally an `--oc-supportive-*` token. */
  color: string;
}

const SIZE = 160;
const STROKE = 22;
const R = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * R;
// Surface gap between slices, in px along the ring.
const GAP = 2;

// Donut for the Request Types card. OneCore has no chart component, so this is drawn in SVG with
// OneCore tokens. The centre shows the total; hovering or focusing a slice shows that slice.
@Component({
  selector: 'app-donut-chart',
  template: `
    <svg
      [attr.viewBox]="'0 0 ' + size + ' ' + size"
      [attr.width]="size"
      [attr.height]="size"
      role="img"
      [attr.aria-label]="summary()"
    >
      <g [attr.transform]="'rotate(-90 ' + size / 2 + ' ' + size / 2 + ')'">
        @for (s of arcs(); track s.label; let i = $index) {
          <circle
            class="slice"
            [class.dim]="active() !== null && active() !== i"
            [attr.cx]="size / 2"
            [attr.cy]="size / 2"
            [attr.r]="r"
            fill="none"
            [attr.stroke]="s.color"
            [attr.stroke-width]="active() === i ? stroke + 4 : stroke"
            [attr.stroke-dasharray]="s.length + ' ' + circ"
            [attr.stroke-dashoffset]="-s.offset"
            tabindex="0"
            (mouseenter)="active.set(i)"
            (mouseleave)="active.set(null)"
            (focus)="active.set(i)"
            (blur)="active.set(null)"
          >
            <title>{{ s.label }}: {{ s.value }} ({{ s.pct }}%)</title>
          </circle>
        }
      </g>
    </svg>
    <div class="centre" aria-hidden="true">
      @if (active() !== null) {
        <strong>{{ arcs()[active()!].value }}</strong>
        <span>{{ arcs()[active()!].label }} · {{ arcs()[active()!].pct }}%</span>
      } @else {
        <strong>{{ total() }}</strong>
        <span>{{ unit() }}</span>
      }
    </div>
  `,
  styles: `
    :host {
      position: relative;
      display: grid;
      place-items: center;
    }
    svg {
      display: block;
      overflow: visible;
    }
    .slice {
      outline: none;
      cursor: default;
      transition:
        opacity var(--oc-motion-duration-fast, 120ms) ease,
        stroke-width var(--oc-motion-duration-fast, 120ms) ease;
    }
    .slice.dim {
      opacity: 0.35;
    }
    .centre {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      text-align: center;
    }
    strong {
      color: var(--oc-foreground);
      font-size: var(--oc-font-size-3xl);
      font-weight: var(--oc-font-weight-emphasis);
      line-height: var(--oc-line-height-tight);
    }
    span {
      max-width: 90px;
      color: var(--oc-muted-foreground);
      font-size: var(--oc-font-size-xs);
    }
    @media (prefers-reduced-motion: reduce) {
      .slice {
        transition: none;
      }
    }
  `,
})
export class DonutChart {
  readonly slices = input.required<readonly DonutSlice[]>();
  /** Word under the total, e.g. "requests". */
  readonly unit = input('');

  protected readonly size = SIZE;
  protected readonly stroke = STROKE;
  protected readonly r = R;
  protected readonly circ = CIRC;
  protected readonly active = signal<number | null>(null);

  protected readonly total = computed(() => this.slices().reduce((a, s) => a + s.value, 0));

  protected readonly arcs = computed(() => {
    const total = this.total() || 1;
    let offset = 0;
    return this.slices().map((s) => {
      const full = (s.value / total) * CIRC;
      const arc = {
        ...s,
        pct: Math.round((s.value / total) * 100),
        offset: offset + GAP / 2,
        length: Math.max(full - GAP, 0),
      };
      offset += full;
      return arc;
    });
  });

  protected readonly summary = computed(
    () =>
      `${this.total()} ${this.unit()}: ` +
      this.arcs()
        .map((a) => `${a.label} ${a.value}`)
        .join(', '),
  );
}
