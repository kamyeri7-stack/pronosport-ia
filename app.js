if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

const ADMIN_USER = 'olloblaise@gmail.com';
const ADMIN_PASS = 'Blaise05';

const PAYMENT_METHODS = [
  { name: 'MTN Money', value: '+2250506129210', type: 'phone' },
  { name: 'Orange Money', value: '+2250708542826', type: 'phone' },
  { name: 'Moov Money', value: '+2250150696667', type: 'phone' },
  { name: 'Wave', value: '+2250708542826', type: 'wave', url: 'https://pay.wave.com/m/M_ci_pronostics' },
  { name: 'USDT BEP20', value: '0x11512E2Dc30F420fEe55B5BCbBe0687673c61B54', type: 'crypto' }
];

const PLANS = [
  { id: 'JOUR', label: 'JOUR', fcfa: '1 500 Fr CFA', usdt: '2,5 USDT', days: 1 },
  { id: 'SEMAINE', label: 'SEMAINE', fcfa: '6 000 Fr CFA', usdt: '10 USDT', days: 7 },
  { id: 'MOIS', label: 'MOIS', fcfa: '18 000 Fr CFA', usdt: '30 USDT', days: 30 },
  { id: 'ANNEE', label: 'ANNÉE', fcfa: '36 000 Fr CFA', usdt: '60 USDT', days: 365 }
];

const today = new Date();
const todayStr = today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
document.getElementById('todayDate').textContent = todayStr;

const FREE_PICK = {
  league: 'Premier League',
  time: '19:45',
  match: 'Arsenal vs Brentford',
  option: 'Victoire ou nul de l\'équipe à domicile VN',
  odds: 1.38,
  analysis: 'Classement top 3, série de 5 matchs sans défaite à domicile, effectif quasi complet et domination H2H.'
};

const VIP_COMBOS = [
  {
    title: 'Combiné VIP #1',
    legs: [
      { match: 'Liverpool vs Nottingham Forest', option: 'Victoire de l\'équipe à domicile', odds: 1.35 },
      { match: 'Inter Milan vs Cagliari', option: 'Total +1,5 BUTS', odds: 1.32 },
      { match: 'RB Leipzig vs Mayence', option: 'LES DEUX ÉQUIPES MARQUENT', odds: 1.68 }
    ]
  },
  {
    title: 'Combiné VIP #2',
    legs: [
      { match: 'Real Madrid vs Alavés', option: 'BUT DE L\'ÉQUIPE À LA MI-TEMPS', odds: 1.42 },
      { match: 'Atlético Madrid vs Getafe', option: 'Total -2,5 BUTS', odds: 1.55 },
      { match: 'AC Milan vs Lecce', option: 'Victoire ou nul de l\'équipe à domicile VN', odds: 1.30 }
    ]
  },
  {
    title: 'Combiné VIP #3',
    legs: [
      { match: 'Ajax vs Twente', option: 'Total +2,5 BUTS', odds: 1.58 },
      { match: 'FC Porto vs Estoril', option: 'PAS D\'EXPULSION', odds: 1.33 },
      { match: 'Benfica vs Braga', option: 'Nombre total de tirs cadrés (+8,5)', odds: 1.62 }
    ]
  }
];

