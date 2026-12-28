import {
  attacksPerTrace,
  bestTrace,
  fire,
  canLoad,
  canPress,
  amendmentOf,
  addressName,
  addressSlots,
  countItem,
  describeClause,
  GAME_CONTENT,
  levelForExperience,
  rushableRecipe,
  rushedCount,
  type AddressNotice,
  type AmendmentNotice,
  type ChargeDefinition,
  type ChargeId,
  type ItemId,
  type TraceGrade,
  type NoticeDefinition,
  type ClientMessageOf,
  type NoticeId,
  type RushNotice,
  type SelfState,
  type UnlistedNotice,
} from '@containment/shared';
import type { GameConnection } from '../../net/gameConnection.ts';
import { itemIconUrl } from '../../render/items/itemSprites.ts';
import { chargedAttacksLeft, chargeText, counterpartOf, firing, pressedCharge, psionicWeapon, takesCharges } from '../../state/charges.ts';
import { canServe, effectOf, isAimed, psionicsLevel, servingsLeft, type AimedNotice } from '../../state/notices.ts';
import { h, replaceChildren } from '../../ui/dom.ts';
import { chargeIcon, noticeIcon } from '../noticeIcons.ts';
import type { PanelTab } from '../sidePanel.ts';

export interface NoticeDesk {
  readonly aimed: AimedNotice | null;
  serve(notice: AimedNotice): void;
  putDown(): void;
  onChange(listener: () => void): void;
}

const MANY = 99;
const MANY_ATTACKS = 999;

interface Cell {
  readonly button: HTMLButtonElement;
  readonly badge: HTMLElement;
}

type Subject = { readonly kind: 'weapon' } | { readonly kind: 'notice'; readonly notice: NoticeDefinition } | { readonly kind: 'charge'; readonly charge: ChargeDefinition } | { readonly kind: 'trace'; readonly grade: TraceGrade };

const idOf = (subject: Subject | null): string | undefined => (!subject ? undefined : subject.kind === 'weapon' ? 'weapon' : subject.kind === 'notice' ? subject.notice.id : subject.kind === 'charge' ? subject.charge.id : subject.grade.itemId);

const capped = (count: number, most: number): string => (count > most ? `${most}+` : String(count));

const itemName = (itemId: string): string => GAME_CONTENT.items.get(itemId)?.name ?? itemId;

const iconOf = (itemId: string): HTMLElement | null => {
  const item = GAME_CONTENT.items.get(itemId);
  return item ? h('img', { className: 'psi-item-icon', src: itemIconUrl(item), alt: '' }) : null;
};

