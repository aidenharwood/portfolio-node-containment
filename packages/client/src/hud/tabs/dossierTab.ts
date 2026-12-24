import type { SelfState } from '@containment/shared';
import type { GameConnection } from '../../net/gameConnection.ts';
import { h, replaceChildren } from '../../ui/dom.ts';
import { primaryGesture } from '../../ui/viewport.ts';
import { confirmButton } from '../settingsWindow.ts';
import type { PanelTab } from '../sidePanel.ts';

export function createDossierTab(connection: GameConnection): PanelTab {
  const who = h('div', { className: 'session-who' });
  const element = h('div', { className: 'tab-session' },
    who,
    h('button', { className: 'button wide', type: 'button', onclick: () => connection.send({ type: 'character.leaveWorld' }) }, 'Change operative'),
    confirmButton('Sign out', `${primaryGesture()} again to sign out`, () => connection.send({ type: 'auth.logout' })),
  );
  return {
    id: 'dossier',
    label: 'Dossier',
    icon: 'dossier',
    element,
    update(self: SelfState) {
      replaceChildren(who, h('p', { className: 'session-name' }, self.name), h('p', { className: 'tab-hint' }, `Combat level ${self.combatLevel}`));
    },
  };
}
