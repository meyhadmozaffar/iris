import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const KEY = 'iris.storage.key.v2';
let cached: AESEncryptionKey | undefined;

// The storage queue serializes key creation, reads, writes and reset.
async function key(create: boolean) {
  if (cached) return cached;
  const raw = await SecureStore.getItemAsync(KEY);
  if (raw) return (cached = await AESEncryptionKey.import(raw, 'base64'));
  if (!create) throw new Error('Missing Iris key');
  const generated = await AESEncryptionKey.generate(256);
  await SecureStore.setItemAsync(KEY, await generated.encoded('base64'), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
  return (cached = generated);
}

export async function encrypt(name: string, value: string) {
  const encoder = new TextEncoder();
  const sealed = await aesEncryptAsync(encoder.encode(value), await key(true), { additionalData: encoder.encode(name) });
  return sealed.combined('base64');
}

export async function decrypt(name: string, value: string) {
  const bytes = await aesDecryptAsync(AESSealedData.fromCombined(value), await key(false), {
    additionalData: new TextEncoder().encode(name),
  });
  return new TextDecoder().decode(bytes);
}

export async function forgetKey() {
  cached = undefined;
  await SecureStore.deleteItemAsync(KEY);
}
