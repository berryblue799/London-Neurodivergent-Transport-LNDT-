// Nearby stops and live arrivals for London Neurodivergent Transport.
// Runs on Netlify, keeps the TfL key private, asks TfL for the stops around a location and their next arrivals,
// and returns them in the simple format the web page uses.
// Uses the same key as route.mjs: Site configuration > Environment variables > TFL_APP_KEY

const MODES = 'tube,bus,dlr,overground,elizabeth-line,tram';
const STOP_TYPES = 'NaptanMetroStation,NaptanRailStation,NaptanPublicBusCoachTram';

const tidy = (name) => String(name || '')
  .replace(/[()]/g, '')
  .replace(/^London /, '')
  .replace(/ Underground Station$/i, '')
  .replace(/ Rail Station$/i, '')
  .replace(/ DLR Station$/i, '')
  .replace(/ Tram Stop$/i, '')
  .replace(/ Station$/i, '')
  .trim();

const lineLabel = (mode, name) => {
  const n = String(name || '').trim();
  if (mode === 'bus') return 'Bus ' + n.replace(/^bus\s*/i, '');
  if (mode === 'elizabeth-line') return 'Elizabeth line';
  if (mode === 'dlr') return 'DLR';
  if (mode === 'tram') return 'Tram';
  if (mode === 'overground' && /overground/i.test(n)) return 'London Overground';
  return /line$/i.test(n) ? n : n + ' line';
};

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
});

export default async (req) => {
  const url = new URL(req.url);
  const lat = Number(url.searchParams.get('lat')), lon = Number(url.searchParams.get('lon'));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 51.2 || lat > 51.75 || lon < -0.6 || lon > 0.35) {
    return json({ ok: false, message: 'That location is outside London.' }, 400);
  }
  const key = process.env.TFL_APP_KEY || '';
  const tfl = async (path) => {
    const res = await fetch('https://api.tfl.gov.uk' + path + (path.includes('?') ? '&' : '?') + (key ? 'app_key=' + encodeURIComponent(key) : ''), { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error('TfL ' + res.status);
    return res.json();
  };
  try {
    const data = await tfl('/StopPoint?lat=' + lat.toFixed(5) + '&lon=' + lon.toFixed(5) + '&stopTypes=' + STOP_TYPES + '&radius=700&modes=' + MODES + '&returnLines=true');
    const stops = (data.stopPoints || []).slice().sort((a, b) => (a.distance || 0) - (b.distance || 0));

    // one entry per line or bus route, at its nearest stop
    const seen = new Set(), rail = [], bus = [];
    let place = '';
    for (const sp of stops) {
      const names = Object.fromEntries((sp.lines || []).map((l) => [l.id, l.name]));
      for (const g of sp.lineModeGroups || []) {
        if (!MODES.split(',').includes(g.modeName)) continue;
        for (const id of g.lineIdentifier || []) {
          const k = g.modeName + ':' + id;
          if (seen.has(k)) continue;
          seen.add(k);
          const isBus = g.modeName === 'bus';
          const stopName = tidy(sp.commonName);
          const at = isBus && sp.stopLetter && !/^->/.test(sp.stopLetter) ? stopName + ', stop ' + sp.stopLetter : stopName;
          const label = lineLabel(g.modeName, names[id] || id);
          const entry = { key: sp.naptanId + '|' + id, svc: label + ' (' + at + ')', line: label, lineId: id, mode: g.modeName, stopId: sp.naptanId, at, dist: Math.round(sp.distance || 0) };
          (isBus ? bus : rail).push(entry);
          if (!place && !isBus) place = stopName;
        }
      }
    }
    if (!place && stops[0]) place = tidy(stops[0].commonName);
    const services = rail.slice(0, 6).concat(bus.slice(0, 6));
    if (!services.length) return json({ ok: true, place: place || 'your location', services: [], arrivals: {} });

    // next arrivals at each of those stops
    const stopIds = [...new Set(services.map((s) => s.stopId))].slice(0, 10);
    const lists = await Promise.all(stopIds.map((id) => tfl('/StopPoint/' + encodeURIComponent(id) + '/Arrivals').catch(() => [])));
    const arrivals = {};
    stopIds.forEach((id, i) => {
      for (const a of Array.isArray(lists[i]) ? lists[i] : []) {
        const k = id + '|' + a.lineId;
        (arrivals[k] = arrivals[k] || []).push({
          mins: Math.max(0, Math.round((a.timeToStation || 0) / 60)),
          towards: tidy(a.destinationName || a.towards || ''),
          platform: String(a.platformName || '').replace(/^null$/i, '').slice(0, 60),
          location: String(a.currentLocation || '').slice(0, 80)
        });
      }
    });
    Object.keys(arrivals).forEach((k) => { arrivals[k] = arrivals[k].sort((x, y) => x.mins - y.mins).slice(0, 4); });
    return json({ ok: true, place: place || 'your location', services, arrivals });
  } catch (e) {
    return json({ ok: false, message: 'Live departures are not reachable right now.' }, 502);
  }
};

export const config = { path: '/api/near' };
