import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getErc4337ConfigMessage, isErc4337ConfigReady } from '../config/erc4337';
import { getSafeDeployConfigMessage, isSafeDeployConfigReady } from '../config/safe';
import { createPasskeyOwnerSigner, getSafeEthBalance } from '../lib/safe';
import {
  initSafe4337Account,
  isPasskey4337SafeOwner,
  sendDummyTransaction4337,
} from '../lib/safe4337';
import { getStoredPasskey } from '../lib/storage';
import { formatAddress } from '../utils/formatAddress';
import { getJiffyscanUserOpUrl, getSepoliaTxUrl, isValidEvmTxHash } from '../utils/openExplorer';

export function Safe4337SendTransactionPanel() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [hasStoredPasskey, setHasStoredPasskey] = useState(false);
  const [safeDeployed, setSafeDeployed] = useState(false);
  const [isPasskeyOwner, setIsPasskeyOwner] = useState(false);
  const [safeAddress, setSafeAddress] = useState<`0x${string}` | null>(null);
  const [sendTarget, setSendTarget] = useState<`0x${string}` | null>(null);
  const [balanceEth, setBalanceEth] = useState<string | null>(null);
  const [userOpHash, setUserOpHash] = useState<string | null>(null);
  const [onChainTxHash, setOnChainTxHash] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const configMessage = getErc4337ConfigMessage() ?? getSafeDeployConfigMessage();

  const loadSendState = useCallback(async () => {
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
      setSafeAddress(safeState.safeAddress);

      if (!storedPasskey || !safeState.isDeployed) {
        setIsPasskeyOwner(false);
        setBalanceEth(null);
        return;
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      setIsPasskeyOwner(await isPasskey4337SafeOwner(safeState.pack, passkeySigner));
      setBalanceEth(await getSafeEthBalance(safeState.safeAddress));
    } catch (error) {
      setIsPasskeyOwner(false);
      setBalanceEth(null);
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load 4337 send state.');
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
    setUserOpHash(null);
    setOnChainTxHash(null);

    try {
      const storedPasskey = await getStoredPasskey();
      if (!storedPasskey) {
        throw new Error('Create a passkey on Home first.');
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      const result = await sendDummyTransaction4337(passkeySigner);

      setSafeAddress(result.safeAddress);
      setSendTarget(result.sendTarget);
      setUserOpHash(result.userOpHash);
      setOnChainTxHash(result.onChainTxHash);
      setBalanceEth(await getSafeEthBalance(result.safeAddress));
      setStatusMessage(
        `Sponsored UserOp sent 0 ETH to ${formatAddress(result.sendTarget)}. Deployer EOA signed the UserOp; Pimlico sponsored gas.`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to send sponsored UserOp.';
      const userOpFromError = message.match(/UserOp submitted \((0x[a-fA-F0-9]{64})\)/)?.[1] ?? null;

      if (userOpFromError) {
        setUserOpHash(userOpFromError);
      }

      setErrorMessage(message);
    } finally {
      setIsSending(false);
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
      <Text style={styles.cardTitle}>Send transaction (Phase 10e)</Text>

      <Text style={styles.eduHint}>
        Sponsored UserOp: bundler submits, Pimlico pays gas. Sends 0 ETH to your deployer address
        from EXPO_PUBLIC_SAFE_OWNERS (same MetaMask you used to set up the Safe). In this edu
        bootstrap, the deployer EOA signs the UserOp — passkey signs off-chain messages in 10d.
      </Text>

      {configMessage ? (
        <Text style={styles.warningText}>{configMessage}</Text>
      ) : !hasStoredPasskey ? (
        <Text style={styles.warningText}>Create a passkey on the Home tab first.</Text>
      ) : !safeDeployed ? (
        <Text style={styles.warningText}>Deploy the 4337 Safe before sending UserOps.</Text>
      ) : !isPasskeyOwner ? (
        <Text style={styles.warningText}>Add the passkey as a 4337 Safe owner before sending.</Text>
      ) : (
        <>
          {safeAddress ? (
            <Text style={styles.metaText}>
              4337 Safe {formatAddress(safeAddress)} · balance {balanceEth ?? '—'} ETH
              {sendTarget ? `\nSend target ${formatAddress(sendTarget)}` : ''}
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
              <Text style={styles.buttonText}>Send 0 ETH via sponsored UserOp</Text>
            )}
          </Pressable>
        </>
      )}

      {userOpHash ? (
        <>
          <Text selectable style={styles.hashText}>
            UserOp hash: {userOpHash}
          </Text>
          <Pressable onPress={() => Linking.openURL(getJiffyscanUserOpUrl(userOpHash))}>
            <Text style={styles.linkText}>View UserOp on Jiffyscan</Text>
          </Pressable>
        </>
      ) : null}

      {onChainTxHash && isValidEvmTxHash(onChainTxHash) ? (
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
  metaText: {
    color: '#6d28d9',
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
  hashText: {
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
