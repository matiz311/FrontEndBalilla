# ADR 0011 · Accesso rapido su Android

Proposta coordinata del 20 dicembre 2026 per la demo, da collaudare su dispositivi reali.

## Decisione

Una chiave RSA per installazione e account, generata da Android Keystore, firma una challenge distinta per ogni operazione. La chiave privata resta sul telefono. Nessun certificato client da installare. Sul web resta WebAuthn con verifica dell’utente. La firma della dichiarazione richiede sempre un tocco sul riepilogo. Il canale dei gol resta invariato.

Il proprietario di un account esistente può abilitare lo stesso telefono dal Profilo. Il flusso di associazione confronta l’impronta locale, richiede una firma della passkey già autorizzata, verifica la nuova chiave e passa a una sessione emessa per quest’ultima. Conserva la passkey. L’associazione di un altro telefono mantiene il confronto fra i due schermi.

## Conseguenze

Il server verifica possesso della chiave, account, dominio, scopo e challenge. Non attesta l’hardware, il client o l’identità della persona al tocco. Chi usa il telefono sbloccato può accedere, approvare altri dispositivi e firmare. «Esci» termina la sessione, lasciando disponibile il nuovo accesso manuale. Un codice di recupero usato correttamente revoca tutte le credenziali precedenti e le sessioni. Conservare il codice fuori dall’app prima di disinstallare.

Distribuire il verificatore prima di abilitare il client. Nessuna migrazione o nuova rotta. I record dk1_ distinguono le prove in archivio. Per tornare al client precedente mantenere il verificatore per gli utenti senza passkey e per le prove storiche. Una rimozione completa del verificatore richiederebbe prima una credenziale alternativa per questi utenti.

Riferimenti tecnici su [Android Keystore](https://developer.android.com/privacy-and-security/keystore) e [KeyGenParameterSpec](https://developer.android.com/reference/android/security/keystore/KeyGenParameterSpec.Builder).
