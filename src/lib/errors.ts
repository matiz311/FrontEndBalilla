import {ApiError} from './api';

const messages: Record<string, string> = {
  profile_not_found: 'Nessun giocatore con questo alias, oppure la sua scheda non è visibile a te.',
  alias_ambiguous: 'Più giocatori hanno questo alias: aggiungi il loro numero, per esempio Mario#0193.',
  not_friend: 'Potete farlo solo tra amici: chiedi prima l’amicizia.',
  team_not_found: 'Questa squadra non c’è più.',
  not_your_team: 'Lo schieramento lo decide chi gioca in quella squadra.',
  alias_cooldown: 'Hai già cambiato alias negli ultimi 30 giorni.',
  invalid_input: 'Controlla i dati inseriti e le immagini.',
  photo_invalid: 'Scegli una foto JPEG, PNG o WebP fino a 10 MB e riprova.',
  network: 'Connessione assente o lenta. Controlla la rete e riprova.',
  unauthorized: 'La sessione non è più valida. Accedi di nuovo.',
  login_failed: 'Accesso non riuscito. Riprova o recupera l’account.',
  recovery_failed: 'Codice di recupero non valido o già usato.',
  registration_failed: 'Registrazione non riuscita. Riprova tra poco.',
  invalid_alias: 'Alias non valido: da 3 a 32 caratteri, senza caratteri di controllo.',
  invalid_profile: 'Nome o cognome non validi (massimo 100 caratteri).',
  invalid_body: 'Richiesta non valida.',
  invalid_declaration: 'Dichiarazione non valida: controlla punteggio, giocata e autogol.',
  state_conflict: 'Lo stato è cambiato nel frattempo. Ricarico i dati aggiornati.',
  match_not_found: 'Partita non disponibile.',
  pairing_unavailable: 'Invito scaduto, revocato o già usato. Chiedi un nuovo QR.',
  share_not_found: 'Link non disponibile.',
  transfer_unavailable: 'Richiesta di associazione scaduta o chiusa. Avviane una nuova dal dispositivo autorizzato.',
  transfer_verification_failed: 'Verifica del dispositivo non riuscita. Riprova.',
  rate_limited: 'Troppe richieste. Attendi qualche secondo e riprova.',
  service_unavailable: 'Servizio momentaneamente non disponibile. Riprova tra poco.',
  origin_denied: 'Connessione rifiutata dal server (origine non ammessa).',
  invalid_ttl: 'Durata non valida.',
  subject_not_allowed: 'Non puoi condividere questa risorsa.',
};

const passkeyMessages: Record<string, string> = {
  NotAllowedError: 'Operazione con la passkey annullata o scaduta. Puoi riprovare.',
  InvalidStateError: 'Questa passkey è già registrata su questo dispositivo.',
  SecurityError: 'Il dominio non è valido per le passkey di Balilla.',
  NotSupportedError: 'Il browser non supporta le passkey richieste.',
  AbortError: 'Operazione con la passkey interrotta.',
  NotFoundError: 'Nessuna passkey di Balilla su questo telefono. Registrati o usa il codice di recupero.',
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return messages[error.code] ?? (error.status === 404 ? 'Risorsa non disponibile.' :
      error.status === 429 || error.status === 503 ? messages.service_unavailable! : `Errore imprevisto (${error.code}).`);
  }
  if (error && typeof error === 'object' && 'name' in error) {
    const e = error as {name: string; code?: string; message?: string; cause?: {name?: string}};
    const name = e.cause?.name ?? e.name;
    if (passkeyMessages[name]) return passkeyMessages[name]!;
    // Native passkeys (Android app): the plugin rejects with the DOM error name in `code` and Android's message.
    if (typeof e.code === 'string' && passkeyMessages[e.code]) return passkeyMessages[e.code]!;
    if (typeof e.code === 'string' && /^[A-Za-z]+Error$/.test(e.code)) {
      return `Passkey non creata o non usata da Android (${e.code}${e.message ? `: ${e.message.slice(0, 160)}` : ''}).`;
    }
  }
  // In the Android app an unexpected error shows its message, so that a tester can report it.
  if (import.meta.env.VITE_NATIVE === '1' && error instanceof Error && error.message) {
    return `Operazione non riuscita (${error.name}: ${error.message.slice(0, 160)}). Riprova.`;
  }
  return 'Operazione non riuscita. Riprova.';
}

export const isUnauthorized = (e: unknown) => e instanceof ApiError && e.status === 401;
export const isConflict = (e: unknown) => e instanceof ApiError && e.status === 409;
export const isNetwork = (e: unknown) => e instanceof ApiError && e.network;
