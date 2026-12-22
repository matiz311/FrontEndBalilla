// Theme packs published apart from the app (ADR 0022). Raise `version` whenever a pack changes; an id is never reused.
import {ancient, modern, choir} from './art';
import {best, italy, north, south} from './cities';
import type {Theme} from '../../src/lib/theme';

export interface PackSource {id: string; label: string; version: number; access: 'free' | 'premium'; themes: Theme[]}
export const sources: PackSource[] = [
  {id: 'grandi', label: 'I Migliori di Italia', version: 1, access: 'free', themes: best},
  {id: 'citta', label: 'Italia', version: 1, access: 'free', themes: italy},
  {id: 'antica', label: 'Arte antica', version: 2, access: 'free', themes: ancient},
  {id: 'moderna', label: 'Arte moderna', version: 3, access: 'free', themes: modern},
  {id: 'nord', label: 'Amarcord Nord', version: 2, access: 'free', themes: north},
  {id: 'sud', label: 'Amarcord Centro-Sud', version: 2, access: 'free', themes: south},
  {id: 'coro', label: 'Coro sintetico', version: 1, access: 'free', themes: choir},
];
export {drawing} from './drawings';
