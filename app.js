const ADMIN_EMAIL = 'olloblaise@gmail.com';
const ADMIN_PASS = 'Blaise05';
const USER_STORAGE_KEY = 'pronosport_user';
const AUTH_STORAGE_KEY = 'pronosport_accounts';

const DEFAULT_FREE_PICK = {
  leagueName: 'Premier League',
  kickoffTime: '19:30',
  homeTeam: 'Arsenal',
  awayTeam: 'Brighton',
  match: 'Arsenal vs Brighton',
  pickMarket: "Victoire ou nul de l'équipe à domicile VN",
  odds: 1.38,
  analysis: 'Analyse IA : match synchronisé (fuseau Africa/Abidjan).'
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

const DEFAULT_VIP_SINGLE_PICKS = [
  { leagueName: 'Serie A', kickoffTime: '20:45', homeTeam: 'Juventus', awayTeam: 'Roma', pickMarket: '1X (VN)', odds: 1.36, analysis: 'Contrôle territorial élevé.' },
  { leagueName: 'La Liga', kickoffTime: '21:00', homeTeam: 'FC Barcelone', awayTeam: 'Valence', pickMarket: 'Total +1,5 BUTS', odds: 1.32, analysis: 'Moyenne offensive élevée.' }
];

const PLANS = [
  { name: 'VIP Jour', price: '1 500 FCFA / 3 USDT', desc: 'Accès 24h aux combinés et sélections VIP (Orange CI, MTN CI, Moov CI, Wave CI, USDT BEP20).' },
  { name: 'VIP Semaine', price: '5 000 FCFA / 9 USDT', desc: 'Accès 7 jours complet aux combinés et sélections VIP.' },
  { name: 'VIP Mois', price: '15 000 FCFA / 25 USDT', desc: 'Accès 30 jours complet aux combinés et sélections VIP.' },
  { name: 'VIP Saison', price: '40 000 FCFA / 65 USDT', desc: 'Accès longue durée à toutes les analyses VIP.' }
];

const HISTORY_DEMO = [
  { leagueName: 'Premier League', kickoffTime: '20:00', homeTeam: 'Arsenal', awayTeam: 'Chelsea', pickMarket: '1X (VN)', odds: 1.35, resultStatus: 'WON' },
  { leagueName: 'La Liga', kickoffTime: '21:00', homeTeam: 'Séville', awayTeam: 'Betis', pickMarket: 'Total +1,5 BUTS', odds: 1.40, resultStatus: 'LOST' }
];

let currentUser = (() => {
  try {
    return JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || 'null');
  } catch (_) {
    return null;
  }
})();

let activeTab = 'home';
let authMode = 'login';
let freePick = { ...DEFAULT_FREE_PICK };
let vipCombos = DEFAULT_VIP_COMBOS.map((c) => ({ ...c, legs: [...c.legs] }));
let vipSinglePicks = [...DEFAULT_VIP_SINGLE_PICKS];
let historyMatchesCache = [];
let historySummaryCache = null;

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
  if (Number.isFinite(n) && n >= 1.05 && n <= 10) return Number(n.toFixed(2));
  return fallback;
}

function formatTodayLabel(dateIso) {
  const el = document.getElementById('todayLabel');
  if (!el) return;
  let targetDate = new Date();
  if (dateIso && /^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
    const [y, m, d] = dateIso.split('-').map(Number);
    targetDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  }
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Abidjan'
  }).format(targetDate);
  el.textContent = `Matchs du jour : ${formatted}`;
}

function isVipUser() {
  return Boolean(currentUser && (currentUser.isAdmin || currentUser.vip));
}

function getAccounts() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || '{}');
  } catch (_) {
    return {};
  }
}

function saveAccounts(accounts) {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(accounts));
  } catch (_) {}
}

function setCurrentUser(user) {
  currentUser = user;
  try {
    if (user) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_STORAGE_KEY);
  } catch (_) {}
  renderApp();
}

