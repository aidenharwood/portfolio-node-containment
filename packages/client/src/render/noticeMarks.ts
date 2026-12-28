import { GAME_CONTENT, noticeOfKind, type EntityMark } from '@containment/shared';
import { BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, OctahedronGeometry } from 'three';
import { createGroundRing } from './markers.ts';

export const TAPE_RED = 0xff2f45;
export const FORM_PAPER = 0xf2ead2;
export const PSIONIC_VIOLET = 0xc79bff;
const DOWNGRADE_AMBER = 0xffb347;
const CENSOR_BLACK = 0x07070c;

const TAPE_BANDS = [{ height: 0.2, tilt: 0.22, turn: 0 }, { height: 0.45, tilt: -0.3, turn: 1.9 }, { height: 0.7, tilt: 0.26, turn: 3.6 }] as const;
const TAPE_GEOMETRY = new CylinderGeometry(0.46, 0.46, 0.09, 14, 1, true);
const TAPE_WRAP_MS = 260;
const FORM_GEOMETRY = new BoxGeometry(0.2, 0.27, 0.02);
const SEAL_GEOMETRY = new BoxGeometry(0.07, 0.07, 0.03);
const ARROW_GEOMETRY = new ConeGeometry(0.13, 0.17, 4).rotateX(Math.PI);
const ARROWS = 3;
const ARROW_FALL_MS = 1500;
const ARROW_DROP = 0.7;
const ARROW_CLEARANCE = 0.2;
const CENSOR_GEOMETRY = new BoxGeometry(0.44, 0.1, 0.05);
const CENSOR_HEIGHT = 0.965;
const CENSOR_FORWARD = 0.2;
const LIABLE_TURN_MS = 9000;
const DISTRACTION_GEOMETRY = new OctahedronGeometry(0.075);
const DISTRACTIONS = 4;
const DISTRACTION_RADIUS = 0.34;
const DISTRACTION_TURN_MS = 1500;

export interface MarkedBody {
  readonly height: number;
  readonly scale: number;
}

interface MarkLook {
  readonly colors: readonly number[];
  create(body: MarkedBody): Group;
  pose?(group: Group, body: MarkedBody, age: number): void;
}

function createRedTape({ height }: MarkedBody): Group {
  const tape = new Group();
  const red = new MeshBasicMaterial({ color: TAPE_RED, side: DoubleSide, toneMapped: false });
  for (const { height: share, tilt, turn } of TAPE_BANDS) {
    const band = new Mesh(TAPE_GEOMETRY, red);
    band.position.y = height * share;
    band.rotation.set(tilt, turn, 0, 'YXZ');
    tape.add(band);
  }
  const form = new Mesh(FORM_GEOMETRY, new MeshBasicMaterial({ color: FORM_PAPER, toneMapped: false }));
  form.position.set(0, height * 0.5, 0.5);
  form.rotation.z = -0.12;
  const seal = new Mesh(SEAL_GEOMETRY, red);
  seal.position.set(0.045, -0.075, 0.01);
  form.add(seal);
  tape.add(form);
  return tape;
}

function createFallingArrows(): Group {
  const arrows = new Group();
  const amber = new MeshBasicMaterial({ color: DOWNGRADE_AMBER, toneMapped: false });
  for (let index = 0; index < ARROWS; index++) arrows.add(new Mesh(ARROW_GEOMETRY, amber));
  return arrows;
}

function createDisputeRing({ scale }: MarkedBody): Group {
  const reach = ((noticeOfKind(GAME_CONTENT.notices, 'liability')?.radius ?? 2) + 0.5) / scale;
  const dispute = new Group();
  dispute.add(createGroundRing(PSIONIC_VIOLET, reach - 0.1 / scale, reach, true), createGroundRing(TAPE_RED, 0.5, 0.56));
  dispute.position.y = 0.04;
  return dispute;
}

function createCensorBar({ height }: MarkedBody): Group {
  const censored = new Group();
  const bar = new Mesh(CENSOR_GEOMETRY, new MeshBasicMaterial({ color: CENSOR_BLACK, toneMapped: false }));
  bar.position.set(0, height * CENSOR_HEIGHT, CENSOR_FORWARD);
  censored.add(bar);
  return censored;
}

function createDistractions(): Group {
  const distractions = new Group();
  const violet = new MeshBasicMaterial({ color: PSIONIC_VIOLET, toneMapped: false });
  for (let index = 0; index < DISTRACTIONS; index++) {
    const mote = new Mesh(DISTRACTION_GEOMETRY, violet);
    const angle = (index / DISTRACTIONS) * Math.PI * 2;
    mote.position.set(Math.cos(angle) * DISTRACTION_RADIUS, 0, Math.sin(angle) * DISTRACTION_RADIUS);
    distractions.add(mote);
  }
  return distractions;
}

export const MARK_LOOKS: Readonly<Record<EntityMark, MarkLook | null>> = {
  stayed: {
    colors: [TAPE_RED, FORM_PAPER],
    create: createRedTape,
    pose(group, _body, age) {
      const wrapped = Math.min(1, age / TAPE_WRAP_MS);
      group.scale.set(1.8 - 0.8 * wrapped, 1, 1.8 - 0.8 * wrapped);
      group.rotation.y = (1 - wrapped) * Math.PI * 2;
    },
  },
  downgraded: {
    colors: [DOWNGRADE_AMBER, FORM_PAPER],
    create: createFallingArrows,
    pose(group, { height }, age) {
      group.children.forEach((arrow, index) => {
        const fallen = (age / ARROW_FALL_MS + index / ARROWS) % 1;
        arrow.position.y = height + ARROW_CLEARANCE + ARROW_DROP * (1 - fallen);
        arrow.scale.setScalar(Math.sin(fallen * Math.PI));
      });
    },
  },
  liable: {
    colors: [PSIONIC_VIOLET, TAPE_RED],
    create: createDisputeRing,
    pose(group, _body, age) {
      group.rotation.y = (age / LIABLE_TURN_MS) * Math.PI * 2;
    },
  },
  finalNotice: null,
  unlisted: { colors: [CENSOR_BLACK, FORM_PAPER], create: createCensorBar },
  contempt: {
    colors: [PSIONIC_VIOLET, CENSOR_BLACK],
    create: createDistractions,
    pose(group, { height }, age) {
      group.position.y = height + 0.12;
      group.rotation.y = (age / DISTRACTION_TURN_MS) * Math.PI * 2;
      group.children.forEach((mote, index) => {
        mote.position.y = Math.sin(age / 190 + index * 2) * 0.07;
        mote.rotation.y = age / 240;
      });
    },
  },
};
