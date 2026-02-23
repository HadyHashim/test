const { loadKeys ,getReadyPrivateKey} = require('../utils/keyManager');
const ApiError = require('../utils/apiError');
const pgpFacade = require('../services/pgpFacade');



async function encrypt(req, res, next) {
  try {
    const bodyMessage = req.body?.reqContent ?? req.body;
    if (!bodyMessage || Object.keys(bodyMessage).length === 0) {
      return next(new ApiError({ message: "Message/body is required", statusCode: 400 }));
    }

    const { publicKeyArmored, currentVersion } = loadKeys();
    const signingPrivateKey = await getReadyPrivateKey(currentVersion);

    const base64Data = await pgpFacade.encrypt(bodyMessage, publicKeyArmored,signingPrivateKey);
    const result = { ok: true, data: base64Data };

    if (!result.ok) {
      return next(new ApiError({
        message: result.error?.message || 'Encryption failed',
        statusCode: 500,
        code: result.error?.type || 'ENCRYPT_ERROR',
        correlationId: req.correlationId
      }));
    }

    res.json({
      status: 'success',
      keyVersion: currentVersion,
      encData: result.data
    });
  } catch (err) {
    next(new ApiError({
      message: err.message,
      statusCode: 500,
      correlationId: req.correlationId
    }));
  }
}

module.exports = { encrypt };