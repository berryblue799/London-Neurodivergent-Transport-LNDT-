// Journey planner for London Neurodivergent Transport.
// Runs on Netlify, keeps the TfL key private, asks TfL's Journey Planner for a real route,
// and returns it in the simple format the web page uses.
// Set the key in Netlify: Site configuration > Environment variables > TFL_APP_KEY

const MODES = {
  walking: 'walk', tube: 'tube', bus: 'bus', overground: 'overground', 'elizabeth-line': 'elizabeth',
  dlr: 'dlr', 'national-rail': 'rail', tram: 'tram', 'river-bus': 'rail', 'cable-car': 'rail', coach: 'bus'
};

const tidy = (name) => String(name || '')
  .replace(/ Underground Station$/i, '')
  .replace(/ \(London\) Rail Station$/i, '')
  .replace(/ Rail Station$/i, '')
  .replace(/ DLR Station$/i, '')
  .replace(/ Bus Station$/i, ' bus station')
  .replace(/ Station$/i, '')
  .trim();

const lineName = (mode, name) => {
  const n = String(name || '').trim();
  if (!n) return '';
  if (mode === 'bus') return n.replace(/^bus\s*/i, '');
  if ((mode === 'tube' || mode === 'overground') && !/line$/i.test(n)) return n + ' line';
  return n;
};

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
});

function simplify(journey, toName) {
  const steps = (journey.legs || []).map((leg) => {
    const mode = MODES[(leg.mode && leg.mode.name) || ''] || 'rail';
    const opt = (leg.routeOptions || [])[0] || {};
    const isWalk = mode === 'walk';
    return {
      mode,
      line: isWalk ? '' : lineName(mode, opt.name),
      from: isWalk ? '' : tidy(leg.departurePoint && leg.departurePoint.commonName),
      towards: isWalk ? '' : tidy((opt.directions || [])[0]),
      stops: isWalk ? [] : ((leg.path && leg.path.stopPoints) || []).map((p) => tidy(p.name)).filter(Boolean),
      text: (leg.instruction && leg.instruction.summary) || '',
      mins: Math.round(leg.duration || 0)
    };
  }).filter((s) => !(s.mode === 'walk' && s.mins === 0));
  const rides = steps.filter((s) => s.mode !== 'walk').length;
  const last = (journey.legs || []).slice(-1)[0];
  return {
    ok: true,
    to: toName || tidy(last && last.arrivalPoint && last.arrivalPoint.commonName),
    totalMins: Math.round(journey.duration || 0),
    changes: Math.max(0, rides - 1),
    steps,
    calmTip: rides > 1
      ? 'Changes can be busy and loud, so give yourself a few extra minutes at each one.'
      : 'Stand towards either end of the platform or the back of the bus, where it is usually less crowded.'
  };
}

export default async (req) => {
  const url = new URL(req.url);
  const from = (url.searchParams.get('from') || '').trim().slice(0, 120);
  const to = (url.searchParams.get('to') || '').trim().slice(0, 120);
  if (!from || !to) return json({ ok: false, message: 'Type where you are going.' }, 400);

  const key = process.env.TFL_APP_KEY || '';
  const ask = (f, t) => 'https://api.tfl.gov.uk/Journey/JourneyResults/' + encodeURIComponent(f) + '/to/' + encodeURIComponent(t) +
    '?nationalSearch=false&journeyPreference=leasttime' + (key ? '&app_key=' + encodeURIComponent(key) : '');

  let f = from, t = to, toName = '';
  try {
    // TfL answers vague place names with a list of possible matches; pick the best one and ask again.
    for (let round = 0; round < 3; round++) {
      const res = await fetch(ask(f, t), { headers: { accept: 'application/json' } });
      const data = await res.json().catch(() => null);
      if (!data) return json({ ok: false, message: 'The journey planner did not answer. Try again in a moment.' }, 502);
      if (Array.isArray(data.journeys) && data.journeys.length) {
        const best = data.journeys.slice().sort((a, b) => (a.duration || 999) - (b.duration || 999))[0];
        return json(simplify(best, toName));
      }
      let changed = false;
      for (const side of ['from', 'to']) {
        const d = data[side + 'LocationDisambiguation'];
        if (!d) continue;
        if (d.matchStatus === 'empty') {
          return json({ ok: false, message: side === 'to' ? 'Couldn’t find that place. Try a postcode or a fuller address.' : 'Couldn’t find the starting station.' });
        }
        if (d.matchStatus === 'list' && Array.isArray(d.disambiguationOptions) && d.disambiguationOptions.length) {
          const pick = d.disambiguationOptions.slice().sort((a, b) => (b.matchQuality || 0) - (a.matchQuality || 0))[0];
          if (side === 'from') f = pick.parameterValue;
          else { t = pick.parameterValue; toName = tidy(pick.place && pick.place.commonName); }
          changed = true;
        }
      }
      if (!changed) break;
    }
    return json({ ok: false, message: 'No public transport route found for that place.' });
  } catch (e) {
    return json({ ok: false, message: 'The journey planner is not reachable right now. Try again in a moment.' }, 502);
  }
};

export const config = { path: '/api/route' };