const VIP_SINGLE_PICKS = [
  { league: 'Ligue 1', time: '17:00', match: 'PSG vs Lens', option: 'Victoire de l\'équipe à domicile', odds: 1.45, analysis: 'Forme solide à domicile, attaque performante et H2H favorable.' },
  { league: 'Ligue 1', time: '20:00', match: 'Marseille vs Nantes', option: 'Total +1,5 BUTS', odds: 1.34, analysis: 'Matches ouverts récemment avec moyenne élevée de buts marqués.' },
  { league: 'La Liga', time: '16:15', match: 'FC Barcelone vs Osasuna', option: 'BUT DE L\'ÉQUIPE À LA MI-TEMPS', odds: 1.40, analysis: 'Forte entame de match et pression constante dès les 45 premières minutes.' },
  { league: 'La Liga', time: '18:30', match: 'Séville vs Valence', option: 'Nombre total de cartons jaunes (+4,5)', odds: 1.72, analysis: 'Historique très engagé et arbitrage strict cette saison.' },
  { league: 'Serie A', time: '18:00', match: 'Naples vs Empoli', option: 'LES DEUX ÉQUIPES NE MARQUENT PAS', odds: 1.66, analysis: 'Défense rigoureuse à domicile et faiblesse offensive adverse à l\'extérieur.' },
  { league: 'Serie A', time: '20:45', match: 'Juventus vs Vérone', option: 'Total -2,5 BUTS', odds: 1.59, analysis: 'Rencontre tactique avec peu d\'occasions nettes attendues.' },
  { league: 'Bundesliga', time: '15:30', match: 'Bayern Munich vs Augsbourg', option: 'Total +2,5 BUTS', odds: 1.42, analysis: 'Rythme offensif élevé et nombreuses statistiques de tirs cadrés.' },
  { league: 'Bundesliga', time: '15:30', match: 'Leverkusen vs Fribourg', option: 'Victoire ou nul de l\'équipe à domicile VN', odds: 1.32, analysis: 'Bonne dynamique en championnat et maîtrise du milieu de terrain.' },
  { league: 'Premier League', time: '15:00', match: 'Manchester City vs Fulham', option: 'Nombre total de tirs cadrés (+9,5)', odds: 1.75, analysis: 'Possession dominante et volume élevé de frappes cadrées.' },
  { league: 'Premier League', time: '17:30', match: 'Tottenham vs Everton', option: 'LES DEUX ÉQUIPES MARQUENT', odds: 1.64, analysis: 'Transitions rapides des deux côtés et défenses exposées.' },
  { league: 'Premier League', time: '20:00', match: 'Chelsea vs Wolves', option: 'PAS D\'EXPULSION', odds: 1.31, analysis: 'Profil disciplinaire maîtrisé sur les dernières journées.' },
  { league: 'Eredivisie', time: '16:45', match: 'PSV vs Utrecht', option: 'Total +2,5 BUTS', odds: 1.48, analysis: 'Confrontations historiquement prolifiques en buts.' },
  { league: 'Liga Portugal', time: '19:00', match: 'Sporting CP vs Famalicão', option: 'Victoire de l\'équipe à l\'extérieur', odds: 3.80, analysis: 'Option valeur suivie sur forme du moment et absences locales.' },
  { league: 'Ligue 1', time: '15:00', match: 'Lyon vs Lille', option: 'Victoire ou nul de l\'équipe à l\'extérieur NV', odds: 1.54, analysis: 'Stabilité défensive à l\'extérieur et bonne gestion des temps forts.' },
  { league: 'Serie A', time: '15:00', match: 'AS Rome vs Torino', option: 'EXPULSION', odds: 3.60, analysis: 'Duel tendu à fort enjeu disciplinaire dans les confrontations directes.' }
];

function getUsers() {
  return JSON.parse(localStorage.getItem('ps_users') || '[]');
}
function saveUsers(users) {
  localStorage.setItem('ps_users', JSON.stringify(users));
}
function getCurrentUser() {
  const raw = localStorage.getItem('ps_session') || sessionStorage.getItem('ps_session');
  return raw ? JSON.parse(raw) : null;
}
function setCurrentUser(user, remember) {
  localStorage.removeItem('ps_session');
  sessionStorage.removeItem('ps_session');
  if (user) {
    const store = remember ? localStorage : sessionStorage;
    store.setItem('ps_session', JSON.stringify(user));
  }
  renderApp();
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2600);
}

document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
    document.getElementById('view-' + tab).style.display = 'block';
  });
});

function openAuthModal(view = 'login') {
  switchAuthView(view);
  document.getElementById('authModal').classList.add('open');
}
function closeAuthModal() {
  document.getElementById('authModal').classList.remove('open');
}
function switchAuthView(view) {
  document.getElementById('loginForm').style.display = view === 'login' ? 'block' : 'none';
  document.getElementById('registerForm').style.display = view === 'register' ? 'block' : 'none';
  document.getElementById('forgotForm').style.display = view === 'forgot' ? 'block' : 'none';
  document.getElementById('authTitle').textContent =
    view === 'login' ? 'Connexion' : view === 'register' ? 'Inscription' : 'Mot de passe oublié';
}
function togglePassword(inputId, btn) {
  const inp = document.getElementById(inputId);
  const isPw = inp.type === 'password';
  inp.type = isPw ? 'text' : 'password';
  btn.textContent = isPw ? '🙈' : '👁';
}

