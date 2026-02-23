
const { loadKeys } = require('../utils/keyManager');
const openpgp = require('openpgp');

module.exports = async() => {
  const { publicKeyArmored } = loadKeys();
  const pubKey = await openpgp.readKey({ armoredKey: publicKeyArmored });
  console.log("Public Key Fingerprint:", pubKey.getFingerprint());
  // next();
};


