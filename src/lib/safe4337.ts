import { Safe4337Pack } from '@safe-global/relay-kit';
import type { UserOperationReceipt } from '@safe-global/relay-kit';

import {
  getPimlicoBundlerUrl,
  getPimlicoPaymasterUrl,
  isErc4337ConfigReady,
} from '../config/erc4337';
import { getSafeOwners, safeDeployerPrivateKey, safeSaltNonce } from '../config/safe';
import { rpcUrl } from '../config/networks';

export type Safe4337AccountState = {
  pack: Safe4337Pack;
  safeAddress: `0x${string}`;
  isDeployed: boolean;
};

export async function initSafe4337Account(): Promise<Safe4337AccountState> {
  if (!isErc4337ConfigReady()) {
    throw new Error('ERC-4337 config missing — set EXPO_PUBLIC_PIMLICO_API_KEY.');
  }

  const owners = getSafeOwners();

  const pack = await Safe4337Pack.init({
    provider: rpcUrl,
    signer: safeDeployerPrivateKey,
    bundlerUrl: getPimlicoBundlerUrl(),
    paymasterOptions: {
      isSponsored: true,
      paymasterUrl: getPimlicoPaymasterUrl(),
    },
    options: {
      owners,
      threshold: 1,
      saltNonce: safeSaltNonce,
    },
  });

  const safeAddress = (await pack.protocolKit.getAddress()) as `0x${string}`;
  const isDeployed = await pack.protocolKit.isSafeDeployed();

  return { pack, safeAddress, isDeployed };
}

export async function deploySafe4337Account(
  pack: Safe4337Pack,
): Promise<{ userOpHash: string; receipt: UserOperationReceipt; safeAddress: `0x${string}` }> {
  const safeAddress = (await pack.protocolKit.getAddress()) as `0x${string}`;

  const safeOperation = await pack.createTransaction({
    transactions: [{ to: safeAddress, value: '0', data: '0x' }],
  });

  const signedSafeOperation = await pack.signSafeOperation(safeOperation);
  const userOpHash = await pack.executeTransaction({ executable: signedSafeOperation });
  const receipt = await waitForUserOperationReceipt(pack, userOpHash);

  if (!receipt.success) {
    throw new Error('Sponsored UserOperation failed on-chain.');
  }

  return { userOpHash, receipt, safeAddress };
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
