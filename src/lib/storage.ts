import AsyncStorage from '@react-native-async-storage/async-storage';

import { PASSKEY_STORAGE_KEY } from '../config/passkeys';
import type { StoredPasskey } from './passkeys';

export async function storePasskey(passkey: StoredPasskey): Promise<void> {
  await AsyncStorage.setItem(PASSKEY_STORAGE_KEY, JSON.stringify(passkey));
}

export async function getStoredPasskey(): Promise<StoredPasskey | null> {
  const value = await AsyncStorage.getItem(PASSKEY_STORAGE_KEY);
  return value ? (JSON.parse(value) as StoredPasskey) : null;
}

export async function removeStoredPasskey(): Promise<void> {
  await AsyncStorage.removeItem(PASSKEY_STORAGE_KEY);
}
