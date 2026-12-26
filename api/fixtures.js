// api/fixtures.js
const {
  getCompetitionPriority,
  formatKickoffTime,
  isMarketAllowedInVipCombo,
  selectVipMatches,
  evaluatePickResult
} = require("./_lib/football-rules");

function getDateStr(offsetDays = 0, timeZone = "Africa/Abidjan") {
  const base = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(base);
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    return `${y}-${m}-${d}`;
  } catch {
    return base.toISOString().slice(0, 10);
  }
}

function buildDefaultPick(fixture) {
  const homeGoals = fixture.goals?.home ?? 0;
  const awayGoals = fixture.goals?.away ?? 0;
  const total = homeGoals + awayGoals;
  if (homeGoals > awayGoals) return { label: "Victoire domicile", odds: 1.75 };
  if (awayGoals > homeGoals) return { label: "Victoire extérieur", odds: 2.05 };
  if (total >= 2) return { label: "Over 1.5 buts", odds: 1.38 };
  return { label: "1X (VN)", odds: 1.35 };
}

function normalizeApiFixture(item, timeZone, isHistory) {
  const leagueName = item.league?.name || item.competition || "Compétition";
  const country = item.league?.country || "";
  const kickoffIso = item.fixture?.date || item.kickoffIso || "";
  const kickoffTime = formatKickoffTime(kickoffIso, timeZone);
  const homeTeam = item.teams?.home?.name || item.homeTeam || "Équipe domicile";
  const awayTeam = item.teams?.away?.name || item.awayTeam || "Équipe extérieure";
  const homeGoals = item.goals?.home ?? item.score?.home ?? null;
  const awayGoals = item.goals?.away ?? item.score?.away ?? null;

  const pick = item.pick || buildDefaultPick(item);
  const pickMarket = isMarketAllowedInVipCombo(pick.label) ? pick.label : "Over 1.5 buts";

  const statusShort = item.fixture?.status?.short || item.status || "NS";
  const isFinished = ["FT", "AET", "PEN"].includes(statusShort);

  const resultStatus =
    isHistory && isFinished && homeGoals !== null && awayGoals !== null
      ? evaluatePickResult(pickMarket, homeGoals, awayGoals)
      : null;

  return {
    id: item.fixture?.id || item.id || `${homeTeam}-${awayTeam}-${kickoffTime}`,
    leagueName,
    competition: leagueName,
    country,
    priority: getCompetitionPriority(leagueName, country),
    kickoffIso,
    kickoffTime,
    status: statusShort,
    homeTeam,
    awayTeam,
    score:
      homeGoals !== null && awayGoals !== null
        ? { home: homeGoals, away: awayGoals }
        : null,
    pickMarket,
    odds: Number(pick.odds || 1.65),
    confidence: Number(item.confidence || 72),
    resultStatus
  };
}

function buildVipCombos(vipMatches) {
  const eligible = vipMatches.filter((m) => isMarketAllowedInVipCombo(m.pickMarket));
  const combos = [];
  for (let i = 0; i + 2 < eligible.length && combos.length < 5; i += 3) {
    const legs = eligible.slice(i, i + 3);
    const totalOdds = Number(
      legs.reduce((acc, leg) => acc * (leg.odds || 1.5), 1).toFixed(2)
    );
    combos.push({
      id: `vip-combo-${combos.length + 1}`,
      totalOdds,
      legs: legs.map((l) => ({
        fixtureId: l.id,
        leagueName: l.leagueName,
        kickoffTime: l.kickoffTime,
        match: `${l.homeTeam} vs ${l.awayTeam}`,
        market: l.pickMarket,
        odds: l.odds
      }))
    });
  }
  return combos;
}

module.exports = async (req, res) => {
  const apiKey = process.env.API_SPORTS_KEY;
  const tz = req.query?.tz || "Africa/Abidjan";
  const scope = req.query?.scope === "yesterday" ? "yesterday" : "today";
  const isHistory = scope === "yesterday";
  const targetDate = req.query?.date || getDateStr(isHistory ? -1 : 0, tz);

  if (!apiKey) {
    return res.status(500).json({
      ok: false,
      error: "API_SPORTS_KEY manquante sur Vercel",
      apiErrors: "MISSING_API_KEY",
      matches: [],
      vipMatches: [],
      vipCombos: []
    });
  }

  try {
    const url = `https://v3.football.api-sports.io/fixtures?date=${encodeURIComponent(
      targetDate
    )}&timezone=${encodeURIComponent(tz)}`;

    const response = await fetch(url, {
      headers: {
        "x-apisports-key": apiKey
      }
    });

    const data = await response.json();
    const apiErrors =
      data?.errors && Object.keys(data.errors).length > 0 ? data.errors : null;

    const rawList = Array.isArray(data?.response) ? data.response : [];
    const normalized = rawList.map((item) =>
      normalizeApiFixture(item, tz, isHistory)
    );

    const vipMatches = isHistory ? [] : selectVipMatches(normalized, 15, 100);
    const vipCombos = isHistory ? [] : buildVipCombos(vipMatches);

    const summary = isHistory
      ? {
          total: normalized.length,
          won: normalized.filter((m) => m.resultStatus === "WON").length,
          lost: normalized.filter((m) => m.resultStatus === "LOST").length,
          voidCount: normalized.filter((m) => m.resultStatus === "VOID").length
        }
      : null;

    return res.status(200).json({
      ok: true,
      scope,
      date: targetDate,
      timezone: tz,
      apiErrors,
      count: normalized.length,
      vipCount: vipMatches.length,
      summary,
      matches: normalized,
      vipMatches,
      vipCombos
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      scope,
      date: targetDate,
      apiErrors: err?.message || "Erreur réseau API-Sports",
      matches: [],
      vipMatches: [],
      vipCombos: []
    });
  }
};
