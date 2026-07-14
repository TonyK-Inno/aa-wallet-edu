import { Safe4337Pack } from '@safe-global/relay-kit';
import type { UserOperationReceipt } from '@safe-global/relay-kit';
import {
  getPasskeyOwnerAddress,
  type PasskeyArgType,
} from '@safe-global/protocol-kit';
import type { MetaTransactionData } from '@safe-global/types-kit';

import {
  getPimlicoBundlerUrl,
  getPimlicoPaymasterUrl,
  isErc4337ConfigReady,
} from '../config/erc4337';
import { getSafeOwners, safeDeployerPrivateKey, safeSaltNonce } from '../config/safe';
import { rpcUrl } from '../config/networks';
import { isValidEvmTxHash } from '../utils/openExplorer';
import { isPasskeySafeOwner, signMessageWithPasskeyOwner } from './safe';

// 4337 Safes use the 4337 module as fallback handler — a 0 ETH self-call with empty
// data reverts during executeUserOp (AA33). Direct-tab self-call dummies do not apply here.
export function get4337SendTarget(): `0x${string}` {
  const [deployerOwner] = getSafeOwners();

  if (!deployerOwner) {
    throw new Error('Set EXPO_PUBLIC_SAFE_OWNERS in .env with your deployer address.');
  }

  return deployerOwner;
}

export type Safe4337AccountState = {
  pack: Safe4337Pack;
  safeAddress: `0x${string}`;
  isDeployed: boolean;
};

type Safe4337PackOptions =
  | { safeAddress: string }
  | { owners: string[]; threshold: number; saltNonce?: string };

type Safe4337Signer = string | PasskeyArgType;

async function initSafe4337Pack(
  options: Safe4337PackOptions,
  signer: Safe4337Signer = safeDeployerPrivateKey,
): Promise<Safe4337Pack> {
  return Safe4337Pack.init({
    provider: rpcUrl,
    signer,
    bundlerUrl: getPimlicoBundlerUrl(),
    paymasterOptions: {
      isSponsored: true,
      paymasterUrl: getPimlicoPaymasterUrl(),
    },
    options,
  });
}

export async function initSafe4337PasskeyPack(
  safeAddress: `0x${string}`,
  passkeySigner: PasskeyArgType,
): Promise<Safe4337Pack> {
  return initSafe4337Pack({ safeAddress }, passkeySigner);
}

export async function initSafe4337Account(): Promise<Safe4337AccountState> {
  if (!isErc4337ConfigReady()) {
    throw new Error('ERC-4337 config missing — set EXPO_PUBLIC_PIMLICO_API_KEY.');
  }

  const owners = getSafeOwners();
  const predictedPack = await initSafe4337Pack({
    owners,
    threshold: 1,
    saltNonce: safeSaltNonce,
  });

  const safeAddress = (await predictedPack.protocolKit.getAddress()) as `0x${string}`;
  const isDeployed = await predictedPack.protocolKit.isSafeDeployed();

  if (!isDeployed) {
    return { pack: predictedPack, safeAddress, isDeployed: false };
  }

  // Predicted init only computes the address; owner/setup txs need a connected deployed Safe.
  const pack = await initSafe4337Pack({ safeAddress });

  return { pack, safeAddress, isDeployed: true };
}

export async function deploySafe4337Account(
  pack: Safe4337Pack,
): Promise<{
  userOpHash: string;
  receipt: UserOperationReceipt;
  onChainTxHash: `0x${string}`;
  safeAddress: `0x${string}`;
}> {
  const safeAddress = (await pack.protocolKit.getAddress()) as `0x${string}`;
  const { userOpHash, receipt, onChainTxHash } = await executeSponsoredUserOperation(pack, [
    { to: safeAddress, value: '0', data: '0x' },
  ]);

  return { userOpHash, receipt, onChainTxHash, safeAddress };
}

export async function executeSponsoredUserOperation(
  pack: Safe4337Pack,
  transactions: MetaTransactionData[],
): Promise<{ userOpHash: string; receipt: UserOperationReceipt; onChainTxHash: `0x${string}` }> {
  const safeOperation = await pack.createTransaction({ transactions });
  const signedSafeOperation = await pack.signSafeOperation(safeOperation);
  const userOpHash = await pack.executeTransaction({ executable: signedSafeOperation });

  let receipt: UserOperationReceipt | null = null;
  try {
    receipt = await waitForUserOperationReceipt(pack, userOpHash);
  } catch {
    receipt = await pack.getUserOperationReceipt(userOpHash);
  }

  if (receipt && !receipt.success) {
    throw new Error('Sponsored UserOperation failed on-chain.');
  }

  const onChainTxHash = await resolveUserOpOnChainTxHash(pack, userOpHash, receipt);

  return {
    userOpHash,
    receipt: receipt ?? {
      userOpHash,
      sender: '',
      nonce: '',
      actualGasUsed: '0',
      actualGasCost: '0',
      success: true,
      logs: [],
      receipt: {
        transactionHash: onChainTxHash,
        transactionIndex: '0',
        blockHash: '0x',
        blockNumber: '0',
        from: '0x',
        to: '0x',
        cumulativeGasUsed: '0',
        gasUsed: '0',
        contractAddress: null,
        logs: [],
        logsBloom: '0x',
        status: '1',
        effectiveGasPrice: '0',
      },
    },
    onChainTxHash,
  };
}

