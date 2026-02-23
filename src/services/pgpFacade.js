const openpgp = require('openpgp');

class PGPCrypto {
  async encrypt(payload, publicKeyArmored, signingKeyObj = null) {
    const messageText = typeof payload === 'string' ? payload : JSON.stringify(payload);

    const publicKey = await openpgp.readKey({ armoredKey: publicKeyArmored });
    const message = await openpgp.createMessage({
      binary: Buffer.from(messageText, 'utf8')
    });

    const encryptOptions = {
      message,
      encryptionKeys: publicKey,
      format: 'binary',
      config: {
        preferredCompressionAlgorithm: openpgp.enums.compression.zlib,
        preferredSymmetricAlgorithm: openpgp.enums.symmetric.aes256,
      }
    };

    if (signingKeyObj) {
      encryptOptions.signingKeys = signingKeyObj;
    }

    const encryptedBinary = await openpgp.encrypt(encryptOptions);
    return Buffer.from(encryptedBinary).toString('base64');
  }

  async extractKeyId(encData) {
    const binaryMessage = Buffer.from(encData, 'base64');
    const message = await openpgp.readMessage({ binaryMessage });
    const ids = message.getEncryptionKeyIDs();
    if (!ids.length) throw new Error('No encryption key IDs found');
    return ids[0].toHex();
  }

  async decrypt(encData, privateKeyObj, verificationKeyObj = null) {
    if (!privateKeyObj?.isDecrypted?.()) {
      throw new Error('decrypt() expects decrypted key');
    }

    const binaryMessage = Buffer.from(encData, 'base64');

    try {
      const message = await openpgp.readMessage({ binaryMessage });
      const decryptOptions = {
        message,
        decryptionKeys: privateKeyObj
      };

      if (verificationKeyObj) {
        decryptOptions.verificationKeys = verificationKeyObj;
      }

      const result = await openpgp.decrypt(decryptOptions);
      const { data, signatures } = result;


      if (verificationKeyObj && signatures && signatures.length > 0) {
        try {
          const verifyResult = await signatures[0].verified;

          if (!verifyResult) {
            throw new Error('Signature found but verification failed');
          }
          console.log('[DECRYPT] Signature verified');
        } catch (sigErr) {
          console.error('[DECRYPT] Verification error:', sigErr.message);
          throw sigErr; 
        }
      }

      console.log('[DECRYPT] openpgp.js succeeded');
      return data;

    } catch (err) {
      throw new Error('Decryption  failed');

    }
  }

}

module.exports = new PGPCrypto();