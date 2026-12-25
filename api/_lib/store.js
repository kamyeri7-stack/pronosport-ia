const memoryTx = new Set();
const memorySubs = new Map();

const PLAN_DURATIONS_DAYS = {
  'VIP Jour': 1,
  'VIP Semaine': 7,
  'VIP Mois': 30,
  'VIP Saison': 180
};

function hasRedis() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

async function redisCommand(commandArgs) {
  const url = process.env.UPSTASH_REDIS_REST_URL.replace(/\/$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(commandArgs)
  });
  if (!resp.ok) {
    throw new Error(`Redis error ${resp.status}`);
  }
  return resp.json();
}

async function isTxUsed(txId) {
  const key = `tx:${String(txId).toLowerCase()}`;
  if (hasRedis()) {
    const out = await redisCommand(['EXISTS', key]);
    return out.result === 1;
  }
  return memoryTx.has(key);
}

async function markTxUsed(txId, metadata) {
  const key = `tx:${String(txId).toLowerCase()}`;
  if (hasRedis()) {
    await redisCommand(['SET', key, JSON.stringify(metadata)]);
    return;
  }
  memoryTx.add(key);
}

async function setSubscription(userId, plan, method, txId, status = 'ACTIVE') {
  const normalizedUser = String(userId).trim().toLowerCase();
  const days = PLAN_DURATIONS_DAYS[plan] || 1;
  const now = Date.now();
  const expiresAt = new Date(now + days * 24 * 60 * 60 * 1000).toISOString();
  const record = {
    userId: normalizedUser,
    plan,
    method,
    txId,
    status,
    activatedAt: new Date(now).toISOString(),
    expiresAt
  };
  const key = `sub:${normalizedUser}`;
  if (hasRedis()) {
    await redisCommand(['SET', key, JSON.stringify(record)]);
  } else {
    memorySubs.set(key, record);
  }
  return record;
}

async function getSubscription(userId) {
  const normalizedUser = String(userId).trim().toLowerCase();
  const key = `sub:${normalizedUser}`;
  let record = null;
  if (hasRedis()) {
    const out = await redisCommand(['GET', key]);
    if (out && out.result) {
      record = JSON.parse(out.result);
    }
  } else {
    record = memorySubs.get(key) || null;
  }
  if (!record) return null;
  if (record.status === 'ACTIVE' && new Date(record.expiresAt).getTime() < Date.now()) {
    record.status = 'EXPIRED';
  }
  return record;
}

module.exports = {
  PLAN_DURATIONS_DAYS,
  hasRedis,
  isTxUsed,
  markTxUsed,
  setSubscription,
  getSubscription
};