function ensureAuthModal() {
  let modal = document.getElementById('authModal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'authModal';
  modal.style.cssText = [
    'position:fixed',
    'inset:0',
    'background:rgba(15,23,42,0.65)',
    'display:none',
    'align-items:center',
    'justify-content:center',
    'padding:16px',
    'z-index:9999'
  ].join(';');

  modal.innerHTML = `
    <div style="background:#fff;color:#0f172a;width:100%;max-width:380px;border-radius:14px;padding:18px;box-shadow:0 16px 40px rgba(0,0,0,0.25);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <strong id="authModalTitle" style="font-size:17px;">Connexion</strong>
        <button type="button" id="closeAuthModalBtn" style="border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:6px 10px;cursor:pointer;">Fermer</button>
      </div>
      <form id="authForm" style="display:flex;flex-direction:column;gap:10px;">
        <input type="email" id="authEmail" placeholder="Adresse e-mail" required style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:15px;" />
        <input type="password" id="authPassword" placeholder="Mot de passe" required style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:8px;font-size:15px;" />
        <div id="authError" style="color:#dc2626;font-size:13px;min-height:18px;"></div>
        <button type="submit" id="authSubmitBtn" style="background:#1d4ed8;color:#fff;border:none;border-radius:8px;padding:11px;font-weight:600;font-size:15px;cursor:pointer;">Valider</button>
      </form>
    </div>
  `;

  document.body.appendChild(modal);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  });
  document.getElementById('closeAuthModalBtn').addEventListener('click', () => {
    modal.style.display = 'none';
  });
  document.getElementById('authForm').addEventListener('submit', handleAuthSubmit);

  return modal;
}

function openAuthModal(mode = 'login') {
  authMode = mode;
  const modal = ensureAuthModal();
  document.getElementById('authModalTitle').textContent =
    mode === 'register' ? 'Créer un compte gratuit' : 'Connexion';
  document.getElementById('authSubmitBtn').textContent =
    mode === 'register' ? "S'inscrire" : 'Se connecter';
  document.getElementById('authError').textContent = '';
  modal.style.display = 'flex';
}

function handleAuthSubmit(e) {
  e.preventDefault();
  const email = String(document.getElementById('authEmail').value || '').trim().toLowerCase();
  const password = String(document.getElementById('authPassword').value || '');
  const errorEl = document.getElementById('authError');

  if (!email || !password) {
    errorEl.textContent = 'Veuillez renseigner e-mail et mot de passe.';
    return;
  }

  if (email === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASS) {
    document.getElementById('authModal').style.display = 'none';
    setCurrentUser({ email, isAdmin: true, vip: true, plan: 'ADMIN • VIP' });
    return;
  }

  const accounts = getAccounts();
  if (authMode === 'register') {
    if (accounts[email]) {
      errorEl.textContent = 'Ce compte existe déjà. Connectez-vous.';
      return;
    }
    accounts[email] = { email, password, vip: false, plan: 'Gratuit' };
    saveAccounts(accounts);
    document.getElementById('authModal').style.display = 'none';
    setCurrentUser({ email, isAdmin: false, vip: false, plan: 'Gratuit' });
    return;
  }

  const existing = accounts[email];
  if (!existing || existing.password !== password) {
    errorEl.textContent = 'Identifiants invalides.';
    return;
  }

  document.getElementById('authModal').style.display = 'none';
  setCurrentUser({ email, isAdmin: false, vip: Boolean(existing.vip), plan: existing.plan || 'Gratuit' });
}

function buildCombosFromMatches(matches) {
  const eligible = (matches || [])
    .filter((m) => !isBlockedMarket(m.pickMarket || m.option || ''))
    .map((m) => ({
      leagueName: m.leagueName || m.competition || 'Football',
      kickoffTime: m.kickoffTime || '--:--',
      homeTeam: m.homeTeam || '',
      awayTeam: m.awayTeam || '',
      match: formatMatchLabel(m),
      option: sanitizePickMarket(m.pickMarket || m.option || 'Total +1,5 BUTS'),
      odds: normalizeOdds(m.odds, 1.38)
    }));

  if (eligible.length < 3) {
    return DEFAULT_VIP_COMBOS.map((combo) => ({
      title: combo.title,
      legs: (combo.legs || [])
        .filter((l) => !isBlockedMarket(l.option || l.market || ''))
        .map((l) => ({
          ...l,
          match: formatMatchLabel(l),
          option: sanitizePickMarket(l.option || l.market || 'Total +1,5 BUTS'),
          odds: normalizeOdds(l.odds, 1.38)
        }))
    }));
  }

  const combos = [];
  const used = new Set();
  for (let i = 0; i < 3; i++) {
    const legs = [];
    for (const item of eligible) {
      if (legs.length >= 3) break;
      if (legs.some((l) => l.match === item.match)) continue;
      if (used.has(item.match) && eligible.length >= 9) continue;
      used.add(item.match);
      legs.push(item);
    }
    combos.push({ title: `Combiné VIP #${i + 1}`, legs });
  }
  return combos;
}

