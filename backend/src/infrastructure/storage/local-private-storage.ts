import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import type { PrivateStorage } from './storage.types.js';

const root = resolve(process.env.PRIVATE_STORAGE_DIR ?? 'storage/private');
function safePath(key: string) {
  const target = resolve(root, key);
  if (!target.startsWith(`${root}${process.platform === 'win32' ? '\\' : '/'}`)) throw new Error('Invalid storage key.');
  return target;
}

export const localPrivateStorage: PrivateStorage = {
  async put(key, content) {
    const path = safePath(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content, { flag: 'wx' });
  },
  get(key) { return readFile(safePath(key)); },
  async remove(key) {
    try { await unlink(safePath(key)); } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  },
};