export function createPsionicsTab(connection: GameConnection, desk: NoticeDesk): PanelTab {
  const notices = [...GAME_CONTENT.notices.values()].sort((a, b) => a.level - b.level);
  const hint = h('span', { className: 'psi-charge-state' });
  const charges = [...GAME_CONTENT.charges.values()].sort((a, b) => a.level - b.level);
  const cells = new Map<NoticeId, Cell>();
  const chargeCells = new Map<ChargeId, Cell>();
  const traceCells = new Map<ItemId, Cell>();
  const grid = h('div', { className: 'psi-forms', role: 'group', ariaLabel: 'Notices' });
  const chargeGrid = h('div', { className: 'psi-forms psi-charges', role: 'group', ariaLabel: 'Charges' });
  const traceGrid = h('div', { className: 'psi-forms psi-traces', role: 'group', ariaLabel: 'Trace to write charges in' });
  const chargeState = h('span', { className: 'psi-charge-state' });
  const detail = h('section', { className: 'psi-detail' });
  const element = h('div', { className: 'tab-psionics tab-fit' },
    h('h3', { className: 'psi-heading' }, 'Charges', chargeState),
    chargeGrid,
    traceGrid,
    h('h3', { className: 'psi-heading' }, 'Notices', hint),
    grid,
    detail);
  let self: SelfState | null = null;
  let chosen: NoticeDefinition | null = null;
  let picked: Subject | null = null;
  let peeked: Subject | null = null;
  let shown = '';

  const serveOn = (notice: NoticeDefinition, on: ClientMessageOf<'psionics.serve'>['on']) =>
    connection.send({ type: 'psionics.serve', noticeId: notice.id, on });

  const fireOwn = () => {
    peeked = null;
    chosen = null;
    picked = { kind: 'weapon' };
    desk.putDown();
    if (self?.charge) press(null, null);
    render();
  };

  const press = (chargeId: ChargeId | null, itemId: ItemId | null) => connection.send({ type: 'psionics.charge', chargeId, itemId });

  const pressCharge = (charge: ChargeDefinition) => {
    if (!self) return;
    peeked = null;
    chosen = null;
    desk.putDown();
    const active = pressedCharge(self);
    picked = active?.charge === charge ? { kind: 'weapon' } : { kind: 'charge', charge };
    if (canPress(charge, self.skills)) press(active?.charge === charge ? null : charge.id, active?.grade.itemId ?? null);
    render();
  };

  const loadTrace = (grade: TraceGrade) => {
    if (!self) return;
    peeked = null;
    chosen = null;
    const active = pressedCharge(self);
    picked = active ? { kind: 'charge', charge: active.charge } : { kind: 'trace', grade };
    if (active && canLoad(grade, self.skills)) press(active.charge.id, grade.itemId);
    render();
  };

  const choose = (notice: NoticeDefinition) => {
    peeked = null;
    picked = null;
    if (!self) return;
    const again = chosen === notice;
    if (isAimed(notice) && canServe(self, notice)) {
      chosen = notice;
      desk.serve(notice);
    } else {
      chosen = again ? null : notice;
      desk.putDown();
    }
    render();
  };

  const cellFor = (subject: Subject, name: string, icon: Element | null, onclick: () => void): Cell => {
    const badge = h('span', { className: 'psi-form-badge' });
    const button = h('button', { className: 'psi-form', type: 'button', ariaLabel: name, dataset: { [subject.kind]: idOf(subject)! }, onclick }, icon, badge);
    const peek = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      peeked = event.type === 'pointerenter' ? subject : null;
      render();
    };
    button.addEventListener('pointerenter', peek);
    button.addEventListener('pointerleave', peek);
    return { button, badge };
  };

  for (const notice of notices) cells.set(notice.id, cellFor({ kind: 'notice', notice }, notice.name, noticeIcon(notice.kind), () => choose(notice)));
  for (const charge of charges) chargeCells.set(charge.id, cellFor({ kind: 'charge', charge }, charge.name, chargeIcon(charge.kind), () => pressCharge(charge)));
  for (const grade of GAME_CONTENT.traceGrades) traceCells.set(grade.itemId, cellFor({ kind: 'trace', grade }, itemName(grade.itemId), iconOf(grade.itemId), () => loadTrace(grade)));
  const weaponIcon = h('img', { className: 'psi-item-icon', alt: '' });
  const weaponCell = cellFor({ kind: 'weapon' }, 'The charge built into your weapon', weaponIcon, fireOwn);
  chargeGrid.append(weaponCell.button);
  grid.append(...[...cells.values()].map(({ button }) => button));
  chargeGrid.append(...[...chargeCells.values()].map(({ button }) => button));
  traceGrid.append(...[...traceCells.values()].map(({ button }) => button));

  const row = (icon: HTMLElement | null, label: string, note: string | null, ...buttons: (HTMLElement | null | undefined | false)[]) =>
    h('div', { className: 'psi-row' }, icon, h('span', { className: 'psi-row-label' }, label, note && h('small', {}, note)), ...buttons);

  const action = (label: string, enabled: boolean, onclick: () => void, tone = ' primary') =>
    h('button', { className: `button small${tone}`, type: 'button', disabled: !enabled, onclick }, label);

  const amendmentRows = (held: SelfState, notice: AmendmentNotice) => {
    const carried = [...new Set(held.inventory.flatMap((slot) => (slot ? [slot.itemId] : [])))];
    const rows = carried.flatMap((itemId) => {
      const clause = amendmentOf(notice, itemId, GAME_CONTENT.items)?.equipment?.clause;
      return clause ? [row(iconOf(itemId), itemName(itemId), describeClause(clause), action('Amend', canServe(held, notice), () => serveOn(notice, { kind: 'item', itemId })))] : [];
    });
    return rows.length > 0 ? rows : [h('p', { className: 'psi-empty' }, 'Carry an implant or a utility item to amend it. Take it off first if you are wearing it.')];
  };

  const addressRows = (held: SelfState, notice: AddressNotice) => {
    const open = addressSlots(notice, held.skills);
    return notice.slotLevels.map((opensAt, slot) => {
      if (slot >= open) return h('p', { className: 'psi-empty' }, `Another address at level ${opensAt}`);
      const address = held.addresses[slot];
      return row(null, address ? addressName(GAME_CONTENT, address) : 'No address registered', null,
        address && action('Go', canServe(held, notice), () => serveOn(notice, { kind: 'address', slot })),
        action(address ? 'Change' : 'Register here', true, () => connection.send({ type: 'psionics.register', slot }), ''));
    });
  };

  const rushRows = (held: SelfState, notice: RushNotice) => {
    const rows = [...GAME_CONTENT.recipes.values()].flatMap((recipe) => {
      const count = rushableRecipe(notice, recipe) ? rushedCount(notice, recipe, held.skills, held.inventory, GAME_CONTENT.items) : 0;
      return count > 0
        ? [row(iconOf(recipe.output.itemId), `${count * recipe.output.count} × ${itemName(recipe.output.itemId)}`, null, action('Rush', canServe(held, notice), () => serveOn(notice, { kind: 'recipe', recipeId: recipe.id })))]
        : [];
    });
    return rows.length > 0 ? rows : [h('p', { className: 'psi-empty' }, 'You are carrying nothing a refinery would take.')];
  };

  const unlistedRows = (held: SelfState, notice: UnlistedNotice) => [action(held.unlisted ? 'Start the two minutes again' : 'Strike me off the register', canServe(held, notice), () => serveOn(notice, { kind: 'self' }), ' primary wide')];

  const nextStep = (held: SelfState, notice: NoticeDefinition): HTMLElement[] => {
    if (psionicsLevel(held) < notice.level) return [];
    if (isAimed(notice)) return desk.aimed === notice ? [h('p', { className: 'psi-aiming' }, notice.kind === 'repossession' ? 'Now click something on the ground' : 'Now click a creature')] : [];
    switch (notice.kind) {
      case 'amendment':
        return amendmentRows(held, notice);
      case 'address':
        return addressRows(held, notice);
      case 'rush':
        return rushRows(held, notice);
      case 'unlisted':
        return unlistedRows(held, notice);
    }
  };

  const heading = (name: string, level: number, held: SelfState) =>
    h('h3', { className: 'psi-name' }, name, h('span', { className: psionicsLevel(held) < level ? 'psi-level locked' : 'psi-level' }, `Level ${level}`));

  const describeCharge = (held: SelfState, charge: ChargeDefinition): HTMLElement[] => {
    const active = pressedCharge(held);
    const grade = active?.grade ?? bestTrace(GAME_CONTENT.traceGrades, held.skills, held.inventory);
    if (!grade) return [];
    const weapon = psionicWeapon(held);
    const loaded = fire({ charge, grade });
    const left = chargedAttacksLeft(held, grade);
    return [
      heading(charge.name, charge.level, held),
      h('p', { className: 'psi-effect' }, chargeText(held, loaded)),
      h('p', { className: 'psi-cost' }, h('span', { className: left > 0 ? 'met' : 'unmet' }, iconOf(grade.itemId), itemName(grade.itemId), h('small', {}, `${capped(left, MANY_ATTACKS)} attacks left`))),
      ...(active?.charge === charge
        ? [!weapon ? h('p', { className: 'psi-warning' }, 'Wield a psionic weapon to fire it.')
          : takesCharges(weapon) ? h('p', { className: 'psi-aiming' }, 'Firing. Click it again to stop.')
            : h('p', { className: 'psi-warning' }, `${wielded(held)} only fires its own charge.`)]
        : []),
      ...(canPress(charge, held.skills) ? [] : [h('p', { className: 'psi-empty' }, charge.summary)]),
    ];
  };

  const describeTrace = (held: SelfState, grade: TraceGrade): HTMLElement[] => [
    heading(itemName(grade.itemId), grade.level, held),
    h('p', { className: 'psi-effect' }, `Adds ${grade.force} force to a Citation. Stronger trace makes every charge stronger.`),
    h('p', { className: 'psi-empty' }, `One lasts ${attacksPerTrace('focus')} attacks one-handed, or ${attacksPerTrace('resonator')} with a two-handed weapon.`),
  ];

  const wielded = (held: SelfState): string => (held.equipment.primary ? itemName(held.equipment.primary) : 'This');

  const describeWeapon = (held: SelfState): HTMLElement[] => {
    const weapon = psionicWeapon(held);
    if (!weapon?.charge) return [h('p', { className: 'psi-empty' }, 'Wield a psionic weapon to fire charges. Notices work with anything: pick one, then click its target.')];
    return [
      h('h3', { className: 'psi-name' }, weapon.charge.name, h('span', { className: 'psi-level' }, 'Built in')),
      h('p', { className: 'psi-effect' }, chargeText(held, weapon.charge)),
      h('p', { className: 'psi-empty' }, `Free with ${wielded(held)}. Works like ${counterpartOf(weapon.charge)?.name ?? 'nothing else'}. ${weapon.charge.takesCharges ? 'Press a charge to replace it.' : 'Takes no other charge.'}`),
    ];
  };

  const describeWhatFires = (held: SelfState): HTMLElement[] => {
    const active = pressedCharge(held);
    const charged = active !== null && takesCharges(psionicWeapon(held)) && chargedAttacksLeft(held, active.grade) > 0;
    return charged ? describeCharge(held, active.charge) : describeWeapon(held);
  };

  const describe = (held: SelfState, subject: Subject): HTMLElement[] =>
    subject.kind === 'weapon' ? describeWeapon(held) : subject.kind === 'notice' ? describeNotice(held, subject.notice) : subject.kind === 'charge' ? describeCharge(held, subject.charge) : describeTrace(held, subject.grade);

  const paint = ({ button, badge }: Cell, state: 'locked' | 'spent' | 'ready', text: string, marks: Readonly<Record<string, boolean>>) => {
    button.dataset.state = state;
    badge.textContent = text;
    for (const [mark, on] of Object.entries(marks)) button.classList.toggle(mark, on);
  };

  const paintCharges = (held: SelfState) => {
    const active = pressedCharge(held);
    const weapon = psionicWeapon(held);
    const left = active ? chargedAttacksLeft(held, active.grade) : 0;
    const charged = active !== null && left > 0 && takesCharges(weapon);
    const fired = firing(held);
    chargeState.textContent = charged ? `${active.charge.name} · ${capped(left, MANY_ATTACKS)} left` : fired ? `${fired.name} · built in` : 'No psionic weapon';
    chargeState.classList.toggle('firing', charged || (weapon !== null && !takesCharges(weapon)));
    const own = weapon ? GAME_CONTENT.items.get(held.equipment.primary ?? '') : undefined;
    const icon = own ? itemIconUrl(own) : '';
    if (icon && weaponIcon.src !== icon) weaponIcon.src = icon;
    weaponIcon.hidden = !own;
    paint(weaponCell, own ? 'ready' : 'locked', own ? 'Free' : 'None', { active: own !== undefined && !charged });
    weaponCell.button.ariaPressed = String(own !== undefined && !charged);
    for (const grids of [chargeGrid, traceGrid]) grids.classList.toggle('idle', weapon !== null && !takesCharges(weapon));
    for (const charge of charges) {
      const cell = chargeCells.get(charge.id)!;
      const locked = !canPress(charge, held.skills);
      paint(cell, locked ? 'locked' : 'ready', locked ? `Lv ${charge.level}` : '', { active: active?.charge === charge, match: !charged && fired !== null && counterpartOf(fired) === charge });
      cell.button.ariaPressed = String(active?.charge === charge);
    }
    for (const grade of GAME_CONTENT.traceGrades) {
      const cell = traceCells.get(grade.itemId)!;
      const has = countItem(held.inventory, grade.itemId);
      const locked = !canLoad(grade, held.skills);
      paint(cell, locked ? 'locked' : has === 0 ? 'spent' : 'ready', locked ? `Lv ${grade.level}` : capped(has, MANY), { active: active?.grade === grade });
      cell.button.ariaPressed = String(active?.grade === grade);
    }
  };

  const describeNotice = (held: SelfState, notice: NoticeDefinition): HTMLElement[] => {
    return [
      heading(notice.name, notice.level, held),
      h('p', { className: 'psi-effect' }, effectOf(notice)),
      h('p', { className: 'psi-cost' }, ...notice.cost.map(({ itemId, count }) => {
        const has = countItem(held.inventory, itemId);
        return h('span', { className: has >= count ? 'met' : 'unmet' }, iconOf(itemId), `${count} × ${itemName(itemId)}`, h('small', {}, `you have ${has}`));
      })),
      ...(notice === chosen ? nextStep(held, notice) : []),
    ];
  };

  const render = () => {
    if (!self) return;
    const held = self;
    const level = psionicsLevel(held);
    const subject: Subject | null = peeked ?? (chosen ? { kind: 'notice', notice: chosen } : picked);
    const signature = JSON.stringify([level, levelForExperience(held.skills.refining), held.inventory, held.addresses, desk.aimed?.id, held.unlisted !== undefined, chosen?.id, idOf(subject), held.charge, held.openTrace, held.equipment.primary]);
    if (signature === shown) return;
    shown = signature;
    hint.textContent = `Level ${level}`;
    paintCharges(held);
    for (const notice of notices) {
      const cell = cells.get(notice.id)!;
      const locked = level < notice.level;
      const left = servingsLeft(held, notice);
      paint(cell, locked ? 'locked' : left === 0 ? 'spent' : 'ready', locked ? `Lv ${notice.level}` : capped(left, MANY), {
        chosen: notice === chosen,
        aimed: notice === desk.aimed,
        running: notice.kind === 'unlisted' && held.unlisted !== undefined,
      });
      cell.button.ariaPressed = String(notice === chosen);
    }
    replaceChildren(detail, ...(subject ? describe(held, subject) : describeWhatFires(held)));
  };

  desk.onChange(render);

  return {
    id: 'psionics',
    label: 'Psionics',
    icon: 'psionics',
    element,
    update(next) {
      self = next;
      render();
    },
  };
}
