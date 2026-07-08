export const PASSKEY_STORAGE_KEY = 'aa-wallet-edu-passkey';

export const passkeyDomain = process.env.EXPO_PUBLIC_PASSKEY_DOMAIN?.trim() ?? '';

export const isPasskeyDomainConfigured = passkeyDomain.length > 0;

export const passkeyRpName = 'AA Wallet Edu';

export const passkeyUserDisplayName = 'Safe account';

export const passkeyUserName = 'safe-account';

/** Static challenge for edu passkey create/get (Safe tutorial pattern). */
export const passkeyChallengeSeed = 'aa-wallet-edu-challenge';

export const passkeyUserIdSeed = 'aa-wallet-edu-user';
