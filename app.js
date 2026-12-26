const ADMIN_EMAIL = 'olloblaise@gmail.com';
const ADMIN_PASS = 'Blaise05';

const STORAGE_KEYS = {
  user: 'pronosport_user',
  accounts: 'pronosport_accounts',
  payments: 'pronosport_payments',
  remember: 'pronosport_remember'
};

const PAYMENT_CHANNELS = [
  { id: 'orange_ci', label: 'Orange Money CI', target: '+225 07 08 54 28 26', kind: 'mobile' },
  { id: 'mtn_ci', label: 'MTN MoMo CI', target: '+225 05 06 12 92 10', kind: 'mobile' },
  { id: 'moov_ci', label: 'Moov Money CI', target: '+225 01 50 69 66 67', kind: 'mobile' },
  { id: 'wave_ci', label: 'Wave CI', target: 'https://pay.wave.com/m/pronosport-ia', kind: 'wave' },
  { id: 'usdt_bep20', label: 'USDT (BEP20)', target: '0x11512E2Dc30F420fEe55B5BCbBe0687673c61B54', kind: 'crypto' }
];

const PLANS = [
  { id: 'day', name: 'VIP Jour', priceFcfa: 1500, priceUsdt: 3, days: 1, label: '1 500 FCFA / 3 USDT' },
  { id: 'week', name: 'VIP Semaine', priceFcfa: 5000, priceUsdt: 9, days: 7, label: '5 000 FCFA / 9 USDT' },
  { id: 'month', name: 'VIP Mois', priceFcfa: 15000, priceUsdt: 25, days: 30, label: '15 000 FCFA / 25 USDT' },
  { id: 'season', name: 'VIP Saison', priceFcfa: 40000, priceUsdt: 65, days: 180, label: '40 000 FCFA / 65 USDT' }
];

const DEFAULT_FREE_PICK = {
  leagueName: 'Premier League',
  kickoffTime: '19:30',
  homeTeam: 'Arsenal',
  awayTeam: 'Brighton',
  pickMarket: '1X (VN)',
  odds: 1.38,
  confidence: 76
};

const DEFAULT_VIP_COMBOS = [
  {
    title: 'Combiné VIP #1',
    legs: [
      { homeTeam: 'Liverpool', awayTeam: 'Nottingham Forest', leagueName: 'Premier League', kickoffTime: '16:00', option: 'Victoire domicile', odds: 1.45 },
      { homeTeam: 'Inter Milan', awayTeam: 'Cagliari', leagueName: 'Serie A', kickoffTime: '18:00', option: 'Total +1,5 BUTS', odds: 1.34 },
      { homeTeam: 'RB Leipzig', awayTeam: 'Mayence', leagueName: 'Bundesliga', kickoffTime: '15:30', option: 'LES DEUX ÉQUIPES MARQUENT', odds: 1.64 }
    ]
  },
  {
    title: 'Combiné VIP #2',
    legs: [
      { homeTeam: 'Real Madrid', awayTeam: 'Alavés', leagueName: 'La Liga', kickoffTime: '21:00', option: 'Victoire domicile', odds: 1.36 },
      { homeTeam: 'Atlético Madrid', awayTeam: 'Getafe', leagueName: 'La Liga', kickoffTime: '18:30', option: 'Total +1,5 BUTS', odds: 1.42 },
      { homeTeam: 'PSG', awayTeam: 'Lyon', leagueName: 'Ligue 1', kickoffTime: '20:45', option: 'LES DEUX ÉQUIPES MARQUENT', odds: 1.58 }
    ]
  },
  {
    title: 'Combiné VIP #3',
    legs: [
      { homeTeam: 'Bayern Munich', awayTeam: 'Wolfsburg', leagueName: 'Bundesliga', kickoffTime: '17:30', option: 'Victoire domicile', odds: 1.35 },
      { homeTeam: 'Borussia Dortmund', awayTeam: 'Hoffenheim', leagueName: 'Bundesliga', kickoffTime: '19:30', option: 'Total +1,5 BUTS', odds: 1.38 },
      { homeTeam: 'Naples', awayTeam: 'Udinese', leagueName: 'Serie A', kickoffTime: '20:45', option: '1X (VN)', odds: 1.32 }
    ]
  }
];

