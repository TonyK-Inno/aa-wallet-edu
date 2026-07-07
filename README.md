# AA Wallet Edu

Educational Expo app for **Account Abstraction** — Safe smart accounts + passkeys on Sepolia.

**Project 1 of 3** in the blockchain RN learning series. See `/Users/user/Desktop/blockchain-rn-demo-projects.md`.

## Sibling apps

| App | Path | Wallet model |
|-----|------|--------------|
| WalletConnect Edu | `/Users/user/RN/walletconnect-edu` | External MetaMask |
| Privy Edu | `/Users/user/RN/privy-edu` | Embedded (email login) |
| **AA Wallet Edu** | `/Users/user/RN/aa-wallet-edu` | **Smart contract account** |

## Status

**Phase 0 complete** — Expo Router shell only. Follow `PLAN.md` for implementation order.

## Quick start

```bash
cd /Users/user/RN/aa-wallet-edu
cp .env.example .env
# Add deployer key and owners when you reach Phase 3

npm install
npm run android   # or npm run ios
```

Expo Go is **not** supported — use a dev build (`expo run:android`).

### Android + USB (corporate Wi‑Fi)

```bash
adb reverse tcp:8081 tcp:8081
npm run start
```

Scripts run `adb reverse` automatically when a device is connected.

## Environment variables

See `.env.example`. Required over time:

| Variable | When needed |
|----------|-------------|
| `EXPO_PUBLIC_RPC_URL` | Phase 1+ |
| `EXPO_PUBLIC_SAFE_DEPLOYER_PK` | Phase 3 (Sepolia test key only) |
| `EXPO_PUBLIC_SAFE_OWNERS` | Phase 3 |
| `EXPO_PUBLIC_PASSKEY_DOMAIN` | Phase 2 (ngrok HTTPS domain) |

## Continuing in a new Cursor chat

Open this folder in Cursor and paste the contents of **`CONTINUATION_PROMPT.md`** into the agent.

## Docs

- [Safe RN passkeys tutorial](https://docs.safe.global/advanced/passkeys/tutorials/react-native)
- [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/)