export async function addPasskeyOwner4337(
  pack: Safe4337Pack,
  passkeySigner: PasskeyArgType,
): Promise<{ userOpHash: string; onChainTxHash: string }> {
  const addOwnerSafeTx = await pack.protocolKit.createAddOwnerTx({ passkey: passkeySigner });
  const { to, value, data, operation } = addOwnerSafeTx.data;

  const { userOpHash, onChainTxHash } = await executeSponsoredUserOperation(pack, [
    { to, value, data, operation },
  ]);

  return {
    userOpHash,
    onChainTxHash,
  };
}

export async function isPasskey4337SafeOwner(
  pack: Safe4337Pack,
  passkeySigner: PasskeyArgType,
): Promise<boolean> {
  return isPasskeySafeOwner(pack.protocolKit, passkeySigner);
}

async function waitUntilPasskey4337Owner(
  pack: Safe4337Pack,
  passkeySigner: PasskeyArgType,
  maxAttempts = 20,
  delayMs = 3_000,
): Promise<boolean> {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (await isPasskey4337SafeOwner(pack, passkeySigner)) {
      return true;
    }

    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  return false;
}

export async function recoverPasskey4337OwnerState(
  passkeySigner: PasskeyArgType,
): Promise<{
  isOwner: boolean;
  ownerAddress: string | null;
  safeAddress: `0x${string}` | null;
}> {
  const safeState = await initSafe4337Account();

  if (!safeState.isDeployed) {
    return { isOwner: false, ownerAddress: null, safeAddress: safeState.safeAddress };
  }

  const isOwner = await waitUntilPasskey4337Owner(safeState.pack, passkeySigner, 5, 2_000);

  if (!isOwner) {
    return { isOwner: false, ownerAddress: null, safeAddress: safeState.safeAddress };
  }

  return {
    isOwner: true,
    ownerAddress: await getPasskeyOwnerAddress(safeState.pack.protocolKit, passkeySigner),
    safeAddress: safeState.safeAddress,
  };
}

export async function waitForUserOperationReceipt(
  pack: Safe4337Pack,
  userOpHash: string,
  maxAttempts = 30,
  delayMs = 2000,
): Promise<UserOperationReceipt> {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const receipt = await pack.getUserOperationReceipt(userOpHash);

    if (receipt) {
      return receipt;
    }

    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  throw new Error('User operation receipt not found — check Pimlico dashboard or try again.');
}

async function resolveUserOpOnChainTxHash(
  pack: Safe4337Pack,
  userOpHash: string,
  receipt?: UserOperationReceipt | null,
): Promise<`0x${string}`> {
  if (isValidEvmTxHash(receipt?.receipt?.transactionHash)) {
    return receipt.receipt.transactionHash;
  }

  for (let attempt = 0; attempt < 15; attempt += 1) {
    try {
      const userOp = await pack.getUserOperationByHash(userOpHash);
      if (isValidEvmTxHash(userOp?.transactionHash)) {
        return userOp.transactionHash;
      }
    } catch {
      // Bundler may not have indexed the UserOp yet.
    }

    const lateReceipt = await pack.getUserOperationReceipt(userOpHash);
    if (isValidEvmTxHash(lateReceipt?.receipt?.transactionHash)) {
      return lateReceipt.receipt.transactionHash;
    }

    await new Promise((resolve) => setTimeout(resolve, 2_000));
  }

  throw new Error(
    `UserOp submitted (${userOpHash}) but the bundle tx hash is not available yet — open the UserOp link below.`,
  );
}

export async function signMessageWithPasskeyOwner4337(
  passkeySigner: PasskeyArgType,
  message: string,
): Promise<{ message: string; encodedSignatures: string; safeAddress: `0x${string}` }> {
  const safeState = await initSafe4337Account();

  if (!safeState.isDeployed) {
    throw new Error('Deploy the 4337 Safe first.');
  }

  if (!(await isPasskey4337SafeOwner(safeState.pack, passkeySigner))) {
    throw new Error('Add the passkey as a 4337 Safe owner before signing.');
  }

  const result = await signMessageWithPasskeyOwner(
    safeState.safeAddress,
    passkeySigner,
    message,
  );

  return { ...result, safeAddress: safeState.safeAddress };
}

export async function sendDummyTransaction4337(
  passkeySigner: PasskeyArgType,
): Promise<{ userOpHash: string; onChainTxHash: string; safeAddress: `0x${string}`; sendTarget: `0x${string}` }> {
  const safeState = await initSafe4337Account();

  if (!safeState.isDeployed) {
    throw new Error('Deploy the 4337 Safe first.');
  }

  if (!(await isPasskey4337SafeOwner(safeState.pack, passkeySigner))) {
    throw new Error('Add the passkey as a 4337 Safe owner before sending.');
  }

  const sendTarget = get4337SendTarget();

  // Edu bootstrap: deployer EOA signs the UserOp (same as Phase 10c). Passkey-signed
  // UserOps need extra WebAuthn/4337 wiring in Relay Kit — passkey still signs off-chain (10d).
  const { userOpHash, onChainTxHash } = await executeSponsoredUserOperation(safeState.pack, [
    { to: sendTarget, value: '0', data: '0x' },
  ]);

  return {
    userOpHash,
    onChainTxHash,
    safeAddress: safeState.safeAddress,
    sendTarget,
  };
}
