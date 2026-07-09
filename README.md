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

**Phase 3 + 10 scaffold** — predict + deploy Safe on Sepolia (direct **and** ERC-4337). Phase 4 next: passkey as Safe owner on the direct path.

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

`npm run android` forces Metro to use `127.0.0.1` (same as `npm run start --localhost`) so USB + `adb reverse` works in one step. If Metro is already running via `npm run start`, use `npm run android:install` instead (native rebuild/install only, no second bundler).

## Environment variables

See `.env.example`. Required over time:

| Variable | When needed |
|----------|-------------|
| `EXPO_PUBLIC_RPC_URL` | Phase 1+ |
| `EXPO_PUBLIC_SAFE_DEPLOYER_PK` | Phase 3 (Sepolia test key only) |
| `EXPO_PUBLIC_SAFE_OWNERS` | Phase 3 |
| `EXPO_PUBLIC_PASSKEY_DOMAIN` | Phase 2 (ngrok HTTPS domain, no `https://`) |
| `EXPO_PUBLIC_PIMLICO_API_KEY` | Phase 10 — ERC-4337 bundler + sponsored paymaster |

### Passkeys setup (Phase 2 — Android)

Mobile passkeys need a **public HTTPS domain** as the WebAuthn RP ID. This repo includes a local AASA server under `server/aasa/` (Android `assetlinks.json` for `com.aawalletedu.app`). **iOS is not configured.**

**Terminal 1 — AASA server**

```bash
npm run aasa:install   # once
npm run aasa           # http://localhost:3000
```

**Terminal 2 — ngrok**

```bash
ngrok http 3000
```

Copy the ngrok host (no `https://`) into `.env`:

```env
EXPO_PUBLIC_PASSKEY_DOMAIN=abc123.ngrok-free.app
```

**Terminal 3 — rebuild app**

```bash
npm run android
```

Verify in a browser: `https://YOUR-NGROK-HOST/.well-known/assetlinks.json`

Android emulator/device needs a **Play Store** system image.

See `server/aasa/README.md` for the debug keystore SHA-256 fingerprint (`npm run aasa:fingerprint`).

### When ngrok URL changes (dev)

Passkeys are bound to the **RP ID** — the hostname in `EXPO_PUBLIC_PASSKEY_DOMAIN`. That is your ngrok host, not localhost and not your Safe address.

| ngrok plan | URL after restart | Change `.env`? | New passkey? |
|------------|-------------------|----------------|--------------|
| **Free** | Usually a **new** host | Yes | Yes (for a clean flow) |
| **Paid / reserved** | **Same** host | No | No — keep using the existing passkey |

**Why it matters:** `create` and `get` (sign / verify) both use `EXPO_PUBLIC_PASSKEY_DOMAIN` as `rpId`. If the domain changes, the app can no longer unlock a passkey that was created on the old domain.

#### One demo session (recommended)

Keep the same ngrok process running for the whole stretch (Phase 2 → 7):

1. `npm run aasa` + `ngrok http 3000` → copy host into `.env`
2. Restart Metro (`npm run start`) so env is picked up
3. Create passkey once
4. Do **not** restart ngrok until you are OK resetting the passkey demo

#### After ngrok restarts with a new URL

1. Copy the **new** host into `.env` (no `https://`, no trailing space):

   ```env
   EXPO_PUBLIC_PASSKEY_DOMAIN=new-subdomain.ngrok-free.app
   ```

2. Restart Metro (or reload the app)
3. **Reset the passkey demo** (app storage is not enough — cloud copy may remain):

   | Step | Action |
   |------|--------|
   | App | **Remove stored passkey** in the Home panel, or clear app storage / reinstall |
   | Android | **Google Password Manager** → delete passkeys for the **old** ngrok domain |
   | App | **Create passkey** again on the new domain |

4. Verify: `https://NEW-HOST/.well-known/assetlinks.json` still serves `assetlinks.json` (AASA server + ngrok must be running)

#### If you already deployed a Safe (Phase 3+)

The **Safe contract on Sepolia stays on-chain**, but you **cannot sign** with the old passkey if `.env` points at a new RP ID. The owner is still registered; unlocking the credential requires the **original** domain.

| Situation | What to do |
|-----------|------------|
| Old ngrok URL still available | Put the **old** host back in `.env` → signing works again |
| URL gone (typical on free ngrok) | **New demo:** new passkey on new domain + deploy a **new** Safe, or add a new passkey owner (Phase 4+) |
| Production later | Use a **stable owned domain** (not ngrok) — passkey + Safe stay aligned long-term |

#### Clean demo checklist

```text
□ npm run aasa running
□ ngrok http 3000 running
□ .env EXPO_PUBLIC_PASSKEY_DOMAIN matches current ngrok host
□ Metro restarted after .env change
□ Old passkeys removed (app + Google Password Manager) if domain changed
□ Create passkey → verify → continue to Safe phases on same domain
```

**Production:** replace ngrok with your own HTTPS domain and host `assetlinks.json` there. URL does not change, so passkeys and signing stay stable.

### Safe deploy (Phase 3)

Add to `.env` (Sepolia testnet only — never mainnet keys):

```env
EXPO_PUBLIC_SAFE_DEPLOYER_PK=0xYourDeployerPrivateKey
EXPO_PUBLIC_SAFE_OWNERS=["0xYourDeployerAddress"]
EXPO_PUBLIC_SAFE_SALT_NONCE=0
```

The **deployer EOA** pays gas to deploy the Safe. **`EXPO_PUBLIC_SAFE_OWNERS`** sets initial on-chain owners (edu default: deployer only, threshold 1). The predicted Safe contract address appears on Home before deploy; tap **Deploy Safe on Sepolia** once the deployer has test ETH.

Restart Metro after changing `.env`.

### Dual deploy paths

Home shows **two panels** — same owners/salt in `.env`, different predicted addresses:

| Panel | Path | Gas | SDK |
|-------|------|-----|-----|
| **Direct — Protocol Kit** | Normal Sepolia tx from deployer EOA | Deployer needs test ETH | `@safe-global/protocol-kit` |
| **ERC-4337** | Sponsored UserOperation via Pimlico | Paymaster sponsors deploy | `@safe-global/relay-kit` |

**Track A (Phases 3–7):** follow the [Safe RN passkeys tutorial](https://docs.safe.global/advanced/passkeys/tutorials/react-native) — add passkey owner, balance, sign, send.

**Track B (Phase 10):** production-style AA. Get a free API key at [dashboard.pimlico.io](https://dashboard.pimlico.io):

```env
EXPO_PUBLIC_PIMLICO_API_KEY=your_pimlico_api_key
```

You still need `EXPO_PUBLIC_SAFE_DEPLOYER_PK` and `EXPO_PUBLIC_SAFE_OWNERS` — the deployer signs the UserOp (passkey signer comes in Phase 10c after Phase 4).

## Continuing in a new Cursor chat

Open this folder in Cursor and paste the contents of **`CONTINUATION_PROMPT.md`** into the agent.

## Docs

- [Safe RN passkeys tutorial](https://docs.safe.global/advanced/passkeys/tutorials/react-native)
- [Safe4337Pack + Pimlico guide](https://docs.safe.global/sdk/relay-kit/guides/4337-safe-sdk)
- [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/)
