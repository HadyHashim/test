const { getReadyPrivateKey, resolveVersionByKeyId , loadKeys} = require('../utils/keyManager');
const openpgp = require('openpgp');

const ApiError = require('../utils/apiError');
const pgpFacade = require('../services/pgpFacade');

async function decrypt(req, res, next) {
  try {
    const { encData } = req.body;

    if (!encData) {
      throw new ApiError({ message: 'encData field required', statusCode: 400 });
    }
    const keyId = await pgpFacade.extractKeyId(encData);
    // console.log('Message encrypted for keyID:', keyId);
    const version = resolveVersionByKeyId(keyId);

    if (!version) {
      throw new ApiError({
        message: 'Unknown key ID',
        statusCode: 400
      });
    }

    const privateKeyObj = await getReadyPrivateKey(version);
    const { publicKeyArmored } = loadKeys();
    const verificationKeyObj = await openpgp.readKey({ armoredKey: publicKeyArmored });
    const decrypted = await pgpFacade.decrypt(encData, privateKeyObj,verificationKeyObj);

        if (!decrypted) {
              throw new ApiError({
                message: 'Decryption failed',
                statusCode: 500
              });
            } else {
            let parsed;
            try {
              parsed = JSON.parse(decrypted);
            } catch {
              parsed = decrypted;
            }

    
    res.json({
      status: 'success',
      keyVersion: version,
      data: parsed
    });

    }

   
  } catch (err) {
    next(new ApiError({
      message: err.message,
      statusCode: err.statusCode || 500
    }));
  }
}

module.exports = { decrypt };