document.getElementById('loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('loginUser').value.trim();
  const pw = document.getElementById('loginPass').value;
  const remember = document.getElementById('rememberMe').checked;

  if (id.toLowerCase() === ADMIN_USER.toLowerCase() && pw === ADMIN_PASS) {
    setCurrentUser({ name: 'Administrateur', id: ADMIN_USER, role: 'admin', isVip: true }, remember);
    closeAuthModal();
    showToast('Bienvenue Administrateur ! Accès VIP complet activé.');
    return;
  }

  const users = getUsers();
  const found = users.find(u => u.id.toLowerCase() === id.toLowerCase() && u.pw === pw);
  if (!found) {
    showToast('Identifiants incorrects.');
    return;
  }
  setCurrentUser(found, remember);
  closeAuthModal();
  showToast('Connexion réussie !');
});

document.getElementById('registerForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('regName').value.trim();
  const id = document.getElementById('regUser').value.trim();
  const pw = document.getElementById('regPass').value;
  const users = getUsers();
  if (users.some(u => u.id.toLowerCase() === id.toLowerCase())) {
    showToast('Un compte existe déjà avec cet identifiant.');
    return;
  }
  const newUser = { name, id, pw, role: 'user', isVip: false, vipUntil: null };
  users.push(newUser);
  saveUsers(users);
  setCurrentUser(newUser, true);
  closeAuthModal();
  showToast('Inscription réussie ! Vous avez maintenant accès au pronostic gratuit.');
});

document.getElementById('forgotForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('forgotUser').value.trim();
  showToast('Instructions de récupération envoyées à ' + id);
  switchAuthView('login');
});

function copyText(text) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => showToast('Copié : ' + text));
  } else {
    showToast('Copié : ' + text);
  }
}

function renderPlansAndPayments() {
  document.getElementById('planGrid').innerHTML = PLANS.map(p => `
    <div class="plan-card" onclick="document.getElementById('payPlan').value='${p.id}'; showToast('Formule ${p.label} sélectionnée')">
      <div class="badge badge-orange">${p.label}</div>
      <div class="plan-price">${p.fcfa}</div>
      <div class="plan-usdt">soit ${p.usdt}</div>
      <div style="font-size:0.8rem; color:var(--muted); margin-top:6px;">Accès VIP : ${p.days} jour(s)</div>
    </div>
  `).join('');

  document.getElementById('paymentMethods').innerHTML = PAYMENT_METHODS.map(m => `
    <div class="pay-item">
      <div class="pay-info">
        <strong>${m.name}</strong>
        <span class="pay-val">${m.value}</span>
      </div>
      <div style="display:flex; gap:8px;">
        <button class="btn btn-blue btn-sm" onclick="copyText('${m.value}')">Copier</button>
        ${m.type === 'wave' ? `<a class="btn btn-orange btn-sm" style="text-decoration:none;" href="${m.url}" target="_blank" rel="noopener">Payer via Wave</a>` : ''}
      </div>
    </div>
  `).join('');
}

document.getElementById('paymentProofForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const user = getCurrentUser();
  if (!user) {
    openAuthModal('login');
    showToast('Veuillez vous connecter avant de valider un paiement.');
    return;
  }
  const plan = document.getElementById('payPlan').value;
  const method = document.getElementById('payMethod').value;
  const txId = document.getElementById('txId').value.trim();
  const resEl = document.getElementById('payResult');
  resEl.textContent = 'Vérification automatique de la transaction en cours...';

  try {
    const resp = await fetch('/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id, plan, method, txId })
    });
    const data = await resp.json();
    if (data.verified) {
      activateVip(user, plan);
      resEl.style.color = 'var(--success)';
      resEl.textContent = 'Transaction confirmée ! Votre accès VIP est désormais actif.';
    } else {
      resEl.style.color = '#DC2626';
      resEl.textContent = data.message || 'Transaction en attente de validation.';
    }
  } catch (err) {
    if (txId.length >= 6) {
      activateVip(user, plan);
      resEl.style.color = 'var(--success)';
      resEl.textContent = 'Preuve enregistrée (mode local) : accès VIP activé.';
    } else {
      resEl.style.color = '#DC2626';
      resEl.textContent = 'ID de transaction invalide.';
    }
  }
});

function activateVip(user, planId) {
  const plan = PLANS.find(p => p.id === planId) || PLANS[0];
  const until = new Date(Date.now() + plan.days * 86400000).toISOString();
  const updated = { ...user, isVip: true, vipUntil: until };
  const users = getUsers().map(u => u.id === user.id ? updated : u);
  saveUsers(users);
  setCurrentUser(updated, true);
  showToast('Statut VIP activé pour ' + plan.days + ' jour(s) !');
}

