// api/_lib/football-rules.js

const TOP_10_D1_EUROPE = [
  "premier league",
  "la liga",
  "primera division",
  "serie a",
  "bundesliga",
  "ligue 1",
  "liga portugal",
  "primeira liga",
  "eredivisie",
  "pro league",
  "jupiler pro league",
  "super lig",
  "premiership"
];

const TOP_5_D2_EUROPE = [
  "championship",
  "efl championship",
  "segunda division",
  "laliga 2",
  "serie b",
  "2. bundesliga",
  "ligue 2"
];

const INTERNATIONAL_KEYWORDS = [
  "champions league",
  "europa league",
  "conference league",
  "copa libertadores",
  "copa sudamericana",
  "world cup",
  "euro",
  "africa cup",
  "can",
  "nations league",
  "friendly",
  "international",
  "super cup",
  "club world cup"
];

const FORBIDDEN_MARKETS = [
  "under 2.5",
  "under_2_5",
  "-2.5",
  "-2,5",
  "moins de 2.5",
  "moins de 2,5"
];

function normalizeText(value = "") {
  return String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function getCompetitionPriority(leagueName = "", country = "") {
  const league = normalizeText(leagueName);
  const zone = normalizeText(country);

  if (INTERNATIONAL_KEYWORDS.some((k) => league.includes(k) || zone.includes("world"))) {
    return 1;
  }
  if (TOP_10_D1_EUROPE.some((k) => league.includes(k))) {
    return 2;
  }
  if (TOP_5_D2_EUROPE.some((k) => league.includes(k))) {
    return 3;
  }
  return 9;
}

function formatKickoffTime(isoOrDate, timeZone = "Africa/Abidjan") {
  const date = new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return "--:--";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone
    }).format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

function isMarketAllowedInVipCombo(marketLabel = "") {
  const norm = normalizeText(marketLabel);
  return !FORBIDDEN_MARKETS.some((forbidden) => norm.includes(forbidden));
}

function selectVipMatches(matches = [], minCount = 15, maxCount = 100) {
  const sorted = [...matches].sort((a, b) => {
    const pA = getCompetitionPriority(a.leagueName || a.competition, a.country);
    const pB = getCompetitionPriority(b.leagueName || b.competition, b.country);
    if (pA !== pB) return pA - pB;
    return (b.confidence || 0) - (a.confidence || 0);
  });

  const preferred = sorted.filter(
    (m) => getCompetitionPriority(m.leagueName || m.competition, m.country) <= 3
  );
  const pool = preferred.length >= minCount ? preferred : sorted;

  const targetCount = Math.min(maxCount, Math.max(minCount, pool.length));
  if (sorted.length <= targetCount) {
    return sorted;
  }

  const picked = pool.slice(0, targetCount);
  if (picked.length < minCount) {
    const existingIds = new Set(picked.map((m) => m.id));
    for (const m of sorted) {
      if (!existingIds.has(m.id)) {
        picked.push(m);
        existingIds.add(m.id);
        if (picked.length >= minCount) break;
      }
    }
  }
  return picked.slice(0, maxCount);
}

function evaluatePickResult(pickMarket = "", homeGoals = 0, awayGoals = 0) {
  const m = normalizeText(pickMarket);
  const total = Number(homeGoals) + Number(awayGoals);

  if (m.includes("1x") || m === "vn" || m.includes("domicile ou nul")) {
    return homeGoals >= awayGoals ? "WON" : "LOST";
  }
  if (m.includes("x2") || m === "nv" || m.includes("nul ou exterieur")) {
    return awayGoals >= homeGoals ? "WON" : "LOST";
  }
  if (m.includes("over 1.5") || m.includes("+1.5") || m.includes("+1,5")) {
    return total >= 2 ? "WON" : "LOST";
  }
  if (m.includes("under 1.5") || m.includes("-1.5") || m.includes("-1,5")) {
    return total <= 1 ? "WON" : "LOST";
  }
  if (m.includes("over 2.5") || m.includes("+2.5") || m.includes("+2,5")) {
    return total >= 3 ? "WON" : "LOST";
  }
  if (m.includes("btts") || m.includes("les 2 equipes marquent")) {
    return homeGoals > 0 && awayGoals > 0 ? "WON" : "LOST";
  }
  if (m.includes("victoire domicile") || m === "1") {
    return homeGoals > awayGoals ? "WON" : "LOST";
  }
  if (m.includes("victoire exterieur") || m === "2") {
    return awayGoals > homeGoals ? "WON" : "LOST";
  }
  return "VOID";
}

module.exports = {
  getCompetitionPriority,
  formatKickoffTime,
  isMarketAllowedInVipCombo,
  selectVipMatches,
  evaluatePickResult
};
