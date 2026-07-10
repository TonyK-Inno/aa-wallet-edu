import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetworkBanner } from '../components/NetworkBanner';
import { Safe4337BalanceDisplay } from '../components/Safe4337BalanceDisplay';
import { Safe4337Card } from '../components/Safe4337Card';
import { Safe4337PasskeyOwnerCard } from '../components/Safe4337PasskeyOwnerCard';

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

        <View style={styles.eduBox}>
          <Text style={styles.eduTitle}>Passkey — same device key, different Safe</Text>
          <Text style={styles.eduText}>
            One passkey on Home can own both Safes, but each Safe needs its own add-owner step. Direct
            tab used a normal tx; this tab uses a sponsored UserOp (Phase 10c).
          </Text>
        </View>

        <View style={styles.placeholder}>
          <Text style={styles.placeholderTitle}>Coming in Phases 10d–10e</Text>
          <Text style={styles.placeholderText}>
            Sign message → sponsored send with passkey-signed UserOps.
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
  placeholder: {
    backgroundColor: '#f5f3ff',
    borderColor: '#ddd6fe',
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  placeholderTitle: {
    color: '#3730a3',
    fontSize: 15,
    fontWeight: '600',
  },
  placeholderText: {
    color: '#6d28d9',
    fontSize: 13,
    lineHeight: 19,
  },
});
