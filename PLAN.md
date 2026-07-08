# AA Wallet Edu — Build Plan

Educational React Native app (Expo) for **Account Abstraction / smart accounts** — step by step.  
**Approach:** build one feature → explain flow and libraries → next feature.

Third project in the blockchain RN demo series (after WalletConnect + Privy).

---

## Project Info

| Item | Value |
|------|-------|
| **Path** | `/Users/user/RN/aa-wallet-edu` |
| **Stack** | Expo SDK 57, TypeScript, Safe Protocol Kit, passkeys, viem |
| **Network** | Sepolia testnet (chain ID `11155111`) |
| **Template** | blank-typescript shell + Expo Router tabs |
| **Default infra** | **Safe** (+ passkeys). ZeroDev noted as alternative in master plan. |

---

## Sibling projects (already built)

| # | Path | Model | Status |
|---|------|-------|--------|
| 3 | `/Users/user/RN/walletconnect-edu` | External wallet (Reown AppKit / MetaMask) | ✅ Complete |
| 2 | `/Users/user/RN/privy-edu` | Embedded wallet (email OTP + Privy) | ✅ Complete |
| 1 | `/Users/user/RN/aa-wallet-edu` | Smart account (Safe + passkeys) | 🔄 This repo |

**Master roadmap:** `/Users/user/Desktop/blockchain-rn-demo-projects.md`

---

## What you learn here (that the other two apps don't)

| Concept | Where in this app |
|---------|-------------------|
| EOA vs smart account | Safe contract address ≠ passkey |
| ERC-4337 / UserOperations | (later phases) bundler path vs direct Safe txs |
| Passkey as Safe owner | WebAuthn signer via Protocol Kit |
| Multi-owner / threshold | Deploy config + guardian phase |
| Social recovery (demo) | Guardian addresses approve recovery |
| Gas for deployment | Deployer EOA pays setup; optional paymaster later |

---

## Architecture (target)

```
┌─────────────────────────────────────────────────────────────┐
│  React Native UI (Expo Router tabs)                         │
├─────────────────────────────────────────────────────────────┤
│  Passkeys (react-native-passkeys)                           │
│  — device biometrics as signing credential                  │
├─────────────────────────────────────────────────────────────┤
│  Safe Protocol Kit (@safe-global/protocol-kit)              │
│  — predict address, deploy, add owner, sign, execute        │
├─────────────────────────────────────────────────────────────┤
│  viem — RPC reads, receipts, explorers                      │
├─────────────────────────────────────────────────────────────┤
│  Sepolia RPC + (optional) bundler / paymaster               │
└─────────────────────────────────────────────────────────────┘
```

---

## Prerequisites

- [ ] Sepolia test ETH on a **deployer EOA** (pays Safe deployment gas)
- [ ] **Expo dev build** — Expo Go is not sufficient
- [ ] **Passkeys on device/emulator** — Android emulator needs Play Store; iOS needs associated domain (ngrok + AASA server for real passkeys)
- [ ] Read Safe RN tutorial end-to-end before Phase 2

`.env` (gitignored) — see `.env.example`

---

## Target folder structure

```
aa-wallet-edu/
├── PLAN.md
├── CONTINUATION_PROMPT.md   ← paste into new Cursor chat
├── README.md
├── entrypoint.ts
├── metro.config.js
├── babel.config.js
├── src/
│   ├── app/(tabs)/
│   ├── components/
│   ├── config/
│   ├── lib/                 ← safe, passkeys, storage (Phase 2+)
│   ├── providers/
│   ├── screens/
│   └── utils/
└── assets/
```

---

## Feature phases

Each phase = one chunk. After each: explain user flow, libraries, theory.

### Phase 0 — Project baseline ✅

**Goal:** Expo app shell at `/Users/user/RN/aa-wallet-edu`.

**Deliverable:** Home + Operations tabs; placeholder copy; polyfills entrypoint; git repo.

---

### Phase 1 — Polyfills, Metro, dev build

**Goal:** Same RN crypto foundation as sibling edu apps.

#### Build
- [x] `npm install` + `npx expo run:android` (or ios) succeeds
- [x] Confirm polyfills in `entrypoint.ts`
- [x] Document USB + `adb reverse` in README (copy pattern from privy-edu)

#### Teach
- Why AA stacks still need get-random-values / viem polyfills

---

### Phase 2 — Passkey onboarding

**Goal:** Create and persist a passkey on device.

