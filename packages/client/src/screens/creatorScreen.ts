import {
  AUGMENTS,
  BODY_TYPES,
  CHARACTER_NAME_RULES,
  characterDraftErrors,
  characterNameError,
  createDefaultDraft,
  EYE_COLORS,
  FACE_MARKS,
  GAME_CONTENT,
  GEAR_MOTIF_INFO,
  GEAR_MOTIFS,
  HAIR_COLORS,
  HAIR_STYLES,
  HEIGHT_RANGE,
  labelFor,
  PHYSIQUES,
  PRONOUN_SET_IDS,
  PRONOUN_SETS,
  randomAppearance,
  SKILL_IDS,
  SKILL_INFO,
  SKIN_TONES,
  type CharacterAppearance,
  type CharacterDraft,
  type GearMotif,
} from '@containment/shared';
import type { AppNavigator } from '../app.ts';
import { lineIcon, skillIcon } from '../hud/skillIcons.ts';
import { itemIconUrl } from '../render/items/itemSprites.ts';
import type { StageShot } from '../render/stage/framing.ts';
import { fittingFor, placeOf } from '../state/operativeFile.ts';
import { createChoiceGroup, steppedIndex, type ChoiceGroup } from '../ui/choiceGroup.ts';
import { h, type Screen } from '../ui/dom.ts';
import { createHeadPortrait } from '../ui/headPortrait.ts';
import { objectiveCard, operativesHeader, stageWindow } from './operativesFrame.ts';

type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type OptionKey = Exclude<keyof CharacterAppearance, 'uniform' | 'height'>;
type Outfit = 'issue' | GearMotif;

interface LookField {
  readonly element: HTMLElement;
  sync(appearance: CharacterAppearance): void;
}

interface LookTab {
  readonly label: string;
  readonly shot: StageShot;
  readonly fields: readonly LookField[];
}

const PORTRAIT_SIZE = 72;
const ICONS_PER_OUTFIT = 3;
const OUTFITS: readonly Outfit[] = ['issue', ...GEAR_MOTIFS];

const ICONS = {
  dice: ['M4 4h16v16H4z', 'M8.5 8.5h.01', 'M15.5 8.5h.01', 'M12 12h.01', 'M8.5 15.5h.01', 'M15.5 15.5h.01'],
  turnLeft: ['M4 5v5h5', 'M4.6 10A8 8 0 1 1 4 14'],
  turnRight: ['M20 5v5h-5', 'M19.4 10A8 8 0 1 0 20 14'],
  walk: ['M13 4.5a1.5 1.5 0 1 0 0-.01', 'M9 21l2.5-6L9 12.5 10 8l3 1.5 3 1.5', 'M11.5 15l3 2 1 4', 'M10 8l-3 2-1 3'],
} as const;

