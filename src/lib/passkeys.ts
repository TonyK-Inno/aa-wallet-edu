import type { Base64URLString } from 'react-native-passkeys/build/ReactNativePasskeys.types';
import RNBase64 from 'react-native-base64';
import { create, get, isSupported } from 'react-native-passkeys';
import type { CreationResponse } from 'react-native-passkeys/build/ReactNativePasskeys.types';

import {
  isPasskeyDomainConfigured,
  passkeyChallengeSeed,
  passkeyDomain,
  passkeyRpName,
  passkeyUserDisplayName,
  passkeyUserIdSeed,
  passkeyUserName,
} from '../config/passkeys';

export type StoredPasskey = CreationResponse & {
  /** Captured at create time — required after JSON storage for Safe.createPasskeySigner. */
  publicKey?: Base64URLString | null;
};

export function assertPasskeyDomainConfigured(): void {
  if (!isPasskeyDomainConfigured) {
    throw new Error(
      'Set EXPO_PUBLIC_PASSKEY_DOMAIN in .env to your ngrok HTTPS host (no https://). Restart Metro after changing .env.',
    );
  }
}

export function getPasskeySupportMessage(): string | null {
  if (!isSupported()) {
    return 'Passkeys are not supported on this device. Use an Android image with Play Store or iOS 15+.';
  }

  if (!isPasskeyDomainConfigured) {
    return 'Set EXPO_PUBLIC_PASSKEY_DOMAIN in .env (ngrok host) before creating a passkey.';
  }

  return null;
}

/** Create a new device passkey (Face ID / fingerprint). */
export async function createPasskey(): Promise<StoredPasskey> {
  assertPasskeyDomainConfigured();

  const challenge = bufferToBase64Url(utf8StringToBuffer(passkeyChallengeSeed));
  const userId = bufferToBase64Url(utf8StringToBuffer(passkeyUserIdSeed));

  const credentialRequestJson = {
    pubKeyCredParams: [{ alg: -7, type: 'public-key' as const }],
    challenge,
    rp: {
      id: passkeyDomain,
      name: passkeyRpName,
    },
    user: {
      displayName: passkeyUserDisplayName,
      id: userId,
      name: passkeyUserName,
    },
    timeout: 60_000,
    attestation: 'none' as const,
    authenticatorSelection: {
      requireResidentKey: true,
    },
  };

  const passkey = await create(credentialRequestJson);

  if (!passkey) {
    throw new Error('Passkey creation was cancelled or failed.');
  }

  const publicKey = passkey.response.getPublicKey?.() ?? null;

  return { ...passkey, publicKey };
}

/** Prompt biometrics to prove an existing stored passkey still works. */
export async function verifyStoredPasskey(credentialId: string) {
  assertPasskeyDomainConfigured();

  const challenge = bufferToBase64Url(utf8StringToBuffer(passkeyChallengeSeed));

  const assertion = await get({
    rpId: passkeyDomain,
    challenge,
    allowCredentials: [{ type: 'public-key', id: credentialId }],
    userVerification: 'required',
  });

  if (!assertion) {
    throw new Error('Passkey verification was cancelled or failed.');
  }

  return assertion;
}

/**
 * Used by Safe Protocol Kit in Phase 4+ when signing messages or transactions.
 * Converts WebAuthn request options from Protocol Kit into react-native-passkeys `get`.
 */
export async function getPasskey(
  options?: CredentialRequestOptions,
): Promise<Credential | null> {
  assertPasskeyDomainConfigured();

  const challenge = bufferSourceToBase64Url(options?.publicKey?.challenge);
  const allowCredentials = options?.publicKey?.allowCredentials?.map((cred) => ({
    type: cred.type,
    id: bufferSourceToBase64Url(cred.id),
  }));

  const credential = await get({
    rpId: passkeyDomain,
    challenge,
    userVerification: options?.publicKey?.userVerification,
    allowCredentials,
  });

  if (!credential?.response) {
    return null;
  }

  return {
    id: credential.id,
    rawId: base64UrlToArrayBuffer(credential.rawId),
    type: credential.type,
    response: {
      authenticatorData: base64UrlToArrayBuffer(credential.response.authenticatorData),
      clientDataJSON: base64UrlToArrayBuffer(credential.response.clientDataJSON),
      signature: base64UrlToArrayBuffer(credential.response.signature),
      userHandle: credential.response.userHandle
        ? base64UrlToArrayBuffer(credential.response.userHandle)
        : null,
    },
  } as Credential;
}

/** Rebuild a WebAuthn Credential from AsyncStorage JSON for Protocol Kit. */
export function storedPasskeyToCredential(stored: StoredPasskey): Credential {
  const publicKey = stored.publicKey ?? null;

  if (!publicKey) {
    throw new Error(
      'Stored passkey is missing publicKey. Remove and create a new passkey on Home, then try again.',
    );
  }

  return {
    id: stored.id,
    rawId: base64UrlToArrayBuffer(stored.rawId),
    type: stored.type,
    response: {
      clientDataJSON: base64UrlToArrayBuffer(stored.response.clientDataJSON),
      attestationObject: base64UrlToArrayBuffer(stored.response.attestationObject),
      getPublicKey: () => publicKey,
    } as AuthenticatorAttestationResponse,
  } as Credential;
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let str = '';

  for (const charCode of bytes) {
    str += String.fromCharCode(charCode);
  }

  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

function utf8StringToBuffer(value: string): ArrayBuffer {
  return new TextEncoder().encode(value).buffer;
}

function getBinaryString(buffer: ArrayBuffer | ArrayBufferView): string {
  const byteArray =
    buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : new Uint8Array(buffer.buffer);
  return Array.from(byteArray)
    .map((byte) => String.fromCharCode(byte))
    .join('');
}

function bufferSourceToBase64Url(bufferSource: BufferSource | undefined): string {
  if (!bufferSource) {
    return bufferToBase64Url(utf8StringToBuffer(passkeyChallengeSeed));
  }

  const binaryString = getBinaryString(bufferSource);
  const base64String = RNBase64.encode(binaryString);
  return base64String.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToArrayBuffer(base64: string): ArrayBuffer {
  let normalized = base64.replace(/-/g, '+').replace(/_/g, '/');
  while (normalized.length % 4 !== 0) {
    normalized += '=';
  }

  const binaryString = atob(normalized);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  return bytes.buffer;
}