const HISTORY_DEMO = [
  { leagueName: 'Premier League', kickoffTime: '20:00', homeTeam: 'Arsenal', awayTeam: 'Chelsea', pickMarket: '1X (VN)', odds: 1.35, resultStatus: 'WON', score: { home: 2, away: 1 } },
  { leagueName: 'La Liga', kickoffTime: '21:00', homeTeam: 'Séville', awayTeam: 'Betis', pickMarket: 'Total +1,5 BUTS', odds: 1.40, resultStatus: 'LOST', score: { home: 1, away: 0 } }
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

let currentUser = readJson(STORAGE_KEYS.user, null);
let activeTab = 'home';
let authMode = 'login';
let selectedPlanId = PLANS[0].id;
let selectedChannelId = PAYMENT_CHANNELS[0].id;
let freePick = { ...DEFAULT_FREE_PICK };
let vipCombos = DEFAULT_VIP_COMBOS.map((c) => ({ ...c, legs: [...c.legs] }));
let vipSinglePicks = [];
let historyMatches = [];
let historySummary = null;
let paymentFeedback = '';

function formatMatchLabel(item) {
  if (!item || typeof item !== 'object') return 'Match du jour';
  const home = String(item.homeTeam || item.home || '').trim();
  const away = String(item.awayTeam || item.away || '').trim();
  if (home && away) return `${home} vs ${away}`;
  const raw = String(item.match || item.fixture || item.label || '').trim();
  if (raw && !raw.toLowerCase().includes('undefined')) return raw;
  return 'Match du jour';
}

function isBlockedMarket(market = '') {
  const m = String(market).toLowerCase().replace(/\s+/g, ' ').trim();
  return (
    m.includes('-2,5') ||
    m.includes('-2.5') ||
    m.includes('under 2.5') ||
    m.includes('under 2,5') ||
    m.includes('moins de 2,5') ||
    m.includes('moins de 2.5')
  );
}

function sanitizePickMarket(market = '') {
  const clean = String(market || '').trim();
  if (!clean || isBlockedMarket(clean)) return 'Total +1,5 BUTS';
  return clean;
}

function normalizeOdds(value, fallback = 1.35) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 1.05 && n <= 10 ? Number(n.toFixed(2)) : fallback;
}

function isVipActive(user = currentUser) {
  if (!user) return false;
  if (user.isAdmin) return true;
  if (!user.vip) return false;
  if (!user.vipExpiresAt) return true;
  return Date.now() < Number(user.vipExpiresAt);
}

function formatTodayLabel(dateIso) {
  const el = document.getElementById('todayLabel');
  if (!el) return;
  let date = new Date();
  if (dateIso && /^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
    const [y, m, d] = dateIso.split('-').map(Number);
    date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  }
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Abidjan'
  }).format(date);
  el.textContent = `Matchs du jour : ${formatted}`;
}

function setCurrentUser(user) {
  currentUser = user;
  if (user) writeJson(STORAGE_KEYS.user, user);
  else localStorage.removeItem(STORAGE_KEYS.user);
  renderApp();
}

