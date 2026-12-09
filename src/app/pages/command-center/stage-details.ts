import { Component, computed, input } from '@angular/core';
import { OcProgress } from '@onetrust/onecore/progress';
import { type RequestType, type StageDetails as StageData } from '../../data/command-center';

// Body of the Platform pulse drawer for a healthy stage: what it's doing, today against usual, a
// breakdown (by channel, system, reviewer or delivery method) and the requests there now.
// Verify identity, the slow stage, uses VerifyDetails instead.
@Component({
  selector: 'app-stage-details',
  imports: [OcProgress],
  template: `
    <p>{{ stage().summary }}</p>

    <dl class="metrics">
      @for (m of stage().metrics; track m.label) {
        <div class="metric">
          <dt>{{ m.label }}</dt>
          <dd>
            <strong>{{ m.value }}</strong>
            <span>Usually {{ m.usual }}</span>
          </dd>
        </div>
      }
    </dl>

    <section [attr.aria-labelledby]="stage().id + '-breakdown'">
      <h3 [id]="stage().id + '-breakdown'">{{ stage().breakdown.title }}</h3>
      <ul class="breakdown">
        @for (r of stage().breakdown.rows; track r.label) {
          <li>
            <span class="row-head">
              <span class="row-label">
                {{ r.label }}
                @if (r.note) {
                  <span class="muted">· {{ r.note }}</span>
                }
              </span>
              <span class="row-count">{{ r.count }}</span>
            </span>
            <oc-progress
              size="sm"
              variant="success"
              [value]="(r.count / breakdownTotal()) * 100"
              [label]="r.label + ': ' + r.count + ' of ' + breakdownTotal()"
            />
          </li>
        }
      </ul>
    </section>

    <section [attr.aria-labelledby]="stage().id + '-requests'">
      <h3 [id]="stage().id + '-requests'">
        {{ stage().requests.title }} <span class="muted">· {{ stage().requests.rows.length }}</span>
      </h3>
      <ul class="requests">
        @for (q of stage().requests.rows; track q.id) {
          <li>
            <span class="req-id">{{ q.id }}</span>
            <span class="req-type"><span class="dot" [style.background]="colors()[q.type]"></span>{{ q.type }}</span>
            <span class="req-who">{{ q.requester }}</span>
            <span class="req-note">{{ q.note }}</span>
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
    .muted {
      color: var(--oc-muted-foreground);
      font-weight: var(--oc-font-weight-default);
    }
    h3 {
      margin: 0 0 var(--oc-spacing-2);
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

    // Today against usual, three across (as in the Verify identity drawer).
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

    .breakdown {
      gap: var(--oc-spacing-3);

      li {
        display: flex;
        flex-direction: column;
        gap: var(--oc-spacing-1);
      }
      oc-progress {
        width: 100%;
      }
    }
    .row-head {
      display: flex;
      justify-content: space-between;
      gap: var(--oc-spacing-2);
      font-size: var(--oc-font-size-xs);
    }
    .row-count {
      font-weight: var(--oc-font-weight-emphasis);
    }

    .requests li {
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
    .req-note {
      color: var(--oc-muted-foreground);
      white-space: nowrap;
    }
  `,
})
export class StageDetails {
  readonly stage = input.required<StageData>();
  /** Dot colour per request type, matching the pulse. */
  readonly colors = input.required<Record<RequestType, string>>();

  protected readonly breakdownTotal = computed(() =>
    this.stage().breakdown.rows.reduce((sum, r) => sum + r.count, 0),
  );
}
