import { library } from '../cache/library.ts';
import { loadCache } from '../cache/loading.ts';
import { h, replaceChildren } from '../ui/dom.ts';
import { SHELVES, type Exhibit } from './exhibits.ts';
import { Stage } from './stage.ts';

const COUNT = new Intl.NumberFormat('en-GB');
const kilobytes = (bytes: number): string => `${(bytes / 1024).toFixed(1)} KB`;

function browse(root: HTMLElement): void {
  const { archive } = library();
  const wanted = new URLSearchParams(location.search);
  const stage = new Stage();
  const list = h('div', { className: 'entries', role: 'listbox', ariaLabel: 'Entries' });
  const facts = h('p', { className: 'facts', role: 'status' });
  const actions = h('div', { className: 'actions' });
  const search = h('input', { type: 'search', placeholder: 'Find by name', ariaLabel: 'Find by name', value: wanted.get('find') ?? '' });
  let shelf = SHELVES.find(({ name }) => name === wanted.get('shelf')) ?? SHELVES[0]!;

  const show = (exhibit: Exhibit, action?: string): void => {
    const { faces, bytes, actions: moves } = stage.show(exhibit, action);
    facts.textContent = [exhibit.name, bytes ? kilobytes(bytes) : null, faces ? `${COUNT.format(faces)} faces` : null].filter(Boolean).join(' · ');
    replaceChildren(actions, ...moves.map((move) => h('button', { type: 'button', ariaPressed: String(move === stage.action), onclick: () => show(exhibit, move) }, move)));
    for (const entry of list.children) entry.setAttribute('aria-selected', String(entry.textContent === exhibit.name));
    history.replaceState(null, '', `?${new URLSearchParams({ shelf: shelf.name, entry: exhibit.name, ...(stage.action ? { action: stage.action } : {}) })}`);
  };

  const fill = (): Exhibit[] => {
    const found = shelf.exhibits().filter(({ name }) => name.toLowerCase().includes(search.value.trim().toLowerCase()));
    replaceChildren(list, ...found.map((exhibit) => h('button', { type: 'button', role: 'option', onclick: () => show(exhibit) }, exhibit.name)));
    return found;
  };

  const tabs = h('nav', { className: 'shelves', ariaLabel: 'Shelves' });
  const open = (next: (typeof SHELVES)[number]): void => {
    shelf = next;
    replaceChildren(tabs, ...SHELVES.map((each) => h('button', { type: 'button', ariaPressed: String(each === shelf), onclick: () => open(each) }, `${each.name} ${each.exhibits().length}`)));
    const found = fill();
    const first = found.find(({ name }) => name === wanted.get('entry')) ?? found[0];
    if (first) show(first, wanted.get('action') ?? undefined);
    wanted.delete('entry');
    wanted.delete('action');
  };
  search.addEventListener('input', fill);

  replaceChildren(root,
    h('header', {}, h('h1', {}, 'Content cache'), h('p', {}, `${kilobytes(archive.bytes.length)} unpacked, ${COUNT.format(archive.groups('models').length)} models`), tabs),
    h('aside', {}, search, list),
    h('section', {}, actions, stage.element, facts),
  );
  open(shelf);
}

const root = document.getElementById('cache') as HTMLElement;
loadCache().then(() => browse(root), (error: unknown) => {
  root.textContent = `The content cache could not be loaded. ${error instanceof Error ? error.message : String(error)}`;
});