function ensureAuthModal() {
  let modal = document.getElementById('authModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'authModal';
  modal.style.cssText =
    'position:fixed;inset:0;background:rgba(15,23,42,0.7);display:none;align-items:center;justify-content:center;padding:16px;z-index:9999;';

  modal.innerHTML = `
    <div style="background:#fff;color:#0f172a;width:100%;max-width:390px;border-radius:14px;padding:18px;box-shadow:0 18px 42px rgba(0,0,0,0.3);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <strong id="authTitle" style="font-size:17px;">Connexion</strong>
        <button type="button" id="authCloseBtn" style="border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:6px 10px;cursor:pointer;">Fermer</button>
      </div>
      <div style="display:flex;gap:8px;margin-bottom:12px;">
        <button type="button" id="switchLoginBtn" style="flex:1;padding:8px;border-radius:8px;border:1px solid #1d4ed8;background:#1d4ed8;color:#fff;cursor:pointer;">Connexion</button>
        <button type="button" id="switchRegisterBtn" style="flex:1;padding:8px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;cursor:pointer;">Inscription</button>
      </div>
      <form id="authForm" style="display:flex;flex-direction:column;gap:10px;">
        <input type="text" id="authName" placeholder="Nom complet (inscription)" style="display:none;padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:15px;" />
        <input type="email" id="authEmail" placeholder="Adresse e-mail" required style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:15px;" />
        <input type="password" id="authPassword" placeholder="Mot de passe" required style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:15px;" />
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:#334155;">
          <input type="checkbox" id="authRemember" checked /> Rester connecté
        </label>
        <div id="authError" style="color:#dc2626;font-size:13px;min-height:18px;"></div>
        <button type="submit" id="authSubmitBtn" style="background:#ea580c;color:#fff;border:none;border-radius:8px;padding:11px;font-weight:700;font-size:15px;cursor:pointer;">Se connecter</button>
      </form>
    </div>
  `;

  document.body.appendChild(modal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  });
  document.getElementById('authCloseBtn').addEventListener('click', () => {
    modal.style.display = 'none';
  });
  document.getElementById('switchLoginBtn').addEventListener('click', () => openAuthModal('login'));
  document.getElementById('switchRegisterBtn').addEventListener('click', () => openAuthModal('register'));
  document.getElementById('authForm').addEventListener('submit', onAuthSubmit);
  return modal;
}

function openAuthModal(mode = 'login') {
  authMode = mode;
  const modal = ensureAuthModal();
  const isReg = mode === 'register';
  document.getElementById('authTitle').textContent = isReg ? 'Créer un compte gratuit' : 'Connexion';
  document.getElementById('authName').style.display = isReg ? 'block' : 'none';
  document.getElementById('authSubmitBtn').textContent = isReg ? "S'inscrire" : 'Se connecter';
  document.getElementById('switchLoginBtn').style.background = isReg ? '#fff' : '#1d4ed8';
  document.getElementById('switchLoginBtn').style.color = isReg ? '#0f172a' : '#fff';
  document.getElementById('switchRegisterBtn').style.background = isReg ? '#1d4ed8' : '#fff';
  document.getElementById('switchRegisterBtn').style.color = isReg ? '#fff' : '#0f172a';
  document.getElementById('authError').textContent = '';

  const rememberedEmail = localStorage.getItem(STORAGE_KEYS.remember) || '';
  if (rememberedEmail && !document.getElementById('authEmail').value) {
    document.getElementById('authEmail').value = rememberedEmail;
  }
  modal.style.display = 'flex';
}

function onAuthSubmit(e) {
  e.preventDefault();
  const name = String(document.getElementById('authName').value || '').trim();
  const email = String(document.getElementById('authEmail').value || '').trim().toLowerCase();
  const password = String(document.getElementById('authPassword').value || '');
  const remember = Boolean(document.getElementById('authRemember').checked);
  const errEl = document.getElementById('authError');

  if (!email || !password) {
    errEl.textContent = 'E-mail et mot de passe requis.';
    return;
  }

  if (remember) localStorage.setItem(STORAGE_KEYS.remember, email);
  else localStorage.removeItem(STORAGE_KEYS.remember);

  if (email === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASS) {
    document.getElementById('authModal').style.display = 'none';
    setCurrentUser({ email, name: 'Administrateur', isAdmin: true, vip: true, plan: 'ADMIN • VIP' });
    return;
  }

  const accounts = readJson(STORAGE_KEYS.accounts, {});
  if (authMode === 'register') {
    if (accounts[email]) {
      errEl.textContent = 'Ce compte existe déjà. Connectez-vous.';
      return;
    }
    accounts[email] = { email, name: name || email.split('@')[0], password, vip: false, vipExpiresAt: 0, plan: 'Gratuit' };
    writeJson(STORAGE_KEYS.accounts, accounts);
    document.getElementById('authModal').style.display = 'none';
    setCurrentUser({ email, name: accounts[email].name, isAdmin: false, vip: false, plan: 'Gratuit' });
    return;
  }

  const acc = accounts[email];
  if (!acc || acc.password !== password) {
    errEl.textContent = 'Identifiants invalides.';
    return;
  }

  document.getElementById('authModal').style.display = 'none';
  setCurrentUser({
    email,
    name: acc.name || email.split('@')[0],
    isAdmin: false,
    vip: Boolean(acc.vip && (!acc.vipExpiresAt || Date.now() < acc.vipExpiresAt)),
    vipExpiresAt: acc.vipExpiresAt || 0,
    plan: acc.plan || 'Gratuit'
  });
}

