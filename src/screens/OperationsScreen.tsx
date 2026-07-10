import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BalanceDisplay } from '../components/BalanceDisplay';
import { NetworkBanner } from '../components/NetworkBanner';
import { PasskeyOwnerCard } from '../components/PasskeyOwnerCard';
import { SafeAccountCard } from '../components/SafeAccountCard';
import { SignMessagePanel } from '../components/SignMessagePanel';

export function OperationsScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>Operations</Text>
        <Text style={styles.subtitle}>Direct path — Protocol Kit on Sepolia</Text>
        <Text style={styles.hint}>
          Deploy, balance, sign, and send through normal Safe txs. ERC-4337 (sponsored UserOps) comes
          later as a separate compare track — not a second tab yet.
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <NetworkBanner />
        <SafeAccountCard />
        <PasskeyOwnerCard />
        <BalanceDisplay />
        <SignMessagePanel />

        <View style={styles.placeholder}>
          <Text style={styles.placeholderTitle}>Coming in Phase 7</Text>
          <Text style={styles.placeholderText}>
            Send transaction from the Safe using your passkey owner.{'\n'}
            Gas is paid from the Safe ETH balance you funded in Phase 5.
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
    color: '#555',
    fontSize: 16,
  },
  hint: {
    color: '#888',
    fontSize: 13,
    lineHeight: 19,
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 24,
  },
  placeholder: {
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  placeholderTitle: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '600',
  },
  placeholderText: {
    color: '#64748b',
    fontSize: 13,
    lineHeight: 19,
  },
});
