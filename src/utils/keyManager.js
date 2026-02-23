const fs = require('fs');
const os = require('os');
const { exec } = require('child_process');
const util = require('util');
const path = require('path');
const fsPromises = require('fs').promises;
const openpgp = require('openpgp');

const execPromise = util.promisify(exec);

const keysPath =
  process.env.KEYS_PATH_KM
    ? path.join(__dirname, process.env.KEYS_PATH_KM)
    : path.join(__dirname, '../../keys');

const metadataPath = path.join(keysPath, 'metadata.json');

let metadataCache = null;
const decryptedKeysCache = {};
const keyIdVersionMap = {};   //  keyID → version

function loadMetadata() {
  if (metadataCache) return metadataCache;
  if (!fs.existsSync(metadataPath)) throw new Error('Metadata not found');
  metadataCache = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  return metadataCache;
}

function loadKeys() {
  const metadata = loadMetadata();
  const currentVersion = metadata.currentVersion;

  const keyPath = path.join(keysPath, currentVersion, 'public.key');
  if (!fs.existsSync(keyPath)) {
    throw new Error(`Public key not found for version ${currentVersion}`);
  }

  const publicKeyArmored = fs.readFileSync(keyPath, 'utf8');
  return { publicKeyArmored, currentVersion, metadata };
}

async function getReadyPrivateKey(version) {
  if (decryptedKeysCache[version]) return decryptedKeysCache[version];

  const armored = fs.readFileSync(
    path.join(keysPath, version, 'private.key'),
    'utf8'
  );

  const privateKeyObj = await openpgp.readPrivateKey({ armoredKey: armored });

  let decryptedKey = privateKeyObj;
  if (!privateKeyObj.isDecrypted()) {
    decryptedKey = await openpgp.decryptKey({
      privateKey: privateKeyObj,
      passphrase: process.env.PGP_PRIVATE_KEY_PASSPHRASE
    });
  }

  //  build keyID mapping
  const primaryId = decryptedKey.getKeyID().toHex();
  keyIdVersionMap[primaryId] = version;

  const subIds = decryptedKey.getKeyIDs().map(k => k.toHex());
  subIds.forEach(id => {
    keyIdVersionMap[id] = version;
  });

  decryptedKeysCache[version] = decryptedKey;
  return decryptedKey;
}

function resolveVersionByKeyId(keyId) {
  return keyIdVersionMap[keyId];
}

async function warmupPrivateKeys() {
  const metadata = loadMetadata();

  for (const version of metadata.versions) {
    await getReadyPrivateKey(version);
  }

  console.log(`[KEYS] Loaded ${metadata.versions.length} private keys into memory`);
}

module.exports = {
  loadMetadata,
  loadKeys,
  getReadyPrivateKey,
  warmupPrivateKeys,
  resolveVersionByKeyId
};