async function submitPaymentProof(planId, channelId, reference) {
  const plan = PLANS.find((p) => p.id === planId) || PLANS[0];
  const channel = PAYMENT_CHANNELS.find((c) => c.id === channelId) || PAYMENT_CHANNELS[0];
  const cleanRef = String(reference || '').trim();

  if (cleanRef.length < 5) {
    paymentFeedback = 'Référence ou hash de transaction invalide (minimum 5 caractères).';
    renderApp();
    return;
  }

  const email = currentUser?.email || 'invite@pronosport-ia.local';
  const payload = {
    email,
    planId: plan.id,
    planName: plan.name,
    days: plan.days,
    amountFcfa: plan.priceFcfa,
    amountUsdt: plan.priceUsdt,
    channelId: channel.id,
    reference: cleanRef
  };

  let verified = false;
  let message = 'Paiement enregistré.';

  try {
    const res = await fetch('/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (res.ok && data && data.verified) {
      verified = true;
      message = data.message || 'Paiement vérifié par le serveur : VIP activé.';
    } else {
      message = data?.message || 'Vérification serveur en attente.';
    }
  } catch (_) {
    // Repli local si l'endpoint n'est pas encore déployé
    verified = /^(TX|WAVE|OM|MTN|MOOV|0X)[A-Z0-9_-]{4,}$/i.test(cleanRef);
    message = verified
      ? 'Format vérifié localement : VIP activé (pensez à déployer /api/verify-payment).'
      : 'Référence non reconnue côté serveur.';
  }

  const history = readJson(STORAGE_KEYS.payments, []);
  history.unshift({ ...payload, verified, message, createdAt: new Date().toISOString() });
  writeJson(STORAGE_KEYS.payments, history.slice(0, 30));

  if (verified) {
    const expiresAt = Date.now() + plan.days * 24 * 60 * 60 * 1000;
    const accounts = readJson(STORAGE_KEYS.accounts, {});
    if (accounts[email]) {
      accounts[email].vip = true;
      accounts[email].vipExpiresAt = expiresAt;
      accounts[email].plan = plan.name;
      writeJson(STORAGE_KEYS.accounts, accounts);
    }
    setCurrentUser({
      ...(currentUser || { email, name: email.split('@')[0], isAdmin: false }),
      vip: true,
      vipExpiresAt: expiresAt,
      plan: plan.name
    });
  }

  paymentFeedback = message;
  renderApp();
}

function buildCombosFromMatches(matches) {
  const pool = (matches || [])
    .filter((m) => !isBlockedMarket(m.pickMarket || m.option || ''))
    .map((m) => ({
      leagueName: m.leagueName || m.competition || 'Football',
      kickoffTime: m.kickoffTime || '--:--',
      homeTeam: m.homeTeam || '',
      awayTeam: m.awayTeam || '',
      option: sanitizePickMarket(m.pickMarket || m.option || '1X (VN)'),
      odds: normalizeOdds(m.odds, 1.38)
    }));

  if (pool.length < 3) return DEFAULT_VIP_COMBOS;

  const combos = [];
  const used = new Set();
  for (let i = 0; i < 3; i++) {
    const legs = [];
    for (const item of pool) {
      if (legs.length >= 3) break;
      const key = formatMatchLabel(item);
      if (legs.some((l) => formatMatchLabel(l) === key)) continue;
      if (used.has(key) && pool.length >= 9) continue;
      used.add(key);
      legs.push(item);
    }
    combos.push({ title: `Combiné VIP #${i + 1}`, legs });
  }
  return combos;
}