function ensureDynamicContainer() {
  let host = document.getElementById('pronoDynamicHost');
  if (host) return host;

  const tabsEl = document.querySelector('.tabs') || document.querySelector('[data-tab]')?.parentElement;
  host = document.createElement('div');
  host.id = 'pronoDynamicHost';
  host.style.marginTop = '14px';

  if (tabsEl && tabsEl.parentElement) {
    tabsEl.insertAdjacentElement('afterend', host);
  } else {
    document.body.appendChild(host);
  }
  return host;
}

function hideStaticHomeBlocks(shouldHide) {
  const staticHeading = Array.from(document.querySelectorAll('h1, h2, h3'))
    .find((el) => /pronostic gratuit du jour/i.test(el.textContent || ''));
  if (staticHeading) {
    staticHeading.style.display = shouldHide ? 'none' : '';
    const nextBox = staticHeading.nextElementSibling;
    if (nextBox && !nextBox.id && nextBox.id !== 'pronoDynamicHost') {
      nextBox.style.display = shouldHide ? 'none' : '';
    }
  }
  const freeBox = document.getElementById('freePickBox') || document.getElementById('homeSection');
  if (freeBox) freeBox.style.display = shouldHide ? 'none' : '';
}

function renderAuthActions() {
  const authActions = document.getElementById('authActions');
  if (!authActions) return;

  if (currentUser) {
    authActions.innerHTML = `<button type="button" id="logoutBtn" class="btn-outline">Déconnexion</button>`;
    document.getElementById('logoutBtn').addEventListener('click', () => setCurrentUser(null));
  } else {
    authActions.innerHTML = `
      <button type="button" id="loginBtn" class="btn-outline">Connexion</button>
      <button type="button" id="registerBtn" class="btn-orange">Inscription</button>
    `;
    document.getElementById('loginBtn').addEventListener('click', () => openAuthModal('login'));
    document.getElementById('registerBtn').addEventListener('click', () => openAuthModal('register'));
  }
}

function renderUserBadge() {
  const badge = document.getElementById('userStatusBadge') || document.querySelector('.status-pill');
  if (!badge) return;
  if (!currentUser) badge.textContent = 'Invité';
  else if (currentUser.isAdmin) badge.textContent = 'ADMIN • VIP';
  else if (currentUser.vip) badge.textContent = 'VIP ACTIF';
  else badge.textContent = 'Membre';
}

function renderMatchRow(item, isHistory = false) {
  const league = item.leagueName || item.competition || item.league || 'Compétition';
  const time = item.kickoffTime || item.time || '--:--';
  const teams = formatMatchLabel(item);
  const market = sanitizePickMarket(item.pickMarket || item.option || item.market || 'Sélection IA');
  const oddsVal = normalizeOdds(item.odds, 1.35).toFixed(2);
  const scoreText = item.score && typeof item.score === 'object'
    ? `${item.score.home ?? '-'} - ${item.score.away ?? '-'}`
    : '';

  let badgeHtml = `<span class="badge">${oddsVal}</span>`;
  if (isHistory) {
    const status = String(item.resultStatus || '').toUpperCase();
    if (status === 'WON') badgeHtml = `<span class="status-badge badge-won">Gagné${scoreText ? ` (${scoreText})` : ''}</span>`;
    else if (status === 'LOST') badgeHtml = `<span class="status-badge badge-lost">Perdu${scoreText ? ` (${scoreText})` : ''}</span>`;
    else badgeHtml = `<span class="status-badge badge-neutral">${scoreText || time}</span>`;
  }

  return `
    <div class="card match-card">
      <div class="card-header">
        <span>${league} • ${time}</span>
        ${badgeHtml}
      </div>
      <div class="teams"><strong>${teams}</strong></div>
      <div class="analysis-box">${market}</div>
    </div>
  `;
}

