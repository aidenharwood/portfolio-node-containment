import { lineIcon } from './skillIcons.ts';

export type PanelIconId = 'inventory' | 'equipment' | 'skills' | 'quests' | 'contracts' | 'bestiary' | 'social' | 'dossier';

const PANEL_ICON_PATHS: Readonly<Record<PanelIconId, readonly string[]>> = {
  inventory: ['M3 9l3-4h12l3 4v10l-2 2H5l-2-2z', 'M9 5V2h6v3M3 11h6v3h6v-3h6M7 15v3m10-3v3'],
  equipment: ['M4 3h5l3 4 3-4h5v6l2 3-3 5v4H5v-4l-3-5 2-3z', 'M5 10l7 3 7-3M12 13v4M6 17h12'],
  skills: ['M3 21v-6h3v6zM10 21V11h3v10zM17 21V7h3v14z', 'M3 10l5-5 3 2 5-5'],
  quests: ['M12 2l9 9-9 11-9-11z', 'M12 7v5m0 3v1'],
  contracts: ['M5 3h11l4 4v14H5zM15 3v5h5', 'M9 9h2m-2 4h7m-7 4h5'],
  bestiary: ['M2 12l5-6h10l5 6-5 6H7z', 'M12 6l3 6-3 6-3-6zM2 7V3h4m12 0h4v4M2 17v4h4m12 0h4v-4'],
  social: ['M3 3h15v11H9l-5 4v-4H3z', 'M21 9v9h-2v3l-5-3h-4M7 8h7'],
  dossier: ['M2 5h17l3 3v11H2z', 'M10 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM5 16l1-2h4l1 2M14 10h4m-4 4h4'],
};

export function panelIcon(id: PanelIconId): SVGSVGElement {
  return lineIcon(PANEL_ICON_PATHS[id], 'panel-tab-icon');
}

const SETTINGS_ICON_PATHS = ['M4 6h8', 'M16 6h4', 'M14 4v4', 'M4 12h2', 'M10 12h10', 'M8 10v4', 'M4 18h10', 'M18 18h2', 'M16 16v4'];

export function settingsIcon(): SVGSVGElement {
  return lineIcon(SETTINGS_ICON_PATHS, 'minimap-settings-icon');
}
