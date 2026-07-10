import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BalanceDisplay } from '../components/BalanceDisplay';
import { NetworkBanner } from '../components/NetworkBanner';
import { PasskeyOwnerCard } from '../components/PasskeyOwnerCard';
import { SafeAccountCard } from '../components/SafeAccountCard';
import { SendTransactionPanel } from '../components/SendTransactionPanel';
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
        <SendTransactionPanel />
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
});
