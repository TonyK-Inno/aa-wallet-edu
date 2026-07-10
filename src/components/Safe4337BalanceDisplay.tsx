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
import { getSafeEthBalance } from '../lib/safe';
import { initSafe4337Account } from '../lib/safe4337';
import { formatAddress } from '../utils/formatAddress';
import { getSepoliaAddressUrl } from '../utils/openExplorer';

export function Safe4337BalanceDisplay() {
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [safeAddress, setSafeAddress] = useState<`0x${string}` | null>(null);
  const [isDeployed, setIsDeployed] = useState(false);
  const [balanceEth, setBalanceEth] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const configMessage = getErc4337ConfigMessage() ?? getSafeDeployConfigMessage();

  const loadBalance = useCallback(async (showRefreshSpinner = false) => {
    if (!isErc4337ConfigReady() || !isSafeDeployConfigReady()) {
      setIsLoading(false);
      return;
    }

    if (showRefreshSpinner) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setErrorMessage(null);

    try {
      const safeState = await initSafe4337Account();
      setSafeAddress(safeState.safeAddress);
      setIsDeployed(safeState.isDeployed);

      if (!safeState.isDeployed) {
        setBalanceEth(null);
        return;
      }

      setBalanceEth(await getSafeEthBalance(safeState.safeAddress));
    } catch (error) {
      setBalanceEth(null);
      setErrorMessage(error instanceof Error ? error.message : 'Failed to read 4337 Safe balance.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBalance();
  }, [loadBalance]);

  if (isLoading) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color="#4f46e5" />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>4337 Safe balance (Phase 10b)</Text>

      <Text style={styles.eduHint}>
        Fund this 4337 Safe address separately from the Direct tab Safe. Transfers use the smart
        account balance; sponsored UserOps only cover gas via Pimlico.
      </Text>

      {configMessage ? (
        <Text style={styles.warningText}>{configMessage}</Text>
      ) : !isDeployed ? (
        <Text style={styles.warningText}>Deploy the 4337 Safe above before reading balance.</Text>
      ) : (
        <>
          <View style={styles.balanceBox}>
            <Text style={styles.balanceLabel}>Sepolia ETH</Text>
            <Text style={styles.balanceValue}>{balanceEth ?? '—'} ETH</Text>
            {safeAddress ? (
              <>
                <Text style={styles.address}>{formatAddress(safeAddress)}</Text>
                <Text selectable style={styles.fullAddress}>
                  {safeAddress}
                </Text>
              </>
            ) : null}
          </View>

          <Pressable
            disabled={isRefreshing}
            onPress={() => loadBalance(true)}
            style={[styles.button, isRefreshing && styles.buttonDisabled]}
          >
            {isRefreshing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Refresh balance</Text>
            )}
          </Pressable>

          {safeAddress ? (
            <Pressable onPress={() => Linking.openURL(getSepoliaAddressUrl(safeAddress))}>
              <Text style={styles.linkText}>View 4337 Safe on Etherscan</Text>
            </Pressable>
          ) : null}
        </>
      )}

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
  errorText: {
    color: '#b91c1c',
    fontSize: 13,
    lineHeight: 19,
  },
  balanceBox: {
    backgroundColor: '#ede9fe',
    borderColor: '#c4b5fd',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 12,
  },
  balanceLabel: {
    color: '#4338ca',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  balanceValue: {
    color: '#3730a3',
    fontSize: 24,
    fontWeight: '700',
  },
  address: {
    fontFamily: 'monospace',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  fullAddress: {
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
