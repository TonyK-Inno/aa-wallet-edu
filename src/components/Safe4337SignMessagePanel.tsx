import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { getErc4337ConfigMessage, isErc4337ConfigReady } from '../config/erc4337';
import { getSafeDeployConfigMessage, isSafeDeployConfigReady } from '../config/safe';
import { createPasskeyOwnerSigner } from '../lib/safe';
import {
  initSafe4337Account,
  isPasskey4337SafeOwner,
  signMessageWithPasskeyOwner4337,
} from '../lib/safe4337';
import { getStoredPasskey } from '../lib/storage';
import { formatAddress } from '../utils/formatAddress';

const DEFAULT_MESSAGE = 'Hello from aa-wallet-edu 4337 Safe on Sepolia';

export function Safe4337SignMessagePanel() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSigning, setIsSigning] = useState(false);
  const [hasStoredPasskey, setHasStoredPasskey] = useState(false);
  const [safeDeployed, setSafeDeployed] = useState(false);
  const [isPasskeyOwner, setIsPasskeyOwner] = useState(false);
  const [safeAddress, setSafeAddress] = useState<`0x${string}` | null>(null);
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [signedMessage, setSignedMessage] = useState<string | null>(null);
  const [encodedSignatures, setEncodedSignatures] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const configMessage = getErc4337ConfigMessage() ?? getSafeDeployConfigMessage();

  const loadSignState = useCallback(async () => {
    if (!isErc4337ConfigReady() || !isSafeDeployConfigReady()) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const storedPasskey = await getStoredPasskey();
      setHasStoredPasskey(Boolean(storedPasskey));

      const safeState = await initSafe4337Account();
      setSafeDeployed(safeState.isDeployed);
      setSafeAddress(safeState.safeAddress);

      if (!storedPasskey || !safeState.isDeployed) {
        setIsPasskeyOwner(false);
        return;
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      setIsPasskeyOwner(await isPasskey4337SafeOwner(safeState.pack, passkeySigner));
    } catch (error) {
      setIsPasskeyOwner(false);
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load 4337 sign state.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSignState();
  }, [loadSignState]);

  const onSignMessage = async () => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
      setErrorMessage('Enter a message to sign.');
      return;
    }

    setIsSigning(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setSignedMessage(null);
    setEncodedSignatures(null);

    try {
      const storedPasskey = await getStoredPasskey();
      if (!storedPasskey) {
        throw new Error('Create a passkey on Home first.');
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      const result = await signMessageWithPasskeyOwner4337(passkeySigner, trimmedMessage);

      setSafeAddress(result.safeAddress);
      setSignedMessage(result.message);
      setEncodedSignatures(result.encodedSignatures);
      setStatusMessage(
        `Message signed for 4337 Safe ${formatAddress(result.safeAddress)} — off-chain, no gas.`,
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to sign message.');
    } finally {
      setIsSigning(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color="#4f46e5" />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Sign message (Phase 10d)</Text>

      <Text style={styles.eduHint}>
        Same Safe message signing as the Direct tab, but bound to your 4337 Safe address. Biometrics
        unlock the passkey — no UserOp and no gas.
      </Text>

      {configMessage ? (
        <Text style={styles.warningText}>{configMessage}</Text>
      ) : !hasStoredPasskey ? (
        <Text style={styles.warningText}>Create a passkey on the Home tab first.</Text>
      ) : !safeDeployed ? (
        <Text style={styles.warningText}>Deploy the 4337 Safe before signing messages.</Text>
      ) : !isPasskeyOwner ? (
        <Text style={styles.warningText}>Add the passkey as a 4337 Safe owner before signing.</Text>
      ) : (
        <>
          {safeAddress ? (
            <Text style={styles.metaText}>4337 Safe {formatAddress(safeAddress)}</Text>
          ) : null}

          <TextInput
            editable={!isSigning}
            multiline
            onChangeText={setMessage}
            placeholder="Message to sign"
            placeholderTextColor="#a78bfa"
            style={styles.input}
            value={message}
          />

          <Pressable
            disabled={isSigning}
            onPress={onSignMessage}
            style={[styles.button, isSigning && styles.buttonDisabled]}
          >
            {isSigning ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Sign with passkey</Text>
            )}
          </Pressable>
        </>
      )}

      {signedMessage ? (
        <View style={styles.resultBox}>
          <Text style={styles.resultLabel}>Signed message</Text>
          <Text selectable style={styles.resultValue}>
            {signedMessage}
          </Text>
        </View>
      ) : null}

      {encodedSignatures ? (
        <View style={styles.resultBox}>
          <Text style={styles.resultLabel}>Encoded Safe signatures</Text>
          <Text selectable style={styles.signatureValue}>
            {encodedSignatures}
          </Text>
        </View>
      ) : null}

      {statusMessage ? <Text style={styles.successText}>{statusMessage}</Text> : null}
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
  metaText: {
    color: '#6d28d9',
    fontFamily: 'monospace',
    fontSize: 12,
  },
  warningText: {
    color: '#b45309',
    fontSize: 13,
    lineHeight: 19,
  },
  successText: {
    color: '#047857',
    fontSize: 13,
    lineHeight: 19,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 13,
    lineHeight: 19,
  },
  input: {
    backgroundColor: '#fff',
    borderColor: '#c4b5fd',
    borderRadius: 8,
    borderWidth: 1,
    color: '#312e81',
    fontSize: 14,
    minHeight: 80,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlignVertical: 'top',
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
  resultBox: {
    backgroundColor: '#ede9fe',
    borderColor: '#c4b5fd',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 12,
  },
  resultLabel: {
    color: '#4338ca',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  resultValue: {
    color: '#3730a3',
    fontSize: 14,
    lineHeight: 20,
  },
  signatureValue: {
    color: '#3730a3',
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 16,
  },
});