function ensureHost() {
  let host = document.getElementById('pronoDynamicHost');
  if (host) return host;
  const tabs = document.querySelector('.tabs') || document.querySelector('[data-tab]')?.parentElement;
  host = document.createElement('div');
  host.id = 'pronoDynamicHost';
  host.style.marginTop = '12px';
  if (tabs && tabs.parentElement) tabs.insertAdjacentElement('afterend', host);
  else document.body.appendChild(host);
  return host;
}

function toggleStaticSiblings(hide) {
  const host = ensureHost();
  let next = host.nextElementSibling;
  while (next) {
    if (next.id !== 'authModal') next.style.display = hide ? 'none' : '';
    next = next.nextElementSibling;
  }
}

function renderAuthActions() {
  const box = document.getElementById('authActions');
  if (!box) return;
  if (currentUser) {
    box.innerHTML = `<button type="button" id="logoutBtn" class="btn-outline">Déconnexion</button>`;
    document.getElementById('logoutBtn').addEventListener('click', () => setCurrentUser(null));
  } else {
    box.innerHTML = `
      <button type="button" id="loginBtn" class="btn-outline">Connexion</button>
      <button type="button" id="registerBtn" class="btn-orange">Inscription</button>
    `;
  }
}

function renderBadge() {
  const badge = document.getElementById('userStatusBadge') || document.querySelector('.status-pill');
  if (!badge) return;
  if (!currentUser) badge.textContent = 'Invité';
  else if (currentUser.isAdmin) badge.textContent = 'ADMIN • VIP';
  else if (isVipActive()) badge.textContent = `VIP • ${currentUser.plan || 'ACTIF'}`;
  else badge.textContent = 'Membre';
}

function renderMatchCard(item, isHistory = false) {
  const league = item.leagueName || item.competition || 'Football';
  const time = item.kickoffTime || '--:--';
  const teams = formatMatchLabel(item);
  const market = sanitizePickMarket(item.pickMarket || item.option || '1X (VN)');
  const odds = normalizeOdds(item.odds, 1.35).toFixed(2);
  const score = item.score && typeof item.score === 'object' ? `${item.score.home ?? '-'}-${item.score.away ?? '-'}` : '';

  let rightBadge = `<span class="badge">${odds}</span>`;
  if (isHistory) {
    const st = String(item.resultStatus || '').toUpperCase();
    if (st === 'WON') rightBadge = `<span class="status-badge badge-won">Gagné${score ? ` (${score})` : ''}</span>`;
    else if (st === 'LOST') rightBadge = `<span class="status-badge badge-lost">Perdu${score ? ` (${score})` : ''}</span>`;
    else rightBadge = `<span class="status-badge badge-neutral">${score || time}</span>`;
  }

  return `
    <div class="card match-card">
      <div class="card-header"><span>${league} • ${time}</span>${rightBadge}</div>
      <div class="teams"><strong>${teams}</strong></div>
      <div class="analysis-box">${market}</div>
    </div>
  `;
}

