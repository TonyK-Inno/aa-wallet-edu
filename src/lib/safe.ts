import Safe, {
  getPasskeyOwnerAddress,
  getP256VerifierAddress,
  type PasskeyArgType,
} from '@safe-global/protocol-kit';
import { SigningMethod, type SafeMessage } from '@safe-global/types-kit';
import { getBalance, waitForTransactionReceipt } from 'viem/actions';
import { createPublicClient, formatEther, http } from 'viem';
import type { Account, Chain, Hex, Transport, WaitForTransactionReceiptReturnType } from 'viem';
import type { WalletClient } from 'viem';

import { getSafeOwners, safeDeployerPrivateKey, safeSaltNonce } from '../config/safe';
import { rpcUrl, sepoliaNetwork } from '../config/networks';
import { getPasskey, storedPasskeyToCredential, type StoredPasskey } from './passkeys';

export type SafeAccountState = {
  protocolKit: Safe;
  safeAddress: `0x${string}`;
  isDeployed: boolean;
};

export async function initSafeAccount(): Promise<SafeAccountState> {
  const owners = getSafeOwners();

  let protocolKit = await Safe.init({
    provider: rpcUrl,
    signer: safeDeployerPrivateKey,
    predictedSafe: {
      safeAccountConfig: {
        owners,
        threshold: 1,
      },
      safeDeploymentConfig: {
        saltNonce: safeSaltNonce,
      },
    },
  });

  const safeAddress = (await protocolKit.getAddress()) as `0x${string}`;
  let isDeployed = await protocolKit.isSafeDeployed();

  if (isDeployed) {
    protocolKit = await protocolKit.connect({
      provider: rpcUrl,
      signer: safeDeployerPrivateKey,
      safeAddress,
    });
  }

  return { protocolKit, safeAddress, isDeployed };
}

export async function deploySafeAccount(
  protocolKit: Safe,
): Promise<{ receipt: WaitForTransactionReceiptReturnType; safeAddress: `0x${string}` }> {
  const safeDeploymentTransaction = await protocolKit.createSafeDeploymentTransaction();
  const signer = (await protocolKit.getSafeProvider().getExternalSigner()) as WalletClient<
    Transport,
    Chain,
    Account
  >;
  const client = protocolKit.getSafeProvider().getExternalProvider();

  if (!signer) {
    throw new Error('Safe deployer signer missing — check EXPO_PUBLIC_SAFE_DEPLOYER_PK.');
  }

  const hash = await signer.sendTransaction({
    to: safeDeploymentTransaction.to as `0x${string}`,
    data: safeDeploymentTransaction.data as Hex,
    value: BigInt(safeDeploymentTransaction.value),
    account: signer.account,
  });

  const safeAddress = (await protocolKit.getAddress()) as `0x${string}`;

  try {
    const receipt = await waitForTransactionReceipt(client, {
      hash,
      pollingInterval: 2_000,
      timeout: 120_000,
    });

    return { receipt, safeAddress };
  } catch (error) {
    const isDeployed = await protocolKit.isSafeDeployed();

    if (isDeployed) {
      return {
        receipt: { transactionHash: hash, status: 'success' } as WaitForTransactionReceiptReturnType,
        safeAddress,
      };
    }

    throw error;
  }
}

export async function reconnectDeployedSafe(safeAddress: `0x${string}`): Promise<Safe> {
  return Safe.init({
    provider: rpcUrl,
    signer: safeDeployerPrivateKey,
    safeAddress,
  });
}

export async function createPasskeyOwnerSigner(storedPasskey: StoredPasskey): Promise<PasskeyArgType> {
  const credential = storedPasskeyToCredential(storedPasskey);
  const signer = await Safe.createPasskeySigner(credential);

  return {
    ...signer,
    verifierAddress: getP256VerifierAddress(String(sepoliaNetwork.id)),
    getFn: async (options) => {
      const credential = await getPasskey(options);
      if (!credential) {
        throw new Error('Passkey unlock was cancelled or failed.');
      }

      return credential;
    },
  };
}

export async function isPasskeySafeOwner(
  protocolKit: Safe,
  passkeySigner: PasskeyArgType,
): Promise<boolean> {
  const owners = await protocolKit.getOwners();
  const passkeyOwnerAddress = await getPasskeyOwnerAddress(protocolKit, passkeySigner);

  return owners.some((owner) => owner.toLowerCase() === passkeyOwnerAddress.toLowerCase());
}

async function waitUntilPasskeyOwner(
  protocolKit: Safe,
  passkeySigner: PasskeyArgType,
  maxAttempts = 20,
  delayMs = 3_000,
): Promise<boolean> {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (await isPasskeySafeOwner(protocolKit, passkeySigner)) {
      return true;
    }

    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  return false;
}

