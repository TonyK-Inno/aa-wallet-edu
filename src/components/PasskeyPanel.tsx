import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { isPasskeyDomainConfigured, passkeyDomain } from '../config/passkeys';
import {
  createPasskey,
  getPasskeySupportMessage,
  verifyStoredPasskey,
  type StoredPasskey,
} from '../lib/passkeys';
import { getStoredPasskey, removeStoredPasskey, storePasskey } from '../lib/storage';

export function PasskeyPanel() {
  const [storedPasskey, setStoredPasskey] = useState<StoredPasskey | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const supportMessage = getPasskeySupportMessage();

  const loadStoredPasskey = useCallback(async () => {
    setIsLoading(true);
    try {
      const passkey = await getStoredPasskey();
      setStoredPasskey(passkey);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStoredPasskey();
  }, [loadStoredPasskey]);

  const onCreatePasskey = async () => {
    setIsBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const passkey = await createPasskey();
      await storePasskey(passkey);
      setStoredPasskey(passkey);
      setStatusMessage('Passkey created and saved on this device.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Passkey creation failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const onRestorePasskey = async () => {
    if (!storedPasskey) {
      return;
    }

    setIsBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      await verifyStoredPasskey(storedPasskey.id);
      setStatusMessage('Passkey verified with biometrics. Ready for Safe owner setup in Phase 4.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Passkey verification failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const onRemovePasskey = async () => {
    setIsBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      await removeStoredPasskey();
      setStoredPasskey(null);
      setStatusMessage('Stored passkey removed from this device.');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not remove passkey.');
    } finally {
      setIsBusy(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color="#059669" />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Passkey (Phase 2)</Text>

      <Text style={styles.eduHint}>
        WebAuthn passkeys use Face ID / fingerprint instead of a seed phrase. The RP ID must be a
        real HTTPS domain (ngrok), not localhost. Phase 4 will register this passkey as a Safe
        owner on-chain.
      </Text>

      {isPasskeyDomainConfigured ? (
        <Text style={styles.metaText}>RP domain: {passkeyDomain}</Text>
      ) : (
        <Text style={styles.warningText}>
          Add EXPO_PUBLIC_PASSKEY_DOMAIN to .env and run `npm run aasa` + `ngrok http 3000`.
        </Text>
      )}

      {storedPasskey ? (
        <View style={styles.statusBox}>
          <Text style={styles.statusTitle}>Passkey on device</Text>
          <Text style={styles.statusText}>Credential ID: {storedPasskey.id.slice(0, 24)}…</Text>
        </View>
      ) : (
        <Text style={styles.emptyText}>No passkey stored yet.</Text>
      )}

      {supportMessage ? <Text style={styles.warningText}>{supportMessage}</Text> : null}
      {statusMessage ? <Text style={styles.successText}>{statusMessage}</Text> : null}
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

      <View style={styles.actions}>
        {!storedPasskey ? (
          <Pressable
            disabled={Boolean(supportMessage) || isBusy}
            onPress={onCreatePasskey}
            style={[styles.button, (Boolean(supportMessage) || isBusy) && styles.buttonDisabled]}
          >
            {isBusy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Create passkey</Text>
            )}
          </Pressable>
        ) : (
          <>
            <Pressable
              disabled={Boolean(supportMessage) || isBusy}
              onPress={onRestorePasskey}
              style={[styles.button, (Boolean(supportMessage) || isBusy) && styles.buttonDisabled]}
            >
              {isBusy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Restore / verify passkey</Text>
              )}
            </Pressable>

            <Pressable
              disabled={isBusy}
              onPress={onRemovePasskey}
              style={[styles.secondaryButton, isBusy && styles.buttonDisabled]}
            >
              <Text style={styles.secondaryButtonText}>Remove stored passkey</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  cardTitle: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '600',
  },
  eduHint: {
    color: '#64748b',
    fontSize: 13,
    lineHeight: 19,
  },
  metaText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '500',
  },
  warningText: {
    color: '#b45309',
    fontSize: 13,
    lineHeight: 19,
  },
  successText: {
    color: '#047857',
    fontSize: 13,
    lineHeight: 19,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 13,
    lineHeight: 19,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
  },
  statusBox: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 12,
  },
  statusTitle: {
    color: '#047857',
    fontSize: 13,
    fontWeight: '600',
  },
  statusText: {
    color: '#059669',
    fontSize: 12,
  },
  actions: {
    gap: 8,
    marginTop: 4,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#059669',
    borderRadius: 10,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    alignItems: 'center',
    borderColor: '#cbd5e1',
    borderRadius: 10,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  secondaryButtonText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '600',
  },
});