function renderActiveTab() {
  const host = ensureHost();
  toggleStaticSiblings(activeTab !== 'home');

  if (activeTab === 'home') {
    if (!currentUser) {
      host.innerHTML = `
        <h3>Pronostic Gratuit du Jour</h3>
        <div class="card locked-card">
          <h4>Inscription requise</h4>
          <p>Créez un compte gratuitement ou connectez-vous pour accéder au pronostic gratuit du jour.</p>
          <div class="actions-row">
            <button type="button" id="gateRegisterBtn" class="btn-orange">S'inscrire gratuitement</button>
            <button type="button" id="gateLoginBtn" class="btn-primary">Se connecter</button>
          </div>
        </div>
      `;
      return;
    }
    host.innerHTML = `
      <h3>Pronostic Gratuit du Jour</h3>
      <div class="card">
        <div class="card-header"><span>${freePick.leagueName} • ${freePick.kickoffTime}</span><span class="badge">GRATUIT</span></div>
        <div class="teams"><strong>${formatMatchLabel(freePick)}</strong></div>
        <div class="pick-row"><span>${sanitizePickMarket(freePick.pickMarket)}</span><span class="badge">${normalizeOdds(freePick.odds, 1.38).toFixed(2)}</span></div>
      </div>
    `;
    return;
  }

  if (activeTab === 'combos') {
    if (!isVipActive()) {
      host.innerHTML = `<div class="card locked-card"><h3>Combinés VIP</h3><p>Activez un plan VIP ou connectez-vous en Admin.</p><button type="button" class="btn-primary" data-open-auth="login">Se connecter</button></div>`;
      return;
    }
    const combos = (vipCombos || []).map((combo, idx) => {
      const legs = (combo.legs || [])
        .filter((l) => !isBlockedMarket(l.option || l.market || ''))
        .map((l) => ({ ...l, match: formatMatchLabel(l), option: sanitizePickMarket(l.option || l.market), odds: normalizeOdds(l.odds, 1.38) }));
      const total = legs.reduce((a, b) => a * b.odds, 1);
      return { title: combo.title || `Combiné VIP #${idx + 1}`, legs, total: legs.length ? total.toFixed(2) : '—' };
    });
    host.innerHTML = `
      <h3>${combos.length} Combinés VIP du Jour</h3>
      ${combos.map((c) => `
        <div class="card combo-card">
          <div class="card-header"><span class="badge">${c.title}</span><span>Côte totale : ${c.total}</span></div>
          ${c.legs.map((l) => `<div class="combo-leg"><div><strong>${l.match}</strong><div class="muted">${l.option}</div></div><span class="badge">${l.odds.toFixed(2)}</span></div>`).join('')}
        </div>
      `).join('')}
    `;
    return;
  }

  if (activeTab === 'vip') {
    if (!isVipActive()) {
      host.innerHTML = `<div class="card locked-card"><h3>Sélections VIP</h3><p>Activez un plan VIP ou connectez-vous en Admin.</p><button type="button" class="btn-primary" data-open-auth="login">Se connecter</button></div>`;
      return;
    }
    const list = (vipSinglePicks || []).filter((p) => !isBlockedMarket(p.pickMarket || ''));
    host.innerHTML = `<h3>${list.length} Sélections VIP du Jour</h3>${list.map((p) => renderMatchCard(p, false)).join('')}`;
    return;
  }

  if (activeTab === 'plans') {
    const plan = PLANS.find((p) => p.id === selectedPlanId) || PLANS[0];
    const channel = PAYMENT_CHANNELS.find((c) => c.id === selectedChannelId) || PAYMENT_CHANNELS[0];
    host.innerHTML = `
      <h3>Abonnement & Paiement</h3>
      <div class="card">
        <div class="card-header"><strong>1. Choisir une formule</strong><span class="badge">VIP</span></div>
        <div style="display:grid;gap:8px;margin-top:8px;">
          ${PLANS.map((p) => `
            <button type="button" data-plan-id="${p.id}" style="text-align:left;padding:10px;border-radius:8px;border:1px solid ${p.id === plan.id ? '#ea580c' : '#cbd5e1'};background:${p.id === plan.id ? '#fff7ed' : '#fff'};cursor:pointer;">
              <strong>${p.name}</strong> — ${p.label}
            </button>
          `).join('')}
        </div>
      </div>
      <div class="card">
        <div class="card-header"><strong>2. Moyen de paiement</strong><span>${plan.label}</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;">
          ${PAYMENT_CHANNELS.map((ch) => `
            <button type="button" data-channel-id="${ch.id}" style="padding:8px 10px;border-radius:8px;border:1px solid ${ch.id === channel.id ? '#1d4ed8' : '#cbd5e1'};background:${ch.id === channel.id ? '#eff6ff' : '#fff'};cursor:pointer;">
              ${ch.label}
            </button>
          `).join('')}
        </div>
        <div class="analysis-box">Destination : <strong>${channel.target}</strong></div>
        <form id="paymentVerifyForm" style="display:flex;flex-direction:column;gap:8px;margin-top:10px;">
          <input type="text" id="paymentRefInput" placeholder="ID transaction Mobile Money / Wave ou Hash USDT" required style="padding:10px;border:1px solid #cbd5e1;border-radius:8px;" />
          <button type="submit" class="btn-orange" style="padding:10px;border:none;border-radius:8px;color:#fff;font-weight:700;cursor:pointer;">Vérifier et activer VIP</button>
        </form>
        ${paymentFeedback ? `<div class="analysis-box" style="margin-top:8px;">${paymentFeedback}</div>` : ''}
      </div>
    `;
    host.querySelectorAll('[data-plan-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedPlanId = btn.dataset.planId;
        renderApp();
      });
    });
    host.querySelectorAll('[data-channel-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedChannelId = btn.dataset.channelId;
        renderApp();
      });
    });
    document.getElementById('paymentVerifyForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const ref = document.getElementById('paymentRefInput')?.value || '';
      submitPaymentProof(plan.id, channel.id, ref);
    });
    return;
  }

  if (activeTab === 'history') {
    const rows = historyMatches.length ? historyMatches : HISTORY_DEMO;
    const sumHtml = historySummary
      ? `<div class="card"><div class="card-header"><strong>Bilan J-1</strong><span>${historySummary.won ?? 0} Gagné(s) • ${historySummary.lost ?? 0} Perdu(s)</span></div></div>`
      : '';
    host.innerHTML = `<h3>Résultats de la veille (J-1)</h3>${sumHtml}${rows.map((m) => renderMatchCard(m, true)).join('')}`;
  }
}