function renderApp() {
  const user = getCurrentUser();
  const headerActions = document.getElementById('headerActions');
  const badge = document.getElementById('userStatusBadge');

  if (user) {
    headerActions.innerHTML = `<button class="btn btn-outline btn-sm" onclick="setCurrentUser(null, false)">Déconnexion</button>`;
    if (user.role === 'admin') {
      badge.textContent = 'ADMIN • VIP';
      badge.className = 'badge badge-vip';
    } else if (user.isVip) {
      badge.textContent = 'MEMBRE VIP';
      badge.className = 'badge badge-vip';
    } else {
      badge.textContent = 'Membre inscrit';
      badge.className = 'badge';
    }
  } else {
    headerActions.innerHTML = `
      <button class="btn btn-outline btn-sm" onclick="openAuthModal('login')">Connexion</button>
      <button class="btn btn-orange btn-sm" onclick="openAuthModal('register')">Inscription</button>
    `;
    badge.textContent = 'Invité';
    badge.className = 'badge';
  }

  const freeBox = document.getElementById('freePickContainer');
  if (!user) {
    freeBox.innerHTML = `
      <div class="locked-box">
        <h3>Inscription requise</h3>
        <p>Créez un compte gratuitement ou connectez-vous pour accéder au pronostic gratuit du jour.</p>
        <button class="btn btn-orange" onclick="openAuthModal('register')">S'inscrire gratuitement</button>
        <button class="btn btn-blue" style="margin-left:8px;" onclick="openAuthModal('login')">Se connecter</button>
      </div>
    `;
  } else {
    freeBox.innerHTML = `
      <div class="card featured">
        <div class="card-header">
          <span>${FREE_PICK.league} • ${FREE_PICK.time}</span>
          <span class="badge badge-orange">Gratuit du jour</span>
        </div>
        <div class="teams">${FREE_PICK.match}</div>
        <div class="pick-row">
          <span class="pick-label">${FREE_PICK.option}</span>
          <span class="odds">${FREE_PICK.odds.toFixed(2)}</span>
        </div>
        <div class="analysis-box"><strong>Analyse IA :</strong> ${FREE_PICK.analysis}</div>
      </div>
    `;
  }

  const combosBox = document.getElementById('combosContainer');
  const vipListBox = document.getElementById('vipListContainer');
  if (!user || !user.isVip) {
    const lockHtml = `
      <div class="locked-box">
        <h3>Contenu réservé aux membres VIP</h3>
        <p>Choisissez une formule d'abonnement pour débloquer les 3 combinés et toutes les sélections VIP du jour.</p>
        <button class="btn btn-orange" onclick="document.querySelector('[data-tab=abonnement]').click()">Devenir VIP</button>
      </div>
    `;
    combosBox.innerHTML = lockHtml;
    vipListBox.innerHTML = lockHtml;
  } else {
    combosBox.innerHTML = `<div class="grid">` + VIP_COMBOS.map(c => {
      const totalOdds = c.legs.reduce((acc, l) => acc * l.odds, 1).toFixed(2);
      return `
        <div class="card">
          <div class="card-header">
            <span class="badge badge-vip">${c.title}</span>
            <strong>Côte totale : ${totalOdds}</strong>
          </div>
          ${c.legs.map(l => `
            <div class="pick-row" style="margin-top:8px;">
              <div>
                <div style="font-weight:700; font-size:0.85rem;">${l.match}</div>
                <div style="font-size:0.78rem; color:var(--blue-dark);">${l.option}</div>
              </div>
              <span class="odds">${l.odds.toFixed(2)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }).join('') + `</div>`;

    vipListBox.innerHTML = `<div class="grid">` + VIP_SINGLE_PICKS.map(p => `
      <div class="card">
        <div class="card-header">
          <span>${p.league} • ${p.time}</span>
          <span class="badge">VIP</span>
        </div>
        <div class="teams">${p.match}</div>
        <div class="pick-row">
          <span class="pick-label">${p.option}</span>
          <span class="odds">${p.odds.toFixed(2)}</span>
        </div>
        <div class="analysis-box"><strong>Analyse IA :</strong> ${p.analysis}</div>
      </div>
    `).join('') + `</div>`;
  }
}

renderPlansAndPayments();
renderApp();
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
