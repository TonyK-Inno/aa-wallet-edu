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

import { getErc4337ConfigMessage, isErc4337ConfigReady } from '../config/erc4337';
import { getSafeDeployConfigMessage, isSafeDeployConfigReady } from '../config/safe';
import { createPasskeyOwnerSigner } from '../lib/safe';
import {
  addPasskeyOwner4337,
  initSafe4337Account,
  isPasskey4337SafeOwner,
  recoverPasskey4337OwnerState,
} from '../lib/safe4337';
import { getStoredPasskey } from '../lib/storage';
import { formatAddress } from '../utils/formatAddress';
import { getJiffyscanUserOpUrl, getSepoliaTxUrl } from '../utils/openExplorer';

export function Safe4337PasskeyOwnerCard() {
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [hasStoredPasskey, setHasStoredPasskey] = useState(false);
  const [passkeyOwnerAddress, setPasskeyOwnerAddress] = useState<string | null>(null);
  const [isPasskeyOwner, setIsPasskeyOwner] = useState(false);
  const [safeDeployed, setSafeDeployed] = useState(false);
  const [userOpHash, setUserOpHash] = useState<string | null>(null);
  const [onChainTxHash, setOnChainTxHash] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const configMessage = getErc4337ConfigMessage() ?? getSafeDeployConfigMessage();

  const loadPasskeyOwnerState = useCallback(async () => {
    if (!isErc4337ConfigReady() || !isSafeDeployConfigReady()) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const storedPasskey = await getStoredPasskey();
      setHasStoredPasskey(Boolean(storedPasskey));

      const safeState = await initSafe4337Account();
      setSafeDeployed(safeState.isDeployed);

      if (!storedPasskey || !safeState.isDeployed) {
        setIsPasskeyOwner(false);
        setPasskeyOwnerAddress(null);
        return;
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      const ownerAddress = await getPasskeyOwnerAddress(safeState.pack.protocolKit, passkeySigner);

      setPasskeyOwnerAddress(ownerAddress);
      setIsPasskeyOwner(await isPasskey4337SafeOwner(safeState.pack, passkeySigner));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load 4337 passkey owner state.');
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
    setUserOpHash(null);
    setOnChainTxHash(null);

    try {
      const storedPasskey = await getStoredPasskey();
      if (!storedPasskey) {
        throw new Error('Create a passkey on Home first.');
      }

      const safeState = await initSafe4337Account();
      if (!safeState.isDeployed) {
        throw new Error('Deploy the 4337 Safe first.');
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      const result = await addPasskeyOwner4337(safeState.pack, passkeySigner);

      setUserOpHash(result.userOpHash);
      setOnChainTxHash(result.onChainTxHash);
      setPasskeyOwnerAddress(
        await getPasskeyOwnerAddress(safeState.pack.protocolKit, passkeySigner),
      );
      setIsPasskeyOwner(true);
      setStatusMessage(
        'Passkey added as 4337 Safe owner via sponsored UserOp. Deployer EOA signed this setup op; later steps can use passkey biometrics.',
      );
    } catch (error) {
      try {
        const storedPasskey = await getStoredPasskey();
        if (storedPasskey) {
          const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
          const recovered = await recoverPasskey4337OwnerState(passkeySigner);

          if (recovered.isOwner && recovered.ownerAddress) {
            setPasskeyOwnerAddress(recovered.ownerAddress);
            setIsPasskeyOwner(true);
            setStatusMessage('Passkey owner added on 4337 Safe (RPC or bundler was slow to return the receipt).');
            return;
          }
        }
      } catch {
        // Fall through to the original error message.
      }

      setErrorMessage(error instanceof Error ? error.message : 'Failed to add passkey owner on 4337 Safe.');
    } finally {
      setIsAdding(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color="#4f46e5" />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Passkey owner (Phase 10c)</Text>

      <Text style={styles.eduHint}>
        Adds your Home passkey as an owner on this 4337 Safe through a sponsored UserOp. The deployer
        EOA still signs this setup op; Pimlico sponsors gas. After this, sign/send UserOps can move to
        passkey biometrics (Phase 10d–10e).
      </Text>

      {configMessage ? (
        <Text style={styles.warningText}>{configMessage}</Text>
      ) : !hasStoredPasskey ? (
        <Text style={styles.warningText}>Create a passkey on the Home tab first.</Text>
      ) : !safeDeployed ? (
        <Text style={styles.warningText}>Deploy the 4337 Safe above before adding a passkey owner.</Text>
      ) : isPasskeyOwner ? (
        <View style={styles.statusBox}>
          <Text style={styles.statusTitle}>Passkey is a 4337 Safe owner</Text>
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
            <Text style={styles.buttonText}>Add passkey owner (sponsored UserOp)</Text>
          )}
        </Pressable>
      )}

      {userOpHash ? (
        <>
          <Text selectable style={styles.metaText}>
            UserOp hash: {userOpHash}
          </Text>
          <Pressable onPress={() => Linking.openURL(getJiffyscanUserOpUrl(userOpHash))}>
            <Text style={styles.linkText}>View UserOp on Jiffyscan</Text>
          </Pressable>
        </>
      ) : null}

      {onChainTxHash ? (
        <Pressable onPress={() => Linking.openURL(getSepoliaTxUrl(onChainTxHash))}>
          <Text style={styles.linkText}>View bundle tx on Etherscan</Text>
        </Pressable>
      ) : null}

      {statusMessage ? <Text style={styles.successText}>{statusMessage}</Text> : null}
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#f5f3ff',
    borderColor: '#ddd6fe',
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  cardTitle: {
    color: '#3730a3',
    fontSize: 15,
    fontWeight: '600',
  },
  eduHint: {
    color: '#5b21b6',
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
    backgroundColor: '#ede9fe',
    borderColor: '#c4b5fd',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 12,
  },
  statusTitle: {
    color: '#4338ca',
    fontSize: 13,
    fontWeight: '600',
  },
  address: {
    fontFamily: 'monospace',
    fontSize: 16,
    fontWeight: '600',
  },
  fullAddress: {
    color: '#6d28d9',
    fontFamily: 'monospace',
    fontSize: 11,
  },
  metaText: {
    color: '#6d28d9',
    fontFamily: 'monospace',
    fontSize: 11,
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#4f46e5',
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
    color: '#4338ca',
    fontSize: 13,
    fontWeight: '600',
  },
});
