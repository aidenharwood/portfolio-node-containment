import { App } from './app.ts';
import { installTouchContextMenu } from './input/touchContextMenu.ts';
import { GameConnection } from './net/gameConnection.ts';
import { setRenderStyle } from './render/voxel/meshStyle.ts';
import { gameSettings, rendererFor } from './state/gameSettings.ts';

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app root element.');

setRenderStyle(rendererFor(location.search, gameSettings.current.renderer));
installTouchContextMenu();
new App(root, new GameConnection()).start();
