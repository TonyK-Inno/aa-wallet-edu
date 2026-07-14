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
import {
  deploySafe4337Account,
  initSafe4337Account,
  type Safe4337AccountState,
} from '../lib/safe4337';
import { formatAddress } from '../utils/formatAddress';
import { getJiffyscanUserOpUrl, getSepoliaAddressUrl, getSepoliaTxUrl } from '../utils/openExplorer';

export function Safe4337Card() {
  const [account, setAccount] = useState<Safe4337AccountState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeploying, setIsDeploying] = useState(false);
  const [userOpHash, setUserOpHash] = useState<string | null>(null);
  const [deployTxHash, setDeployTxHash] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const erc4337ConfigMessage = getErc4337ConfigMessage();
  const deployConfigMessage = getSafeDeployConfigMessage();

  const loadSafe4337Account = useCallback(async () => {
    if (!isErc4337ConfigReady() || !isSafeDeployConfigReady()) {
      setAccount(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const state = await initSafe4337Account();
      setAccount(state);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load ERC-4337 Safe.');
      setAccount(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSafe4337Account();
  }, [loadSafe4337Account]);

  const onDeploy = async () => {
    if (!account || account.isDeployed) {
      return;
    }

    setIsDeploying(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setUserOpHash(null);
    setDeployTxHash(null);

    try {
      const { userOpHash: opHash, onChainTxHash, safeAddress } = await deploySafe4337Account(account.pack);

      const refreshed = await initSafe4337Account();
      setAccount(refreshed);
      setUserOpHash(opHash);
      setDeployTxHash(onChainTxHash);
      setStatusMessage(
        `Safe deployed via sponsored UserOperation at ${formatAddress(safeAddress)}. Pimlico paymaster covered gas — deployer EOA did not need Sepolia ETH.`,
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'ERC-4337 deployment failed.');
    } finally {
      setIsDeploying(false);
    }
  };

  const configMessage = erc4337ConfigMessage ?? deployConfigMessage;

  if (isLoading) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color="#4f46e5" />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>ERC-4337 path (Phase 10)</Text>

      <Text style={styles.eduHint}>
        Production-style account abstraction: bundler submits a UserOperation, Pimlico paymaster
        sponsors gas. The 4337 Safe deploys counterfactually on the first sponsored op — its address
        differs from the Direct tab Safe even with the same owners and salt in .env.
      </Text>

      {configMessage ? (
        <Text style={styles.warningText}>{configMessage}</Text>
      ) : account ? (
        <>
          <View style={styles.statusBox}>
            <Text style={styles.statusTitle}>
              {account.isDeployed ? 'Deployed (4337)' : 'Predicted (4337, not deployed yet)'}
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
                <Text style={styles.buttonText}>Deploy via sponsored UserOp</Text>
              )}
            </Pressable>
          ) : null}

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

          {deployTxHash ? (
            <Pressable onPress={() => Linking.openURL(getSepoliaTxUrl(deployTxHash))}>
              <Text style={styles.linkText}>View bundle tx on Etherscan</Text>
            </Pressable>
          ) : null}

          <Pressable onPress={() => Linking.openURL(getSepoliaAddressUrl(account.safeAddress))}>
            <Text style={styles.linkText}>View 4337 Safe address on Etherscan</Text>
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