function renderApp() {
  formatTodayLabel();
  renderAuthActions();
  renderBadge();
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });
  renderActiveTab();
}

async function fetchFixturesScope(scope = 'today') {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Abidjan';
  try {
    const res = await fetch(`/api/fixtures?scope=${encodeURIComponent(scope)}&tz=${encodeURIComponent(tz)}`);
    const data = await res.json();
    if (data && data.ok) return data;
  } catch (_) {}
  return { ok: false, scope, matches: scope === 'yesterday' ? HISTORY_DEMO : [], summary: null };
}

async function loadData() {
  const todayData = await fetchFixturesScope('today');
  if (todayData.date) formatTodayLabel(todayData.date);

  const matches = Array.isArray(todayData.matches) ? todayData.matches : [];
  const filtered = matches.filter((m) => !isBlockedMarket(m.pickMarket || m.option || ''));

  if (filtered.length > 0) {
    const first = filtered[0];
    freePick = {
      leagueName: first.leagueName || first.competition || 'Football',
      kickoffTime: first.kickoffTime || '--:--',
      homeTeam: first.homeTeam || '',
      awayTeam: first.awayTeam || '',
      pickMarket: sanitizePickMarket(first.pickMarket || '1X (VN)'),
      odds: normalizeOdds(first.odds, 1.38),
      confidence: first.confidence || 72
    };
    vipCombos = buildCombosFromMatches(filtered);
    vipSinglePicks = filtered.slice(0, 40);
  }

  const yData = await fetchFixturesScope('yesterday');
  historyMatches = Array.isArray(yData.matches) && yData.matches.length ? yData.matches : HISTORY_DEMO;
  historySummary = yData.summary || null;

  renderApp();
}

document.addEventListener('click', (e) => {
  const tabBtn = e.target.closest('[data-tab]');
  if (tabBtn) {
    activeTab = tabBtn.dataset.tab || 'home';
    renderApp();
    return;
  }

  const target = e.target.closest('button, a');
  if (!target) return;
  const id = (target.id || '').toLowerCase();
  const txt = (target.textContent || '').trim().toLowerCase();

  if (target.dataset.openAuth === 'register' || id.includes('register') || txt.includes("s'inscrire") || txt === 'inscription') {
    e.preventDefault();
    openAuthModal('register');
    return;
  }
  if (target.dataset.openAuth === 'login' || id.includes('login') || txt.includes('se connecter') || txt === 'connexion') {
    e.preventDefault();
    openAuthModal('login');
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    renderApp();
    loadData();
  });
} else {
  renderApp();
  loadData();
}
