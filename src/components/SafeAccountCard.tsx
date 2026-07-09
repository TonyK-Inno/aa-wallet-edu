import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getSafeDeployConfigMessage, isSafeDeployConfigReady } from '../config/safe';
import {
  deploySafeAccount,
  initSafeAccount,
  reconnectDeployedSafe,
  type SafeAccountState,
} from '../lib/safe';
import { formatAddress } from '../utils/formatAddress';
import { getSepoliaAddressUrl, getSepoliaTxUrl } from '../utils/openExplorer';

export function SafeAccountCard() {
  const [account, setAccount] = useState<SafeAccountState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployTxHash, setDeployTxHash] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const configMessage = getSafeDeployConfigMessage();

  const loadSafeAccount = useCallback(async () => {
    if (!isSafeDeployConfigReady()) {
      setAccount(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const state = await initSafeAccount();
      setAccount(state);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load Safe account.');
      setAccount(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSafeAccount();
  }, [loadSafeAccount]);

  const onDeploy = async () => {
    if (!account || account.isDeployed) {
      return;
    }

    setIsDeploying(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setDeployTxHash(null);

    try {
      const { receipt, safeAddress } = await deploySafeAccount(account.protocolKit);
      const protocolKit = await reconnectDeployedSafe(safeAddress);

      setAccount({
        protocolKit,
        safeAddress,
        isDeployed: true,
      });
      setDeployTxHash(receipt.transactionHash);
      setStatusMessage('Safe deployed on Sepolia. Fund this contract address for user balance demos.');
    } catch (error) {
      try {
        const state = await initSafeAccount();
        if (state.isDeployed) {
          setAccount(state);
          setStatusMessage(
            'Safe is deployed on Sepolia (RPC was slow to return the receipt). Fund this contract address for balance demos.',
          );
          return;
        }
      } catch {
        // Fall through to the original error message.
      }

      setErrorMessage(error instanceof Error ? error.message : 'Safe deployment failed.');
    } finally {
      setIsDeploying(false);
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
      <Text style={styles.cardTitle}>Direct path — Protocol Kit (Phase 3)</Text>

      <Text style={styles.eduHint}>
        Edu / tutorial path: deployer EOA sends a normal Sepolia tx via Protocol Kit. Your wallet
        address is a smart contract — not the passkey and not the deployer. Compare with the
        ERC-4337 panel below for production-style sponsored deploy.
      </Text>

      {configMessage ? (
        <Text style={styles.warningText}>{configMessage}</Text>
      ) : account ? (
        <>
          <View style={styles.statusBox}>
            <Text style={styles.statusTitle}>
              {account.isDeployed ? 'Deployed' : 'Predicted (not deployed yet)'}
            </Text>
            <Text style={styles.address}>{formatAddress(account.safeAddress)}</Text>
            <Text selectable style={styles.fullAddress}>
              {account.safeAddress}
            </Text>
          </View>

          {!account.isDeployed ? (
            <Pressable
              disabled={isDeploying}
              onPress={onDeploy}
              style={[styles.button, isDeploying && styles.buttonDisabled]}
            >
              {isDeploying ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Deploy Safe on Sepolia</Text>
              )}
            </Pressable>
          ) : null}

          {deployTxHash ? (
            <Pressable onPress={() => Linking.openURL(getSepoliaTxUrl(deployTxHash))}>
              <Text style={styles.linkText}>View deploy tx on Etherscan</Text>
            </Pressable>
          ) : null}

          <Pressable onPress={() => Linking.openURL(getSepoliaAddressUrl(account.safeAddress))}>
            <Text style={styles.linkText}>View Safe address on Etherscan</Text>
          </Pressable>
        </>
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
