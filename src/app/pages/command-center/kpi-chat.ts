import { Component, computed, input, signal } from '@angular/core';
import {
  OcAssistantActions,
  OcAssistantComposer,
  OcAssistantInput,
  OcAssistantMessage,
  OcAssistantScrollToBottom,
  OcAssistantSubmit,
  OcAssistantSuggestion,
  OcAssistantThinking,
  OcAssistantThread,
  OcAssistantViewport,
} from '@onetrust/onecore/assistant';
import { OcAvatar } from '@onetrust/onecore/avatar';
import { type ChoreoState, OcStreamDirective } from '@onetrust/onecore/choreography';
import { OcIcon } from '@onetrust/onecore/icon';
import { OcIconButton } from '@onetrust/onecore/icon-button';
import { OcTextarea } from '@onetrust/onecore/textarea';
import type { Stat } from '../../data/command-center';
import { SIGNED_IN_USER } from '../../data/meridian';

interface Turn {
  id: number;
  from: 'user' | 'assistant';
  text: string;
  /** Assistant turns: the token source [ocStream] reveals. */
  source?: AsyncIterable<string>;
}

const THINK_MS = 900;
const WORD_MS = 24;

/** Streams a scripted reply word by word after a short "thinking" pause. */
async function* typed(text: string): AsyncIterable<string> {
  await new Promise((r) => setTimeout(r, THINK_MS));
  for (const w of text.split(/(\s+)/)) {
    if (!w) continue;
    yield w;
    if (w.trim()) await new Promise((r) => setTimeout(r, WORD_MS));
  }
}

// The Privacy Agent chat a KPI card opens (inside an oc-dialog). The agent opens with the KPI's
// task and a question, then offers that KPI's actions as suggestion chips. A chip, or anything
// typed, gets a scripted reply; chips already used drop out of the list.
@Component({
  selector: 'app-kpi-chat',
  imports: [
    OcAssistantThread,
    OcAssistantViewport,
    OcAssistantMessage,
    OcAssistantThinking,
    OcAssistantScrollToBottom,
    OcAssistantComposer,
    OcAssistantInput,
    OcAssistantActions,
    OcAssistantSubmit,
    OcAssistantSuggestion,
    OcAvatar,
    OcIcon,
    OcIconButton,
    OcTextarea,
    OcStreamDirective,
  ],
  template: `
    <oc-assistant-thread [label]="'Privacy Agent: ' + kpi().label">
      <div class="viewport" ocAssistantViewport #viewport="ocAssistantViewport" label="Conversation with the Privacy Agent">
        <div class="turns">
          @for (t of turns(); track t.id) {
            @if (t.from === 'user') {
              <oc-assistant-message from="user" author="You" [text]="t.text">
                <oc-avatar slot="avatar" size="sm" [initials]="user.initials" [label]="user.name" [showTooltip]="false" />
              </oc-assistant-message>
            } @else {
              <oc-assistant-message from="assistant" author="Privacy Agent">
                <oc-avatar slot="avatar" size="sm" label="Privacy Agent" [showTooltip]="false">
                  <oc-icon name="ai-sparkles" />
                </oc-avatar>
                @if (streamState(t.id) === 'pending') {
                  <oc-assistant-thinking label="The Privacy Agent is working on a reply" />
                }
                <span [ocStream]="t.source!" (streamState)="setStreamState(t.id, $event)"></span>
              </oc-assistant-message>
            }
          }

          @if (!busy() && remaining().length) {
            <div class="suggestions" role="group" aria-label="Suggested actions">
              @for (a of remaining(); track a.label) {
                <button oc-assistant-suggestion [suggestion]="a.label" [setPromptOnClick]="false" (click)="onSend(a.label)"></button>
              }
            </div>
          }
        </div>
      </div>

      @if (!viewport.atBottom()) {
        <button oc-icon-button ocAssistantScrollToBottom class="jump" variant="secondary" size="sm" label="Jump to latest">
          <oc-icon name="chevron-down" />
        </button>
      }

      <oc-assistant-composer label="Message the Privacy Agent" (send)="onSend($event)">
        <textarea
          oc-textarea
          ocAssistantInput
          rows="1"
          aria-label="Message"
          [placeholder]="'Ask the Privacy Agent about ' + kpi().label + '…'"
        ></textarea>
        <div oc-assistant-actions>
          <span slot="end">
            <button oc-icon-button ocAssistantSubmit variant="primary" size="sm" label="Send" [disabled]="busy()">
              <oc-icon name="paper-plane" />
            </button>
          </span>
        </div>
      </oc-assistant-composer>
    </oc-assistant-thread>
  `,
  styles: `
    :host {
      display: block;
    }
    oc-assistant-thread {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: var(--oc-spacing-3);
    }
    .viewport {
      height: min(52vh, 440px);
      overflow-y: auto;
    }
    .turns {
      display: flex;
      flex-direction: column;
      gap: var(--oc-spacing-4);
      padding-bottom: var(--oc-spacing-2);
    }
    .suggestions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--oc-spacing-2);
      padding-left: calc(var(--oc-control-size-sm) + var(--oc-spacing-2));
    }
    .jump {
      position: absolute;
      right: var(--oc-spacing-3);
      bottom: 96px;
    }
  `,
})
export class KpiChat {
  readonly kpi = input.required<Stat>();

  protected readonly user = SIGNED_IN_USER;
  protected readonly turns = signal<Turn[]>([]);
  protected readonly used = signal<ReadonlySet<string>>(new Set());
  protected readonly streamStates = signal<Record<number, ChoreoState>>({});
  #nextId = 0;

  protected readonly remaining = computed(() =>
    this.kpi().chat.actions.filter((a) => !this.used().has(a.label)),
  );

  /** True while the newest assistant turn is still thinking or streaming. */
  protected readonly busy = computed(() => {
    const last = this.turns().at(-1);
    if (!last || last.from !== 'assistant') return false;
    const s = this.streamStates()[last.id];
    return s !== 'settled' && s !== 'error';
  });

  ngOnInit(): void {
    this.#reply(this.kpi().chat.intro);
  }

  protected streamState(id: number): ChoreoState | undefined {
    return this.streamStates()[id];
  }

  protected setStreamState(id: number, state: ChoreoState): void {
    this.streamStates.update((s) => ({ ...s, [id]: state }));
  }

  protected onSend(prompt: string): void {
    if (!prompt || this.busy()) return;
    this.turns.update((ts) => [...ts, { id: this.#nextId++, from: 'user', text: prompt }]);
    const action = this.kpi().chat.actions.find((a) => a.label.toLowerCase() === prompt.toLowerCase());
    if (action) {
      this.used.update((u) => new Set(u).add(action.label));
      this.#reply(action.reply);
    } else {
      this.#reply(
        `I can help with that for ${this.kpi().label}. In this prototype I can act on the suggested actions below. Pick one, or rephrase your request as one of them.`,
      );
    }
  }

  #reply(text: string): void {
    this.turns.update((ts) => [...ts, { id: this.#nextId++, from: 'assistant', text, source: typed(text) }]);
  }
}
