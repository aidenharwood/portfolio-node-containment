import type { ChargeKind, NoticeKind } from '@containment/shared';
import { lineIcon } from './skillIcons.ts';

const NOTICE_ICON_PATHS: Readonly<Record<NoticeKind, readonly string[]>> = {
  stay: ['M12 3a4 4 0 0 1 4 4v10a4 4 0 0 1-8 0V7a4 4 0 0 1 4-4z', 'M4 9.5l16-3', 'M4 14l16-3', 'M4 18.5l16-3'],
  address: ['M3 11l9-8 9 8v10H3z', 'M8 16h7', 'M12.5 13l3 3-3 3'],
  repossession: ['M11 13h10v8H11z', 'M11 16h10', 'M16 10V7a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v9', 'M2 13l3 3 3-3'],
  downgrade: ['M12 2.5l8 3V12c0 4.8-3.6 8.2-8 9.5C7.6 20.2 4 16.8 4 12V5.5z', 'M12 7.5v8', 'M8.5 12.5l3.5 3.5 3.5-3.5'],
  rush: ['M14 6a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15z', 'M14 9.5V14l3 2', 'M12 2.5h4', 'M1.5 9H5', 'M1.5 13h3', 'M1.5 17H5'],
  unlisted: ['M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z', 'M4 21c0-5 3.5-8 8-8s8 3 8 8', 'M3 3l18 18'],
  amendment: ['M5 2.5h9l5 5v14H5z', 'M14 2.5v5h5', 'M12 11v7', 'M8.5 14.5h7'],
  liability: ['M12 2.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z', 'M5 15.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z', 'M19 15.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z', 'M10.5 8.2l-4 7.5', 'M13.5 8.2l4 7.5', 'M8 18.5h8'],
  final: ['M13.5 2.5l7 7', 'M9 7l7 7', 'M14.8 3.8L10.3 8.3', 'M19.2 8.2l-4.5 4.5', 'M11.5 9.5L3 18l2.5 2.5 8.5-8.5', 'M13 21.5h8.5'],
};

const CHARGE_ICON_PATHS: Readonly<Record<ChargeKind, readonly string[]>> = {
  citation: ['M13.5 2L5 13.5h6L9.5 22 19 10h-6.5z'],
  fees: ['M14.5 4.5a7.5 7.5 0 1 1-9.8 9.8', 'M9.5 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z', 'M9.5 5v5', 'M14 11.5v3.5l2.5 1.5'],
  garnishment: ['M12 2.5c4 5 6.5 8 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10.5 8 7.5 12 2.5z', 'M12 10.5v7', 'M8.5 14h7'],
  contempt: ['M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z', 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z', 'M4 20L20 4'],
};

export const chargeIcon = (kind: ChargeKind): SVGSVGElement => lineIcon(CHARGE_ICON_PATHS[kind], 'psi-form-icon');

export const noticeIcon = (kind: NoticeKind): SVGSVGElement => lineIcon(NOTICE_ICON_PATHS[kind], 'psi-form-icon');
