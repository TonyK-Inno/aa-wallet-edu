import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetworkBanner } from '../components/NetworkBanner';
import { Safe4337BalanceDisplay } from '../components/Safe4337BalanceDisplay';
import { Safe4337Card } from '../components/Safe4337Card';
import { Safe4337PasskeyOwnerCard } from '../components/Safe4337PasskeyOwnerCard';
import { Safe4337SendTransactionPanel } from '../components/Safe4337SendTransactionPanel';
import { Safe4337SignMessagePanel } from '../components/Safe4337SignMessagePanel';

export function AccountAbstractionScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>ERC-4337</Text>
        <Text style={styles.subtitle}>Track B — Relay Kit + Pimlico on Sepolia</Text>
        <Text style={styles.hint}>
          Production-style account abstraction: bundler submits UserOperations, paymaster sponsors
          gas. This Safe address is different from the Direct tab — deploy and fund it separately.
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <NetworkBanner />
        <Safe4337Card />
        <Safe4337BalanceDisplay />
        <Safe4337PasskeyOwnerCard />
        <Safe4337SignMessagePanel />
        <Safe4337SendTransactionPanel />

        <View style={styles.eduBox}>
          <Text style={styles.eduTitle}>Track A vs Track B</Text>
          <Text style={styles.eduText}>
            Direct tab: deployer EOA signs setup txs and pays broadcast gas.{'\n'}
            4337 tab: UserOps through Pimlico — passkey signs ops, paymaster sponsors gas.{'\n'}
            Same passkey can own both Safes; fund and operate each address separately.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  header: {
    gap: 6,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    color: '#4f46e5',
    fontSize: 16,
    fontWeight: '500',
  },
  hint: {
    color: '#64748b',
    fontSize: 13,
    lineHeight: 19,
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 24,
  },
  eduBox: {
    backgroundColor: '#f5f3ff',
    borderColor: '#ddd6fe',
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
    padding: 14,
  },
  eduTitle: {
    color: '#4338ca',
    fontSize: 13,
    fontWeight: '600',
  },
  eduText: {
    color: '#5b21b6',
    fontSize: 13,
    lineHeight: 20,
  },
});
