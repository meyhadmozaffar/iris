import type AsyncStorage from '@react-native-async-storage/async-storage';

type Storage = Pick<typeof AsyncStorage, 'getItem' | 'setItem' | 'removeItem' | 'multiGet' | 'multiRemove'>;
type Cipher = typeof import('./cipher');

const sections = ['added', 'posts', 'following', 'wantToSee', 'banners', 'wallLayouts'] as const;
type Section = typeof sections[number];
type LocalRecord = 'logDraft' | 'recentSearches' | 'photoNaming' | 'declinedFavorites';
type RecordName = Section | LocalRecord;
const legacy = ['iris.state.v1', 'iris.logDraft.v1', 'iris.recentSearches.v1'];
const id = (name: RecordName) => `iris.${name}.v2`;

export function createStorage(storage: Storage, { encrypt, decrypt, forgetKey }: Cipher) {
  let queue = Promise.resolve();
  function enqueue<T>(task: () => Promise<T>) {
    const result = queue.then(task);
    queue = result.then(() => {}, () => {});
    return result;
  }

  async function write(name: RecordName, value: unknown) {
    const key = id(name);
    if (value == null) return storage.removeItem(key);
    await storage.setItem(key, await encrypt(key, JSON.stringify(value)));
  }

  async function read(name: RecordName) {
    const key = id(name);
    const raw = await storage.getItem(key);
    if (raw === null) return null;
    try {
      return JSON.parse(await decrypt(key, raw));
    } catch {
      // Unreadable: the key is gone (e.g. site data partly cleared) or the record is corrupt.
      // Drop it so saving works again instead of failing forever.
      await storage.removeItem(key);
      return null;
    }
  }

  // Migrate even if the draft and search tabs are never opened. Keep the original
  // until all replacements are durable so an interrupted migration can retry.
  async function migrate() {
    const values = await storage.multiGet(legacy);
    if (values.every(([, raw]) => raw === null)) return;
    const state = JSON.parse(values[0][1] ?? '{}');
    for (const show of state.added ?? []) {
      if (show.venue) {
        delete show.venue.lat;
        delete show.venue.lng;
      }
    }
    for (const name of sections) if (state[name] != null) await write(name, state[name]);
    if (values[1][1]) await write('logDraft', JSON.parse(values[1][1]));
    if (values[2][1]) await write('recentSearches', JSON.parse(values[2][1]));
    await storage.multiRemove(legacy);
  }

  let writable = false;
  function loadState() {
    return enqueue(async () => {
      writable = false;
      await migrate();
      const state: Partial<Record<Section, any>> = {};
      for (const name of sections) state[name] = await read(name);
      writable = true;
      return state;
    });
  }

  function saveChanges(changes: Partial<Record<Section, unknown>>) {
    if (!writable) return Promise.reject(new Error('Storage unavailable'));
    return enqueue(async () => {
      for (const name of sections) {
        const value = changes[name];
        if (value !== undefined) await write(name, value instanceof Set ? [...value] : value);
      }
    });
  }

  const loadRecord = (name: LocalRecord) => enqueue(() => read(name));
  function saveRecord(name: LocalRecord, value: unknown) {
    if (!writable) return Promise.reject(new Error('Storage unavailable'));
    return enqueue(() => write(name, value));
  }

  async function eraseData() {
    writable = false;
    await enqueue(async () => {
      await storage.multiRemove([...legacy, ...sections.map(id), id('logDraft'), id('recentSearches'), id('photoNaming')]);
      await forgetKey();
    });
    writable = true;
  }

  return { loadState, saveChanges, loadRecord, saveRecord, eraseData };
}
