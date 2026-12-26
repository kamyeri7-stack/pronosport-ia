const ADMIN_EMAIL = 'olloblaise@gmail.com';
const ADMIN_PASS = 'Blaise05';

const FREE_PICK = {
  league: 'Premier League',
  time: '19:30',
  match: 'Arsenal vs Brighton',
  option: "Victoire ou nul de l'équipe à domicile VN",
  odds: 1.38,
  analysis: 'Analyse IA : dynamique à domicile favorable.'
};

const VIP_COMBOS = [
  {
    title: 'Combiné VIP #1',
    legs: [
      { match: 'Liverpool vs Nottingham Forest', option: "Victoire de l'équipe à domicile", odds: 1.35 },
      { match: 'Inter Milan vs Cagliari', option: 'Total +1,5 BUTS', odds: 1.32 },
      { match: 'RB Leipzig vs Mayence', option: 'LES DEUX ÉQUIPES MARQUENT', odds: 1.68 }
    ]
  },
  {
    title: 'Combiné VIP #2',
    legs: [
      { match: 'Real Madrid vs Alavés', option: "BUT DE L'ÉQUIPE À LA MI-TEMPS", odds: 1.42 },
      { match: 'Atlético Madrid vs Getafe', option: 'Total +1,5 BUTS', odds: 1.32 },
      { match: 'PSG vs Lyon', option: 'Total +1,5 BUTS', odds: 1.31 }
    ]
  },
  {
    title: 'Combiné VIP #3',
    legs: [
      { match: 'Bayern Munich vs Wolfsburg', option: "Victoire de l'équipe à domicile", odds: 1.29 },
      { match: 'Borussia Dortmund vs Hoffenheim', option: 'LES DEUX ÉQUIPES MARQUENT', odds: 1.54 },
      { match: 'Naples vs Udinese', option: "Victoire ou nul de l'équipe à domicile VN", odds: 1.30 }
    ]
  }
];

const VIP_SINGLE_PICKS = [
  { league: 'Serie A', time: '20:45', match: 'Juventus vs Monza', option: "Victoire de l'équipe à domicile", odds: 1.44, analysis: 'Contrôle territorial élevé.' },
  { league: 'La Liga', time: '21:00', match: 'FC Barcelone vs Valence', option: 'Total +1,5 BUTS', odds: 1.30, analysis: 'Moyenne offensive élevée.' }
];

const PLANS = [
  { name: 'VIP Jour', price: '1 500 FCFA / 3 USDT', desc: 'Accès 24h aux combinés et sélections VIP.' },
  { name: 'VIP Semaine', price: '5 000 FCFA / 9 USDT', desc: 'Accès 7 jours complet.' },
  { name: 'VIP Mois', price: '15 000 FCFA / 25 USDT', desc: 'Accès 30 jours complet.' },
  { name: 'VIP Saison', price: '40 000 FCFA / 65 USDT', desc: 'Accès longue durée.' }
];

let currentUser = JSON.parse(localStorage.getItem('pronosport_user') || 'null');
let authMode = 'login';
function formatMatchLabel(item) {
  if (!item) return 'Match du jour';
  if (item.homeTeam && item.awayTeam) return `${item.homeTeam} vs ${item.awayTeam}`;
  return item.match || item.fixture || 'Match du jour';
}

function isBlockedMarket(market = '') {
  const m = String(market).toLowerCase();
  return m.includes('-2,5') || m.includes('-2.5') || m.includes('under 2.5') || m.includes('moins de 2,5');
}

function sanitizePickMarket(market = '') {
  return isBlockedMarket(market) ? 'Plus de 1,5 buts' : market;
}
function formatTodayLabel() {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Abidjan'
  }).format(now);
  document.getElementById('todayLabel').textContent = `Matchs du jour : ${formatted}`;
}

function isVipUser() {
  return Boolean(currentUser && (currentUser.isAdmin || currentUser.vip));
}

function renderPlansAndPayments() {
  const plansBox = document.getElementById('plansBox');
  plansBox.innerHTML = PLANS.map(p => `
    <div class="card">
      <div class="card-header"><strong>${p.name}</strong><span class="badge">VIP</span></div>
      <div class="teams">${p.price}</div>
      <div class="analysis-box">${p.desc}</div>
    </div>
  `).join('');
}

