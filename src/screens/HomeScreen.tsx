import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetworkBanner } from '../components/NetworkBanner';
import { PasskeyPanel } from '../components/PasskeyPanel';

export function HomeScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>AA Wallet Edu</Text>
        <Text style={styles.subtitle}>Smart account (Safe + passkeys)</Text>
        <Text style={styles.hint}>
          Create a passkey here first, then use Direct for the tutorial path or 4337 for sponsored
          UserOperations. Same passkey can own both Safes once each is set up.
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <NetworkBanner />
        <PasskeyPanel />

        <View style={styles.eduBox}>
          <Text style={styles.eduTitle}>How this differs from your other edu apps</Text>
          <Text style={styles.eduText}>
            WalletConnect Edu: external MetaMask signs.{'\n'}
            Privy Edu: embedded wallet signs in-app.{'\n'}
            This app: your wallet is a smart contract; passkey is an owner.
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
    gap: 8,
    marginBottom: 16,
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
  scrollContent: {
    gap: 12,
    paddingBottom: 24,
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
