import type { Realm } from '@containment/shared';
import { createBackdrop } from '../ui/backdrop.ts';
import { h, type Screen } from '../ui/dom.ts';

export function createWorldsScreen(enter: (realm: Realm) => void, explore: () => void, logout: () => void): Screen {
  const backdrop = createBackdrop();
  const card = (realm: Realm, title: string, label: string, details: string) =>
    h('button', { className: 'realm-card panel ' + realm, onclick: () => enter(realm) },
      h('img', { src: realm === 'breakwater' ? '/site-09.webp' : '/span.png', alt: '' }),
      h('span', { className: 'eyebrow' }, label),
      h('strong', {}, title),
      h('span', {}, details),
      h('span', { className: 'realm-enter' }, 'View roster  →'),
    );
  const experiment = h('button', { className: 'realm-card panel experimental', onclick: explore },
    h('img', { src: '/grainholm.webp', alt: '' }),
    h('span', { className: 'realm-text' },
      h('span', { className: 'eyebrow' }, 'Experimental · point cloud'),
      h('strong', {}, 'Grainholm'),
      h('span', {}, 'An island stored as points instead of polygons. Walk it, then shrink: every grain is made of grains.'),
      h('span', { className: 'realm-enter' }, 'Explore  →')));
  const element = h('div', { className: 'screen roster-screen realm-screen' }, backdrop.element,
    h('main', { className: 'realm-layout' },
      h('header', { className: 'screen-header' },
        h('div', {}, h('p', { className: 'eyebrow' }, 'Containment Online'), h('h1', {}, 'Choose a world')),
        h('button', { className: 'button ghost', onclick: logout }, 'Sign out')),
      h('div', { className: 'realm-grid' },
        card('span', 'The Span', 'Original world', 'Return to the original coast with your existing characters and gear.'),
        card('breakwater', 'Breakwater', 'Calder City', 'Start at Site 09. Ride the night tram between four districts and investigate the facilities beneath them.'),
        experiment),
      h('p', { className: 'realm-caption' }, 'One login. Each world has its own characters, progress and market. Grainholm needs no character and keeps no progress.'),
    ));
  return { element, unmount: () => backdrop.dispose() };
}
