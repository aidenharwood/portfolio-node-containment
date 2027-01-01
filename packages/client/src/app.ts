import type { CharacterSummary } from '@containment/shared';
import { cacheOpen } from './cache/library.ts';
import { loadCache } from './cache/loading.ts';
import type { GameConnection } from './net/gameConnection.ts';
import { drawsWithNodes } from './render/gpu/choice.ts';
import { OperativeStage } from './render/stage/operativeStage.ts';
import { chunkMesherPool } from './render/world/chunkMesher.ts';
import { createCreatorScreen } from './screens/creatorScreen.ts';
import { createGameScreen } from './screens/gameScreen.ts';
import { createLoginScreen } from './screens/loginScreen.ts';
import { createRosterScreen } from './screens/rosterScreen.ts';
import { tokenStore } from './state/tokenStore.ts';
import { WorldState } from './state/worldState.ts';
import { h, type Screen } from './ui/dom.ts';

type ScreenName = 'login' | 'roster' | 'creator' | 'game' | 'connecting';

export interface AppNavigator {
  readonly connection: GameConnection;
  readonly world: WorldState;
  readonly username: string;
  readonly developer: boolean;
  readonly stage: OperativeStage;
  logout(): void;
  showRoster(): void;
  showCreator(): void;
}

export class App implements AppNavigator {
  readonly connection: GameConnection;
  readonly world: WorldState;
  username = '';
  developer = false;
  private readonly root: HTMLElement;
  private screen: Screen | null = null;
  private screenName: ScreenName = 'connecting';
  private roster: readonly CharacterSummary[] = [];
  private maxCharacters = 0;
  private resuming = false;
  private operativeStage: OperativeStage | null = null;

  constructor(root: HTMLElement, connection: GameConnection) {
    this.root = root;
    this.connection = connection;
    this.world = new WorldState(connection);
  }

  get stage(): OperativeStage {
    return (this.operativeStage ??= new OperativeStage());
  }

  async start(): Promise<void> {
    this.listen();
    loadCache().catch(() => undefined);
    chunkMesherPool();
    this.mount('connecting', statusScreen('Establishing secure uplink…'));
    try {
      await this.connection.connect();
    } catch {
      this.mount('connecting', statusScreen('Uplink failed. The game server is unreachable.', true));
      return;
    }
    const token = tokenStore.read();
    if (token) {
      this.resuming = true;
      this.connection.send({ type: 'auth.resume', token });
    } else {
      this.showLogin();
    }
  }

  showLogin(): void {
    this.mount('login', createLoginScreen(this.connection));
  }

  showRoster(): void {
    this.onceLoaded(() => this.mount('roster', createRosterScreen(this, this.roster, this.maxCharacters)));
  }

  showCreator(): void {
    this.onceLoaded(() => this.mount('creator', createCreatorScreen(this, this.roster.length > 0)));
  }

  private onceLoaded(show: () => void): void {
    if (cacheOpen()) {
      this.drawnBy(show);
      return;
    }
    this.mount('connecting', statusScreen('Loading New Meridian…'));
    const waiting = this.screen;
    loadCache().then(
      () => this.screen === waiting && this.drawnBy(show),
      () => this.screen === waiting && this.mount('connecting', statusScreen('New Meridian could not be loaded. Check your connection.', true)),
    );
  }

  private drawnBy(show: () => void): void {
    try {
      show();
    } catch (error) {
      if (drawsWithNodes() || document.createElement('canvas').getContext('webgl2')) throw error;
      this.mount('connecting', statusScreen('New Meridian needs WebGL, which is switched off in this browser. In Lockdown Mode, exclude this site and reload.', true));
    }
  }

  logout(): void {
    this.connection.send({ type: 'auth.logout' });
  }

  private listen(): void {
    this.connection.on('auth.accepted', ({ token, username, developer }) => {
      this.resuming = false;
      this.username = username;
      this.developer = developer === true;
      tokenStore.write(token);
    });
    this.connection.on('auth.rejected', () => {
      if (!this.resuming) return;
      this.resuming = false;
      tokenStore.clear();
      this.showLogin();
    });
    this.connection.on('auth.loggedOut', () => {
      tokenStore.clear();
      this.showLogin();
    });
    this.connection.on('character.roster', ({ characters, maxCharacters }) => {
      this.roster = characters;
      this.maxCharacters = maxCharacters;
      if (characters.length === 0) this.showCreator();
      else this.showRoster();
    });
    this.connection.on('world.entered', () => {
      if (this.screenName === 'game') return;
      const handover = this.operativeStage?.handOver() ?? null;
      this.operativeStage = null;
      this.mount('game', createGameScreen(this, handover));
    });
    this.connection.onStatus((status) => {
      if (status === 'closed') this.mount('connecting', statusScreen('Connection to world lost.', true));
    });
  }

  private mount(name: ScreenName, screen: Screen): void {
    this.screen?.unmount();
    this.root.replaceChildren(screen.element);
    this.screen = screen;
    this.screenName = name;
    if (name !== 'roster' && name !== 'creator') this.strikeStage();
  }

  private strikeStage(): void {
    this.operativeStage?.dispose();
    this.operativeStage = null;
  }
}

function statusScreen(message: string, offerReload = false): Screen {
  const element = h(
    'div',
    { className: 'screen status-screen' },
    h('div', { className: 'status-card panel' }, h('div', { className: 'status-spinner' }), h('p', {}, message), offerReload && h('button', { className: 'button primary', onclick: () => location.reload() }, 'Reconnect')),
  );
  return { element, unmount: () => undefined };
}
