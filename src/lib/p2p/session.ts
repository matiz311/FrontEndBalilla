import type {Team} from '../types';
import {applyDispute, applyGoal, emptyBoard, goalId, isDispute, isGoal, lastDisputable, lastUndoable, replay, undoOf, type Board, type Dispute, type Goal} from './board';
import type {Link} from './link';
import {readCard, type LocalCard} from '../cards';

// Live session of a match between the phones of the table (ADR 0006), in memory only. Star topology: the phone that
// created the match (hub) keeps the authoritative board and relays every message; each other phone has one link to it.
//
// Messages, JSON over the encrypted data channel:
//   guest → hub   {t:'hello', v:3, matchId, playerId, goals, locked, disputes}   who is on the other end, and its board
//   guest → hub   {t:'goal', goal}                                     a tap, applied once (id)
//   guest → hub   {t:'dispute', dispute}                               a dispute or a scorer's decision (v3)
//   hub → guests  {t:'board', goals, locked, disputes}                 the board after every change (ack by goal id)
//   hub → guest   {t:'rejected', id}                                   a tap could not be applied
//   any           {t:'lock'}                                           someone signed: the board freezes
//   any           {t:'hint'}                                           the match changed on the server: read it once
//   guest → hub   {t:'card', card}                                     the sender's player card (ADR 0015 of FrontEndBalilla)
//   hub → guests  {t:'card', playerId, card}                           a card of the table, one per message (64 KB cap)
// Phones without cards ignore the card messages, so v3 stays the version: cards are never needed to play.

export type Role = 'hub' | 'guest';
export interface Snapshot {confirmed: number; transport: string; role: Role; board: Board; peers: string[]; hubOnline: boolean; pending: boolean; deliveryNotice: string | null}

const PROTOCOL = 3;

export class LiveSession {
  board: Board = emptyBoard();
  private guests = new Map<string, Link>();   // hub: player id → link
  private revision = 0;
  private acknowledgements = new Map<Link, number>();
  private missed = new Map<Link, number>();
  private hubReady = false;
  private pending: Goal | null = null;
  private deliveryNotice: string | null = null;
  private hub: Link | null = null;            // guest: link to the hub
  private roster = new Set<string>();
  private teams = new Map<string, Team>();
  private listeners = new Set<() => void>();
  private hintListeners = new Set<() => void>();
  private mine: LocalCard | null = null;
  private cards = new Map<string, LocalCard>();   // received, by player id of the roster

  constructor(readonly matchId: string, readonly me: string, readonly role: Role) {}

  /** Players allowed on the other end of a link (from the server roster, never from the link itself). */
  setRoster(players: Array<string | {playerId: string; team: Team}>) {
    const list = players.map(p => typeof p === 'string' ? {playerId: p, team: undefined} : p);
    this.roster = new Set(list.map(p => p.playerId).filter(id => id !== this.me));
    this.teams = new Map(list.filter(p => p.team).map(p => [p.playerId, p.team as Team]));
  }
  /** The board this phone had saved before the app was closed; refused when it does not add up or play has gone on. */
  restore(goals: unknown): boolean {
    const saved = this.board.seq === 0 && !this.board.locked ? this.readBoard(goals, false) : null;
    if (!saved?.seq) return false;
    this.board = saved;
    this.broadcast();
    return true;
  }
  readonly teamOf = (playerId: string): Team | undefined => this.teams.get(playerId);

  private readBoard(goals: unknown, locked: unknown, disputes: unknown = []): Board | null {
    const next = replay(goals, locked, disputes, this.teams.size ? this.teamOf : undefined);
    if (!next || next.goals.some(g => g.by !== this.me && !this.roster.has(g.by)) ||
        next.disputes.some(d => d.by !== this.me && !this.roster.has(d.by))) return null;
    return next;
  }

  snapshot(): Snapshot {
    const links = this.role === 'hub' ? [...this.guests.values()] : this.hub ? [this.hub] : [];
    const confirmed = links.filter(l => l.open && this.acknowledgements.get(l) === this.revision).length;
    const transport = [...new Set(links.filter(l => l.open).map(l => l.transport).filter(Boolean))].join(' + ');
    return {confirmed, transport, role: this.role, board: this.board, peers: [...this.guests.entries()].filter(([, l]) => l.open).map(([id]) => id),
      hubOnline: this.hubReady && !!this.hub?.open, pending: !!this.pending, deliveryNotice: this.deliveryNotice};
  }
  /** At least one direct link is up. */
  get connected() { return this.role === 'hub' ? [...this.guests.values()].some(l => l.open) : this.hubReady && !!this.hub?.open; }

