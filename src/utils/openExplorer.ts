import { Linking } from 'react-native';

import { sepoliaExplorerUrl } from '../config/networks';

export function getSepoliaAddressUrl(address: string): string {
  return `${sepoliaExplorerUrl}/address/${address}`;
}

export function getSepoliaTxUrl(hash: string): string {
  return `${sepoliaExplorerUrl}/tx/${hash}`;
}

export function isValidEvmTxHash(value: string | null | undefined): value is `0x${string}` {
  return typeof value === 'string' && /^0x[a-fA-F0-9]{64}$/.test(value);
}

export function getJiffyscanUserOpUrl(userOpHash: string): string {
  return `https://jiffyscan.xyz/userOpHash/${userOpHash}?network=sepolia`;
}

export async function openSepoliaAddress(address: string): Promise<void> {
  await Linking.openURL(getSepoliaAddressUrl(address));
}

export async function openSepoliaTx(hash: string): Promise<void> {
  await Linking.openURL(getSepoliaTxUrl(hash));
}
