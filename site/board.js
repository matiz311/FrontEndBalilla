// Public board of the backend (BackendBalilla ADR 0021): no account, aliases only. Refreshed every minute while the
// page is visible. Everything from the API is written as text, never as HTML. The home shows only the first rows
// (data-results and data-ranking on #board).
(() => {
  const API = 'https://bou5p2d.pages.dev/v1/public/board', REFRESH_MS = 60_000, TIMEOUT_MS = 10_000;
  const tz = 'Europe/Rome';
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const elo = m => Math.round(m / 1000).toLocaleString('it-IT');
  const delta = m => {
    const v = m / 1000, t = Math.abs(v).toLocaleString('it-IT', {minimumFractionDigits: 1, maximumFractionDigits: 1});
    return v > 0 ? `+${t}` : v < 0 ? `−${t}` : '±0,0';
  };
  const time = ms => new Intl.DateTimeFormat('it-IT', {timeZone: tz, hour: '2-digit', minute: '2-digit'}).format(ms);
  const dayName = ms => { const s = new Intl.DateTimeFormat('it-IT', {timeZone: tz, weekday: 'long', day: 'numeric', month: 'long'}).format(ms); return s[0].toUpperCase() + s.slice(1); };
  const format = f => f === '2v2' ? 'Doppio' : 'Singolo';
  const limit = name => Number($('board').dataset[name]) || Infinity;
  const write = (id, text) => { if ($(id)) $(id).textContent = text; };
  let last = 0, data = null, busy = false;

  function side(players, team, withDelta) {
    const box = el('div', `side ${team === 'A' ? 'a' : 'b'}`);
    for (const p of players.filter(x => x.team === team)) {
      const row = el('span', 'player');
      row.append(el('span', p.alias ? 'alias' : 'alias unknown', p.alias ?? 'Giocatore'));
      if (withDelta && typeof p.deltaMilli === 'number') row.append(el('span', 'delta', delta(p.deltaMilli)));
      box.append(row);
    }
    return box;
  }
  function names(players, team) { return players.filter(x => x.team === team).map(p => p.alias ?? 'Giocatore').join(' e '); }

  function resultItem(m) {
    const li = el('li', 'match'), [a, b] = m.score, centre = el('div', 'centre');
    centre.setAttribute('aria-label', `${names(m.players, 'A')} ${a}, ${names(m.players, 'B')} ${b}`);
    centre.setAttribute('role', 'img');
    centre.append(`${a}–${b}`);
    li.append(side(m.players, 'A', true), centre, side(m.players, 'B', true), el('p', 'meta', `${format(m.format)}, finita alle ${time(m.decidedAt)}`));
    return li;
  }
  function liveItem(m) {
    const li = el('li', 'match');
    li.append(side(m.players, 'A', false), el('div', 'centre live', 'in gioco'), side(m.players, 'B', false),
      el('p', 'meta', `${format(m.format)}, dalle ${time(m.since)}${m.signing ? '. Stanno firmando il risultato' : ''}`));
    return li;
  }

  function render(board) {
    write('when', dayName(board.generatedAt));
    write('updated', `Aggiornata alle ${time(board.generatedAt)}. Si aggiorna da sola ogni minuto.`);
    $('live').replaceChildren(...board.live.slice(0, limit('results')).map(liveItem));
    $('results').replaceChildren(...board.results.slice(0, limit('results')).map(resultItem));
    $('live-block').hidden = !board.live.length;
    $('results-block').hidden = !board.results.length;
    $('status').replaceChildren(document.createTextNode(board.live.length || board.results.length ? '' :
      'Oggi non si è ancora giocato.'));
    $('status').hidden = !!(board.live.length || board.results.length);
    $('ranking-rows').replaceChildren(...board.leaderboard.slice(0, limit('ranking')).map(r => {
      const tr = el('tr');
      tr.append(el('td', 'pos', String(r.rank)), el('td', r.alias ? 'who' : 'who alias unknown', r.alias ?? 'Giocatore'), el('td', 'elo', elo(r.ratingMilli)));
      return tr;
    }));
    $('ranking').hidden = !board.leaderboard.length;
    $('ranking-status').hidden = !!board.leaderboard.length;
    $('ranking-status').textContent = 'Si entra con la prima partita confermata.';
  }

  function failed() {
    const status = $('status');
    if (data) { write('updated', `Aggiornata alle ${time(data.generatedAt)}. Ora non riesco ad aggiornarla: riprovo tra un minuto.`); return; }
    const retry = el('button', 'quiet', 'Riprova');
    retry.type = 'button'; retry.addEventListener('click', () => { status.textContent = 'Carico le partite…'; $('ranking-status').textContent = 'Carico la classifica…'; load(); });
    status.hidden = false;
    $('ranking-status').textContent = 'La classifica non è raggiungibile in questo momento.';
    status.replaceChildren(document.createTextNode('Le partite non sono raggiungibili in questo momento.'), retry);
  }

  async function load() {
    if (busy) return;
    busy = true; last = Date.now();
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const r = await fetch(API, {signal: ctrl.signal, credentials: 'omit', headers: {Accept: 'application/json'}});
      if (!r.ok) throw new Error(String(r.status));
      const board = await r.json();
      if (!board || !Array.isArray(board.leaderboard) || !Array.isArray(board.live) || !Array.isArray(board.results)) throw new Error('shape');
      data = board; render(board);
    } catch { failed(); }
    finally { clearTimeout(timer); busy = false; }
  }

  load();
  setInterval(() => { if (document.visibilityState === 'visible') load(); }, REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - last > REFRESH_MS / 2) load(); });
})();