function renderActiveTabContent() {
  const host = ensureDynamicContainer();
  const isHome = activeTab === 'home';
  hideStaticHomeBlocks(!isHome);

  if (isHome) {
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
      document.getElementById('gateRegisterBtn')?.addEventListener('click', () => openAuthModal('register'));
      document.getElementById('gateLoginBtn')?.addEventListener('click', () => openAuthModal('login'));
      return;
    }

    const pick = freePick || DEFAULT_FREE_PICK;
    host.innerHTML = `
      <h3>Pronostic Gratuit du Jour</h3>
      <div class="card">
        <div class="card-header">
          <span>${pick.leagueName || 'Premier League'} • ${pick.kickoffTime || '19:30'}</span>
          <span class="badge">GRATUIT</span>
        </div>
        <div class="teams"><strong>${formatMatchLabel(pick)}</strong></div>
        <div class="pick-row">
          <span>${sanitizePickMarket(pick.pickMarket || pick.option)}</span>
          <span class="badge">${normalizeOdds(pick.odds, 1.38).toFixed(2)}</span>
        </div>
        <div class="analysis-box">Analyse IA : ${pick.analysis || 'Match synchronisé (fuseau Africa/Abidjan).'}</div>
      </div>
    `;
    return;
  }

  if (activeTab === 'combos') {
    if (!isVipUser()) {
      host.innerHTML = `
        <h3>Combinés VIP du Jour</h3>
        <div class="card locked-card">
          <p>Connectez-vous avec un compte VIP ou Admin pour consulter les combinés du jour.</p>
          <button type="button" id="vipLoginBtn" class="btn-primary">Se connecter</button>
        </div>
      `;
      document.getElementById('vipLoginBtn')?.addEventListener('click', () => openAuthModal('login'));
      return;
    }

    const normalized = (vipCombos || []).map((combo, idx) => {
      const legs = (combo.legs || [])
        .filter((l) => !isBlockedMarket(l.option || l.market || l.pickMarket || ''))
        .map((l) => ({
          ...l,
          match: formatMatchLabel(l),
          option: sanitizePickMarket(l.option || l.market || l.pickMarket || 'Total +1,5 BUTS'),
          odds: normalizeOdds(l.odds, 1.38)
        }));
      const total = legs.reduce((acc, l) => acc * l.odds, 1);
      return { title: combo.title || `Combiné VIP #${idx + 1}`, legs, total: legs.length ? total.toFixed(2) : '—' };
    });

    host.innerHTML = `
      <h3>${normalized.length} Combinés VIP du Jour</h3>
      ${normalized.map((combo) => `
        <div class="card combo-card">
          <div class="card-header">
            <span class="badge">${combo.title}</span>
            <span>Côte totale : ${combo.total}</span>
          </div>
          ${combo.legs.map((leg) => `
            <div class="combo-leg">
              <div>
                <strong>${leg.match}</strong>
                <div class="muted">${leg.option}</div>
              </div>
              <span class="badge">${leg.odds.toFixed(2)}</span>
            </div>
          `).join('')}
        </div>
      `).join('')}
    `;
    return;
  }

  if (activeTab === 'vip') {
    if (!isVipUser()) {
      host.innerHTML = `
        <h3>Sélections VIP du Jour</h3>
        <div class="card locked-card">
          <p>Activez un abonnement VIP ou connectez-vous en Admin pour accéder aux sélections détaillées.</p>
          <button type="button" id="vipSingleLoginBtn" class="btn-primary">Se connecter</button>
        </div>
      `;
      document.getElementById('vipSingleLoginBtn')?.addEventListener('click', () => openAuthModal('login'));
      return;
    }

    const picks = (vipSinglePicks || []).filter((p) => !isBlockedMarket(p.pickMarket || p.option || ''));
    host.innerHTML = `
      <h3>${picks.length} Sélections VIP du Jour</h3>
      ${picks.map((p) => `
        <div class="card">
          <div class="card-header">
            <span>${p.leagueName || 'Football'} • ${p.kickoffTime || '--:--'}</span>
            <span class="badge">${normalizeOdds(p.odds, 1.36).toFixed(2)}</span>
          </div>
          <div class="teams"><strong>${formatMatchLabel(p)}</strong></div>
          <div>${sanitizePickMarket(p.pickMarket || p.option)}</div>
          ${p.analysis ? `<div class="analysis-box">Analyse IA : ${p.analysis}</div>` : ''}
        </div>
      `).join('')}
    `;
    return;
  }

  if (activeTab === 'plans') {
    host.innerHTML = `
      <h3>Abonnement & Paiement</h3>
      ${PLANS.map((p) => `
        <div class="card">
          <div class="card-header">
            <strong>${p.name}</strong>
            <span class="badge">VIP</span>
          </div>
          <div class="teams">${p.price}</div>
          <div class="analysis-box">${p.desc}</div>
        </div>
      `).join('')}
    `;
    return;
  }

  if (activeTab === 'history') {
    const rows = historyMatchesCache.length ? historyMatchesCache : HISTORY_DEMO;
    const summaryHtml = historySummaryCache
      ? `<div class="card"><div class="card-header"><strong>Bilan J-1</strong><span>${historySummaryCache.won ?? 0} Gagné(s) • ${historySummaryCache.lost ?? 0} Perdu(s)</span></div></div>`
      : '';
    host.innerHTML = `
      <h3>Résultats de la veille (J-1)</h3>
      ${summaryHtml}
      ${rows.map((m) => renderMatchRow(m, true)).join('')}
    `;
  }
}

