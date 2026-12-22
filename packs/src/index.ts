// Theme packs published apart from the app (ADR 0022). Raise `version` whenever a pack changes; an id is never reused.
import {ancient, modern, vocaloid} from './art';
import {north, south} from './cities';
import type {Theme} from '../../src/lib/theme';

export interface PackSource {id: string; label: string; version: number; access: 'free' | 'premium'; themes: Theme[]}
export const sources: PackSource[] = [
  {id: 'antica', label: 'Arte antica', version: 2, access: 'free', themes: ancient},
  {id: 'moderna', label: 'Arte moderna', version: 2, access: 'free', themes: modern},
  {id: 'nord', label: 'Amarcord Nord', version: 2, access: 'free', themes: north},
  {id: 'sud', label: 'Amarcord Centro-Sud', version: 2, access: 'free', themes: south},
  {id: 'vocaloid', label: 'VOCALOID', version: 1, access: 'free', themes: vocaloid},
];
export {drawing} from './drawings';
