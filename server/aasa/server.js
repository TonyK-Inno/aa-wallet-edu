const express = require('express');
const path = require('path');

const app = express();
const port = Number(process.env.AASA_PORT ?? 3000);

app.get('/.well-known/assetlinks.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.sendFile(path.join(__dirname, 'assetlinks.json'));
});

// iOS only — not configured for this project (Android passkeys dev).
app.get('/.well-known/apple-app-site-association', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.status(404).json({ error: 'iOS AASA not configured — Android-only passkey dev.' });
});

app.listen(port, () => {
  console.log(`AASA server running on http://localhost:${port}`);
  console.log(`  assetlinks: http://localhost:${port}/.well-known/assetlinks.json`);
  console.log('Tunnel with: ngrok http', port);
});
