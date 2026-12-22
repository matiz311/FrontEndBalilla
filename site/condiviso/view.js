// Read-only view of a share link made in the app: a match, an Elo history or the leaderboard. The share token travels
// in the URL fragment (never sent to GitHub Pages), is removed from the address bar and is sent only to the Balilla API
// (GET /v1/shared, readable from this site: BackendBalilla ADR 0021). Everything from the API is written as text.
(() => {
  const API = 'https://bou5p2d.pages.dev/v1/shared', TIMEOUT_MS = 10_000;
  const TOKEN = /^share\.[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const elo = m => Math.round(m / 1000).toLocaleString('it-IT');
  const delta = m => {
    const v = m / 1000, t = Math.abs(v).toLocaleString('it-IT', {minimumFractionDigits: 1, maximumFractionDigits: 1});
    return v > 0 ? `+${t}` : v < 0 ? `−${t}` : '±0,0';
  };
  const when = ms => new Intl.DateTimeFormat('it-IT', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}).format(ms);
  const format = f => f === '2v2' ? 'Doppio' : 'Singolo';
  const STATUS = {invited: 'In attesa dei giocatori', paired: 'In attesa dei giocatori', pending: 'In corso', confirmed: 'Risultato confermato',
    contested: 'Senza accordo sul risultato', expired: 'Scaduta', cancelled: 'Annullata', voided: 'Risultato annullato'};

  let raw = location.hash.slice(1);
  try { raw = decodeURIComponent(raw); } catch { /* keep it */ }
  const token = TOKEN.test(raw.trim()) ? raw.trim() : null;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);

  let cursor = null, busy = false;
  const status = $('status');

  function side(players, team) {
    const box = el('div', `side ${team === 'A' ? 'a' : 'b'}`);
    for (const p of players.filter(x => x.team === team)) {
      const row = el('span', 'player');
      row.append(el('span', p.alias ? 'alias' : 'alias unknown', p.alias ?? 'Giocatore'));
      box.append(row);
    }
    return box;
  }
  function centre(score, text) {
    const c = el('div', 'centre');
    if (score) {
      const [a, b] = score;
      c.append(el('span', a > b ? 'won' : 'lost', String(a)), document.createTextNode('–'), el('span', b > a ? 'won' : 'lost', String(b)));
    } else c.append(el('span', 'state', text));
    return c;
  }
  function matchItem(m) {
    const li = el('li', 'match');
    li.append(side(m.participants, 'A'), centre(m.score, STATUS[m.status] ?? ''), side(m.participants, 'B'),
      el('p', 'meta', `${format(m.format)}, ${when(m.decidedAt ?? m.createdAt)}`));
    return li;
  }
  function historyItem(h) {
    const li = el('li', h.voided ? 'match voided' : 'match');
    li.append(side(h.participants, 'A'), centre(h.score, h.voided ? 'Annullata' : '—'), side(h.participants, 'B'),
      el('p', 'meta', `${when(h.decidedAt)}, squadra ${h.team}. ` +
        (h.voided ? 'Risultato annullato, Elo non applicato.' : `Elo ${elo(h.beforeMilli)} → ${elo(h.afterMilli)} (${delta(h.deltaMilli)})`)));
    return li;
  }
  function rankRow(r) {
    const tr = el('tr');
    tr.append(el('td', 'pos', String(r.rank)), el('td', r.alias ? 'who' : 'who alias unknown', r.alias ?? 'Giocatore'), el('td', 'elo', elo(r.ratingMilli)));
    return tr;
  }

  function unavailable() {
    $('title').textContent = 'Link non disponibile';
    $('owner').textContent = '';
    status.textContent = 'Il link è scaduto, è stato revocato o non è valido. Chiedi un nuovo link a chi l\'ha condiviso.';
  }
  function failed(first) {
    const retry = el('button', 'more', 'Riprova');
    retry.type = 'button';
    retry.addEventListener('click', () => { status.textContent = 'Carico…'; load(cursor); });
    status.hidden = false;
    status.replaceChildren(document.createTextNode(first ? 'Il contenuto non è raggiungibile in questo momento. ' : 'Non riesco a caricare gli altri. '), retry);
  }

  async function load(from) {
    if (busy || !token) return;
    busy = true;
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    const url = from ? `${API}?cursor=${encodeURIComponent(from)}` : API;
    try {
      const r = await fetch(url, {signal: ctrl.signal, credentials: 'omit', headers: {Authorization: `Bearer ${token}`, Accept: 'application/json'}});
      if (r.status === 404) { unavailable(); return; }
      if (!r.ok) throw new Error(String(r.status));
      const v = await r.json();
      $('title').textContent = v.scope === 'match' ? 'Partita condivisa' : v.scope === 'history' ? 'Storico Elo condiviso' : 'Classifica condivisa';
      document.title = `${$('title').textContent} — Balilla`;
      $('owner').textContent = v.ownerAlias ? `Condiviso da ${v.ownerAlias}.` : '';
      status.hidden = true;
      if (v.scope === 'match') {
        $('matches').hidden = false;
        if (v.match) $('matches').replaceChildren(matchItem(v.match));
        else { status.hidden = false; status.textContent = 'Partita non disponibile.'; }
      } else if (v.scope === 'history') {
        $('matches').hidden = false;
        const items = (v.items || []).map(historyItem);
        if (from) $('matches').append(...items); else $('matches').replaceChildren(...items);
        if (!from && !items.length) { status.hidden = false; status.textContent = 'Ancora nessuna partita nello storico.'; }
      } else {
        $('ranking').hidden = false;
        const rows = (v.items || []).map(rankRow);
        if (from) $('ranking-rows').append(...rows); else $('ranking-rows').replaceChildren(...rows);
        if (!from && !rows.length) { status.hidden = false; status.textContent = 'Ancora nessuno in classifica.'; }
      }
      cursor = v.nextCursor || null;
      $('more-row').hidden = !cursor;
    } catch { failed(!from); }
    finally { clearTimeout(timer); busy = false; }
  }

  $('more').addEventListener('click', () => load(cursor));
  if (!token) unavailable(); else load(null);
})();
