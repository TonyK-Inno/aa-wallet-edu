import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getPasskeyOwnerAddress } from '@safe-global/protocol-kit';

import {
  addPasskeyOwner,
  createPasskeyOwnerSigner,
  initSafeAccount,
  isPasskeySafeOwner,
  recoverPasskeyOwnerState,
} from '../lib/safe';
import { getStoredPasskey } from '../lib/storage';
import { formatAddress } from '../utils/formatAddress';
import { getSepoliaTxUrl } from '../utils/openExplorer';

export function PasskeyOwnerCard() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [hasStoredPasskey, setHasStoredPasskey] = useState(false);
  const [passkeyOwnerAddress, setPasskeyOwnerAddress] = useState<string | null>(null);
  const [isPasskeyOwner, setIsPasskeyOwner] = useState(false);
  const [safeDeployed, setSafeDeployed] = useState(false);
  const [addOwnerTxHash, setAddOwnerTxHash] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPasskeyOwnerState = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const storedPasskey = await getStoredPasskey();
      setHasStoredPasskey(Boolean(storedPasskey));

      const safeState = await initSafeAccount();
      setSafeDeployed(safeState.isDeployed);

      if (!storedPasskey || !safeState.isDeployed) {
        setIsPasskeyOwner(false);
        setPasskeyOwnerAddress(null);
        return;
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      const ownerAddress = await getPasskeyOwnerAddress(safeState.protocolKit, passkeySigner);

      setPasskeyOwnerAddress(ownerAddress);
      setIsPasskeyOwner(await isPasskeySafeOwner(safeState.protocolKit, passkeySigner));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load passkey owner state.');
      setIsPasskeyOwner(false);
      setPasskeyOwnerAddress(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPasskeyOwnerState();
  }, [loadPasskeyOwnerState]);

  const onAddPasskeyOwner = async () => {
    setIsAdding(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setAddOwnerTxHash(null);

    try {
      const storedPasskey = await getStoredPasskey();
      if (!storedPasskey) {
        throw new Error('Create a passkey on Home first.');
      }

      const safeState = await initSafeAccount();
      if (!safeState.isDeployed) {
        throw new Error('Deploy the Safe first.');
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      const { txHash } = await addPasskeyOwner(safeState.protocolKit, passkeySigner);

      setAddOwnerTxHash(txHash);
      setPasskeyOwnerAddress(await getPasskeyOwnerAddress(safeState.protocolKit, passkeySigner));
      setIsPasskeyOwner(true);
      setStatusMessage(
        'Passkey registered as a Safe owner on-chain. Future sign/send steps can use biometric unlock.',
      );
    } catch (error) {
      const txHashFromError = error instanceof Error ? error.message.match(/0x[a-fA-F0-9]{64}/)?.[0] : null;

      try {
        const storedPasskey = await getStoredPasskey();
        if (storedPasskey) {
          const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
          const recovered = await recoverPasskeyOwnerState(passkeySigner);

          if (recovered.isOwner && recovered.ownerAddress) {
            setAddOwnerTxHash(txHashFromError ?? null);
            setPasskeyOwnerAddress(recovered.ownerAddress);
            setIsPasskeyOwner(true);
            setStatusMessage('Passkey owner added on Sepolia (RPC was slow to return the receipt).');
            return;
          }
        }
      } catch {
        // Fall through to the original error message.
      }

      setErrorMessage(error instanceof Error ? error.message : 'Failed to add passkey owner.');
    } finally {
      setIsAdding(false);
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
      <Text style={styles.cardTitle}>Passkey owner (Phase 4)</Text>

      <Text style={styles.eduHint}>
        Registers your device passkey as an on-chain Safe owner. The deployer EOA signs this setup tx;
        later message and send steps can use passkey biometrics.
      </Text>

      {!hasStoredPasskey ? (
        <Text style={styles.warningText}>Create a passkey on the Home tab first.</Text>
      ) : !safeDeployed ? (
        <Text style={styles.warningText}>Deploy the Safe above before adding a passkey owner.</Text>
      ) : isPasskeyOwner ? (
        <View style={styles.statusBox}>
          <Text style={styles.statusTitle}>Passkey is a Safe owner</Text>
          {passkeyOwnerAddress ? (
            <>
              <Text style={styles.address}>{formatAddress(passkeyOwnerAddress)}</Text>
              <Text selectable style={styles.fullAddress}>
                {passkeyOwnerAddress}
              </Text>
            </>
          ) : null}
        </View>
      ) : (
        <Pressable
          disabled={isAdding}
          onPress={onAddPasskeyOwner}
          style={[styles.button, isAdding && styles.buttonDisabled]}
        >
          {isAdding ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Add passkey as Safe owner</Text>
          )}
        </Pressable>
      )}

      {addOwnerTxHash ? (
        <Pressable onPress={() => Linking.openURL(getSepoliaTxUrl(addOwnerTxHash))}>
          <Text style={styles.linkText}>View add-owner tx on Etherscan</Text>
        </Pressable>
      ) : null}

      {statusMessage ? <Text style={styles.successText}>{statusMessage}</Text> : null}
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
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
  address: {
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '600',
  },
  fullAddress: {
    color: '#64748b',
    fontFamily: 'monospace',
    fontSize: 11,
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
  linkText: {
    color: '#047857',
    fontSize: 13,
    fontWeight: '600',
  },
});
