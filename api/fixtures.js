module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');

  const apiKey = process.env.API_SPORTS_KEY;
  const dateParam = req.query.date || new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Abidjan'
  }).format(new Date());

  if (!apiKey) {
    return res.status(200).json({
      date: dateParam,
      source: 'fallback',
      results: 0,
      apiErrors: 'API_SPORTS_KEY missing',
      matches: []
    });
  }

  try {
    const url = `https://v3.football.api-sports.io/fixtures?date=${encodeURIComponent(dateParam)}&timezone=Africa/Abidjan`;
    const resp = await fetch(url, {
      headers: { 'x-apisports-key': apiKey }
    });
    const data = await resp.json();

    const matches = (data.response || []).map((item) => ({
      id: item.fixture?.id,
      league: item.league?.name || 'Football',
      time: (item.fixture?.date || '').slice(11, 16) || '00:00',
      home: item.teams?.home?.name || '',
      away: item.teams?.away?.name || '',
      match: `${item.teams?.home?.name || ''} vs ${item.teams?.away?.name || ''}`
    }));

    return res.status(200).json({
      date: dateParam,
      source: 'api-sports',
      results: data.results ?? matches.length,
      apiErrors: data.errors && Object.keys(data.errors).length ? data.errors : null,
      matches
    });
  } catch (err) {
    return res.status(502).json({
      date: dateParam,
      source: 'error',
      results: 0,
      apiErrors: err?.message || 'Fetch error',
      matches: []
    });
  }
};
