const crypto = require('crypto');
const { isTxUsed, markTxUsed, setSubscription, hasRedis } = require('../_lib/store');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      service: 'PronoSport-IA webhook',
      persistence: hasRedis() ? 'redis' : 'memory'
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Méthode non autorisée.' });
  }

  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  const sigHeader = req.headers['x-webhook-signature'] || '';
  const bodyObj = req.body || {};

  if (secret) {
    const computed = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(bodyObj))
      .digest('hex');

    if (sigHeader !== computed) {
      return res.status(401).json({ ok: false, message: 'Signature webhook invalide.' });
    }
  }

  const { userId, plan, method, txId, status } = bodyObj;
  if (!userId || !plan || !txId) {
    return res.status(400).json({ ok: false, message: 'Champs webhook manquants (userId, plan, txId).' });
  }

  if (String(status).toUpperCase() !== 'PAID' && String(status).toUpperCase() !== 'SUCCESS') {
    return res.status(200).json({ ok: true, ignored: true, reason: `Statut ${status}` });
  }

  const alreadyProcessed = await isTxUsed(`wh:${txId}`);
  if (alreadyProcessed) {
    return res.status(200).json({ ok: true, duplicate: true });
  }

  await markTxUsed(`wh:${txId}`, { userId, plan, method: method || 'Mobile Money', confirmedAt: new Date().toISOString() });
  const sub = await setSubscription(userId, plan, method || 'Mobile Money', txId, 'ACTIVE');

  return res.status(200).json({
    ok: true,
    activated: true,
    subscription: sub
  });
};
