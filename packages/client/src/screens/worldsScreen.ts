import type { Realm } from '@containment/shared';
import { createBackdrop } from '../ui/backdrop.ts';
import { h, type Screen } from '../ui/dom.ts';

export function createWorldsScreen(enter: (realm: Realm) => void, logout: () => void): Screen {
  const backdrop = createBackdrop();
  const card = (realm: Realm, title: string, label: string, details: string) =>
    h('button', { className: 'realm-card panel ' + realm, onclick: () => enter(realm) },
      h('img', { src: '/' + realm + '.png', alt: '' }),
      h('span', { className: 'eyebrow' }, label),
      h('strong', {}, title),
      h('span', {}, details),
      h('span', { className: 'realm-enter' }, 'View roster  →'),
    );
  const element = h('div', { className: 'screen roster-screen realm-screen' }, backdrop.element,
    h('main', { className: 'realm-layout' },
      h('header', { className: 'screen-header' },
        h('div', {}, h('p', { className: 'eyebrow' }, 'Containment Online'), h('h1', {}, 'Choose a world')),
        h('button', { className: 'button ghost', onclick: logout }, 'Sign out')),
      h('div', { className: 'realm-grid' },
        card('span', 'The Span', 'Original world', 'Return to the original coast with your existing characters and gear.'),
        card('breakwater', 'Breakwater', 'New map · Prototype', 'Begin on Ember Shoal. Train with the lighthouse keeper and uncover the signal beneath Mirror Reef.')),
      h('p', { className: 'realm-caption' }, 'Your login works in both worlds. Characters, progress and markets stay in the world you choose.'),
    ));
  return { element, unmount: () => backdrop.dispose() };
}
