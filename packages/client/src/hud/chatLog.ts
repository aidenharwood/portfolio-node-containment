import { CHAT_HELP, parseChatInput, type ChatChannel, type ChatCommand, type NoticeTone } from '@containment/shared';
import type { GameConnection } from '../net/gameConnection.ts';
import type { SocialState } from '../state/socialState.ts';
import { h } from '../ui/dom.ts';
import { isCoarsePointer, isCompactLayout } from '../ui/viewport.ts';

export interface ChatLineAction {
  readonly label: string;
  run(): void;
}

export type ChatLine = {
  readonly channel: ChatChannel | 'examine' | 'notice';
  readonly author?: string;
  readonly recipient?: string;
  readonly text: string;
  readonly tone?: NoticeTone;
  readonly actions?: readonly ChatLineAction[];
  readonly live?: () => boolean;
};

type Filter = 'all' | 'game' | 'chat' | 'party' | 'whisper';

const MAX_LINES = 150;
const TOAST_MS = 4500;
const MAX_TOASTS = 3;
const TOASTED = new Set<ChatLine['channel']>(['examine', 'notice', 'whisper', 'party']);
const STICK_SLACK_PX = 24;

const CONVERSATION = new Set<ChatLine['channel']>(['local', 'site', 'party', 'whisper']);

const FILTERS: Readonly<Record<Filter, { readonly label: string; readonly shows: (line: ChatLine) => boolean }>> = {
  all: { label: 'All', shows: () => true },
  game: { label: 'Game', shows: (line) => !CONVERSATION.has(line.channel) },
  chat: { label: 'Chat', shows: (line) => line.channel === 'local' || line.channel === 'site' },
  party: { label: 'Party', shows: (line) => line.channel === 'party' },
  whisper: { label: 'DMs', shows: (line) => line.channel === 'whisper' },
};

const FILTER_IDS = Object.keys(FILTERS) as Filter[];

const liveActions = new WeakMap<HTMLElement, () => boolean>();

const disableActions = (container: Element): void => {
  container.querySelectorAll('button').forEach((button) => (button.disabled = true));
};

export class ChatLog {
  readonly element: HTMLElement;
  readonly toasts: HTMLElement;
  private readonly log: HTMLElement;
  private stuckToEnd = true;
  private readonly logObserver = new ResizeObserver(() => {
    if (this.stuckToEnd) this.log.scrollTop = this.log.scrollHeight;
  });
  private readonly input: HTMLInputElement;
  private readonly collapseToggle: HTMLButtonElement;
  private expandListener: (() => void) | null = null;
  private readonly lines: ChatLine[] = [];
  private filter: Filter = 'all';
  private readonly unsubscribers: (() => void)[];
  private readonly connection: GameConnection;

  constructor(connection: GameConnection, social: SocialState) {
    this.connection = connection;
    this.log = h('div', { className: 'chat-log', role: 'log', ariaLive: 'polite' });
    this.toasts = h('div', { className: 'chat-toasts', role: 'status' });
    this.input = h('input', { className: 'chat-input', ariaLabel: 'Message', maxLength: 200, placeholder: isCoarsePointer() ? 'Tap to speak · /help' : 'Enter to chat  ·  /help for commands' });
    const form = h('form', { className: 'chat-form' }, h('span', { className: 'chat-prompt', ariaHidden: 'true' }, '›_'), this.input);
    form.onsubmit = (event) => {
      event.preventDefault();
      const command = parseChatInput(this.input.value);
      if (command) this.run(command);
      this.input.value = '';
      this.input.blur();
    };

    const tabs = FILTER_IDS.map((filter) =>
      h('button', {
        className: `chat-tab${filter === this.filter ? ' active' : ''}`,
        type: 'button',
        role: 'tab',
        ariaSelected: String(filter === this.filter),
        onclick: () => {
          this.filter = filter;
          tabs.forEach((tab, index) => {
            tab.classList.toggle('active', FILTER_IDS[index] === filter);
            tab.ariaSelected = String(FILTER_IDS[index] === filter);
          });
          if (this.isCollapsed()) this.setCollapsed(false);
          this.redraw();
        },
      }, FILTERS[filter].label),
    );

    this.collapseToggle = h('button', {
      className: 'chat-collapse',
      type: 'button',
      onclick: () => this.setCollapsed(!this.element.classList.contains('collapsed')),
    });

    this.element = h('section', { className: 'hud-chat' }, h('div', { className: 'chat-panel panel' }, h('div', { className: 'chat-tabs', role: 'tablist' }, ...tabs, this.collapseToggle), this.log, form));
    this.setCollapsed(isCompactLayout());
    this.log.addEventListener('scroll', () => {
      this.stuckToEnd = this.isScrolledToEnd();
    });
    this.logObserver.observe(this.log);
    this.unsubscribers = [
      social.onChange(() => this.refreshActions()),
      connection.on('chat.message', (message) => this.push(message)),
      connection.on('notice', ({ tone, text }) => this.push({ channel: 'notice', tone, text })),
      connection.on('encounter.phase', ({ announce }) => this.push({ channel: 'notice', tone: 'warning', text: announce })),
      connection.on('error', ({ message }) => this.push({ channel: 'notice', tone: 'warning', text: message })),
      connection.on('party.invited', ({ inviterId, inviterName }) => this.push({
        channel: 'party',
        text: `${inviterName} invited you to their party.`,
        live: () => social.pendingInvites.some((invite) => invite.inviterId === inviterId),
        actions: [
          { label: 'Accept', run: () => social.respond(inviterId, true) },
          { label: 'Decline', run: () => social.respond(inviterId, false) },
        ],
      })),
    ];
  }

