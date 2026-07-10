import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { getSafeEthBalance, initSafeAccount } from '../lib/safe';
import { formatAddress } from '../utils/formatAddress';
import { getSepoliaAddressUrl } from '../utils/openExplorer';

export function BalanceDisplay() {
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [safeAddress, setSafeAddress] = useState<`0x${string}` | null>(null);
  const [isDeployed, setIsDeployed] = useState(false);
  const [balanceEth, setBalanceEth] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadBalance = useCallback(async (showRefreshSpinner = false) => {
    if (showRefreshSpinner) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setErrorMessage(null);

    try {
      const safeState = await initSafeAccount();
      setSafeAddress(safeState.safeAddress);
      setIsDeployed(safeState.isDeployed);

      if (!safeState.isDeployed) {
        setBalanceEth(null);
        return;
      }

      setBalanceEth(await getSafeEthBalance(safeState.safeAddress));
    } catch (error) {
      setBalanceEth(null);
      setErrorMessage(error instanceof Error ? error.message : 'Failed to read Safe balance.');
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
        <ActivityIndicator color="#059669" />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Safe balance (Phase 5)</Text>

      <Text style={styles.eduHint}>
        ETH lives on the Safe contract address, not your deployer EOA or passkey signer. Fund this
        address from a Sepolia faucet before send demos in Phase 7.
      </Text>

      {!isDeployed ? (
        <Text style={styles.warningText}>Deploy the Safe above to read its balance.</Text>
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
              <Text style={styles.linkText}>View Safe address on Etherscan</Text>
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
  errorText: {
    color: '#b91c1c',
    fontSize: 13,
    lineHeight: 19,
  },
  balanceBox: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 12,
  },
  balanceLabel: {
    color: '#047857',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  balanceValue: {
    color: '#065f46',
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
