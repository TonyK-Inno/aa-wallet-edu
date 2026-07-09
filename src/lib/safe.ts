import Safe from '@safe-global/protocol-kit';
import { waitForTransactionReceipt } from 'viem/actions';
import type { Account, Chain, Hex, Transport, WaitForTransactionReceiptReturnType } from 'viem';
import type { WalletClient } from 'viem';

import { getSafeOwners, safeDeployerPrivateKey, safeSaltNonce } from '../config/safe';
import { rpcUrl } from '../config/networks';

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
