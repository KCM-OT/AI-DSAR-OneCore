import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { OcButton } from '@onetrust/onecore/button';
import {
  OcDrawer,
  OcDrawerDescription,
  OcDrawerFooter,
  OcDrawerHeader,
  OcDrawerTitle,
  OcDrawerTrigger,
} from '@onetrust/onecore/drawer';
import { OcIcon } from '@onetrust/onecore/icon';
import { OcStatus } from '@onetrust/onecore/status';
import {
  PULSE_CHANNELS,
  PULSE_OUTPUTS,
  PULSE_STAGES,
  STAGE_DETAILS,
  type PulseChannel,
  type RequestType,
  type VerifyAction,
} from '../../data/command-center';
import { StageDetails } from './stage-details';
import { VerifyDetails } from './verify-details';

// ---- Geometry (SVG user units). Channels on the left merge into one line through the stages,
// which fans out to the delivery channels on the right.
const W = 920;
const H = 180;
const LINE_Y = 90;
const MERGE_X = 200;
const STAGE_X = [240, 370, 500, 630, 760];
const DELIVER_X = STAGE_X[STAGE_X.length - 1];
const CHANNEL_Y = [30, 70, 110, 150];
const OUTPUT_Y = [60, 120];
const OUTPUT_END_X = 830;

const channelPath = (y: number) => `M120 ${y} C160 ${y} 170 ${LINE_Y} ${MERGE_X} ${LINE_Y}`;
const outputPath = (y: number) => `M${DELIVER_X} ${LINE_Y} C795 ${LINE_Y} 800 ${y} ${OUTPUT_END_X} ${y}`;

// ---- Motion
const SPEED = 150; // units per second
const SPAWN_MIN_MS = 1600;
const SPAWN_MAX_MS = 3000;
const MAX_PULSES = 14;
const STALL_CHANCE = 0.3;
const STALL_MS = 1600;
const VERIFY = 1; // index of the Verify identity stage
const VERIFY_X = STAGE_X[VERIFY];

