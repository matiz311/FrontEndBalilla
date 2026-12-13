import type {Team} from '../types';
import {applyGoal, emptyBoard, goalId, lastUndoable, replay, undoOf, type Board, type Goal} from './board';
import type {Link} from './link';

// Live session of a match between the phones of the table (ADR 0006), in memory only. Star topology: the phone that
// created the match (hub) keeps the authoritative board and relays every message; each other phone has one link to it.
//
// Messages, JSON over the encrypted data channel:
//   guest → hub   {t:'hello', v:1, matchId, playerId, goals, locked}   who is on the other end, and its board
//   guest → hub   {t:'goal', goal}                                     a tap, applied once (id)
//   hub → guests  {t:'board', goals, locked}                           the board after every change
//   any           {t:'lock'}                                           someone signed: the board freezes
//   any           {t:'hint'}                                           the match changed on the server: read it once

export type Role = 'hub' | 'guest';
export interface Snapshot {role: Role; board: Board; peers: string[]; hubOnline: boolean}

const PROTOCOL = 1;

export class LiveSession {
  board: Board = emptyBoard();
  private guests = new Map<string, Link>();   // hub: player id → link
  private hub: Link | null = null;            // guest: link to the hub
  private roster = new Set<string>();
  private listeners = new Set<() => void>();
  private hintListeners = new Set<() => void>();

  constructor(readonly matchId: string, readonly me: string, readonly role: Role) {}

  /** Players allowed on the other end of a link (from the server roster, never from the link itself). */
  setRoster(ids: string[]) { this.roster = new Set(ids.filter(id => id !== this.me)); }

  snapshot(): Snapshot {
    return {role: this.role, board: this.board, peers: [...this.guests.entries()].filter(([, l]) => l.open).map(([id]) => id),
      hubOnline: !!this.hub?.open};
  }
  /** At least one direct link is up. */
  get connected() { return this.role === 'hub' ? [...this.guests.values()].some(l => l.open) : !!this.hub?.open; }

  subscribe(fn: () => void) { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  onHint(fn: () => void) { this.hintListeners.add(fn); return () => { this.hintListeners.delete(fn); }; }
  private changed() { for (const fn of this.listeners) fn(); }
  private hinted() { for (const fn of this.hintListeners) fn(); }

  // ---- hub -------------------------------------------------------------------------------------------------------
  /** A new link from the hub to a phone that has not said who it is yet. */
  addGuest(link: Link) {
    let who: string | null = null;
    link.onMessage = m => {
      const msg = m as Record<string, unknown>;
      if (who === null) {
        if (msg?.t !== 'hello' || msg.v !== PROTOCOL || msg.matchId !== this.matchId || typeof msg.playerId !== 'string' ||
            !this.roster.has(msg.playerId)) { link.close(); return; }
        who = msg.playerId;
        const previous = this.guests.get(who);
        this.guests.set(who, link);
        if (previous && previous !== link) previous.close();
        // A hub that restarted (empty board) takes back the board of the phone that reconnects.
        const theirs = replay(msg.goals, msg.locked);
        if (theirs && theirs.seq > this.board.seq && this.board.seq === 0) this.board = theirs;
        else if (theirs?.locked) this.board = {...this.board, locked: true};
        this.broadcast();
        return;
      }
      if (msg?.t === 'goal') this.hubApply(msg.goal as Goal, who);
      else if (msg?.t === 'lock') this.hubLock();
      else if (msg?.t === 'hint') { this.relay({t: 'hint'}, who); this.hinted(); }
    };
    link.onClose = () => {
      if (who && this.guests.get(who) === link) this.guests.delete(who);
      this.changed();
    };
  }

  private hubApply(goal: Goal, from: string): boolean {
    if (!goal || typeof goal !== 'object' || goal.by !== from) return false;   // a phone scores only as its player
    const next = applyGoal(this.board, goal);
    if (!next) { this.broadcast(); return false; }                               // refused: everybody back in step
    if (next !== this.board) { this.board = next; this.broadcast(); }
    return true;
  }
  private hubLock() { if (!this.board.locked) { this.board = {...this.board, locked: true}; } this.broadcast(); }
  private broadcast() {
    const msg = {t: 'board', goals: this.board.goals, locked: this.board.locked};
    for (const l of this.guests.values()) l.send(msg);
    this.changed();
  }
  private relay(msg: unknown, except?: string) { for (const [id, l] of this.guests) if (id !== except) l.send(msg); }

  // ---- guest -----------------------------------------------------------------------------------------------------
  setHub(link: Link) {
    this.hub?.close();
    this.hub = link;
    const hello = () => link.send({t: 'hello', v: PROTOCOL, matchId: this.matchId, playerId: this.me, goals: this.board.goals, locked: this.board.locked});
    if (link.open) hello();
    link.onOpen = () => { hello(); this.changed(); };
    link.onMessage = m => {
      const msg = m as Record<string, unknown>;
      if (msg?.t === 'board') {
        const board = replay(msg.goals, msg.locked);
        if (board) { this.board = board; this.changed(); }
      } else if (msg?.t === 'hint') this.hinted();
    };
    link.onClose = () => { if (this.hub === link) this.hub = null; this.changed(); };
    this.changed();
  }

  // ---- both ------------------------------------------------------------------------------------------------------
  /** A tap on this phone. The hub applies it at once; another phone sends it to the hub and shows the hub's board. */
  tap(team: Team, delta: 1 | -1, ownGoal: boolean): boolean {
    return this.submit({id: goalId(), team, delta, by: this.me, ownGoal});
  }
  undo(): boolean {
    const last = lastUndoable(this.board, this.me);
    return !!last && this.submit(undoOf(last, goalId()));
  }
  private submit(goal: Goal): boolean {
    if (this.board.locked) return false;
    if (this.role === 'hub') return this.hubApply(goal, this.me);
    if (!applyGoal(this.board, goal)) return false;
    return !!this.hub?.send({t: 'goal', goal});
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
    this.hub?.close(); this.hub = null;
    this.listeners.clear(); this.hintListeners.clear();
  }
}

// One session per match, kept while the app runs (navigation inside the app does not drop the links).
const sessions = new Map<string, LiveSession>();
export const liveSessions = {
  get: (matchId: string) => sessions.get(matchId),
  ensure(matchId: string, me: string, role: Role): LiveSession {
    let s = sessions.get(matchId);
    if (!s || s.me !== me || s.role !== role) { s?.close(); s = new LiveSession(matchId, me, role); sessions.set(matchId, s); }
    return s;
  },
  end(matchId: string) { sessions.get(matchId)?.close(); sessions.delete(matchId); },
  endAll() { for (const s of sessions.values()) s.close(); sessions.clear(); },
};
