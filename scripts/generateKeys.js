const openpgp = require('openpgp');
const fs = require('fs');
const path = require('path');
const { logKeyEvent } = require('../src/helpers/logger');

const keysPath = process.env.KEYS_PATH_GK
  ? process.env.KEYS_PATH_GK
  : path.join(__dirname, '../keys');

const metadataPath = path.join(keysPath, 'metadata.json');

function loadMetadata() {
  if (!fs.existsSync(metadataPath)) {
    return { currentVersion: null, versions: [] };
  }
  return JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
}

function saveMetadata(metadata) {
  fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
}

async function generateKeys() {
  if (!fs.existsSync(keysPath)) fs.mkdirSync(keysPath, { recursive: true });
  const metadata = loadMetadata();
  const newVersion = `v${metadata.versions.length + 1}`;
  const versionPath = path.join(keysPath, newVersion);
  fs.mkdirSync(versionPath);

  const { privateKey, publicKey,revocationCertificate  } = await openpgp.generateKey({
    //  type: 'ecc',
    //  curve: 'curve25519',
    type: 'rsa',
    rsaBits: 3072,
    userIDs: [{ name: 'Encryption Service', email: 'crypto@service.com' }],
    passphrase: process.env.PGP_PRIVATE_KEY_PASSPHRASE,
    // format: 'armored' ,  // (other options: 'binary' or 'object')
  });

  fs.writeFileSync(path.join(versionPath, 'public.key'), publicKey);
  fs.writeFileSync(path.join(versionPath, 'private.key'), privateKey);

  metadata.currentVersion = newVersion;
  metadata.versions.push(newVersion);
  saveMetadata(metadata);

  logKeyEvent({
    level: 'INFO',
    event: 'KEYS_GENERATED',
    version: newVersion
  });

  console.log(`Keys generated (${newVersion})`);
      console.log(revocationCertificate); // '-----BEGIN PGP PUBLIC KEY BLOCK ... '
}

generateKeys();