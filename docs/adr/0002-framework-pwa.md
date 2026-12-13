# ADR 0002 — Framework e librerie della PWA

Stato: proposta, da approvare dal proprietario con la revisione della PR.

## Decisione proposta

- **Preact 10 + TypeScript + Vite 7.** API dei componenti di React con un runtime di pochi KB. Il bundle JavaScript principale della prima versione pesa 32 KB compressi con gzip, più 2 KB di CSS.
- **@simplewebauthn/browser 13** come adattatore WebAuthn condiviso. Converte le opzioni JSON del Worker (prodotte da `@simplewebauthn/server` in BackendBalilla) e serializza le credenziali, con fallback dove `parseCreationOptionsFromJSON()` e `toJSON()` mancano.
- **QR:** `qrcode-generator` per disegnare gli inviti in SVG. Per la lettura `BarcodeDetector` dove disponibile (Chrome Android) e `jsQR` caricato su richiesta (Safari iPhone), 47 KB compressi solo quando si apre la fotocamera.
- **Router e stato** senza librerie: percorsi con History API, sessione e bozze in memoria.
- **Test:** Vitest per le unità, Playwright con l'autenticatore virtuale di Chrome contro il Worker reale su D1 locale.

## Alternative considerate

React (runtime più pesante senza vantaggi per questo perimetro), Svelte e SolidJS (compilatore o modello di reattività diverso, minore familiarità per i collaboratori), TypeScript senza framework (più codice per gestire stato e accessibilità delle viste).

## Conseguenze

Le dipendenze di runtime sono quattro, tutte MIT. Le versioni minime supportate si fissano dopo il collaudo fisico su Android e iPhone. La scelta è reversibile: la logica di contratto (`src/lib`) non dipende dal framework.
