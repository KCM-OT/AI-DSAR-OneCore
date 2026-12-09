# AI-assisted DSAR prototype on OneCore

Angular 21 prototype (standalone components, zoneless, SCSS, Vitest) for AI-assisted Data Subject
Access Request (DSAR) handling, built on OneTrust's OneCore design system (`@onetrust/onecore`,
pinned to 1.0.1, with `@angular/cdk` 21.1.6; OneCore brings its own `ng-primitives`, so don't add
it to `package.json`).

The starting point is an earlier prototype made in v0 (React/Next.js). Its screens are rebuilt here
with OneCore components; its code is a reference, not something to copy in.

## Run

- `npm start -- --port 4300` → http://localhost:4300 (4300 so it can run beside the RoPA OneCore
  app on 4200). The `.claude/launch.json` entry `ai-dsar-onecore` does this.
- `npm run build`, `npm test`
- Install with npm 11 (`npx npm@11 install`). npm 10.8 crashes with an `edgesOut` error on this
  dependency tree.
- `@onetrust/onecore` comes from OneTrust Nexus (configured in `~/.npmrc`) and is not on public
  npm, so hosts without Nexus access (for example Vercel) cannot install it.

## Deploy

`npm run deploy:preview` or `npm run deploy` (production). Each runs `vercel build` locally, where
Nexus is reachable, then uploads with `vercel deploy --prebuilt`.
- Vercel project: onetrustpmux-v0/ai-dsar-onecore, set to Node 24.x in the project settings.
  Production: https://ai-dsar-onecore.vercel.app (public; no Vercel sign-in needed).
- The GitHub repo is deliberately not connected, so pushing to GitHub does not deploy. A
  Vercel-side build would fail without Nexus.
- `vercel.json` rewrites every path to `index.html` so deep links work.
- Preview deployments sit behind Vercel Authentication, so viewers sign in to Vercel. `vercel curl <path>
  --deployment <url>` checks one from the command line.
- `.vercel/` and `.env*` (the Vercel OIDC token) are git-ignored.

## Screens

The v0 demo is mapped step by step in `docs/v0-reference.md` (copy, mock data, port decisions).
Mock tenant data lives in `src/app/data/meridian.ts`. Built so far:

