import { sepoliaNetwork } from './networks';

export const pimlicoApiKey = process.env.EXPO_PUBLIC_PIMLICO_API_KEY?.trim() ?? '';

const sepoliaChainId = sepoliaNetwork.id;

export function getPimlicoBundlerUrl(): string {
  return `https://api.pimlico.io/v2/${sepoliaChainId}/rpc?add_balance_override&apikey=${pimlicoApiKey}`;
}

export function getPimlicoPaymasterUrl(): string {
  return `https://api.pimlico.io/v2/${sepoliaChainId}/rpc?apikey=${pimlicoApiKey}`;
}

export function isErc4337ConfigReady(): boolean {
  return pimlicoApiKey.length > 0;
}

export function getErc4337ConfigMessage(): string | null {
  if (!pimlicoApiKey) {
    return 'Set EXPO_PUBLIC_PIMLICO_API_KEY in .env (free tier at dashboard.pimlico.io).';
  }

  return null;
}