export function createCreatorScreen(app: AppNavigator, canGoBack: boolean): Screen {
  const { stage } = app;
  const { startingLocation, startingQuestId } = GAME_CONTENT.newCharacter;
  const start = placeOf(GAME_CONTENT, startingLocation);
  const assignment = startingQuestId ? GAME_CONTENT.quests.get(startingQuestId) : undefined;
  const draft: Mutable<CharacterDraft> = { ...createDefaultDraft() };
  const window = stageWindow(stage);
  let outfit: Outfit = 'issue';
  let openTab = 0;

  const gear = () => (outfit === 'issue' ? [] : fittingFor(GAME_CONTENT, outfit).map(({ id }) => id));
  const refresh = (): void => {
    stage.dress(draft.appearance, gear());
    for (const field of tabs[openTab]!.fields) field.sync(draft.appearance);
  };
  const change = (changes: Partial<CharacterAppearance>): void => {
    draft.appearance = { ...draft.appearance, ...changes };
    refresh();
  };

  const segments = <K extends OptionKey>(key: K, title: string, options: readonly CharacterAppearance[K][]): LookField =>
    choiceField(title, key, 'choice-segments', options.map((value) => ({ value, label: labelFor(value) })));

  const colours = <K extends OptionKey>(key: K, title: string, options: readonly CharacterAppearance[K][]): LookField =>
    choiceField(title, key, 'choice-swatches', options.map((value) => ({ value, label: labelFor(value), content: [], style: { '--swatch': value } })), true);

  const portraits = <K extends OptionKey>(key: K, title: string, options: readonly CharacterAppearance[K][]): LookField => {
    const heads = options.map(() => createHeadPortrait(PORTRAIT_SIZE));
    const field = choiceField(title, key, 'choice-portraits', options.map((value, index) => ({ value, label: labelFor(value), content: [heads[index]!.element, h('span', {}, labelFor(value))] })));
    let drawn = '';
    return {
      element: field.element,
      sync: (appearance) => {
        field.sync(appearance);
        const others = JSON.stringify({ ...appearance, [key]: null, height: 1, bodyType: null });
        if (others === drawn) return;
        drawn = others;
        options.forEach((value, index) => heads[index]!.show({ ...appearance, [key]: value }));
      },
    };
  };

  const choiceField = <K extends OptionKey>(title: string, key: K, className: string, choices: Parameters<typeof createChoiceGroup<CharacterAppearance[K]>>[0]['choices'], named = false): LookField => {
    const chosen = h('span', { className: 'look-chosen' });
    const group: ChoiceGroup<CharacterAppearance[K]> = createChoiceGroup({ label: title, className, choices, selected: draft.appearance[key], onSelect: (value) => change({ [key]: value }) });
    return {
      element: lookField(title, group.element, named ? chosen : null),
      sync: (appearance) => {
        group.select(appearance[key]);
        chosen.textContent = labelFor(appearance[key]);
      },
    };
  };

  const heightField = (): LookField => {
    const input = h('input', { type: 'range', className: 'look-slider', min: String(HEIGHT_RANGE.minimum), max: String(HEIGHT_RANGE.maximum), step: '0.01', ariaLabel: 'Height' });
    input.oninput = () => change({ height: Number(input.value) });
    return {
      element: lookField('Height', h('div', { className: 'look-range' }, h('span', {}, 'Shorter'), input, h('span', {}, 'Taller'))),
      sync: ({ height }) => {
        input.value = String(height);
      },
    };
  };

  const outfitField = (): LookField => {
    const group = createChoiceGroup<Outfit>({
      label: 'Gear line',
      className: 'choice-outfits',
      selected: outfit,
      choices: OUTFITS.map((value) => {
        const { name, summary } = value === 'issue' ? { name: 'Recruit issue', summary: 'What you walk in wearing.' } : GEAR_MOTIF_INFO[value];
        const icons = value === 'issue' ? [] : fittingFor(GAME_CONTENT, value).filter(({ equipment }) => equipment!.weapon || equipment!.slot === 'torso' || equipment!.slot === 'hands').slice(0, ICONS_PER_OUTFIT);
        return {
          value,
          label: `${name}. ${summary}`,
          content: [
            h('span', { className: 'file-text' }, h('strong', {}, name), h('span', {}, summary)),
            h('span', { className: 'outfit-icons' }, ...icons.map((item) => h('img', { src: itemIconUrl(item), alt: '' }))),
          ],
        };
      }),
      onSelect: (value) => {
        outfit = value;
        refresh();
      },
    });
    return {
      element: h('div', { className: 'look-field' }, h('p', { className: 'file-note' }, 'Try on the three gear lines you can earn in the field. You start in recruit issue.'), group.element),
      sync: () => undefined,
    };
  };

  const tabs: readonly LookTab[] = [
    { label: 'Body', shot: 'figure', fields: [segments('physique', 'Body', PHYSIQUES), segments('bodyType', 'Build', BODY_TYPES), heightField(), colours('skinTone', 'Complexion', SKIN_TONES)] },
    { label: 'Hair', shot: 'head', fields: [portraits('hairStyle', 'Style', HAIR_STYLES), colours('hairColor', 'Colour', HAIR_COLORS)] },
    { label: 'Face', shot: 'head', fields: [colours('eyeColor', 'Eyes', EYE_COLORS), portraits('faceMark', 'Marks', FACE_MARKS), portraits('augment', 'Augments', AUGMENTS)] },
    { label: 'Gear', shot: 'figure', fields: [outfitField()] },
  ];

  const panel = h('div', { className: 'look-panel', id: 'look-panel', role: 'tabpanel' });
  const tabButtons = tabs.map(({ label }, index) =>
    h('button', {
      className: 'look-tab',
      type: 'button',
      role: 'tab',
      id: `look-tab-${index}`,
      onclick: () => show(index),
      onkeydown: (event) => {
        const next = steppedIndex(event.key, index, tabs.length);
        if (next === null) return;
        event.preventDefault();
        show(next);
        tabButtons[next]!.focus();
      },
    }, label),
  );
  for (const button of tabButtons) button.setAttribute('aria-controls', panel.id);
  const show = (index: number): void => {
    openTab = index;
    tabButtons.forEach((button, position) => {
      button.ariaSelected = String(position === index);
      button.tabIndex = position === index ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', `look-tab-${index}`);
    panel.replaceChildren(...tabs[index]!.fields.map(({ element }) => element));
    panel.scrollTop = 0;
    stage.frameShot(tabs[index]!.shot);
    refresh();
  };

  const nameInput = h('input', { className: 'hero-name name-input', id: 'operative-name', maxLength: CHARACTER_NAME_RULES.maximumLength, placeholder: 'Enter a name', autocomplete: 'off', spellcheck: false });
  const nameError = h('p', { className: 'form-error', id: 'operative-name-error', role: 'alert' });
  nameInput.setAttribute('aria-describedby', nameError.id);
  const complain = (message: string): void => {
    nameError.textContent = message;
    nameInput.ariaInvalid = String(message !== '');
  };
  nameInput.oninput = () => {
    draft.name = nameInput.value;
    complain('');
  };
  nameInput.onblur = () => complain(draft.name.trim() ? (characterNameError(draft.name) ?? '') : '');

  const pronouns = createChoiceGroup({
    label: 'Pronouns',
    className: 'choice-segments',
    choices: PRONOUN_SET_IDS.map((value) => ({ value, label: PRONOUN_SETS[value].label })),
    selected: draft.pronouns,
    onSelect: (value) => {
      draft.pronouns = value;
    },
  });

  const submit = h('button', { className: 'button primary deploy-button', type: 'submit' });
  const setPending = (pending: boolean): void => {
    submit.disabled = pending;
    submit.textContent = pending ? 'Deploying…' : `Deploy to ${start.spot}`;
    stage.depart(pending);
  };
  const reject = (message: string): void => {
    setPending(false);
    nameInput.focus();
    complain(message);
  };
  setPending(false);

  const hero = h('form', { className: 'operative-hero creator-hero', noValidate: true },
    h('div', { className: 'operative-title' }, h('label', { className: 'eyebrow', htmlFor: nameInput.id }, 'Operative name'), nameInput, nameError),
    h('div', { className: 'creator-pronouns' }, pronouns.element),
    h('div', { className: 'operative-deploy' }, submit),
  );
  hero.onsubmit = (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    const [problem] = draft.name.trim() ? characterDraftErrors(draft) : ['Give your operative a name first.'];
    if (problem) {
      reject(problem);
      return;
    }
    complain('');
    setPending(true);
    app.connection.send({ type: 'character.create', draft });
  };
  const stopRejections = app.connection.on('character.rejected', ({ errors }) => reject(errors.join(' ')));
  const stopErrors = app.connection.on('error', ({ message }) => {
    if (submit.disabled) reject(message);
  });

  const walk = stageButton('Walk', ICONS.walk, () => {
    stage.walking = !stage.walking;
    walk.ariaPressed = String(stage.walking);
  });
  walk.ariaPressed = 'false';

  const element = h('div', { className: 'screen operatives-screen creator-screen' },
    stage.element,
    h('div', { className: 'operatives-layout' },
      operativesHeader('New operative', app.username,
        h('button', { className: 'button ghost small', type: 'button', onclick: () => (canGoBack ? app.showRoster() : app.logout()) }, canGoBack ? 'Back' : 'Sign out'),
      ),
      h('section', { className: 'look-editor', ariaLabel: 'Appearance' },
        h('div', { className: 'look-tabs' },
          h('div', { className: 'look-tablist', role: 'tablist', ariaLabel: 'Appearance' }, ...tabButtons),
          h('button', { className: 'look-random', type: 'button', title: 'Randomise the look', ariaLabel: 'Randomise the look', onclick: () => change(randomAppearance()) }, lineIcon(ICONS.dice, 'look-icon'), h('span', {}, 'Random')),
        ),
        panel,
      ),
      window.element,
      h('div', { className: 'stage-controls', role: 'group', ariaLabel: 'Preview controls' },
        stageButton('Turn left', ICONS.turnLeft, () => stage.turn(-1)),
        walk,
        stageButton('Turn right', ICONS.turnRight, () => stage.turn(1)),
      ),
      hero,
      h('aside', { className: 'operative-dossier', ariaLabel: 'Your posting' },
        assignment ? objectiveCard('First assignment', assignment.name, assignment.summary) : null,
        h('section', { className: 'file-card' },
          h('h3', { className: 'operatives-heading' }, 'No classes'),
          h('p', { className: 'file-note' }, `Looks are only looks. Every operative can train all ${SKILL_IDS.length} skills and switch gear at any time.`),
          h('ul', { className: 'file-trades' }, ...SKILL_IDS.map((id) => h('li', { title: SKILL_INFO[id].name, ariaLabel: SKILL_INFO[id].name }, skillIcon(id)))),
        ),
      ),
    ),
  );

  stage.present({ appearance: draft.appearance, gear: gear(), location: startingLocation });
  show(0);

  return {
    element,
    unmount: () => {
      stopRejections();
      stopErrors();
      stage.walking = false;
      stage.frameShot('figure');
    },
  };
}

const lookField = (title: string, control: Node, chosen: Node | null = null): HTMLElement =>
  h('div', { className: 'look-field' }, h('h3', { className: 'operatives-heading' }, title, chosen), control);

const stageButton = (label: string, icon: readonly string[], onclick: () => void): HTMLButtonElement =>
  h('button', { className: 'stage-button', type: 'button', ariaLabel: label, title: label, onclick }, lineIcon(icon, 'look-icon'));
