function normalizePrivateKey(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }

  if (trimmed.startsWith('0x')) {
    return trimmed;
  }

  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    return `0x${trimmed}`;
  }

  return trimmed;
}

export const safeDeployerPrivateKey = normalizePrivateKey(
  process.env.EXPO_PUBLIC_SAFE_DEPLOYER_PK ?? '',
);

export const safeSaltNonce = process.env.EXPO_PUBLIC_SAFE_SALT_NONCE?.trim() || '0';

export function getSafeOwners(): `0x${string}`[] {
  const raw = process.env.EXPO_PUBLIC_SAFE_OWNERS?.trim() ?? '[]';

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((owner): owner is `0x${string}` => typeof owner === 'string' && owner.startsWith('0x'));
  } catch {
    return [];
  }
}

export function isSafeDeployConfigReady(): boolean {
  return safeDeployerPrivateKey.startsWith('0x') && getSafeOwners().length > 0;
}

export function getSafeDeployConfigMessage(): string | null {
  if (!safeDeployerPrivateKey.startsWith('0x')) {
    return 'Set EXPO_PUBLIC_SAFE_DEPLOYER_PK in .env (Sepolia test key only).';
  }

  if (getSafeOwners().length === 0) {
    return 'Set EXPO_PUBLIC_SAFE_OWNERS in .env — JSON array with at least one owner address.';
  }

  return null;
}
