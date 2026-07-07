import { StyleSheet, Text, View } from 'react-native';

import { sepoliaNetwork } from '../config/networks';

export function NetworkBanner() {
  return (
    <View style={styles.banner}>
      <Text style={styles.text}>
        Network: {sepoliaNetwork.name} (chain {sepoliaNetwork.id})
      </Text>
      <Text style={styles.subtext}>
        Smart account demo — contract address on-chain, passkey as owner (not MetaMask).
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: '100%',
  },
  text: {
    color: '#047857',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  subtext: {
    color: '#059669',
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
  },
});
