import { Linking } from 'react-native';

import { sepoliaExplorerUrl } from '../config/networks';

export function getSepoliaAddressUrl(address: string): string {
  return `${sepoliaExplorerUrl}/address/${address}`;
}

export function getSepoliaTxUrl(hash: string): string {
  return `${sepoliaExplorerUrl}/tx/${hash}`;
}

export async function openSepoliaAddress(address: string): Promise<void> {
  await Linking.openURL(getSepoliaAddressUrl(address));
}

export async function openSepoliaTx(hash: string): Promise<void> {
  await Linking.openURL(getSepoliaTxUrl(hash));
}