function renderApp() {
  formatTodayLabel();
  renderAuthActions();
  renderUserBadge();
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });
  renderActiveTabContent();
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

async function loadTodayMatches() {
  const data = await fetchFixturesScope('today');
  if (data.date) formatTodayLabel(data.date);

  const rawMatches = Array.isArray(data.matches) ? data.matches : [];
  const filtered = rawMatches.filter((m) => !isBlockedMarket(m.pickMarket || m.option || ''));

  if (filtered.length > 0) {
    const first = filtered[0];
    freePick = {
      leagueName: first.leagueName || first.competition || 'Football',
      kickoffTime: first.kickoffTime || '--:--',
      homeTeam: first.homeTeam || '',
      awayTeam: first.awayTeam || '',
      match: formatMatchLabel(first),
      pickMarket: sanitizePickMarket(first.pickMarket || '1X (VN)'),
      odds: normalizeOdds(first.odds, 1.38),
      analysis: `Match synchronisé pour le ${data.date || 'jour'} (fuseau Africa/Abidjan).`
    };
    vipCombos = buildCombosFromMatches(filtered);
    vipSinglePicks = filtered.slice(0, 20).map((m) => ({
      leagueName: m.leagueName || m.competition || 'Football',
      kickoffTime: m.kickoffTime || '--:--',
      homeTeam: m.homeTeam || '',
      awayTeam: m.awayTeam || '',
      match: formatMatchLabel(m),
      pickMarket: sanitizePickMarket(m.pickMarket || '1X (VN)'),
      odds: normalizeOdds(m.odds, 1.38),
      analysis: `Confiance IA : ${m.confidence || 72}%`
    }));
  }

  const historyData = await fetchFixturesScope('yesterday');
  historyMatchesCache = Array.isArray(historyData.matches) && historyData.matches.length
    ? historyData.matches
    : HISTORY_DEMO;
  historySummaryCache = historyData.summary || null;

  renderApp();
}

function bindTabEvents() {
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    if (btn.dataset.boundTab === '1') return;
    btn.dataset.boundTab = '1';
    btn.addEventListener('click', async () => {
      activeTab = btn.dataset.tab || 'home';
      renderApp();
      if (activeTab === 'history' && !historyMatchesCache.length) {
        const historyData = await fetchFixturesScope('yesterday');
        historyMatchesCache = Array.isArray(historyData.matches) && historyData.matches.length
          ? historyData.matches
          : HISTORY_DEMO;
        historySummaryCache = historyData.summary || null;
        renderApp();
      }
    });
  });
}

function initApp() {
  bindTabEvents();
  renderApp();
  loadTodayMatches();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