function renderApp() {
  formatTodayLabel();
  const authActions = document.getElementById('authActions');
  const sessionBadge = document.getElementById('sessionBadge');

  if (currentUser) {
    authActions.innerHTML = `<button class="btn btn-outline" id="logoutBtn">Déconnexion</button>`;
    sessionBadge.textContent = currentUser.isAdmin ? 'ADMIN • VIP' : (currentUser.vip ? 'MEMBRE • VIP' : 'CONNECTÉ');
    document.getElementById('logoutBtn').onclick = () => {
      currentUser = null;
      localStorage.removeItem('pronosport_user');
      renderApp();
    };
  } else {
    authActions.innerHTML = `
      <button class="btn btn-outline" id="openLoginBtn">Connexion</button>
      <button class="btn btn-orange" id="openRegisterBtn">Inscription</button>
    `;
    sessionBadge.textContent = 'Invité';
    bindAuthButtons();
  }

  const freeBox = document.getElementById('freePickBox');
  if (!currentUser) {
    freeBox.innerHTML = `
      <div class="lock-box">
        <h3 style="margin-bottom:8px;">Inscription requise</h3>
        <p style="color:var(--muted);margin-bottom:14px;">Créez un compte gratuitement ou connectez-vous pour accéder au pronostic gratuit du jour.</p>
        <button class="btn btn-orange" id="lockRegBtn">S'inscrire gratuitement</button>
        <button class="btn btn-primary" id="lockLogBtn">Se connecter</button>
      </div>
    `;
    document.getElementById('lockRegBtn').onclick = () => openModal('register');
    document.getElementById('lockLogBtn').onclick = () => openModal('login');
  } else {
    freeBox.innerHTML = `
      <div class="card">
        <div class="card-header"><span>${FREE_PICK.league} • ${FREE_PICK.time}</span><span class="badge">GRATUIT</span></div>
        <div class="teams">${FREE_PICK.match}</div>
        <div class="pick-row"><span>${FREE_PICK.option}</span><span class="odds">${Number(FREE_PICK.odds).toFixed(2)}</span></div>
        <div class="analysis-box"><strong>Analyse IA :</strong> ${FREE_PICK.analysis}</div>
      </div>
    `;
  }

  const combosBox = document.getElementById('combosBox');
  const vipListBox = document.getElementById('vipListBox');
  if (!isVipUser()) {
    const lockHtml = `
      <div class="lock-box">
        <h3 style="margin-bottom:8px;">Accès VIP requis</h3>
        <p style="color:var(--muted);">Connectez-vous avec un compte VIP ou activez une offre dans l'onglet Abonnement &amp; Paiement.</p>
      </div>
    `;
    combosBox.innerHTML = lockHtml;
    vipListBox.innerHTML = lockHtml;
  } else {
    combosBox.innerHTML = '<div class="grid">' + VIP_COMBOS.map(c => {
      const totalOdds = c.legs.reduce((acc, l) => acc * l.odds, 1).toFixed(2);
      return `
        <div class="card">
          <div class="card-header"><span class="badge">${c.title}</span><strong>Côte totale : ${totalOdds}</strong></div>
          ${c.legs.map(l => `
            <div class="pick-row" style="margin-top:8px;">
              <div><div style="font-weight:700;font-size:0.86rem;">${l.match}</div><div style="font-size:0.78rem;color:var(--muted);">${l.option}</div></div>
              <span class="odds">${Number(l.odds).toFixed(2)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }).join('') + '</div>';

    vipListBox.innerHTML = '<div class="grid">' + VIP_SINGLE_PICKS.map(p => `
      <div class="card">
        <div class="card-header"><span>${p.league} • ${p.time}</span><span class="badge">VIP</span></div>
        <div class="teams">${p.match}</div>
        <div class="pick-row"><span>${p.option}</span><span class="odds">${Number(p.odds).toFixed(2)}</span></div>
        <div class="analysis-box"><strong>Analyse IA :</strong> ${p.analysis}</div>
      </div>
    `).join('') + '</div>';
  }
}

async function syncSubscriptionStatus() {
  if (!currentUser || currentUser.isAdmin) return;
  try {
    const resp = await fetch(`/api/subscription-status?userId=${encodeURIComponent(currentUser.email)}`);
    if (!resp.ok) return;
    const data = await resp.json();
    currentUser.vip = Boolean(data.vip);
    currentUser.subStatus = data.status;
    currentUser.expiresAt = data.subscription?.expiresAt || null;
    localStorage.setItem('pronosport_user', JSON.stringify(currentUser));
    renderApp();
  } catch (_) {}
}

function openModal(mode) {
  authMode = mode;
  document.getElementById('authTitle').textContent = mode === 'login' ? 'Connexion' : 'Inscription';
  document.getElementById('authMsg').textContent = '';
  document.getElementById('authModal').classList.add('open');
}

function bindAuthButtons() {
  const loginBtn = document.getElementById('openLoginBtn');
  const regBtn = document.getElementById('openRegisterBtn');
  if (loginBtn) loginBtn.onclick = () => openModal('login');
  if (regBtn) regBtn.onclick = () => openModal('register');
}

document.getElementById('closeAuthBtn').onclick = () => {
  document.getElementById('authModal').classList.remove('open');
};

document.getElementById('submitAuthBtn').onclick = async () => {
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  const msg = document.getElementById('authMsg');

  if (!email || !password) {
    msg.textContent = 'Veuillez renseigner email et mot de passe.';
    return;
  }

  if (email.toLowerCase() === ADMIN_EMAIL && password === ADMIN_PASS) {
    currentUser = { email, isAdmin: true, vip: true };
  } else if (authMode === 'login') {
    const saved = JSON.parse(localStorage.getItem('pronosport_account_' + email.toLowerCase()) || 'null');
    if (!saved || saved.password !== password) {
      msg.textContent = 'Identifiants incorrects.';
      return;
    }
    currentUser = { email, isAdmin: false, vip: Boolean(saved.vip) };
  } else {
    localStorage.setItem('pronosport_account_' + email.toLowerCase(), JSON.stringify({ email, password, vip: false }));
    currentUser = { email, isAdmin: false, vip: false };
  }

  localStorage.setItem('pronosport_user', JSON.stringify(currentUser));
  document.getElementById('authModal').classList.remove('open');
  renderApp();
  await syncSubscriptionStatus();
};

document.querySelectorAll('.tab').forEach(tab => {
  tab.onclick = () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
  };
});

