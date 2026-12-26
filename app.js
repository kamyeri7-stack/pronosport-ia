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
  { name: 'VIP Jour', price: '1 500 FCFA / 3 USDT', desc: 'Accès 24h aux combinés et sélections VIP.' },
  { name: 'VIP Semaine', price: '5 000 FCFA / 9 USDT', desc: 'Accès 7 jours complet.' },
  { name: 'VIP Mois', price: '15 000 FCFA / 25 USDT', desc: 'Accès 30 jours complet.' },
  { name: 'VIP Saison', price: '40 000 FCFA / 65 USDT', desc: 'Accès longue durée.' }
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
let todayMatchesCache = [];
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
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch (_) {}
  renderApp();
}

function openAuthModal(mode = 'login') {
  authMode = mode;
  let modal = document.getElementById('authModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'authModal';
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-card">
        <div class="card-header">
          <strong id="authModalTitle">Connexion</strong>
          <button type="button" id="closeAuthModalBtn" class="btn-secondary">Fermer</button>
        </div>
        <form id="authForm" class="auth-form">
          <input type="email" id="authEmail" placeholder="Adresse e-mail" required />
          <input type="password" id="authPassword" placeholder="Mot de passe" required />
          <div id="authError" class="error-text"></div>
          <button type="submit" id="authSubmitBtn" class="btn-primary">Valider</button>
        </form>
      </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
    document.getElementById('closeAuthModalBtn').addEventListener('click', () => {
      modal.classList.remove('open');
    });
    document.getElementById('authForm').addEventListener('submit', handleAuthSubmit);
  }

  document.getElementById('authModalTitle').textContent =
    authMode === 'register' ? 'Créer un compte gratuit' : 'Connexion';
  document.getElementById('authSubmitBtn').textContent =
    authMode === 'register' ? "S'inscrire" : 'Se connecter';
  document.getElementById('authError').textContent = '';
  modal.classList.add('open');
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
    document.getElementById('authModal').classList.remove('open');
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
    document.getElementById('authModal').classList.remove('open');
    setCurrentUser({ email, isAdmin: false, vip: false, plan: 'Gratuit' });
    return;
  }

  const existing = accounts[email];
  if (!existing || existing.password !== password) {
    errorEl.textContent = 'Identifiants invalides.';
    return;
  }

  document.getElementById('authModal').classList.remove('open');
  setCurrentUser({
    email,
    isAdmin: false,
    vip: Boolean(existing.vip),
    plan: existing.plan || 'Gratuit'
  });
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
    return DEFAULT_VIP_COMBOS.map((combo) => {
      const legs = (combo.legs || [])
        .filter((l) => !isBlockedMarket(l.option || l.market || ''))
        .map((l) => ({
          ...l,
          match: formatMatchLabel(l),
          option: sanitizePickMarket(l.option || l.market || 'Total +1,5 BUTS'),
          odds: normalizeOdds(l.odds, 1.38)
        }));
      return { title: combo.title, legs };
    });
  }

  const combos = [];
  const usedMatches = new Set();
  for (let i = 0; i < 3; i++) {
    const legs = [];
    for (const item of eligible) {
      if (legs.length >= 3) break;
      if (usedMatches.has(item.match) && eligible.length >= 9) continue;
      if (legs.some((l) => l.match === item.match)) continue;
      usedMatches.add(item.match);
      legs.push(item);
    }
    if (legs.length < 3) {
      for (const item of eligible) {
        if (legs.length >= 3) break;
        if (!legs.some((l) => l.match === item.match)) legs.push(item);
      }
    }
    combos.push({ title: `Combiné VIP #${i + 1}`, legs });
  }
  return combos;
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
  if (!currentUser) {
    badge.textContent = 'Invité';
  } else if (currentUser.isAdmin) {
    badge.textContent = 'ADMIN • VIP';
  } else if (currentUser.vip) {
    badge.textContent = 'VIP ACTIF';
  } else {
    badge.textContent = 'Membre';
  }
}

