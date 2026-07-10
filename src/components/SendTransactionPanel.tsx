import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  createPasskeyOwnerSigner,
  getSafeEthBalance,
  initSafeAccount,
  isPasskeySafeOwner,
  sendDummyTransactionWithPasskeyOwner,
} from '../lib/safe';
import { getStoredPasskey } from '../lib/storage';
import { formatAddress } from '../utils/formatAddress';
import { getSepoliaTxUrl } from '../utils/openExplorer';

export function SendTransactionPanel() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [hasStoredPasskey, setHasStoredPasskey] = useState(false);
  const [safeDeployed, setSafeDeployed] = useState(false);
  const [isPasskeyOwner, setIsPasskeyOwner] = useState(false);
  const [safeAddress, setSafeAddress] = useState<`0x${string}` | null>(null);
  const [balanceEth, setBalanceEth] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSendState = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const storedPasskey = await getStoredPasskey();
      setHasStoredPasskey(Boolean(storedPasskey));

      const safeState = await initSafeAccount();
      setSafeDeployed(safeState.isDeployed);
      setSafeAddress(safeState.safeAddress);

      if (!storedPasskey || !safeState.isDeployed) {
        setIsPasskeyOwner(false);
        setBalanceEth(null);
        return;
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      setIsPasskeyOwner(await isPasskeySafeOwner(safeState.protocolKit, passkeySigner));
      setBalanceEth(await getSafeEthBalance(safeState.safeAddress));
    } catch (error) {
      setIsPasskeyOwner(false);
      setBalanceEth(null);
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load send transaction state.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSendState();
  }, [loadSendState]);

  const onSendDummyTransaction = async () => {
    setIsSending(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setTxHash(null);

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
      if (!(await isPasskeySafeOwner(safeState.protocolKit, passkeySigner))) {
        throw new Error('Add the passkey as a Safe owner before sending.');
      }

      const balance = Number(await getSafeEthBalance(safeState.safeAddress));
      if (!Number.isFinite(balance) || balance <= 0) {
        throw new Error('Fund the Safe with Sepolia ETH first (Phase 5).');
      }

      const result = await sendDummyTransactionWithPasskeyOwner(
        safeState.safeAddress,
        passkeySigner,
      );

      setTxHash(result.txHash);
      setBalanceEth(await getSafeEthBalance(safeState.safeAddress));
      setStatusMessage(
        'Safe transaction executed on Sepolia. Passkey signed; deployer EOA broadcast execTransaction.',
      );
    } catch (error) {
      const txHashFromError = error instanceof Error
        ? (error.message.match(/0x[a-fA-F0-9]{64}/)?.[0] ?? null)
        : null;

      if (txHashFromError) {
        setTxHash(txHashFromError);
        setStatusMessage('Transaction likely confirmed on-chain (RPC was slow to return the receipt).');
        return;
      }

      setErrorMessage(error instanceof Error ? error.message : 'Failed to send Safe transaction.');
    } finally {
      setIsSending(false);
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
      <Text style={styles.cardTitle}>Send transaction (Phase 7)</Text>

      <Text style={styles.eduHint}>
        Full on-chain loop: passkey owner signs a Safe tx, deployer EOA submits execTransaction and
        pays broadcast gas. This demo sends a 0 ETH call to the Safe itself (Safe tutorial pattern).
      </Text>

      {!hasStoredPasskey ? (
        <Text style={styles.warningText}>Create a passkey on the Home tab first.</Text>
      ) : !safeDeployed ? (
        <Text style={styles.warningText}>Deploy the Safe before sending transactions.</Text>
      ) : !isPasskeyOwner ? (
        <Text style={styles.warningText}>Add the passkey as a Safe owner before sending.</Text>
      ) : balanceEth === '0' || balanceEth === null ? (
        <Text style={styles.warningText}>
          Fund the Safe with Sepolia ETH first. Deployer EOA also needs a little ETH for gas.
        </Text>
      ) : (
        <>
          {safeAddress ? (
            <Text style={styles.metaText}>
              Safe {formatAddress(safeAddress)} · balance {balanceEth} ETH
            </Text>
          ) : null}

          <Pressable
            disabled={isSending}
            onPress={onSendDummyTransaction}
            style={[styles.button, isSending && styles.buttonDisabled]}
          >
            {isSending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Send dummy Safe tx (passkey sign)</Text>
            )}
          </Pressable>
        </>
      )}

      {txHash ? (
        <Pressable onPress={() => Linking.openURL(getSepoliaTxUrl(txHash))}>
          <Text style={styles.linkText}>View transaction on Etherscan</Text>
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
  metaText: {
    color: '#475569',
    fontFamily: 'monospace',
    fontSize: 12,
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
