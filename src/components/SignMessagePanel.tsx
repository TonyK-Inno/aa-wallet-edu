import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createPasskeyOwnerSigner,
  initSafeAccount,
  isPasskeySafeOwner,
  signMessageWithPasskeyOwner,
} from '../lib/safe';
import { getStoredPasskey } from '../lib/storage';

const DEFAULT_MESSAGE = 'Hello from aa-wallet-edu on Sepolia';

export function SignMessagePanel() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSigning, setIsSigning] = useState(false);
  const [hasStoredPasskey, setHasStoredPasskey] = useState(false);
  const [safeDeployed, setSafeDeployed] = useState(false);
  const [isPasskeyOwner, setIsPasskeyOwner] = useState(false);
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [signedMessage, setSignedMessage] = useState<string | null>(null);
  const [encodedSignatures, setEncodedSignatures] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSignState = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const storedPasskey = await getStoredPasskey();
      setHasStoredPasskey(Boolean(storedPasskey));

      const safeState = await initSafeAccount();
      setSafeDeployed(safeState.isDeployed);

      if (!storedPasskey || !safeState.isDeployed) {
        setIsPasskeyOwner(false);
        return;
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      setIsPasskeyOwner(await isPasskeySafeOwner(safeState.protocolKit, passkeySigner));
    } catch (error) {
      setIsPasskeyOwner(false);
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load sign message state.');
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

      const safeState = await initSafeAccount();
      if (!safeState.isDeployed) {
        throw new Error('Deploy the Safe first.');
      }

      const passkeySigner = await createPasskeyOwnerSigner(storedPasskey);
      if (!(await isPasskeySafeOwner(safeState.protocolKit, passkeySigner))) {
        throw new Error('Add the passkey as a Safe owner before signing.');
      }

      const result = await signMessageWithPasskeyOwner(
        safeState.safeAddress,
        passkeySigner,
        trimmedMessage,
      );

      setSignedMessage(result.message);
      setEncodedSignatures(result.encodedSignatures);
      setStatusMessage('Message signed with your passkey Safe owner (off-chain, no gas).');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to sign message.');
    } finally {
      setIsSigning(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.card}>
        <ActivityIndicator color="#059669" />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Sign message (Phase 6)</Text>

      <Text style={styles.eduHint}>
        Unlike a plain wallet personal_sign, Safe wraps your text in a Safe message hash and records
        an owner signature you can verify off-chain. Biometrics unlock the passkey signer.
      </Text>

      {!hasStoredPasskey ? (
        <Text style={styles.warningText}>Create a passkey on the Home tab first.</Text>
      ) : !safeDeployed ? (
        <Text style={styles.warningText}>Deploy the Safe before signing messages.</Text>
      ) : !isPasskeyOwner ? (
        <Text style={styles.warningText}>Add the passkey as a Safe owner before signing.</Text>
      ) : (
        <>
          <TextInput
            editable={!isSigning}
            multiline
            onChangeText={setMessage}
            placeholder="Message to sign"
            placeholderTextColor="#94a3b8"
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
    borderColor: '#cbd5e1',
    borderRadius: 8,
    borderWidth: 1,
    color: '#0f172a',
    fontSize: 14,
    minHeight: 80,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlignVertical: 'top',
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
  resultBox: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
    padding: 12,
  },
  resultLabel: {
    color: '#047857',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  resultValue: {
    color: '#065f46',
    fontSize: 14,
    lineHeight: 20,
  },
  signatureValue: {
    color: '#065f46',
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 16,
  },
});
