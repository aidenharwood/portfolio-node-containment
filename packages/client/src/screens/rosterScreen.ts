import { equippedItemIds, GAME_CONTENT, type CharacterSummary } from '@containment/shared';
import type { AppNavigator } from '../app.ts';
import { barefacedGear, latestFile, placeLine, placeOf, sinceLabel } from '../state/operativeFile.ts';
import { createChoiceGroup } from '../ui/choiceGroup.ts';
import { h, replaceChildren, type Screen } from '../ui/dom.ts';
import { createHeadPortrait } from '../ui/headPortrait.ts';
import { operativesHeader, stageWindow } from './operativesFrame.ts';

const PORTRAIT_SIZE = 64;

export function createRosterScreen(app: AppNavigator, roster: readonly CharacterSummary[], maxCharacters: number): Screen {
  const { stage } = app;
  const window = stageWindow(stage);
  const dialog = h('div', { className: 'roster-delete-backdrop', hidden: true });
  const title = h('div', { className: 'operative-title' });
  const deployError = h('p', { className: 'form-error', role: 'alert' });
  const deployButton = h('button', { className: 'button primary deploy-button', type: 'button' }, 'Deploy');
  const footer = h('footer', { className: 'file-footer' });
  let selected = latestFile(roster)!;
  let deploying = false;

  const setDeploying = (pending: boolean): void => {
    deploying = pending;
    deployButton.disabled = pending;
    deployButton.textContent = pending ? 'Deploying…' : 'Deploy';
    stage.depart(pending);
  };

  const deploy = (): void => {
    if (deploying) return;
    deployError.textContent = '';
    setDeploying(true);
    app.connection.send({ type: 'character.select', characterId: selected.id });
  };

  const show = (character: CharacterSummary): void => {
    selected = character;
    deployError.textContent = '';
    stage.present({ appearance: character.appearance, gear: equippedItemIds(character.equipment), location: character.location });
    replaceChildren(title,
      h('h2', { className: 'hero-name' }, character.name),
      h('p', { className: 'operative-place' }, h('strong', {}, `Lv ${character.combatLevel}`), placeLine(placeOf(GAME_CONTENT, character.location))),
    );
    replaceChildren(footer,
      h('span', {}, `Last played ${sinceLabel(character.lastPlayedAt, Date.now())}`),
      h('button', { className: 'file-delete', type: 'button', ariaLabel: `Delete ${character.name}`, onclick: () => confirmDelete(character) }, 'Delete file'),
    );
  };

  const confirmDelete = (character: CharacterSummary): void => {
    const opener = document.activeElement;
    const input = h('input', { className: 'roster-delete-input', type: 'text', placeholder: character.name, autocomplete: 'off' });
    const close = (): void => {
      dialog.hidden = true;
      replaceChildren(dialog);
      if (opener instanceof HTMLElement) opener.focus();
    };
    const submit = (): void => app.connection.send({ type: 'character.delete', characterId: character.id, confirmName: input.value });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') submit();
      if (event.key === 'Escape') close();
    });
    replaceChildren(dialog,
      h('div', { className: 'roster-delete panel', role: 'alertdialog', ariaLabel: 'Delete personnel file' },
        h('h3', {}, `Delete ${character.name}?`),
        h('p', {}, 'This permanently deletes the operative, their gear, storage and quest progress. It cannot be undone.'),
        h('label', { className: 'roster-delete-label' }, h('span', {}, 'Type ', h('strong', {}, character.name), ' to confirm'), input),
        h('p', { className: 'roster-delete-error', role: 'alert' }),
        h('div', { className: 'roster-delete-actions' },
          h('button', { className: 'button ghost', type: 'button', onclick: close }, 'Cancel'),
          h('button', { className: 'button danger', type: 'button', onclick: submit }, 'Delete permanently'),
        ),
      ),
    );
    dialog.hidden = false;
    input.focus();
  };

  const files = createChoiceGroup({
    label: 'Your operatives',
    className: 'file-list',
    selected: selected.id,
    choices: roster.map((character) => {
      const portrait = createHeadPortrait(PORTRAIT_SIZE);
      portrait.show(character.appearance, barefacedGear(character.equipment));
      const { district } = placeOf(GAME_CONTENT, character.location);
      return {
        value: character.id,
        label: `${character.name}, level ${character.combatLevel}, ${district}`,
        content: [portrait.element, h('span', { className: 'file-text' }, h('strong', {}, character.name), h('span', {}, `Lv ${character.combatLevel} · ${district}`))],
      };
    }),
    onSelect: (id) => {
      const character = roster.find((candidate) => candidate.id === id);
      if (character && character !== selected && !deploying) show(character);
    },
  });
  files.element.addEventListener('dblclick', (event) => {
    if (event.target instanceof Element && event.target.closest('.choice')) deploy();
  });
  files.element.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    deploy();
  });
  deployButton.onclick = deploy;

  const stopRejections = app.connection.on('character.rejected', ({ errors }) => {
    const message = dialog.querySelector('.roster-delete-error');
    if (message) message.textContent = errors.join(' ');
  });
  const stopErrors = app.connection.on('error', ({ message }) => {
    if (!deploying) return;
    setDeploying(false);
    deployError.textContent = message;
  });

  const spare = maxCharacters - roster.length;
  const element = h('div', { className: 'screen operatives-screen roster-screen' },
    stage.element,
    h('div', { className: 'operatives-layout' },
      operativesHeader('Select operative', app.username, h('button', { className: 'button ghost small', type: 'button', onclick: () => app.logout() }, 'Sign out')),
      h('nav', { className: 'file-rail', ariaLabel: 'Personnel files' },
        files.element,
        spare > 0 && h('button', { className: 'file-new', type: 'button', onclick: () => app.showCreator() },
          h('span', { className: 'file-new-plus', ariaHidden: 'true' }, '+'),
          h('span', { className: 'file-text' }, h('strong', {}, 'New operative'), h('span', {}, `${spare} of ${maxCharacters} files free`)),
        ),
      ),
      window.element,
      h('div', { className: 'operative-hero' }, title, h('div', { className: 'operative-deploy' }, deployButton, deployError, footer)),
    ),
    dialog,
  );

  show(selected);
  queueMicrotask(() => files.element.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true }));

  return {
    element,
    unmount: () => {
      stopRejections();
      stopErrors();
    },
  };
}
