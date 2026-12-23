// Registre en mémoire des transactions déjà utilisées (à remplacer par une base externe en prod)
const usedTransactions = new Set();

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
  if (usedTransactions.has(cleanTx)) {
    return res.status(409).json({ verified: false, message: 'Cet ID de transaction a déjà été utilisé.' });
  }

  let isValidFormat = false;
  if (method === 'USDT BEP20') {
    isValidFormat = /^0x[a-fA-F0-9]{64}$/.test(cleanTx);
  } else {
    isValidFormat = /^[a-zA-Z0-9._-]{6,40}$/.test(cleanTx);
  }

  if (!isValidFormat) {
    return res.status(400).json({ verified: false, message: 'Format de référence invalide pour ' + method });
  }

  // Optionnel : vérification BSCScan si BSCSCAN_API_KEY est configurée
  const bscKey = process.env.BSCSCAN_API_KEY;
  if (method === 'USDT BEP20' && bscKey) {
    try {
      const url = `https://api.bscscan.com/api?module=transaction&action=gettxreceiptstatus&txhash=${cleanTx}&apikey=${bscKey}`;
      const resp = await fetch(url);
      const data = await resp.json();
      if (data && data.status === '0' && data.message === 'NOTOK') {
        return res.status(400).json({ verified: false, message: 'Hash BEP20 introuvable sur BSCScan.' });
      }
    } catch (_) {
      // Ne bloque pas si l'API externe est indisponible
    }
  }

  usedTransactions.add(cleanTx);
  return res.status(200).json({
    verified: true,
    userId,
    plan,
    method,
    txId: cleanTx,
    activatedAt: new Date().toISOString()
  });
};