function renderPlansAndPayments() {
  const plansBox = document.getElementById('plansBox');
  if (!plansBox) return;

  plansBox.innerHTML = PLANS.map((p) => `
    <div class="card">
      <div class="card-header">
        <strong>${p.name}</strong>
        <span class="badge">VIP</span>
      </div>
      <div class="teams">${p.price}</div>
      <div class="analysis-box">${p.desc}</div>
    </div>
  `).join('');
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
    if (status === 'WON') {
      badgeHtml = `<span class="status-badge badge-won">Gagné${scoreText ? ` (${scoreText})` : ''}</span>`;
    } else if (status === 'LOST') {
      badgeHtml = `<span class="status-badge badge-lost">Perdu${scoreText ? ` (${scoreText})` : ''}</span>`;
    } else {
      badgeHtml = `<span class="status-badge badge-neutral">${scoreText || time}</span>`;
    }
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

function renderCombosSection(combosBox) {
  if (!combosBox) return;
  if (!isVipUser()) {
    combosBox.innerHTML = `
      <div class="card locked-card">
        <h3>Accès VIP requis</h3>
        <p>Connectez-vous avec un compte VIP ou Admin pour consulter les combinés du jour.</p>
      </div>
    `;
    return;
  }

  const normalizedCombos = (vipCombos || []).map((combo, idx) => {
    const cleanLegs = (combo.legs || [])
      .filter((leg) => !isBlockedMarket(leg.option || leg.market || leg.pickMarket || ''))
      .map((leg) => ({
        ...leg,
        match: formatMatchLabel(leg),
        option: sanitizePickMarket(leg.option || leg.market || leg.pickMarket || 'Total +1,5 BUTS'),
        odds: normalizeOdds(leg.odds, 1.38)
      }));

    const totalOdds = cleanLegs.reduce((acc, leg) => acc * leg.odds, 1);
    return {
      title: combo.title || `Combiné VIP #${idx + 1}`,
      legs: cleanLegs,
      totalOdds: cleanLegs.length ? totalOdds.toFixed(2) : '—'
    };
  });

  combosBox.innerHTML = `
    <h3>${normalizedCombos.length} Combinés VIP du Jour</h3>
    ${normalizedCombos.map((combo) => `
      <div class="card combo-card">
        <div class="card-header">
          <span class="badge">${combo.title}</span>
          <span>Côte totale : ${combo.totalOdds}</span>
        </div>
        ${combo.legs.map((leg) => `
          <div class="combo-leg">
            <div class="combo-leg-info">
              <strong>${leg.match}</strong>
              <div class="muted">${leg.option}</div>
            </div>
            <span class="badge">${leg.odds.toFixed(2)}</span>
          </div>
        `).join('')}
      </div>
    `).join('')}
  `;
}

function renderVipPicksSection(vipBox) {
  if (!vipBox) return;
  if (!isVipUser()) {
    vipBox.innerHTML = `
      <div class="card locked-card">
        <h3>Sélections VIP réservées</h3>
        <p>Activez un abonnement VIP pour accéder aux sélections détaillées.</p>
      </div>
    `;
    return;
  }

  const picks = (vipSinglePicks || []).filter((p) => !isBlockedMarket(p.pickMarket || p.option || ''));
  vipBox.innerHTML = `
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
}

function renderHomeSection(homeBox) {
  if (!homeBox) return;
  if (!currentUser) {
    homeBox.innerHTML = `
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
  homeBox.innerHTML = `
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
}

function renderHistorySection(historyBox) {
  if (!historyBox) return;
  const rows = historyMatchesCache.length ? historyMatchesCache : HISTORY_DEMO;
  const summary = historySummaryCache;
  const summaryHtml = summary
    ? `<div class="card"><div class="card-header"><strong>Bilan J-1</strong><span>${summary.won ?? 0} Gagné(s) • ${summary.lost ?? 0} Perdu(s)</span></div></div>`
    : '';

  historyBox.innerHTML = `
    <h3>Historique des résultats (J-1)</h3>
    ${summaryHtml}
    ${rows.map((m) => renderMatchRow(m, true)).join('')}
  `;
}

function renderApp() {
  formatTodayLabel();
  renderAuthActions();
  renderUserBadge();
  renderPlansAndPayments();

  const homeSection = document.getElementById('homeSection') || document.getElementById('freePickBox');
  const combosSection = document.getElementById('combosSection') || document.getElementById('combosBox');
  const vipSection = document.getElementById('vipSection') || document.getElementById('vipPicksBox');
  const plansSection = document.getElementById('plansSection') || document.getElementById('plansBox')?.parentElement;
  const historySection = document.getElementById('historySection') || document.getElementById('historyBox');

  const sections = [
    { key: 'home', el: homeSection },
    { key: 'combos', el: combosSection },
    { key: 'vip', el: vipSection },
    { key: 'plans', el: plansSection },
    { key: 'history', el: historySection }
  ];

  sections.forEach(({ key, el }) => {
    if (!el) return;
    el.style.display = key === activeTab ? '' : 'none';
  });

  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === activeTab);
  });

  renderHomeSection(homeSection);
  renderCombosSection(combosSection);
  renderVipPicksSection(vipSection);
  renderHistorySection(historySection);
}

async function fetchFixturesScope(scope = 'today') {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Abidjan';
  try {
    const res = await fetch(`/api/fixtures?scope=${encodeURIComponent(scope)}&tz=${encodeURIComponent(tz)}`);
    const data = await res.json();
    if (data && data.ok) return data;
  } catch (_) {}

  return {
    ok: false,
    scope,
    matches: scope === 'yesterday' ? HISTORY_DEMO : [],
    summary: null
  };
}

async function loadTodayMatches() {
  const data = await fetchFixturesScope('today');
  if (data.date) formatTodayLabel(data.date);

  const rawMatches = Array.isArray(data.matches) ? data.matches : [];
  const filteredMatches = rawMatches.filter((m) => !isBlockedMarket(m.pickMarket || m.option || ''));
  todayMatchesCache = filteredMatches;

  if (filteredMatches.length > 0) {
    const first = filteredMatches[0];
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

    vipCombos = buildCombosFromMatches(filteredMatches);
    vipSinglePicks = filteredMatches.slice(0, 20).map((m) => ({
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

window.switchPronoScope = async function (scope = 'today') {
  activeTab = scope === 'yesterday' ? 'history' : scope;
  renderApp();

  const container = document.getElementById('fixturesContainer');
  if (!container) return;

  const isHistory = scope === 'yesterday';
  const data = await fetchFixturesScope(scope);
  const list = isHistory
    ? (Array.isArray(data.matches) && data.matches.length ? data.matches : HISTORY_DEMO)
    : (Array.isArray(data.matches) ? data.matches.filter((m) => !isBlockedMarket(m.pickMarket || '')) : []);

  if (isHistory) {
    historyMatchesCache = list;
    historySummaryCache = data.summary || null;
    renderHistorySection(document.getElementById('historySection') || document.getElementById('historyBox'));
  }

  container.innerHTML = list.slice(0, 50).map((m) => renderMatchRow(m, isHistory)).join('');
};

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab || 'home';
      activeTab = tab;
      renderApp();
      if (tab === 'history') {
        window.switchPronoScope('yesterday');
      }
    });
  });

  renderApp();
  loadTodayMatches();
});
