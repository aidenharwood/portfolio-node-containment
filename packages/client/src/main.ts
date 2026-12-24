import { App } from './app.ts';
import { installTouchContextMenu } from './input/touchContextMenu.ts';
import { GameConnection } from './net/gameConnection.ts';
import { prepareRenderer } from './render/gpu/backend.ts';

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app root element.');

installTouchContextMenu();
await prepareRenderer();
new App(root, new GameConnection()).start();
