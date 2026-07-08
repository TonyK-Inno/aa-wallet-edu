#!/usr/bin/env node
/**
 * Print SHA-256 for the Expo/RN debug keystore used by `expo run:android`.
 * Use this value in server/aasa/assetlinks.json — NOT ~/.android/debug.keystore.
 */
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '../..');
const keystore = path.join(repoRoot, 'android/app/debug.keystore');

if (!fs.existsSync(keystore)) {
  console.error('Missing android/app/debug.keystore — run `npm run android` once to generate native project.');
  process.exit(1);
}

const out = execSync(
  `keytool -list -v -keystore "${keystore}" -alias androiddebugkey -storepass android -keypass android`,
  { encoding: 'utf8' },
);

const match = out.match(/SHA256:\s*([0-9A-F:]+)/i);
if (!match) {
  console.error('Could not read SHA256 from debug keystore.');
  process.exit(1);
}

console.log(match[1].toUpperCase());
