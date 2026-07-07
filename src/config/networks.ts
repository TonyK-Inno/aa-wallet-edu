import { sepolia } from 'viem/chains';

export const sepoliaNetwork = sepolia;

export const sepoliaExplorerUrl = 'https://sepolia.etherscan.io';

export const rpcUrl =
  process.env.EXPO_PUBLIC_RPC_URL ?? 'https://ethereum-sepolia-rpc.publicnode.com';