- Shell (`src/app/shell/`): left navigation from the DSR 2026 Figma file
  (https://www.figma.com/design/TsBLUuUoHuzy2DyMuN7NuY/DSR-2026?node-id=464-15550), with the
  groups "Privacy Rights: DSAR" and "Workspaces", a user block (its button opens the account `oc-menu` ported from the RoPA OneCore app: profile, organisation, Customize view, Settings → `/settings`, Sign out), and a collapse toggle; plus the
  tenant top bar, hidden since 2026-12-09 (`showTopBar` in `app-shell.ts`). Setup opens `/setup` and expands its sub-pages beneath it (`SETUP_LINKS`: Web
  forms, Workflows, Integrations, Response templates, Subtask templates, Redaction preferences, all
  placeholders under `/setup/…`); it stays expanded on any `/setup` page. The sidebar sets `data-mode="dark"`, so it uses dark-mode `--oc-*` tokens. Its
  links are in `shell/nav.ts`. Chat opens the Chat workspace menu (Figma node 467:17316: back,
  New chat, All chats, and the recent chats): the two menus sit on a track that
  slides left, while the header and user block stay put. Clicking Chat (or New chat) opens `/chat`. Any
  `/chat` or `/chats` URL opens the Chat menu, as does any link with router state
  `{ chatMenu: true }` (Setup's "Start with privacy agent" uses it, so `/setup/agent` opens with the
  Chat menu; the state survives reload). The menu lists pinned chats, then the three most recent,
  from `CHAT_THREADS` in `src/app/data/chats.ts`; the pinned Privacy Agent setup chat links to
  `/setup/agent`. Figma assets with no OneCore icon (logo, chat glyph, activity dots, user chevron) are
  in `public/nav/`. Routes without a page render `pages/placeholder.ts`.
- `/setup`: Setup landing (agent-led or manual setup, program overview, configurations).
- `/setup/agent`: Privacy Agent setup, laid out like the AI-assisted RoPA authoring page
  (https://ai-ropa-corie-onecore.vercel.app/ai-assisted-ropa): page header, then a narrow chat
  (30%) beside a wide workflow draft artifact (70%, `workflow-draft.ts`).
  - The agent's turns are scripted in `STAGES` and streamed with `[ocStream]`.
  - Each stage asks one question in a card docked above the composer: regulations in scope,
    documents, playbook rules, intake agents, systems. Every option starts selected. Typing a
    message accepts the current choices.
  - Each answer fills one of the draft's five sections (scope and deadlines, sources, playbook
    rules, intake channels, request paths). The section shows as updating (a skeleton) for 1.2s
    and scrolls into view; that's the only time a skeleton shows. The section the current question
    fills is focused (accent outline, "Answer in chat" badge, `aria-current="step"`) and the draft
    scrolls to it once the update ends; the rest are tagged "Needs input" with a one-line hint.
  - Request paths are one lane per request type, built from the chosen rules and systems; a type
    with no system shows "No system selected".
  - The artifact header toggles between **Workflow draft** (the sections) and **Flow chart**
    (`flow-chart.ts`, from the DSR 2026 Figma frame "workflow for vercel", node 187:3734).
    - The flow chart is laid out in code from the same answers: Intake → Verify identity →
      opt-out / access / deletion / correction branches (system groups, then the rule steps) →
      Generate response → Deliver.
    - Nodes from the latest answer get an accent outline and an "Updated" tag, and the canvas
      pans to them.
    - While an answer is applied (1.2s) its nodes wait as faint ghosts; when it's confirmed they
      spring in one after another, left to right (`spring-in`, 110ms stagger), and the connectors
      feeding them draw in first. Confirming scope springs the "In scope" pill. Reduced motion
      turns all of this off.
    - Zoom and pan icons are in `public/flow/`.
    - Request-type colours follow the Figma legend (`FLOW_TYPE_COLORS`).
  - When done, the draft is "Ready for review". There's no footer button.
  - Workflow data is in `src/app/data/workflow-draft.ts`, with steps that match the v0 flow chart.
- `/setup/workflows`: Setup › Workflows, laid out like the OneTrust DSAR Workflows list
  (https://qa.1trust.app/dsar/workflows, sign-in needed):
  - header with Create workflow and a "…" menu (Import)
  - two dismissible `oc-alert` notices: a Privacy Agent one (before setup it links to `/setup/agent`;
    once the agent has drafted workflows it says so and filters to them) and new workflow templates
  - an `oc-data-grid` in the app's table pattern (see "Tables" below): view menu (My workflows /
    Privacy Agent drafts / Drafts / Activated), filter row on Status and the people columns, a row
    menu (Open workflow, Activate/Deactivate, local only), dot statuses, and 20 rows a page
  The regulation templates are in `src/app/data/workflows.ts`. When the agent setup finishes it
  publishes one draft workflow per request type through `AgentWorkflows`
  (`src/app/data/agent-workflows.ts`, kept in localStorage); they're listed first, tagged Privacy
  Agent, and open `/setup/agent`. The setup chat then shows a "View workflows" card.
  That card passes router state `{ fromAgent: true }`, and Workflows then shows `oc-loading` for
  2s (`LOADING_MS`) before the list; the flag is cleared from history, so reload skips it.
- `/chat`: Chat home, the Privacy Agent's start screen, opened by Chat in the main menu. Its layout
  follows the AI Governance "Corie" home (https://rod-aig-uat.vercel.app/rod/aig/ai-gov/corie/, right-hand content only):
  - greeting
  - composer (the scope bar under it, with All requests, All sources and Prompt library, was removed
    on 2026-11-24; its options are still in `chat-home.ts` data)
  - shortcuts
  - tabs: High priority tasks / You left open / Privacy Agent handled
  Content is in `src/app/data/chat-home.ts`. The main action is finishing the Privacy Agent setup.
  The first shortcut, "Set up the Privacy Agent", fills the composer with `SETUP_PROMPT` (a
  simulated request naming the regulations, documents, rules, intake agents and systems the demo
  builds the workflow from); sending it opens `/setup/agent` with router state
  `{ chatMenu: true, prompt }`, where the prompt is the first message and the agent's first reply
  answers it. `oc-assistant-suggestion` always shows its `suggestion` as the chip label, so that
  chip keeps the short label and `openShortcut()` writes the prompt into the textarea. The first
  task card links straight to `/setup/agent`. Any other prompt opens `/chats/new`, a placeholder.

- `/chats`: All chats, laid out like the AI Governance "Corie" chats list
  (https://rod-aig-uat.vercel.app/rod/aig/ai-gov/corie/chats/, right-hand content only):
  - breadcrumb and title, with a count of chats and new replies
  - search, an All / New replies / Pinned filter, and a sort menu
  - one row per DSAR chat, showing its opening question, artifact and last activity
  - a row menu with Pin and Delete, which change only the local list

  Chats live in `src/app/data/chats.ts`. Rows open `/chats/<id>` (a placeholder); the pinned
  setup chat opens `/setup/agent`.
- `/command-center`: rebuilt on 2026-12-03 from the DSR 2026 Figma frame "Privacy Rights"
  (node 485:12624), using OneCore components only:
  - SLA warning: `oc-alert` (warning, dismissible) with a tertiary "View all" button beside it
    (the alert has no action slot)
  - page header "Request Queue", then four KPI `oc-card`s branded as AI: OneCore's accent
    gradient (`--oc-accent` → `--oc-accent-highlight`) as a top strip over a faint accent wash,
    a sparkle icon, and an accent "Ask Privacy Agent" button. The button, or a click anywhere on
    the card, opens an `oc-dialog` (lg) with a Privacy Agent chat (`kpi-chat.ts`, built from
    `oc-assistant-*`). The agent streams an opening message stating the KPI and asking what to
    do, then offers that KPI's actions as `oc-assistant-suggestion` chips (a chip with
    `setPromptOnClick=false` does nothing by itself, so its click calls `onSend`). Replies are
    scripted in `STATS[].chat` in `src/app/data/command-center.ts`; used chips drop out, and
    other typed text gets a fallback reply.
  - Request Queue (full width, at the bottom of the page): the app's table pattern (see "Tables"
    below), restyled on 2026-12-04. Saved views in the view menu (`QUEUE_VIEWS`): All requests and
    one per request type (Access / Erasure / Portability / Rectification), then Assigned to me /
    Due within 5 days / Urgent. Request type is a view, not a filter (Kevin, 2026-12-04): the
    filter row is for narrowing a view, on Jurisdiction, Status and Assignee, and starts empty; a checkbox column with a bulk bar whose Assign menu
    reassigns the selected rows, and a row menu (Open request, Assign to me), both local only;
    sortable columns (ID, Requester as row header, Type as outlined badges, Jurisdiction,
    Received as MM/DD/YYYY hh:mm, SLA with a flag disc that turns red within 5 days, Status as
    `oc-status`, and Assignee, hidden by default); sorted by SLA, most urgent first; 10 a page.
    `QUEUE` holds all 47 open requests, matching the page's other counts. Its rows have no time,
    so `formatReceived` derives a stable one from the request number.
    OneCore 1.0.1's grid logs "Deprecation warning: Use setContext()/setDisabled()/
    setTooltip()" console warnings (Workflows does too); they come from the package.
  - Between the KPI cards and the queue: Request Types, SLA Performance, and Jurisdiction &
    Regulations with Quick Actions, in one row and stretched to the same height. They share the
    KPI cards' 4-column grid (Jurisdiction spans columns 3–4; 20px gutters across and down), and
    Jurisdiction's divider sits on the column 3/4 gutter so Quick Actions lines up with the 4th KPI. Their bars are
    `oc-progress`; Quick Actions are secondary `oc-button`s.
  - Platform pulse (`platform-pulse.ts`, added 2026-12-03): a full-width card under those three,
    as wide as the queue. A simulated live view, drawn
    in SVG with a `requestAnimationFrame` loop: requests (dots in the request-type colours)
    arrive from the intake channels (web forms, Privacy Agent, email, intake API), pass the
    stages (each pings and counts up) and go out by secure portal or email; about 30% wait at
    Verify identity, the stage marked slower than usual. Every stage is clickable (an HTML button laid over each
    stage in the SVG, since a drawer trigger must be a real button, with "Details ›" or "See why ›"
    under it) and opens one shared `oc-drawer` showing that stage. Healthy stages show
    `stage-details.ts` (summary, today against usual, a breakdown by channel, system, reviewer or
    delivery method, and the requests there now; copy in `STAGE_DETAILS`). Verify identity, also
    opened by "See why" in the status bar, shows `verify-details.ts` (added 2026-12-09) explaining
    the slowdown: today against
    usual, the causes (choosing one filters the waiting requests), the requests waiting there, and
    suggested fixes. Running a fix is local only: it shows as done and the pulse logs it. The copy
    is `VERIFY_SLOWDOWN` in `src/app/data/command-center.ts`. The card is split 70/30: the flow on
    the left, and on the right the latest five events with an events-per-minute count (the
    heartbeat line was removed on 2026-12-03). Below 900px they stack. It has
    a Pause/Resume button (OneCore has no play icon) and starts paused under reduced motion. The
    channels, stages and outputs are `PULSE_*` in `src/app/data/command-center.ts`.
  - Request Types donut: OneCore has no chart, so it's a custom SVG (`donut-chart.ts`, Kevin
    approved it). Hover or focus a slice to show it in the centre. Type colours (Access blue,
    Erasure pink, Portability yellow, Rectification purple, from `--oc-supportive-*`) are shared
    with the type badges. That order passed the dataviz colour-blind validator; the Figma's own
    hues failed it. Keep it.
  - Not matched in OneCore, so left out: the coloured strips on the stat cards, per-type bar
    colours (`oc-progress` only has intent variants), the two-segment on-time/overdue bar, and
    the tinted Quick Action buttons.

  The data is in `src/app/data/command-center.ts`.

