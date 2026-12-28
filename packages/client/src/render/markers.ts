import type { NpcQuestMarker } from '@containment/shared';
import { AdditiveBlending, BoxGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DoubleSide, EdgesGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, RingGeometry, type Material } from 'three';
import { library } from '../cache/library.ts';
import { PIECE } from '../lowpoly/wallSet.ts';
import { plainModel } from './plainModel.ts';

export type QuestMarkerKind = NonNullable<NpcQuestMarker> | 'target';

const CONTAINMENT_FIELD_GEOMETRY = new EdgesGeometry(new BoxGeometry(1, 1.4, 1));

export function createContainmentField(): Group {
  const field = new Group();
  const outer = new LineSegments(CONTAINMENT_FIELD_GEOMETRY, new LineBasicMaterial({ color: 0x4fd8ff, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  const inner = new LineSegments(CONTAINMENT_FIELD_GEOMETRY, new LineBasicMaterial({ color: 0xffcf4d, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  inner.scale.setScalar(0.82);
  field.add(outer, inner);
  return field;
}

export function setContainmentFieldOpacity(field: Group, opacity: number): void {
  for (const child of field.children) {
    if (child instanceof LineSegments && child.material instanceof LineBasicMaterial) child.material.opacity = opacity;
  }
}

const BEACON_HEIGHT = 2.6;

export function createAreaBeacon(): Group {
  const beacon = new Group();
  beacon.name = 'objective-beacon';
  const column = new Mesh(
    new CylinderGeometry(0.32, 0.5, BEACON_HEIGHT, 20, 1, true),
    new MeshBasicMaterial({ color: 0x4fd8ff, transparent: true, opacity: 0.22, blending: AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, side: DoubleSide }),
  );
  column.position.y = BEACON_HEIGHT / 2;
  beacon.add(column, createGroundRing(0x4fd8ff, 0.55, 0.7), createGroundRing(0xc8f6ff, 0.9, 0.96));
  const marker = createQuestMarker('objective');
  marker.position.y = BEACON_HEIGHT + 0.2;
  beacon.add(marker);
  return beacon;
}

export function createQuestMarker(kind: QuestMarkerKind): Group {
  const marker = plainModel(library().piece(PIECE.questMarker(kind)), { castShadow: false, receiveShadow: false });
  marker.name = `marker:${kind}`;
  return marker;
}

export function createGroundRing(color: number, inner: number, outer: number, segmented = false, opacity = 0.85): Mesh {
  const geometry = new RingGeometry(inner, outer, 40);
  if (segmented) {
    const indices = geometry.getIndex()!;
    const arcs = [];
    for (let i = 0; i < indices.count; i++) {
      if (Math.floor(i / 6) % 10 >= 2) arcs.push(indices.getX(i));
    }
    geometry.setIndex(arcs);
  }
  const ring = new Mesh(
    geometry,
    new MeshBasicMaterial({ color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 2;
  return ring;
}

const PLAYER_RING_COLOR = 0xffffff;
const PLAYER_RING_OPACITY = 0.35;
let playerRing: Mesh | null = null;

export function createPlayerRing(): Mesh {
  playerRing ??= createGroundRing(PLAYER_RING_COLOR, 0.32, 0.38, true, PLAYER_RING_OPACITY);
  const ring = playerRing.clone();
  ring.name = 'player-ring';
  ring.position.y = 0.02;
  ring.raycast = () => undefined;
  return ring;
}

export function createClickMarker(): { readonly group: Group; readonly material: MeshBasicMaterial } {
  const material = new MeshBasicMaterial({ color: 0xffd23f, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: AdditiveBlending });
  const group = new Group();
  const outline = new Mesh(new RingGeometry(0.24, 0.33, 4), material);
  outline.rotation.x = -Math.PI / 2;
  group.add(outline, new Mesh(new BoxGeometry(0.1, 0.025, 0.1), material));
  group.visible = false;
  return { group, material };
}

const CONTACT_SHADOW_GEOMETRY = new CircleGeometry(0.42, 24).rotateX(-Math.PI / 2);
let contactShadowMaterial: Material | null = null;

function shadowMaterial(): Material {
  if (contactShadowMaterial) return contactShadowMaterial;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.55, 'rgba(255,255,255,0.6)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  contactShadowMaterial = new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false, alphaMap: new CanvasTexture(canvas) });
  return contactShadowMaterial;
}

export function createContactShadow(): Mesh {
  const shadow = new Mesh(CONTACT_SHADOW_GEOMETRY, shadowMaterial());
  shadow.position.y = 0.012;
  shadow.renderOrder = 1;
  shadow.raycast = () => undefined;
  return shadow;
}
