// Keep a non-exportable CryptoKey in IndexedDB, separate from localStorage.
// This protects a copied storage dump, not scripts running on the same origin.
async function accessKey(action: 'read' | 'create' | 'remove') {
  const candidate = action === 'create'
    ? await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
    : undefined;
  return new Promise<CryptoKey | undefined>((resolve, reject) => {
    const open = indexedDB.open('iris.keys', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('keys');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('keys', action === 'read' ? 'readonly' : 'readwrite');
      const store = tx.objectStore('keys');
      const read = store.get('v2');
      read.onsuccess = () => {
        if (action === 'remove') store.delete('v2');
        else if (!read.result && candidate) store.put(candidate, 'v2');
      };
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => {
        resolve(read.result ?? candidate);
      };
      db.close();
    };
  });
}

async function key(create: boolean) {
  const stored = await accessKey('read');
  if (stored) return stored;
  // A second tab may create the key first. The write transaction rechecks it.
  const generated = create && await accessKey('create');
  if (!generated) throw new Error('Missing Iris key');
  return generated;
}

const encoder = new TextEncoder();
export async function encrypt(name: string, value: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encoder.encode(name) }, await key(true), encoder.encode(value));
  const bytes = new Uint8Array(encrypted);
  let binary = String.fromCharCode(...iv);
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

export async function decrypt(name: string, value: string) {
  const bytes = Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: encoder.encode(name) }, await key(false), bytes.slice(12));
  return new TextDecoder().decode(plain);
}

export async function forgetKey() {
  await accessKey('remove');
}