  subscribe(fn: () => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  onHint(fn: () => void) { this.hintListeners.add(fn); return () => { this.hintListeners.delete(fn); }; }
  private changed() { for (const fn of this.listeners) fn(); }
  private hinted() { for (const fn of this.hintListeners) fn(); }

  // ---- hub -------------------------------------------------------------------------------------------------------
  /** A new link from the hub to a phone that has not said who it is yet. */
  addGuest(link: Link, expectedPlayer?: string) {
    let who: string | null = null;
    link.onMessage = m => {
      const msg = m as Record<string, unknown>;
      if (who === null) {
        if (msg?.t !== 'hello' || msg.v !== PROTOCOL || msg.matchId !== this.matchId || typeof msg.playerId !== 'string' ||
            (expectedPlayer !== undefined && msg.playerId !== expectedPlayer) || !this.roster.has(msg.playerId)) { link.close(); return; }
        const theirs = this.readBoard(msg.goals, msg.locked, msg.disputes);
        if (!theirs) { link.close(); return; }
        who = msg.playerId;
        const previous = this.guests.get(who);
        this.guests.set(who, link);
        if (msg.ack === true) this.missed.set(link, 0);
        if (previous && previous !== link) previous.close();
        // The new phone gets the cards of the table: the hub's own and those of the phones already linked.
        if (this.mine) link.send({t: 'card', playerId: this.me, card: this.mine});
        for (const [id, c] of this.cards) if (id !== who) link.send({t: 'card', playerId: id, card: c});
        // A hub that restarted (empty board) takes back the board of the phone that reconnects.
        if (theirs.seq > this.board.seq && this.board.seq === 0) {
          this.board = {...theirs, locked: this.board.locked || theirs.locked};
        } else if (theirs.locked) this.board = {...this.board, locked: true};
        this.broadcast();
        return;
      }
      // A replaced link must not submit events or hints after a new link has taken its place.
      if (this.guests.get(who) !== link) return;
      if (msg?.t === 'ack' && this.missed.has(link)) {
        this.missed.set(link, 0);
        if (msg.rev === this.revision && this.acknowledgements.get(link) !== this.revision) {
          this.acknowledgements.set(link, this.revision);
          this.changed();
        }
      }
      else if (msg?.t === 'goal') {
        if (!isGoal(msg.goal) || msg.goal.by !== who) { link.close(); return; }
        if (!this.hubApply(msg.goal, who)) link.send({t: 'rejected', id: msg.goal.id});
      }
      else if (msg?.t === 'dispute') {
        if (!isDispute(msg.dispute) || msg.dispute.by !== who) { link.close(); return; }
        if (!this.hubDispute(msg.dispute)) link.send({t: 'rejected', id: msg.dispute.id});
      }
      else if (msg?.t === 'lock') this.hubLock();
      else if (msg?.t === 'hint') { this.relay({t: 'hint'}, who); this.hinted(); }
      else if (msg?.t === 'card') {
        // A phone speaks only for its own player; a bad card is dropped, never a reason to stop the match.
        if (this.takeCard(who, msg.card)) this.relay({t: 'card', playerId: who, card: this.cards.get(who)}, who);
      }
    };
    link.onClose = () => {
      this.missed.delete(link);
      this.acknowledgements.delete(link);
      if (who && this.guests.get(who) === link) this.guests.delete(who);
      this.changed();
    };
  }

  private hubApply(goal: Goal, from: string): boolean {
    if (!isGoal(goal) || goal.by !== from) return false;   // a phone scores only as its player
    const next = applyGoal(this.board, goal);
    if (!next) { this.broadcast(); return false; }                               // refused: everybody back in step
    // Also acknowledge a duplicate after reconnect by sending the authoritative board.
    this.board = next;
    this.broadcast();
    return true;
  }
  private hubDispute(d: Dispute): boolean {
    const next = applyDispute(this.board, d, this.teamOf);
    if (!next) { this.broadcast(); return false; }
    this.board = next;
    this.broadcast();
    return true;
  }
  private hubLock() { if (!this.board.locked) { this.board = {...this.board, locked: true}; } this.broadcast(); }
  private sendBoard(link: Link) {
    if (!link.send({t: 'board', rev: this.revision, goals: this.board.goals, locked: this.board.locked,
      disputes: this.board.disputes})) link.close();
  }
  private broadcast() {
    this.revision++;
    for (const l of this.guests.values()) this.sendBoard(l);
    this.changed();
  }

  /** Foreground only. Retry an unconfirmed board, otherwise send a small heartbeat.
   * Older v3 peers without revision support never enter the watchdog. */
  checkDelivery() {
    if (this.board.locked) return;
    for (const [link, misses] of this.missed) {
      if (!link.open || misses >= 3) { link.close(); continue; }
      this.missed.set(link, misses + 1);
      if (this.role === 'hub') {
        if (this.acknowledgements.get(link) !== this.revision) this.sendBoard(link);
        else if (!link.send({t: 'ping'})) link.close();
      } else if (this.pending && !link.send({t: 'goal', goal: this.pending})) link.close();
    }
  }
  private relay(msg: unknown, except?: string) { for (const [id, l] of this.guests) if (id !== except) l.send(msg); }

  // ---- guest -----------------------------------------------------------------------------------------------------
  setHub(link: Link) {
    this.hub?.close();
    this.hub = link;
    this.hubReady = false;
    const hello = () => {
      if (!link.send({t: 'hello', ack: true, v: PROTOCOL, matchId: this.matchId, playerId: this.me, goals: this.board.goals, locked: this.board.locked, disputes: this.board.disputes})) link.close();
      else if (this.mine) link.send({t: 'card', card: this.mine});
    };
    link.onOpen = () => { if (this.hub === link) { hello(); this.changed(); } };
    link.onMessage = m => {
      if (this.hub !== link) return;
      const msg = m as Record<string, unknown>;
      if (msg?.t === 'board') {
        const board = this.readBoard(msg.goals, msg.locked, msg.disputes);
        if (!board) { link.close(); return; }
        const first = !this.hubReady;
        this.hubReady = true;
        this.board = {...board, locked: this.board.locked || board.locked};
        if (Number.isSafeInteger(msg.rev)) {
          this.revision = msg.rev as number;
          this.missed.set(link, 0);
          if (!link.send({t: 'ack', rev: this.revision})) { link.close(); return; }
        }
        if (this.pending) {
          if (board.goals.some(g => g.id === this.pending!.id)) {
            this.pending = null;
            this.deliveryNotice = null;
          } else if (this.board.locked) {
            this.pending = null;
            this.deliveryNotice = 'Tocco non confermato: il segnapunti è fermo. Controlla il risultato.';
          } else if (first) {
            // The previous send may have been lost. The same id makes this retry idempotent.
            if (!link.send({t: 'goal', goal: this.pending})) link.close();
          }
        }
        this.changed();
      } else if (msg?.t === 'ping' && this.missed.has(link)) {
        this.missed.set(link, 0);
        if (!link.send({t: 'ack', rev: this.revision})) link.close();
      } else if (msg?.t === 'rejected' && this.pending && msg.id === this.pending.id) {
        this.pending = null;
        this.deliveryNotice = 'Tocco non applicato. Controlla il punteggio e riprova.';
        this.changed();
      } else if (msg?.t === 'hint') this.hinted();
      else if (msg?.t === 'card' && typeof msg.playerId === 'string') this.takeCard(msg.playerId, msg.card);
    };
    link.onClose = () => {
      this.missed.delete(link);
      if (this.hub === link) { this.hub = null; this.hubReady = false; this.changed(); }
    };
    if (link.open) hello();
    this.changed();
  }

  // ---- player cards (ADR 0015) -------------------------------------------------------------------------------------
  private takeCard(playerId: string, raw: unknown): boolean {
    if (!this.roster.has(playerId)) return false;
    const card = readCard(raw), old = this.cards.get(playerId);
    if (!card || (old && old.rev >= card.rev)) return false;
    this.cards.set(playerId, card);
    this.changed();
    return true;
  }
  /** This phone's card, sent now to the linked phones and to every phone that links later. */
  setCard(card: LocalCard | null) {
    const same = this.mine?.rev === card?.rev;
    this.mine = card && card.rev ? card : null;
    if (same || !this.mine) return;
    if (this.role === 'hub') this.relay({t: 'card', playerId: this.me, card: this.mine});
    else if (this.hub?.open) this.hub.send({t: 'card', card: this.mine});
  }
  /** Cards received in this match, by player id. */
  cardOf(playerId: string): LocalCard | undefined { return this.cards.get(playerId); }
  receivedCards(): Array<[string, LocalCard]> { return [...this.cards]; }

  // ---- both ------------------------------------------------------------------------------------------------------
  /** A tap on this phone. The hub applies it at once; another phone sends it to the hub and shows the hub's board. */
  tap(team: Team, delta: 1 | -1, ownGoal: boolean): boolean {
    return this.submit({id: goalId(), team, delta, by: this.me, ownGoal});
  }
  /** Disputes the last goal scored against this player's team; its scorer decides. */
  dispute(goalIdToDispute?: string): boolean {
    const target = goalIdToDispute ?? lastDisputable(this.board, this.me, this.teamOf(this.me))?.id;
    return !!target && this.sendDispute({id: goalId(), goal: target, by: this.me, kind: 'dispute'});
  }
  /** The scorer keeps a disputed goal (to cancel it, the scorer undoes it). */
  keep(goal: string): boolean { return this.sendDispute({id: goalId(), goal, by: this.me, kind: 'keep'}); }
  /** The scorer cancels a disputed goal: an undo of exactly that goal. */
  cancelDisputed(goal: string): boolean {
    const g = this.board.goals.find(x => x.id === goal);
    return !!g && g.by === this.me && this.submit(undoOf(g, goalId()));
  }
  private sendDispute(d: Dispute): boolean {
    if (this.board.locked) return false;
    if (this.role === 'hub') return this.hubDispute(d);
    if (!this.hubReady || !this.hub?.open || !applyDispute(this.board, d, this.teams.size ? this.teamOf : undefined)) return false;
    return this.hub.send({t: 'dispute', dispute: d});
  }
  undo(): boolean {
    const last = lastUndoable(this.board, this.me);
    return !!last && this.submit(undoOf(last, goalId()));
  }
  private submit(goal: Goal): boolean {
    if (this.board.locked) return false;
    if (this.role === 'hub') return this.hubApply(goal, this.me);
    if (this.pending || !this.hubReady || !this.hub?.open || !applyGoal(this.board, goal)) return false;
    this.pending = goal;
    this.deliveryNotice = null;
    if (!this.hub.send({t: 'goal', goal})) {
      this.pending = null;
      this.changed();
      return false;
    }
    this.changed();
    return true;
  }
  /** A stuck acknowledgement can be retried by reconnecting; keep the pending id. */
  reconnectPending(): void {
    if (this.role === 'guest' && this.pending) this.hub?.close();
  }
  /** Allow manual reconciliation if a disconnected phone cannot rejoin. Never claim that the tap was lost. */
  abandonPending(): void {
    if (this.role !== 'guest' || this.hubReady || !this.pending) return;
    this.pending = null;
    this.deliveryNotice = 'Tocco non verificato: potrebbe essere già stato contato. Controlla il risultato con gli altri giocatori.';
    this.changed();
  }
  /** This player signed: the board freezes on every phone. */
  lock() {
    if (this.role === 'hub') this.hubLock();
    else { this.board = {...this.board, locked: true}; this.hub?.send({t: 'lock'}); this.changed(); }
  }
  /** The match changed on the server (signature, contest): the other phones read it once instead of polling. */
  hint() { if (this.role === 'hub') this.relay({t: 'hint'}); else this.hub?.send({t: 'hint'}); }

  close() {
    for (const l of this.guests.values()) l.close();
    this.guests.clear();
    this.hub?.close(); this.hub = null; this.hubReady = false; this.pending = null;
    this.listeners.clear(); this.hintListeners.clear();
  }
}

// One session per match, kept while the app runs (navigation inside the app does not drop the links).
const sessions = new Map<string, LiveSession>();
export const liveSessions = {
  get: (matchId: string) => sessions.get(matchId),
  all: () => [...sessions.values()],
  ensure(matchId: string, me: string, role: Role): LiveSession {
    let s = sessions.get(matchId);
    if (!s || s.me !== me || s.role !== role) { s?.close(); s = new LiveSession(matchId, me, role); sessions.set(matchId, s); }
    return s;
  },
  end(matchId: string) { sessions.get(matchId)?.close(); sessions.delete(matchId); },
  endAll() { for (const s of sessions.values()) s.close(); sessions.clear(); },
};
