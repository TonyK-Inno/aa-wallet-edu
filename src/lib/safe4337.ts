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
import { isPasskeySafeOwner } from './safe';

export type Safe4337AccountState = {
  pack: Safe4337Pack;
  safeAddress: `0x${string}`;
  isDeployed: boolean;
};

type Safe4337PackOptions =
  | { safeAddress: string }
  | { owners: string[]; threshold: number; saltNonce?: string };

async function initSafe4337Pack(options: Safe4337PackOptions): Promise<Safe4337Pack> {
  return Safe4337Pack.init({
    provider: rpcUrl,
    signer: safeDeployerPrivateKey,
    bundlerUrl: getPimlicoBundlerUrl(),
    paymasterOptions: {
      isSponsored: true,
      paymasterUrl: getPimlicoPaymasterUrl(),
    },
    options,
  });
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
): Promise<{ userOpHash: string; receipt: UserOperationReceipt; safeAddress: `0x${string}` }> {
  const safeAddress = (await pack.protocolKit.getAddress()) as `0x${string}`;
  const { userOpHash, receipt } = await executeSponsoredUserOperation(pack, [
    { to: safeAddress, value: '0', data: '0x' },
  ]);

  return { userOpHash, receipt, safeAddress };
}

export async function executeSponsoredUserOperation(
  pack: Safe4337Pack,
  transactions: MetaTransactionData[],
): Promise<{ userOpHash: string; receipt: UserOperationReceipt }> {
  const safeOperation = await pack.createTransaction({ transactions });
  const signedSafeOperation = await pack.signSafeOperation(safeOperation);
  const userOpHash = await pack.executeTransaction({ executable: signedSafeOperation });
  const receipt = await waitForUserOperationReceipt(pack, userOpHash);

  if (!receipt.success) {
    throw new Error('Sponsored UserOperation failed on-chain.');
  }

  return { userOpHash, receipt };
}

export async function addPasskeyOwner4337(
  pack: Safe4337Pack,
  passkeySigner: PasskeyArgType,
): Promise<{ userOpHash: string; onChainTxHash: string }> {
  const addOwnerSafeTx = await pack.protocolKit.createAddOwnerTx({ passkey: passkeySigner });
  const { to, value, data, operation } = addOwnerSafeTx.data;

  const { userOpHash, receipt } = await executeSponsoredUserOperation(pack, [
    { to, value, data, operation },
  ]);

  return {
    userOpHash,
    onChainTxHash: receipt.receipt.transactionHash,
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