export async function addPasskeyOwner(
  protocolKit: Safe,
  passkeySigner: PasskeyArgType,
): Promise<{ receipt: WaitForTransactionReceiptReturnType; txHash: `0x${string}` }> {
  const addOwnerTx = await protocolKit.createAddOwnerTx({ passkey: passkeySigner });
  const client = protocolKit.getSafeProvider().getExternalProvider();
  const signedAddOwnerTx = await protocolKit.signTransaction(addOwnerTx, SigningMethod.ETH_SIGN);
  const txResult = await protocolKit.executeTransaction(signedAddOwnerTx);
  const txHash = txResult.hash as `0x${string}`;

  try {
    const receipt = await waitForTransactionReceipt(client, {
      hash: txHash,
      pollingInterval: 2_000,
      timeout: 180_000,
    });

    return { receipt, txHash };
  } catch (error) {
    if (await waitUntilPasskeyOwner(protocolKit, passkeySigner)) {
      return {
        receipt: { transactionHash: txHash, status: 'success' } as WaitForTransactionReceiptReturnType,
        txHash,
      };
    }

    throw error;
  }
}

export async function recoverPasskeyOwnerState(
  passkeySigner: PasskeyArgType,
): Promise<{ isOwner: boolean; ownerAddress: string | null; safeAddress: `0x${string}` | null }> {
  const safeState = await initSafeAccount();

  if (!safeState.isDeployed) {
    return { isOwner: false, ownerAddress: null, safeAddress: null };
  }

  const isOwner = await waitUntilPasskeyOwner(safeState.protocolKit, passkeySigner, 5, 2_000);

  if (!isOwner) {
    return { isOwner: false, ownerAddress: null, safeAddress: safeState.safeAddress };
  }

  return {
    isOwner: true,
    ownerAddress: await getPasskeyOwnerAddress(safeState.protocolKit, passkeySigner),
    safeAddress: safeState.safeAddress,
  };
}

export async function getSafeEthBalance(safeAddress: `0x${string}`): Promise<string> {
  const client = createPublicClient({
    chain: sepoliaNetwork,
    transport: http(rpcUrl),
  });
  const balanceWei = await getBalance(client, { address: safeAddress });

  return formatEther(balanceWei);
}

export async function signPasskeyMessage(
  passkeyProtocolKit: Safe,
  message: string,
): Promise<SafeMessage> {
  const safeMessage = passkeyProtocolKit.createMessage(message);

  return passkeyProtocolKit.signMessage(safeMessage, SigningMethod.ETH_SIGN);
}

export async function signMessageWithPasskeyOwner(
  safeAddress: `0x${string}`,
  passkeySigner: PasskeyArgType,
  message: string,
): Promise<{ message: string; encodedSignatures: string }> {
  const passkeyProtocolKit = await initPasskeySignerProtocolKit(safeAddress, passkeySigner);
  const signedMessage = await signPasskeyMessage(passkeyProtocolKit, message);

  return {
    message: String(signedMessage.data),
    encodedSignatures: signedMessage.encodedSignatures(),
  };
}

export async function sendPasskeySafeTransaction(
  deployerProtocolKit: Safe,
  passkeyProtocolKit: Safe,
  safeAddress: `0x${string}`,
): Promise<{ receipt: WaitForTransactionReceiptReturnType; txHash: `0x${string}` }> {
  const safeTransaction = await passkeyProtocolKit.createTransaction({
    transactions: [
      {
        to: safeAddress,
        value: '0',
        data: '0x',
      },
    ],
  });
  const client = deployerProtocolKit.getSafeProvider().getExternalProvider();
  const signedTransaction = await passkeyProtocolKit.signTransaction(safeTransaction);
  const txResult = await deployerProtocolKit.executeTransaction(signedTransaction);
  const txHash = txResult.hash as `0x${string}`;

  try {
    const receipt = await waitForTransactionReceipt(client, {
      hash: txHash,
      pollingInterval: 2_000,
      timeout: 180_000,
    });

    return { receipt, txHash };
  } catch (error) {
    if (await waitUntilTransactionMined(client, txHash)) {
      return {
        receipt: { transactionHash: txHash, status: 'success' } as WaitForTransactionReceiptReturnType,
        txHash,
      };
    }

    throw error;
  }
}

export async function sendDummyTransactionWithPasskeyOwner(
  safeAddress: `0x${string}`,
  passkeySigner: PasskeyArgType,
): Promise<{ txHash: `0x${string}` }> {
  const safeState = await initSafeAccount();
  const passkeyProtocolKit = await initPasskeySignerProtocolKit(safeAddress, passkeySigner);
  const { txHash } = await sendPasskeySafeTransaction(
    safeState.protocolKit,
    passkeyProtocolKit,
    safeAddress,
  );

  return { txHash };
}

async function waitUntilTransactionMined(
  client: ReturnType<Safe['getSafeProvider']> extends { getExternalProvider(): infer T } ? T : never,
  txHash: `0x${string}`,
  maxAttempts = 20,
  delayMs = 3_000,
): Promise<boolean> {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const receipt = await client.getTransactionReceipt({ hash: txHash });

    if (receipt?.status === 'success') {
      return true;
    }

    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  return false;
}

export async function initPasskeySignerProtocolKit(
  safeAddress: `0x${string}`,
  passkeySigner: PasskeyArgType,
): Promise<Safe> {
  return Safe.init({
    provider: rpcUrl,
    signer: passkeySigner,
    safeAddress,
  });
}
