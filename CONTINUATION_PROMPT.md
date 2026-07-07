# Continuation prompt — paste this into a new Cursor agent chat

Copy everything below the line into the agent when you open **`/Users/user/RN/aa-wallet-edu`** in a new window.

---

## Context: blockchain RN demo series (3 apps)

I'm building three educational Expo React Native apps to learn blockchain wallet integration. Master plan:

**`/Users/user/Desktop/blockchain-rn-demo-projects.md`**

Recommended order was **#3 → #2 → #1**. I finished the first two:

### 1. WalletConnect Edu — DONE

- **Path:** `/Users/user/RN/walletconnect-edu`
- **Model:** External wallet (Reown AppKit + wagmi + viem)
- **Login:** Connect MetaMask via WalletConnect
- **Sign/send:** MetaMask popup on phone
- **Network:** Sepolia
- **Notes:** USB dev workflow with `adb reverse tcp:8081 tcp:8081` + `expo start --localhost` (corporate Wi‑Fi AP isolation)

### 2. Privy Edu — DONE

- **Path:** `/Users/user/RN/privy-edu`
- **Model:** Embedded wallet (`@privy-io/expo`, email OTP)
- **Login:** Email one-time code → auto-created embedded wallet
- **Sign/send:** In-app via embedded EIP-1193 provider (no MetaMask)
- **Gotcha fixed:** Privy expects `gasLimit` not `gas` on `eth_sendTransaction`
- **Phase 7 skipped:** Link external MetaMask via SIWE — too much overlap with WC Edu; documented in README + PLAN
- **Plan file:** `/Users/user/RN/privy-edu/PLAN.md`

### 3. AA Wallet Edu — THIS PROJECT (just started)

- **Path:** `/Users/user/RN/aa-wallet-edu`
- **Model:** Smart account (Safe Protocol Kit + passkeys)
- **Goal:** Passkey onboarding → deploy Safe on Sepolia → passkey as owner → balance / sign / send → simplified guardians demo
- **Phase 0 done:** Expo SDK 57 shell, Router tabs (Home + Operations), polyfills entrypoint, placeholder screens
- **Plan file:** `/Users/user/RN/aa-wallet-edu/PLAN.md` — **read this first**
- **Agent rules:** `/Users/user/RN/aa-wallet-edu/AGENTS.md`

## What I want you to do

1. Read `PLAN.md` and `AGENTS.md` in this repo.
2. Work **one phase at a time** (start with **Phase 1**: dev build + `npm run android` succeeds).
3. Match patterns from sibling apps where useful (folder layout, `NetworkBanner`, Operations tab, edu hints, commit only when I ask).
4. Use **Safe + passkeys** (not ZeroDev) unless we explicitly decide otherwise — Safe RN tutorial: https://docs.safe.global/advanced/passkeys/tutorials/react-native
5. Expo SDK **57** docs: https://docs.expo.dev/versions/v57.0.0/
6. Same Android dev setup as privy-edu: `adb reverse` + `--localhost` in package.json scripts.

## Key concepts to teach as we build

- **EOA vs smart account** — user's "wallet" is a contract address
- **Passkey as Safe owner** — biometrics, not seed phrase in UI
- **Deployer EOA** — separate test key pays gas to deploy Safe; Safe holds user funds
- **Not the same as Privy embedded** — keys/custody model differs
- **Not the same as WalletConnect** — no MetaMask popup for normal ops

## Do not

- Rebuild WalletConnect or Privy flows here
- Commit secrets (.env with real private keys)
- Skip reading Safe passkey tutorial before Phase 2

Start with Phase 1 unless I say otherwise. After each phase, explain what we built and why.
