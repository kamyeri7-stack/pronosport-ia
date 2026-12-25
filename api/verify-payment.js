const { isTxUsed, markTxUsed, setSubscription, hasRedis } = require('./_lib/store');

const PLAN_USDT_AMOUNTS = {
  'VIP Jour': 3,
  'VIP Semaine': 9,
  'VIP Mois': 25,
  'VIP Saison': 65
};

// Adresse de réception USDT BEP20 (configurable via Vercel)
const EXPECTED_BEP20_TO = (process.env.BEP20_RECEIVE_ADDRESS || '').toLowerCase();

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ verified: false, message: 'Méthode non autorisée.' });
  }

  const { userId, plan, method, txId } = req.body || {};
  if (!userId || !plan || !method || !txId) {
    return res.status(400).json({ verified: false, message: 'Champs manquants.' });
  }

  const cleanTx = String(txId).trim();
  const alreadyUsed = await isTxUsed(cleanTx);
  if (alreadyUsed) {
    return res.status(409).json({ verified: false, message: 'Cette référence de transaction a déjà été utilisée.' });
  }

  const isCrypto = method === 'USDT BEP20';
  const isValidFormat = isCrypto
    ? /^0x[a-fA-F0-9]{64}$/.test(cleanTx)
    : /^[a-zA-Z0-9._-]{6,40}$/.test(cleanTx);

  if (!isValidFormat) {
    return res.status(400).json({ verified: false, message: `Format de référence invalide pour ${method}.` });
  }

  // Cas 1 : Vérification on-chain USDT BEP20
  if (isCrypto) {
    const bscKey = process.env.BSCSCAN_API_KEY;
    if (!bscKey) {
      return res.status(202).json({
        verified: false,
        status: 'PENDING_REVIEW',
        message: 'BSCSCAN_API_KEY non configurée : transaction enregistrée en attente de vérification.'
      });
    }

    try {
      const statusUrl = `https://api.bscscan.com/api?module=transaction&action=gettxreceiptstatus&txhash=${encodeURIComponent(cleanTx)}&apikey=${encodeURIComponent(bscKey)}`;
      const statusResp = await fetch(statusUrl);
      const statusData = await statusResp.json();

      if (!statusData || statusData.status !== '1' || statusData.result?.status !== '1') {
        return res.status(400).json({
          verified: false,
          message: 'Transaction BEP20 non confirmée ou introuvable sur la blockchain BSC.'
        });
      }

      // Contrôle optionnel du destinataire si BEP20_RECEIVE_ADDRESS est renseignée
      if (EXPECTED_BEP20_TO) {
        const txUrl = `https://api.bscscan.com/api?module=proxy&action=eth_getTransactionByHash&txhash=${encodeURIComponent(cleanTx)}&apikey=${encodeURIComponent(bscKey)}`;
        const txResp = await fetch(txUrl);
        const txData = await txResp.json();
        const txObj = txData?.result;
        if (!txObj || (txObj.to && txObj.to.toLowerCase() !== EXPECTED_BEP20_TO && txObj.input === '0x')) {
          return res.status(400).json({
            verified: false,
            message: 'Le destinataire de la transaction ne correspond pas au portefeuille PronoSport-IA.'
          });
        }
      }

      await markTxUsed(cleanTx, { userId, plan, method, verifiedAt: new Date().toISOString() });
      const sub = await setSubscription(userId, plan, method, cleanTx, 'ACTIVE');
      return res.status(200).json({
        verified: true,
        status: 'ACTIVE',
        persistence: hasRedis() ? 'redis' : 'memory',
        expectedAmountUsdt: PLAN_USDT_AMOUNTS[plan] || null,
        subscription: sub
      });
    } catch (err) {
      return res.status(502).json({ verified: false, message: 'Erreur lors de la vérification BSCScan.' });
    }
  }

  // Cas 2 : Mobile Money (Wave, Orange, MTN, Moov)
  // Enregistrement en attente tant qu'un webhook signé n'a pas confirmé le paiement
  await markTxUsed(cleanTx, { userId, plan, method, status: 'PENDING_REVIEW', createdAt: new Date().toISOString() });
  const pendingSub = await setSubscription(userId, plan, method, cleanTx, 'PENDING_REVIEW');

  return res.status(202).json({
    verified: false,
    status: 'PENDING_REVIEW',
    persistence: hasRedis() ? 'redis' : 'memory',
    subscription: pendingSub,
    message: `Référence ${method} enregistrée (${cleanTx}). L'accès VIP s'active automatiquement dès confirmation du paiement (webhook).`
  });
};