document.getElementById('verifyTxBtn').onclick = async () => {
  const plan = document.getElementById('txPlan').value;
  const method = document.getElementById('txMethod').value;
  const txId = document.getElementById('txId').value.trim();
  const msg = document.getElementById('txMsg');

  if (!currentUser) {
    msg.textContent = "Connectez-vous d'abord pour activer votre VIP.";
    return;
  }

  try {
    const resp = await fetch('/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.email, plan, method, txId })
    });
    const data = await resp.json();

    if (resp.status === 202 || data.status === 'PENDING_REVIEW') {
      msg.textContent = data.message || 'Référence enregistrée, en attente de confirmation.';
      return;
    }

    if (!resp.ok || !data.verified) {
      msg.textContent = data.message || 'Vérification refusée.';
      return;
    }

    currentUser.vip = true;
    localStorage.setItem('pronosport_user', JSON.stringify(currentUser));
    msg.textContent = `VIP activé (${plan}) via ${method}.`;
    renderApp();
  } catch (_) {
    msg.textContent = 'Erreur réseau lors de la vérification.';
  }
};

renderPlansAndPayments();
renderApp();
syncSubscriptionStatus();

async function loadTodayMatches() {
  try {
    const isoDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Abidjan'
    }).format(new Date());
    const resp = await fetch(`/api/fixtures?date=${encodeURIComponent(isoDate)}`);
    if (!resp.ok) return;
    const data = await resp.json();
    const matches = Array.isArray(data.matches) ? data.matches : [];
    if (!matches.length) return;

    const first = matches[0];
    FREE_PICK.league = first.league || FREE_PICK.league;
    FREE_PICK.time = first.time || FREE_PICK.time;
    FREE_PICK.match = first.match || FREE_PICK.match;
    FREE_PICK.option = "Victoire ou nul de l'équipe à domicile VN";
    FREE_PICK.odds = 1.38;
    FREE_PICK.analysis = `Match synchronisé pour le ${data.date} (fuseau Abidjan).`;

    const marketCycle = [
      { option: "Victoire de l'équipe à domicile", odds: 1.45 },
      { option: 'Total +1,5 BUTS', odds: 1.34 },
      { option: 'LES DEUX ÉQUIPES MARQUENT', odds: 1.64 },
      { option: 'Total -2,5 BUTS', odds: 1.58 },
      { option: "Victoire ou nul de l'équipe à domicile VN", odds: 1.33 }
    ];

    VIP_SINGLE_PICKS.length = 0;
    matches.slice(0, 15).forEach((m, idx) => {
      const mk = marketCycle[idx % marketCycle.length];
      VIP_SINGLE_PICKS.push({
        league: m.league || 'Football',
        time: m.time || '18:00',
        match: m.match,
        option: mk.option,
        odds: mk.odds,
        analysis: `Synchronisé via API-Sports (${data.date}).`
      });
    });

    if (matches.length >= 9) {
      for (let c = 0; c < 3; c++) {
        const slice = matches.slice(c * 3, c * 3 + 3);
        VIP_COMBOS[c] = {
          title: `Combiné VIP #${c + 1}`,
          legs: slice.map((m, i) => {
            const mk = marketCycle[(c + i) % marketCycle.length];
            return { match: m.match, option: mk.option, odds: mk.odds };
          })
        };
      }
    }

    renderApp();
  } catch (_) {}
}