#### Build
- [x] Add `react-native-passkeys`, `@react-native-async-storage/async-storage`
- [x] `src/lib/passkeys.ts`, `src/lib/storage.ts`
- [x] `EXPO_PUBLIC_PASSKEY_DOMAIN` + ngrok / AASA setup (Safe tutorial §7) — `server/aasa/` in repo (Android)
- [x] `PasskeyPanel.tsx` on Home — create / restore passkey

#### Teach
- WebAuthn on mobile; RP ID must be HTTPS domain, not localhost

**Reference:** https://docs.safe.global/advanced/passkeys/tutorials/react-native

---

### Phase 3 — Deploy Safe smart account

**Goal:** Predict Safe address, deploy on Sepolia, show contract address.

#### Build
- [ ] Add `@safe-global/protocol-kit`
- [ ] `src/lib/safe.ts` — predict, deploy (`activateAccount`)
- [ ] `SafeAccountCard.tsx` — address, deployed flag, deploy button
- [ ] Env: deployer PK + initial owners JSON

#### Teach
- Smart account = contract; deployer EOA pays gas once

---

### Phase 4 — Add passkey as Safe owner

**Goal:** Passkey signer can act for the Safe.

#### Build
- [ ] `createPasskeySigner` + `addPasskeyOwner`
- [ ] Wire Protocol Kit with `{ ...signer, getFn: getPassKey }`
- [ ] UI: “Add passkey owner” after deploy

#### Teach
- Owner ≠ address you send from; threshold / owners array

---

### Phase 5 — Read balance (RPC)

**Goal:** Parity with WC + Privy edu — public RPC read of **Safe address**.

#### Build
- [ ] `BalanceDisplay.tsx` — viem `getBalance` on Safe contract address
- [ ] Fund Safe via faucet (not deployer EOA)

#### Teach
- Same RPC as other apps; balance lives on smart account address

---

### Phase 6 — Sign message (Safe + passkey)

**Goal:** Off-chain signature via Safe message API.

#### Build
- [ ] `SignMessagePanel.tsx` — `signPasskeyMessage`
- [ ] Show encoded signature / verify if practical

#### Teach
- Contrast: Privy `personal_sign` vs Safe message hash + owner sigs

---

### Phase 7 — Send transaction (Safe + passkey)

**Goal:** Self-transfer or dummy tx from Safe; show tx hash + explorer.

#### Build
- [ ] `SendTransactionPanel.tsx` — create, sign, execute Safe tx
- [ ] `TransactionStatus.tsx` + `openExplorer.ts` (copy pattern from siblings)
- [ ] Gas paid from Safe ETH balance

#### Teach
- Tx lifecycle: build → sign → execute → receipt

---

### Phase 8 — Guardians (simplified edu)

**Goal:** Demo social recovery concept without full production recovery module.

#### Build
- [ ] `GuardiansPanel.tsx` — register 2–3 test guardian addresses (your EOAs)
- [ ] Document threshold (e.g. 2-of-3) in UI copy
- [ ] Optional: add owners via Protocol Kit if time permits

#### Teach
- Trust model: friends/help desk as recovery, not seed phrase

**Note:** Full on-chain recovery flows are complex; v1 can stop at “configure guardians” + explanatory UI.

---

### Phase 9 — Polish & README

- [ ] Edu hints on all panels
- [ ] Three-way comparison table (WC vs Privy vs AA)
- [ ] README setup (env, passkeys domain, deployer wallet)
- [ ] Link to master plan on Desktop

---

## Phase checklist summary

| Phase | Feature | Status |
|-------|---------|--------|
| 0 | Expo + Router shell | ✅ |
| 1 | Polyfills & dev build | ✅ |
| 2 | Passkey onboarding | ✅ |
| 3 | Deploy Safe | ⬜ |
| 4 | Passkey as owner | ⬜ |
| 5 | Read balance | ⬜ |
| 6 | Sign message | ⬜ |
| 7 | Send transaction | ⬜ |
| 8 | Guardians (simplified) | ⬜ |
| 9 | Polish & README | ⬜ |

---

## Safe vs ZeroDev (decision)

| | Safe (default here) | ZeroDev |
|--|---------------------|---------|
| Docs | Official RN passkey tutorial | Expo example in zerodev-wallet-sdk |
| Interview story | “Same infra as major DeFi treasuries” | Faster session keys / recovery APIs |
| This plan | ✅ chosen | Mention only |

Stick with Safe unless blocked; document switch in README if changed.

---

*Update Status as phases complete.*
