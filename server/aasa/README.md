# AASA server (Android passkeys — local dev)

Serves `/.well-known/assetlinks.json` so Android can link passkeys to your app package.

Based on [Safe aasa-server](https://github.com/5afe/aasa-server). **iOS is not configured** in this repo.

## Package

| Field | Value |
|-------|-------|
| Android package | `com.aawalletedu.app` |
| SHA-256 fingerprint | **Expo debug keystore** at `android/app/debug.keystore` |

> **Important:** Expo uses `android/app/debug.keystore`, **not** `~/.android/debug.keystore`. A wrong fingerprint causes `RP ID cannot be validated`.

Print the current fingerprint:

```bash
npm run aasa:fingerprint
```

If passkey creation fails after switching to a **release** keystore, update `assetlinks.json` with that keystore's SHA-256.

## Run

From repo root:

```bash
npm run aasa:install   # once
npm run aasa           # http://localhost:3000
```

In another terminal:

```bash
ngrok http 3000
```

Copy the ngrok **host only** (no `https://`) into `.env`:

```env
EXPO_PUBLIC_PASSKEY_DOMAIN=your-subdomain.ngrok-free.app
```

Restart Metro, then **reinstall** the app (`npm run android`) so Android re-fetches Digital Asset Links.

Verify:

- Browser: `https://YOUR-NGROK-HOST/.well-known/assetlinks.json`
- Google: `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://YOUR-NGROK-HOST&relation=delegate_permission/common.get_login_creds`