loadTodayMatches();

const HISTORY_DEMO = [
  { leagueName: 'Premier League', kickoffTime: '20:00', homeTeam: 'Arsenal', awayTeam: 'Chelsea', pickMarket: '1X (VN)', score: { home: 2, away: 1 }, resultStatus: 'WON' },
  { leagueName: 'La Liga', kickoffTime: '21:00', homeTeam: 'Séville', awayTeam: 'Betis', pickMarket: 'Over 1.5 buts', score: { home: 1, away: 0 }, resultStatus: 'LOST' }
];

async function fetchFixturesScope(scope = 'today') {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Abidjan';
  try {
    const res = await fetch(`/api/fixtures?scope=${encodeURIComponent(scope)}&tz=${encodeURIComponent(tz)}`);
    const data = await res.json();
    if (data && data.ok) return data;
  } catch (_) {}
  return { ok: false, matches: scope === 'yesterday' ? HISTORY_DEMO : [], vipMatches: [] };
}

function renderMatchRow(item, isHistory = false) {
  const league = item.leagueName || item.league || 'Compétition';
  const time = item.kickoffTime || item.time || '--:--';
  const teams = item.match || `${item.homeTeam || ''} vs ${item.awayTeam || ''}`;
  const market = item.pickMarket || item.option || '';
  const statusBadge = isHistory
    ? `<span class="status-badge ${item.resultStatus === 'WON' ? 'badge-won' : 'badge-lost'}">${item.resultStatus === 'WON' ? 'Gagné' : 'Perdu'} (${item.score?.home ?? 0}-${item.score?.away ?? 0})</span>`
    : `<span class="status-badge badge-neutral">${time}</span>`;

  return `
    <div class="match-card">
      <div class="match-meta"><span>${league}</span><span>${time}</span></div>
      <div class="match-teams"><strong>${teams}</strong></div>
      <div class="match-footer"><span>${market}</span>${statusBadge}</div>
    </div>
  `;
}

window.switchPronoScope = async function (scope = 'today') {
  const container = document.getElementById('fixturesContainer') || document.getElementById('vipBox');
  if (!container) return;
  const data = await fetchFixturesScope(scope);
  const isHistory = scope === 'yesterday';
  const list = isHistory
    ? (data.matches && data.matches.length ? data.matches : HISTORY_DEMO)
    : (data.vipMatches && data.vipMatches.length ? data.vipMatches.slice(0, 100) : (data.matches || []));
  container.innerHTML = list.map((m) => renderMatchRow(m, isHistory)).join('');
};
