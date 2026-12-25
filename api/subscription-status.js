const { getSubscription, hasRedis } = require('./_lib/store');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');

  const userId = (req.query.userId || '').trim();
  if (!userId) {
    return res.status(400).json({ ok: false, message: 'Paramètre userId requis.' });
  }

  try {
    const sub = await getSubscription(userId);
    if (!sub) {
      return res.status(200).json({
        ok: true,
        persistence: hasRedis() ? 'redis' : 'memory',
        vip: false,
        status: 'NONE',
        subscription: null
      });
    }

    return res.status(200).json({
      ok: true,
      persistence: hasRedis() ? 'redis' : 'memory',
      vip: sub.status === 'ACTIVE',
      status: sub.status,
      subscription: sub
    });
  } catch (err) {
    return res.status(500).json({ ok: false, message: 'Erreur de lecture du statut.' });
  }
};
