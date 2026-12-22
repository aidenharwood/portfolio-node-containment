import url from 'virtual:content-cache';
import { openCache } from './library.ts';
import { unwrapped } from './wrapping.ts';

let loading: Promise<void> | null = null;

async function fetched(): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`The content cache answered ${response.status}.`);
  openCache(await unwrapped(new Uint8Array(await response.arrayBuffer())));
}

export function loadCache(): Promise<void> {
  loading ??= fetched().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  return loading;
}
