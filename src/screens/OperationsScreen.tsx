import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NetworkBanner } from '../components/NetworkBanner';

export function OperationsScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>Operations</Text>
        <Text style={styles.subtitle}>Safe smart account actions</Text>
      </View>

      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Not built yet</Text>
        <Text style={styles.emptyText}>
          Phases 5–7 will add balance read, message signing, and send transaction through the
          Safe (UserOperation / Protocol Kit flow). See PLAN.md.
        </Text>
        <NetworkBanner />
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
    gap: 4,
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
  empty: {
    backgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
    marginTop: 8,
    padding: 20,
  },
  emptyTitle: {
    color: '#334155',
    fontSize: 16,
    fontWeight: '600',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
    lineHeight: 20,
  },
});
