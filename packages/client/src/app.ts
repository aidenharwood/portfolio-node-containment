import { flightScreen } from './kitefall/screen.ts';
import { createGrainholmScreen } from './grainholm/screen.ts';
import { CLIENT_REALM, type Realm, type CharacterSummary } from '@containment/shared';
import type { GameConnection } from './net/gameConnection.ts';
import { createWorldsScreen } from './screens/worldsScreen.ts';
import { createCreatorScreen } from './screens/creatorScreen.ts';
import { createGameScreen } from './screens/gameScreen.ts';
import { createLoginScreen } from './screens/loginScreen.ts';
import { createRosterScreen } from './screens/rosterScreen.ts';
import { tokenStore } from './state/tokenStore.ts';
import { WorldState } from './state/worldState.ts';
import { h, type Screen } from './ui/dom.ts';

type ScreenName = 'worlds' | 'login' | 'roster' | 'creator' | 'game' | 'connecting' | 'grainholm';

export interface AppNavigator {
  readonly connection: GameConnection;
  readonly world: WorldState;
  readonly username: string;
  showWorlds(): void;
  showRoster(): void;
  showCreator(): void;
}

export class App implements AppNavigator {
  readonly connection: GameConnection;
  readonly world: WorldState;
  username = '';
  private readonly root: HTMLElement;
  private screen: Screen | null = null;
  private screenName: ScreenName = 'connecting';
  private roster: readonly CharacterSummary[] = [];
  private maxCharacters = 0;
  private resuming = false;

  constructor(root: HTMLElement, connection: GameConnection) {
    this.root = root;
    this.connection = connection;
    this.world = new WorldState(connection);
  }

  async start(): Promise<void> {
    this.listen();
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
    this.mount('roster', createRosterScreen(this, this.roster, this.maxCharacters));
  }

  showCreator(): void {
    this.mount('creator', createCreatorScreen(this, this.roster.length > 0));
  }

  showWorlds(): void {
    history.replaceState(null, '', location.pathname);
    this.mount('worlds', createWorldsScreen(realm => this.enterRealm(realm), () => this.showGrainholm(), () => this.connection.send({ type: 'auth.logout' })));
  }

  showGrainholm(): void {
    const url = new URL(location.href);
    url.searchParams.set('world', 'grainholm');
    history.replaceState(null, '', url);
    this.mount('grainholm', createGrainholmScreen(() => this.showWorlds()));
  }

  private enterRealm(realm: Realm): void {
    // A full navigation replaces both the socket and all cached terrain workers.
    const url = new URL(location.href);
    url.searchParams.set('world', realm === 'breakwater' ? 'meridian' : realm);
    if (realm !== CLIENT_REALM) {
      location.assign(url);
      return;
    }
    history.replaceState(null, '', url);
    if (this.roster.length === 0) this.showCreator();
    else this.showRoster();
  }

  private listen(): void {
    this.connection.on('auth.accepted', ({ token, username }) => {
      this.resuming = false;
      this.username = username;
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
      history.replaceState(null, '', location.pathname);
      if (CLIENT_REALM === 'breakwater') location.reload();
      else this.showLogin();
    });
    this.connection.on('character.roster', ({ characters, maxCharacters }) => {
      this.roster = characters;
      this.maxCharacters = maxCharacters;
      const selected = new URL(location.href).searchParams.get('world');
      if (selected === 'kitefall') {
        this.mount('worlds', flightScreen(this.connection, () => this.enterRealm('span'), true));
      } else if (selected === 'grainholm') {
        if (this.screenName !== 'grainholm') this.showGrainholm();
      } else if (selected === 'meridian') this.enterRealm('breakwater');
      else if (selected === 'breakwater' || selected === 'span') this.enterRealm(selected);
      else this.showWorlds();
    });
    this.connection.on('world.entered', () => {
      if (this.screenName !== 'game') this.mount('game', createGameScreen(this));
    });
    this.connection.onStatus((status) => {
      if (status === 'closed' && this.screenName !== 'grainholm') this.mount('connecting', statusScreen('Connection to world lost.', true));
    });
  }

  private mount(name: ScreenName, screen: Screen): void {
    this.screen?.unmount();
    this.root.replaceChildren(screen.element);
    this.screen = screen;
    this.screenName = name;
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
