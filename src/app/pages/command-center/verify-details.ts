import { Component, computed, input, output, signal } from '@angular/core';
import { OcButton } from '@onetrust/onecore/button';
import { OcProgress } from '@onetrust/onecore/progress';
import { OcStatus } from '@onetrust/onecore/status';
import { VERIFY_SLOWDOWN, type RequestType, type VerifyAction } from '../../data/command-center';

// Body of the Platform pulse drawer that explains why Verify identity is slower than usual: how
// far off it is, what's causing it, the requests waiting there, and fixes to run. Choosing a cause
// narrows the waiting list to it. Fixes are local only: the pulse logs them.
@Component({
  selector: 'app-verify-details',
  imports: [OcButton, OcProgress, OcStatus],
  template: `
    <div class="intro">
      <p>{{ data.summary }}</p>
      <p class="since">{{ data.since }}</p>
    </div>

    <dl class="metrics">
      @for (m of data.metrics; track m.label) {
        <div class="metric">
          <dt>{{ m.label }}</dt>
          <dd>
            <strong>{{ m.value }}</strong>
            <span>Usually {{ m.usual }}</span>
          </dd>
        </div>
      }
    </dl>

    <section aria-labelledby="verify-causes">
      <h3 id="verify-causes">What’s causing it</h3>
      <p class="hint">Choose a cause to see the requests it’s holding up.</p>
      <ul class="causes">
        @for (c of data.causes; track c.id) {
          <li>
            <button
              type="button"
              class="cause"
              [class.selected]="cause() === c.id"
              [attr.aria-pressed]="cause() === c.id"
              (click)="toggleCause(c.id)"
            >
              <span class="cause-head">
                <span class="cause-title">{{ c.title }}</span>
                <span class="cause-count">{{ c.count }} of {{ total }}</span>
              </span>
              <oc-progress
                size="sm"
                variant="warning"
                [value]="(c.count / total) * 100"
                [label]="c.title + ': ' + c.count + ' of ' + total + ' waiting requests'"
              />
              <span class="cause-detail">{{ c.detail }}</span>
            </button>
          </li>
        }
      </ul>
    </section>

    <section aria-labelledby="verify-waiting">
      <div class="section-head">
        <h3 id="verify-waiting">
          Waiting at Verify identity
          <span class="muted">· {{ waiting().length }}{{ cause() ? ' of ' + total : '' }}</span>
        </h3>
        @if (cause()) {
          <button oc-button variant="tertiary" size="sm" (click)="cause.set(null)">Show all</button>
        }
      </div>
      <ul class="waiting">
        @for (w of waiting(); track w.id) {
          <li>
            <span class="req-id">{{ w.id }}</span>
            <span class="req-type"><span class="dot" [style.background]="colors()[w.type]"></span>{{ w.type }}</span>
            <span class="req-who">{{ w.requester }}</span>
            <span class="req-wait">{{ w.waiting }}</span>
          </li>
        }
      </ul>
    </section>

    <section aria-labelledby="verify-fixes">
      <h3 id="verify-fixes">Suggested fixes</h3>
      <ul class="fixes">
        @for (a of data.actions; track a.id) {
          <li>
            <div class="fix-text">
              <strong>{{ a.label }}</strong>
              <span>{{ a.detail }}</span>
            </div>
            @if (done().includes(a.id)) {
              <oc-status intent="success" [label]="a.done" size="sm" />
            } @else {
              <button oc-button variant="secondary" size="sm" (click)="run.emit(a)">{{ a.label }}</button>
            }
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: var(--oc-spacing-5);
      font-size: var(--oc-font-size-sm);
    }
    p {
      margin: 0;
    }
    .since,
    .hint,
    .muted {
      color: var(--oc-muted-foreground);
      font-weight: var(--oc-font-weight-default);
    }
    .since,
    .hint {
      font-size: var(--oc-font-size-xs);
    }
    .intro {
      display: flex;
      flex-direction: column;
      gap: var(--oc-spacing-1);
    }
    h3 {
      margin: 0 0 var(--oc-spacing-1);
      font-size: var(--oc-font-size-sm);
      font-weight: var(--oc-font-weight-emphasis);
    }
    ul {
      display: flex;
      flex-direction: column;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    // Today against usual, three across.
    .metrics {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: var(--oc-spacing-3);
      margin: 0;
    }
    .metric {
      padding: var(--oc-spacing-3);
      border: 1px solid var(--oc-border);
      border-radius: var(--oc-container-radius-md);
    }
    dt {
      color: var(--oc-muted-foreground);
      font-size: var(--oc-font-size-xs);
    }
    dd {
      display: flex;
      flex-direction: column;
      margin: var(--oc-spacing-1) 0 0;

      strong {
        font-size: var(--oc-font-size-lg);
        font-weight: var(--oc-font-weight-emphasis);
      }
      span {
        color: var(--oc-muted-foreground);
        font-size: var(--oc-font-size-xs);
      }
    }

    // Causes are toggle buttons that filter the waiting list.
    .causes {
      gap: var(--oc-spacing-2);
      margin-top: var(--oc-spacing-2);
    }
    .cause {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: var(--oc-spacing-2);
      width: 100%;
      padding: var(--oc-spacing-3);
      border: 1px solid var(--oc-border);
      border-radius: var(--oc-container-radius-md);
      background: var(--oc-card);
      color: inherit;
      font: inherit;
      text-align: start;
      cursor: pointer;

      &:hover {
        background: var(--oc-item-hover);
      }
      &:focus-visible {
        outline: 2px solid var(--oc-ring);
        outline-offset: 2px;
      }
      &.selected {
        border-color: var(--oc-accent);
        box-shadow: inset 0 0 0 1px var(--oc-accent);
      }
      oc-progress {
        width: 100%;
      }
    }
    .cause-head {
      display: flex;
      justify-content: space-between;
      gap: var(--oc-spacing-2);
    }
    .cause-title {
      font-weight: var(--oc-font-weight-emphasis);
    }
    .cause-count,
    .cause-detail {
      color: var(--oc-muted-foreground);
      font-size: var(--oc-font-size-xs);
    }
    .cause-count {
      white-space: nowrap;
    }

    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--oc-spacing-2);
    }
    .waiting li {
      display: grid;
      grid-template-columns: 5.5rem 7.5rem minmax(0, 1fr) auto;
      align-items: center;
      gap: var(--oc-spacing-2);
      padding: var(--oc-spacing-2) 0;
      border-bottom: 1px solid var(--oc-border);
      font-size: var(--oc-font-size-xs);
    }
    .req-id {
      color: var(--oc-accent);
      font-weight: var(--oc-font-weight-emphasis);
    }
    .req-type {
      display: inline-flex;
      align-items: center;
      gap: var(--oc-spacing-1);
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: var(--oc-control-radius-full);
    }
    .req-who {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .req-wait {
      color: var(--oc-muted-foreground);
      white-space: nowrap;
    }

    .fixes {
      gap: var(--oc-spacing-3);
      margin-top: var(--oc-spacing-2);
    }
    .fixes li {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--oc-spacing-4);
    }
    .fix-text {
      display: flex;
      flex-direction: column;
      gap: 2px;

      strong {
        font-weight: var(--oc-font-weight-emphasis);
      }
      span {
        color: var(--oc-muted-foreground);
        font-size: var(--oc-font-size-xs);
      }
    }
    .fixes button,
    .fixes oc-status {
      flex: none;
    }
  `,
})
export class VerifyDetails {
  /** Dot colour per request type, matching the pulse. */
  readonly colors = input.required<Record<RequestType, string>>();
  /** Fixes already run (kept by the pulse, so they stay done when the drawer reopens). */
  readonly done = input.required<readonly VerifyAction['id'][]>();
  readonly run = output<VerifyAction>();

  protected readonly data = VERIFY_SLOWDOWN;
  protected readonly total = VERIFY_SLOWDOWN.waiting.length;
  protected readonly cause = signal<string | null>(null);
  protected readonly waiting = computed(() => {
    const c = this.cause();
    return c ? this.data.waiting.filter((w) => w.cause === c) : this.data.waiting;
  });

  protected toggleCause(id: string): void {
    this.cause.update((c) => (c === id ? null : id));
  }
}