// The clickable area over each stage (label, node, count and "See why" / "Details"), in SVG
// units, then as percentages of the viewBox so an HTML button sits on it at any width.
const VB = { x: 8, y: 4, w: W + 10, h: H - 4 };
const HIT_W = 116;
const HIT_Y = LINE_Y - 42;
const HIT_H = 104;
const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(2)}%`;

const LOG_SIZE = 5;

interface Pulse {
  el: SVGCircleElement;
  halo: SVGCircleElement;
  type: RequestType;
  channel: number;
  output: number;
  /** Distance travelled along the whole journey. */
  d: number;
  stall: boolean;
  stallLeft: number;
  /** Index of the next stage this pulse will cross. */
  nextStage: number;
}

interface LogEntry {
  id: number;
  time: string;
  text: string;
  color: string;
}

function pick<T extends { weight: number }>(items: readonly T[]): number {
  const total = items.reduce((a, i) => a + i.weight, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= items[i].weight;
    if (r <= 0) return i;
  }
  return items.length - 1;
}

const clock = (d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

// Platform pulse: a live, simulated view of the DSAR platform. Requests (dots, coloured by type)
// arrive from the intake channels, pass through each stage and go out to the delivery channels.
// Some wait at identity verification, the stage running slow. Every stage opens a details drawer:
// Verify identity's (also opened by "See why" in the bar) explains the slowdown, with fixes the
// user can run; the others show what the stage is doing. A log lists the latest
// events, with a count of events in the last minute. Pausable; reduced motion starts paused.
@Component({
  selector: 'app-platform-pulse',
  imports: [
    OcButton,
    OcDrawer,
    OcDrawerDescription,
    OcDrawerFooter,
    OcDrawerHeader,
    OcDrawerTitle,
    OcDrawerTrigger,
    OcIcon,
    OcStatus,
    StageDetails,
    VerifyDetails,
  ],
  template: `
    <div class="bar">
      <oc-status intent="success" label="Operational" size="sm" />
      <span class="warning">
        <oc-status intent="warning" label="Verify identity is slower than usual" size="sm" />
        <button oc-button variant="tertiary" size="sm" [ocDrawerTrigger]="stageDrawer" (click)="selected.set(verify)">
          See why
        </button>
      </span>
      <button oc-button class="toggle" variant="tertiary" size="sm" (click)="toggle()">
        @if (running()) {
          <oc-icon slot="leading" name="circle-pause" />
        }
        {{ running() ? 'Pause' : 'Resume' }}
      </button>
    </div>

    <div class="flow">
      <svg
        #flow
        [attr.viewBox]="viewBox"
        role="img"
        aria-label="Requests flow from web forms, the Privacy Agent, email and the intake API through intake, identity verification, data collection and review, and are delivered by secure portal or email."
      >
        <!-- Lines -->
        <g class="lines">
          @for (y of channelY; track $index) {
            <path [attr.d]="channelPath(y)" [attr.data-path]="'ch-' + $index" />
          }
          <path [attr.d]="'M' + mergeX + ' ' + lineY + ' L' + deliverX + ' ' + lineY" />
          @for (y of outputY; track $index) {
            <path [attr.d]="outputPath(y)" [attr.data-path]="'out-' + $index" />
          }
        </g>

        <!-- Channels and outputs -->
        @for (c of channels; track c.id; let i = $index) {
          <circle class="port" cx="120" [attr.cy]="channelY[i]" r="3.5" />
          <text class="port-label" x="110" [attr.y]="channelY[i] + 4" text-anchor="end">{{ c.label }}</text>
        }
        @for (o of outputs; track o.id; let i = $index) {
          <circle class="port" [attr.cx]="outputEndX" [attr.cy]="outputY[i]" r="3.5" />
          <text class="port-label" [attr.x]="outputEndX + 10" [attr.y]="outputY[i] + 4">{{ o.label }}</text>
        }

        <!-- Pulses are drawn here, under the stage nodes. -->
        <g #pulseLayer></g>

        <!-- Stages -->
        @for (s of stages; track s.id; let i = $index) {
          <g
            class="stage"
            [class.hover]="hovered() === i"
            [attr.data-stage]="i"
            [attr.data-health]="s.health"
          >
            <circle class="ring" [attr.cx]="stageX[i]" [attr.cy]="lineY" r="11" />
            <circle class="core" [attr.cx]="stageX[i]" [attr.cy]="lineY" r="4" />
            <text class="stage-label" [attr.x]="stageX[i]" [attr.y]="lineY - 22" text-anchor="middle">{{ s.label }}</text>
            <text class="stage-count" [attr.x]="stageX[i]" [attr.y]="lineY + 30" text-anchor="middle">
              {{ counts()[i] }} today
            </text>
            <text class="more" aria-hidden="true" [attr.x]="stageX[i]" [attr.y]="lineY + 50" text-anchor="middle">
              {{ i === verify ? 'See why' : 'Details' }} ›
            </text>
          </g>
        }
      </svg>
      <!-- A real button over each stage, since SVG shapes can't be one. -->
      @for (s of stages; track s.id; let i = $index) {
        <button
          type="button"
          class="stage-hit"
          [style.left]="hits[i].left"
          [style.top]="hits[i].top"
          [style.width]="hits[i].width"
          [style.height]="hits[i].height"
          [attr.aria-label]="i === verify ? 'Verify identity is slower than usual. See why' : s.label + ': details'"
          [ocDrawerTrigger]="stageDrawer"
          (click)="selected.set(i)"
          (mouseenter)="hovered.set(i)"
          (mouseleave)="hovered.set(null)"
          (focus)="hovered.set(i)"
          (blur)="hovered.set(null)"
        ></button>
      }
    </div>

    <!-- One drawer for every stage; the trigger sets which stage it shows. -->
    <ng-template #stageDrawer let-close="close">
      <oc-drawer size="lg">
        <oc-drawer-header>
          @if (selected() === verify) {
            <h2 ocDrawerTitle>Why Verify identity is slower than usual</h2>
            <p ocDrawerDescription>Platform pulse · {{ counts()[verify] }} requests verified today</p>
          } @else {
            <h2 ocDrawerTitle>{{ selectedDetails()?.title }}</h2>
            <p ocDrawerDescription>Platform pulse · Running normally · {{ counts()[selected()] }} today</p>
          }
        </oc-drawer-header>
        @if (selected() === verify) {
          <app-verify-details [colors]="colors()" [done]="fixesDone()" (run)="runFix($event)" />
        } @else if (selectedDetails(); as d) {
          <app-stage-details [stage]="d" [colors]="colors()" />
        }
        <oc-drawer-footer>
          <button oc-button variant="secondary" (click)="close()">Close</button>
        </oc-drawer-footer>
      </oc-drawer>
    </ng-template>

    <section class="log" aria-label="Latest events">
      <div class="log-head">
        <h3>Latest events</h3>
        <strong>{{ perMinute() }} events in the last minute</strong>
      </div>
      <ul>
        @for (e of log(); track e.id) {
          <li>
            <span class="dot" [style.background]="e.color"></span>
            <span class="text">{{ e.text }}</span>
            <time>{{ e.time }}</time>
          </li>
        } @empty {
          <li class="muted">Waiting for activity…</li>
        }
      </ul>
    </section>
  `,
  styles: `
    // 70/30: the animated flow on the left, the latest events on the right.
    :host {
      display: grid;
      grid-template-columns: minmax(0, 7fr) minmax(0, 3fr);
      grid-template-areas:
        'bar bar'
        'flow log';
      align-items: center;
      gap: var(--oc-spacing-3) var(--oc-spacing-5);
    }
    .bar {
      grid-area: bar;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--oc-spacing-4);
    }
    .toggle {
      margin-left: auto;
    }
    .warning {
      display: inline-flex;
      align-items: center;
      gap: var(--oc-spacing-1);
    }
    .flow {
      grid-area: flow;
      position: relative;
    }
    svg {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .stage-hit {
      position: absolute;
      padding: 0;
      border: 0;
      border-radius: var(--oc-control-radius-md);
      background: none;
      cursor: pointer;

      &:focus-visible {
        outline: 2px solid var(--oc-ring);
        outline-offset: 2px;
      }
    }
    .more {
      fill: var(--oc-accent);
      font-size: 14px;
      font-weight: var(--oc-font-weight-emphasis);
    }
    .stage.hover {
      .ring {
        stroke-width: 4;
      }
      .more {
        text-decoration: underline;
      }
    }
    .lines path {
      fill: none;
      stroke: var(--oc-input-track);
      stroke-width: 2;
    }
    .port {
      fill: var(--oc-card);
      stroke: var(--oc-muted-foreground);
      stroke-width: 1.5;
    }
    .port-label,
    .stage-count {
      fill: var(--oc-muted-foreground);
      font-size: 15px; // the flow draws at ~0.8x in its 70% column
    }
    .stage-label {
      fill: var(--oc-foreground);
      font-size: 15px; // the flow draws at ~0.8x in its 70% column
      font-weight: var(--oc-font-weight-emphasis);
    }
    .stage .ring {
      fill: var(--oc-card);
      stroke: var(--oc-supportive-green);
      stroke-width: 2.5;
      transform-box: fill-box;
      transform-origin: center;
    }
    .stage .core {
      fill: var(--oc-supportive-green);
    }
    .stage[data-health='warning'] .ring {
      stroke: var(--oc-supportive-yellow);
    }
    .stage[data-health='warning'] .core {
      fill: var(--oc-supportive-yellow);
    }
    .stage.ping .ring {
      animation: ping 420ms var(--oc-motion-easing-standard);
    }
    @keyframes ping {
      40% {
        transform: scale(1.35);
        stroke-width: 3.5;
      }
    }
    .log {
      grid-area: log;
      align-self: stretch;
      padding-left: var(--oc-spacing-5);
      border-left: 1px solid var(--oc-border);
    }
    .log-head {
      display: flex;
      flex-direction: column;
      gap: var(--oc-spacing-1);
      margin-bottom: var(--oc-spacing-3);
      font-size: var(--oc-font-size-xs);

      strong {
        font-weight: var(--oc-font-weight-emphasis);
      }
    }
    h3 {
      margin: 0;
      color: var(--oc-muted-foreground);
      font-size: var(--oc-font-size-xs);
      font-weight: var(--oc-font-weight-default);
    }
    ul {
      display: flex;
      flex-direction: column;
      gap: var(--oc-spacing-2);
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: var(--oc-font-size-xs);
    }
    // Each event: dot and text on one line, the time under the text.
    li {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      column-gap: var(--oc-spacing-2);
    }
    li time {
      grid-column: 2;
    }
    .dot {
      flex: none;
      width: 8px;
      height: 8px;
      border-radius: var(--oc-control-radius-full);
    }
    .text {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    time,
    .muted {
      color: var(--oc-muted-foreground);
    }
    @media (max-width: 900px) {
      :host {
        grid-template-columns: minmax(0, 1fr);
        grid-template-areas: 'bar' 'flow' 'log';
      }
      .log {
        padding-left: 0;
        border-left: 0;
      }
    }
  `,
})
export class PlatformPulse {
  /** Pulse colour per request type, matching the donut and the type badges. */
  readonly colors = input.required<Record<RequestType, string>>();
  /** How often each type arrives, e.g. the open request counts. */
  readonly mix = input.required<readonly { type: RequestType; count: number }[]>();

  // Fit the labels at 15px: channel labels start near x=12 and output labels end near x=925.
  protected readonly viewBox = `${VB.x} ${VB.y} ${VB.w} ${VB.h}`;
  protected readonly lineY = LINE_Y;
  protected readonly mergeX = MERGE_X;
  protected readonly deliverX = DELIVER_X;
  protected readonly stageX = STAGE_X;
  protected readonly channelY = CHANNEL_Y;
  protected readonly outputY = OUTPUT_Y;
  protected readonly outputEndX = OUTPUT_END_X;
  protected readonly channelPath = channelPath;
  protected readonly outputPath = outputPath;

  protected readonly channels = PULSE_CHANNELS;
  protected readonly outputs = PULSE_OUTPUTS;
  protected readonly stages = PULSE_STAGES;
  protected readonly verify = VERIFY;
  protected readonly hits = STAGE_X.map((x) => ({
    left: pct(x - HIT_W / 2 - VB.x, VB.w),
    top: pct(HIT_Y - VB.y, VB.h),
    width: pct(HIT_W, VB.w),
    height: pct(HIT_H, VB.h),
  }));
  /** The stage under the pointer or keyboard focus, drawn highlighted. */
  protected readonly hovered = signal<number | null>(null);
  /** The stage whose drawer is open (or last opened). */
  protected readonly selected = signal(VERIFY);
  protected readonly selectedDetails = computed(() =>
    STAGE_DETAILS.find((d) => d.id === PULSE_STAGES[this.selected()].id),
  );
  /** Fixes run from the drawer; they stay done when it reopens. */
  protected readonly fixesDone = signal<VerifyAction['id'][]>([]);

  protected readonly running = signal(false);
  protected readonly counts = signal(PULSE_STAGES.map((s) => s.today));
  protected readonly perMinute = signal(0);
  protected readonly log = signal<LogEntry[]>([]);

  private readonly flow = viewChild.required<ElementRef<SVGSVGElement>>('flow');
  private readonly pulseLayer = viewChild.required<ElementRef<SVGGElement>>('pulseLayer');

  #pulses: Pulse[] = [];
  #channelLens: number[] = [];
  #outputLens: number[] = [];
  #frame = 0;
  #last = 0;
  #untilSpawn = 400;
  #events: number[] = [];
  #secondClock = 0;
  #logId = 0;

  constructor() {
    // Seed a minute of history so the readout doesn't start empty.
    const now = performance.now();
    for (let t = 60_000; t > 0; t -= 1150 + Math.random() * 1100) this.#events.push(now - t);
    this.perMinute.set(this.#events.length);

    afterNextRender(() => {
      const svg = this.flow().nativeElement;
      const len = (sel: string) => svg.querySelector<SVGPathElement>(sel)!.getTotalLength();
      this.#channelLens = CHANNEL_Y.map((_, i) => len(`[data-path="ch-${i}"]`));
      this.#outputLens = OUTPUT_Y.map((_, i) => len(`[data-path="out-${i}"]`));
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduce) this.#start();
    });

    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.#frame));
  }

  protected toggle(): void {
    if (this.running()) {
      cancelAnimationFrame(this.#frame);
      this.running.set(false);
    } else {
      this.#start();
    }
  }

  protected runFix(action: VerifyAction): void {
    this.fixesDone.update((d) => [...d, action.id]);
    this.#event(action.logged, 'var(--oc-supportive-green)');
  }

  #start(): void {
    this.running.set(true);
    this.#last = performance.now();
    this.#frame = requestAnimationFrame((t) => this.#tick(t));
  }

  #tick(now: number): void {
    // Cap the step so a background tab doesn't jump pulses across the canvas on return.
    const dt = Math.min(now - this.#last, 100);
    this.#last = now;

    this.#untilSpawn -= dt;
    if (this.#untilSpawn <= 0) {
      this.#spawn();
      this.#untilSpawn = SPAWN_MIN_MS + Math.random() * (SPAWN_MAX_MS - SPAWN_MIN_MS);
    }

    for (const p of [...this.#pulses]) this.#move(p, dt);

    this.#secondClock += dt;
    if (this.#secondClock >= 1000) {
      this.#secondClock = 0;
      this.#events = this.#events.filter((t) => now - t < 60_000);
      this.perMinute.set(this.#events.length);
    }

    this.#frame = requestAnimationFrame((t) => this.#tick(t));
  }

  #spawn(): void {
    if (this.#pulses.length >= MAX_PULSES) return;
    const mix = this.mix();
    const type = mix[pick(mix.map((m) => ({ weight: m.count })))].type;
    const channel = pick(PULSE_CHANNELS);
    const output = pick(PULSE_OUTPUTS);
    const color = this.colors()[type];

    const ns = 'http://www.w3.org/2000/svg';
    const halo = document.createElementNS(ns, 'circle');
    // Colours are CSS variables, which presentation attributes don't resolve: set them as styles.
    halo.setAttribute('r', '8');
    halo.style.fill = color;
    halo.style.opacity = '0.22';
    const el = document.createElementNS(ns, 'circle');
    el.setAttribute('r', '4.5');
    el.style.fill = color;
    el.style.stroke = 'var(--oc-card)';
    el.style.strokeWidth = '2';
    this.pulseLayer().nativeElement.append(halo, el);

    const p: Pulse = {
      el,
      halo,
      type,
      channel,
      output,
      d: 0,
      stall: Math.random() < STALL_CHANCE,
      stallLeft: STALL_MS,
      nextStage: 0,
    };
    this.#pulses.push(p);
    this.#place(p);
    this.#event(`${PULSE_CHANNELS[channel].label}: new ${type.toLowerCase()} request`, color);
  }

  #move(p: Pulse, dt: number): void {
    const l1 = this.#channelLens[p.channel];
    const verifyAt = l1 + (VERIFY_X - MERGE_X);
    const before = p.d;
    let next = p.d + (SPEED * dt) / 1000;

    // Hold at identity verification while the data subject confirms who they are.
    if (p.stall && before < verifyAt && next >= verifyAt) {
      next = verifyAt;
      if (p.stallLeft === STALL_MS) {
        this.#addLog('Verify identity: waiting on the data subject to confirm', 'var(--oc-supportive-yellow)');
      }
      p.stallLeft -= dt;
      if (p.stallLeft <= 0) p.stall = false;
    }
    p.d = next;

    // Stage crossings.
    while (p.nextStage < STAGE_X.length && p.d >= l1 + (STAGE_X[p.nextStage] - MERGE_X)) {
      this.#ping(p.nextStage);
      p.nextStage++;
    }

    const total = l1 + (DELIVER_X - MERGE_X) + this.#outputLens[p.output];
    if (p.d >= total) {
      p.el.remove();
      p.halo.remove();
      this.#pulses = this.#pulses.filter((q) => q !== p);
      this.#event(
        `${PULSE_OUTPUTS[p.output].label}: ${p.type.toLowerCase()} response delivered`,
        this.colors()[p.type],
      );
      return;
    }
    this.#place(p);
  }

  #place(p: Pulse): void {
    const svg = this.flow().nativeElement;
    const l1 = this.#channelLens[p.channel];
    const main = DELIVER_X - MERGE_X;
    let x: number;
    let y: number;
    if (p.d < l1) {
      ({ x, y } = svg.querySelector<SVGPathElement>(`[data-path="ch-${p.channel}"]`)!.getPointAtLength(p.d));
    } else if (p.d < l1 + main) {
      x = MERGE_X + (p.d - l1);
      y = LINE_Y;
    } else {
      ({ x, y } = svg
        .querySelector<SVGPathElement>(`[data-path="out-${p.output}"]`)!
        .getPointAtLength(p.d - l1 - main));
    }
    for (const c of [p.el, p.halo]) {
      c.setAttribute('cx', x.toFixed(1));
      c.setAttribute('cy', y.toFixed(1));
    }
  }

  #ping(stage: number): void {
    this.counts.update((c) => c.map((n, i) => (i === stage ? n + 1 : n)));
    const g = this.flow().nativeElement.querySelector(`[data-stage="${stage}"]`);
    if (!g) return;
    g.classList.remove('ping');
    void (g as SVGGElement).getBBox(); // restart the animation
    g.classList.add('ping');
  }

  #event(text: string, color: string): void {
    this.#events.push(performance.now());
    this.#addLog(text, color);
  }

  #addLog(text: string, color: string): void {
    const entry = { id: this.#logId++, time: clock(new Date()), text, color };
    this.log.update((l) => [entry, ...l].slice(0, LOG_SIZE));
  }
}