Not built yet: `/setup/flow`, `/intake`, `/requests/4207` (+ `/subtask`,
`/redaction`), `/report` (page images are in `public/report-pages/`). The v0 `/dashboard` is now `/command-center`.

## Tables

Every list table follows the DSAR table sample Kevin gave on 2026-12-04 (view menu, filter row,
row menu): `oc-data-grid` with
- toolbar line 1: a tertiary view menu (`bars` icon) on the left; search, column menu, Refresh
  (shows the grid's `refetching` bar briefly) and Download CSV (`shared/grid-export.ts`) on the right
- toolbar line 2: `app-grid-filter-bar` (`shared/grid-filter-bar.ts`): "+ Add filter" opens an
  `oc-popover` with the grid's own `oc-data-grid-filter` per column, then one removable `oc-tag`
  per chosen value, Hide/Show and Clear all. OneCore's toolbar has only start and end slots, so
  the toolbar takes the class `has-filter-row`, and `styles.scss` lays it out on two lines.
- a "…" row menu column (`actions`, visually hidden header) after the checkbox column
- bold accent links for the record name or ID, and `oc-status` (dot + emphasised label) for status

The Privacy Agent draft's small `<table>` (`workflow-draft.html`) is document content, not a list,
and keeps its own style.

## OneCore

- Docs ship in the package: `npx onecore list`, `npx onecore docs <component>`,
  `npx onecore rules`. The `onecore` MCP server in `.mcp.json` serves the same docs. Guides are
  on the hosted Storybook (for example the Angular setup guide at
  https://onecore.1trust.app/iframe.html?id=guides-engineers-angular-setup--docs&viewMode=docs).
- Upgrade with `npx onecore upgrade-guide`: bump the version, install with npm 11, then run
  `npx ng update @onetrust/onecore --migrate-only --from=<old> --to=<new> --allow-dirty` (plain
  `ng update` would install with npm 10.8). Work through `onecore-upgrade-report.md`, then delete it.
- Import from per-component entry points (`@onetrust/onecore/button`), never the package root.
- Foundation styles load in `src/styles.scss` with `@use '@onetrust/onecore/foundation/styles' as oc`
  and `@include oc.base` on `html`.
- Icons are tree-shaken: register each one in `provideOcIcons` in `src/app/app.config.ts`, importing
  from `@onetrust/onecore/icon`. An unregistered icon renders nothing. In buttons, put the icon in
  `slot="leading"` or `slot="trailing"`.
- Style with `--oc-*` tokens only, including font weights (`--oc-font-weight-emphasis`, not `500`).
  `--oc-muted` is dark; for light surfaces use `--oc-secondary` or `--oc-secondary-light-hover`.
- Since 1.0 OneCore has `oc-data-grid` (tables), `oc-tabs`, `oc-drawer`, `oc-stepper`,
  `oc-breadcrumbs`, `oc-alert` and `oc-toast`: use them for the remaining screens. It still has no
  side nav or page header component; those are native HTML styled with tokens (`src/app/shell/`).
- If the dev server logs `NG0203: inputFunction() can only be used within an injection context`
  right after a new OneCore entry point is first imported, Vite re-bundled its deps mid-session;
  reload the page (or stop the server and delete `.angular/cache`).
- AI conversation UI: `oc-assistant-*` components, with `[ocStream]` (needs
  `provideChoreography()`, already registered).

## Git

Kevin pushes from GitHub Desktop; command-line git has no GitHub credentials. Confirm before any
push, and after each commit remind him to Push origin.