  push(line: ChatLine): void {
    this.lines.push(line);
    if (this.lines.length > MAX_LINES) this.lines.shift();
    if (FILTERS[this.filter].shows(line)) {
      const pinned = this.isScrolledToEnd();
      this.log.append(renderLine(line));
      while (this.log.childElementCount > MAX_LINES) this.log.firstElementChild?.remove();
      if (pinned) this.log.scrollTop = this.log.scrollHeight;
    }
    if (this.isCollapsed()) {
      this.collapseToggle.classList.add('unread');
      if (TOASTED.has(line.channel) && !line.actions?.length) this.toast(line);
    }
  }

  isCollapsed(): boolean {
    return this.element.classList.contains('collapsed');
  }

  onExpand(listener: () => void): void {
    this.expandListener = listener;
  }

  private isScrolledToEnd(): boolean {
    return this.log.scrollHeight - this.log.scrollTop - this.log.clientHeight <= STICK_SLACK_PX;
  }

  private toast(line: ChatLine): void {
    const toast = renderLine(line);
    toast.classList.add('chat-toast');
    this.toasts.append(toast);
    while (this.toasts.childElementCount > MAX_TOASTS) this.toasts.firstElementChild?.remove();
    window.setTimeout(() => toast.remove(), TOAST_MS);
  }

  focusInput(prefill = ''): void {
    this.setCollapsed(false);
    if (prefill) this.input.value = prefill;
    this.input.focus();
    this.input.setSelectionRange(this.input.value.length, this.input.value.length);
  }

  isTyping(): boolean {
    return document.activeElement === this.input;
  }

  dispose(): void {
    this.unsubscribers.forEach((unsubscribe) => unsubscribe());
    this.logObserver.disconnect();
  }

  private refreshActions(): void {
    this.log.querySelectorAll<HTMLElement>('.chat-actions').forEach((actions) => {
      const live = liveActions.get(actions);
      if (live && !live()) disableActions(actions);
    });
  }

  private run(command: ChatCommand): void {
    switch (command.kind) {
      case 'say':
        this.connection.send({ type: 'chat.say', text: command.text.slice(0, 160), channel: command.channel });
        return;
      case 'whisper':
        this.connection.send({ type: 'chat.whisper', to: command.to.slice(0, 64), text: command.text.slice(0, 160) });
        return;
      case 'reply': {
        const last = this.lines.findLast((line) => line.channel === 'whisper' && line.author);
        if (!last?.author) {
          this.push({ channel: 'notice', tone: 'warning', text: 'Nobody has whispered to you yet.' });
          return;
        }
        this.connection.send({ type: 'chat.whisper', to: last.author, text: command.text.slice(0, 160) });
        return;
      }
      case 'invite':
        this.connection.send({ type: 'party.invite', name: command.name.slice(0, 64) });
        return;
      case 'friend':
        this.connection.send({ type: 'friends.add', name: command.name.slice(0, 64) });
        return;
      case 'leaveParty':
        this.connection.send({ type: 'party.leave' });
        return;
      case 'help':
        for (const text of CHAT_HELP) this.push({ channel: 'system', text });
        return;
      case 'unknown':
        this.push({ channel: 'notice', tone: 'warning', text: `Unknown command /${command.command}. Type /help for the list.` });
        return;
    }
  }

  setCollapsed(collapsed: boolean): void {
    const expanding = !collapsed && this.isCollapsed();
    this.element.classList.toggle('collapsed', collapsed);
    if (expanding) this.expandListener?.();
    this.collapseToggle.ariaLabel = collapsed ? 'Show chat' : 'Hide chat';
    this.collapseToggle.ariaExpanded = String(!collapsed);
    if (collapsed) return;
    this.collapseToggle.classList.remove('unread');
    this.toasts.replaceChildren();
    this.log.scrollTop = this.log.scrollHeight;
  }

  private redraw(): void {
    this.log.replaceChildren(...this.lines.filter(FILTERS[this.filter].shows).map(renderLine));
    this.log.scrollTop = this.log.scrollHeight;
  }
}

function authorLabel(line: ChatLine): string | null {
  if (line.channel === 'whisper') return line.recipient ? `To ${line.recipient}: ` : `From ${line.author}: `;
  if (!line.author) return null;
  if (line.channel === 'party') return `[Party] ${line.author}: `;
  if (line.channel === 'site') return `[Site] ${line.author}: `;
  return `${line.author}: `;
}

function renderLine(line: ChatLine): HTMLElement {
  const author = authorLabel(line);
  const actions = line.actions?.map((action) => {
    const button = h('button', { className: 'chat-action', type: 'button' }, action.label);
    button.onclick = () => {
      action.run();
      if (button.parentElement) disableActions(button.parentElement);
    };
    return button;
  });
  const actionRow = actions && actions.length > 0 ? h('span', { className: 'chat-actions' }, ...actions) : null;
  if (actionRow && line.live) {
    liveActions.set(actionRow, line.live);
    if (!line.live()) disableActions(actionRow);
  }
  return h('p', { className: `chat-line channel-${line.channel}${line.tone ? ` tone-${line.tone}` : ''}` },
    author && h('span', { className: 'chat-author' }, author),
    line.text,
    actionRow);
}
