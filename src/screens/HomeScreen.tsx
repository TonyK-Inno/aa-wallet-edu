import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetworkBanner } from '../components/NetworkBanner';

export function HomeScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>AA Wallet Edu</Text>
        <Text style={styles.subtitle}>Smart account (Safe + passkeys)</Text>
        <Text style={styles.hint}>
          Phase 0 shell — follow PLAN.md to add passkey onboarding and Safe deployment.
        </Text>
      </View>

      <View style={styles.panel}>
        <NetworkBanner />

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Coming in Phase 2+</Text>
          <Text style={styles.cardText}>
            • Create passkey (Face ID / fingerprint){'\n'}• Deploy Safe smart account on Sepolia
            {'\n'}• Show smart account balance{'\n'}• Sign & send via Safe + passkey owner
          </Text>
        </View>

        <View style={styles.eduBox}>
          <Text style={styles.eduTitle}>How this differs from your other edu apps</Text>
          <Text style={styles.eduText}>
            WalletConnect Edu: external MetaMask signs.{'\n'}
            Privy Edu: embedded wallet signs in-app.{'\n'}
            This app: your wallet is a smart contract; passkey is an owner.
          </Text>
        </View>
      </View>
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
    gap: 8,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    color: '#555',
    fontSize: 18,
  },
  hint: {
    color: '#888',
    fontSize: 14,
    lineHeight: 20,
  },
  panel: {
    gap: 12,
    width: '100%',
  },
  card: {
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  cardTitle: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '600',
  },
  cardText: {
    color: '#64748b',
    fontSize: 14,
    lineHeight: 22,
  },
  eduBox: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
    padding: 14,
  },
  eduTitle: {
    color: '#047857',
    fontSize: 13,
    fontWeight: '600',
  },
  eduText: {
    color: '#059669',
    fontSize: 13,
    lineHeight: 20,
  },
});
