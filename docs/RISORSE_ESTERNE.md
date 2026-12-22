# Risorse esterne

Repository, font, librerie e strumenti esterni usati per l'app Balilla: per il design «Tavolo» ([DESIGN.md](../DESIGN.md)), per lavorare con agenti AI e per sviluppo e verifica. Solo risorse pubbliche. Aggiornato al 22 dicembre 2026.

## Design per agenti AI

Consultati come regole e anti-pattern per evitare un'interfaccia dall'aspetto «generato». Nessun loro codice è nell'app.

- [Impeccable](https://github.com/pbakaus/impeccable) di Paul Bakaus: skill di design per agenti AI, con comandi di revisione e regole che rilevano i difetti tipici delle interfacce generate. Sito: [impeccable.style](https://impeccable.style).
- [Taste Skill](https://github.com/Leonxlnx/taste-skill): skill «anti-slop» per frontend, con parametri di varietà, movimento e densità.
- [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill): regole di UI e UX per web e mobile.
- [frontend-design di Anthropic](https://github.com/anthropics/skills/tree/main/skills/frontend-design): la skill di design da cui parte anche Impeccable, seguita direttamente.

## Formato DESIGN.md e linee guida

- [design.md di Google Labs](https://github.com/google-labs-code/design.md): la specifica del formato usato da [DESIGN.md](../DESIGN.md) ([annuncio](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/)).
- [awesome-design-md di VoltAgent](https://github.com/VoltAgent/awesome-design-md): esempi di file DESIGN.md di prodotti noti.
- [Accessibilità Android e Material Design](https://support.google.com/accessibility/android/answer/7101858): aree di tocco di almeno 48 × 48 dp a 8 dp di distanza ([linee guida Android](https://developer.android.com/design/ui/mobile/guides/foundations/accessibility)).
- [WCAG 2.2, criterio 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html): contrasto del testo almeno 4,5:1, verificato per ogni tema da `tests/unit/theme.test.ts`.

## Font e icone

- [Big Shoulders Display](https://fonts.google.com/specimen/Big+Shoulders+Display) di Patric King ([sorgente](https://github.com/xotypeco/big_shoulders)): i numeri del punteggio, peso 800. Licenza SIL OFL.
- [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) del [Braille Institute](https://brailleinstitute.org/freefont) ([sorgente](https://github.com/googlefonts/atkinson-hyperlegible)): tutto il testo, pesi 400 e 700. Licenza SIL OFL.
- I due font sono ospitati nell'app (`src/fonts`, con le licenze), non da Google Fonts, per la Content Security Policy.
- [Tabler Icons](https://tabler.io/icons) e [Lucide](https://lucide.dev): riferimento di stile (griglia 24×24, tratto da 2 px). Le icone e i dodici avatar sono disegnati in `src/components/icons.tsx`.

## Ispirazione visiva

- [Chess.com](https://www.chess.com) e [Lichess](https://lichess.org): riferimento per la struttura (giocatori sopra e sotto il tavolo, Elo in evidenza, partita a schermo pieno, navigazione in basso). Nessun elemento grafico copiato.
- Calcio balilla in vendita, per i colori dei sei temi ispirati ai tavoli ([ADR 0018](adr/0018-temi-e-scheda-personalizzabile.md)); nomi descrittivi, nessun marchio né immagine nell'app:
  - Rovere grigio: Garlando G-500 rovere grigio ([scheda](https://www.trovaprezzi.it/prezzo_sala-giochi_calciobalilla_g500_rovere.aspx));
  - Cremisi e Torneo: Tornado T-3000, mobile rosso cremisi o nero opaco, omini gialli e neri, palline rosa ([scheda](https://www.shafferdistributing.com/?p=3713), [recensione](https://recroompick.com/tornado-tournament-3000-review));
  - Azzurro estate: Roberto Sport Summer, mobile azzurro e vetro verde ([scheda](https://www.trovaprezzi.it/prezzo_sala-giochi_roberto_sport_summer.aspx));
  - Bianco e argento e Faggio: Bonzini B90 ([bianco e argento](https://bonzini.com/en/b90-models/167-b90-white-silver.html), [catalogo](https://www.bonzini.com/en/2-notre-catalogue)).
- [Sito GitHub Pages del progetto](https://matiz311.github.io/FrontEndBalilla/): i colori di partenza del tema Tavolo.

## Disegni dei temi

Strumenti per i [quadri nello stile dei video](../DESIGN.md#quadri-nello-stile-dei-video). Servono solo a generare i pacchetti, mai dentro l'app ([ADR 0026](adr/0026-strumenti-per-i-disegni.md)).

- [three.js](https://github.com/mrdoob/three.js) (MIT): modelli low-poly, luci, ombre e materiali. Si usa attraverso `packs/render/kit.js`.
- [perfect-freehand](https://github.com/steveruizok/perfect-freehand) di Steve Ruiz (MIT): tratti a inchiostro a larghezza variabile.
- [Playwright](https://playwright.dev) (Apache 2.0), già usato per i test: apre Chromium, che sviluppa le scene e le salva in WebP (`npm run packs:render`). Pittura, bagliori, sfocature e grana sono nostri, sul [canvas 2D del browser](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API).
- [MengTo/Skills](https://github.com/MengTo/Skills/tree/main/agent-skills/illustration) di Meng To (MIT): guide di illustrazione, una per stile. Da leggere **prima** di disegnare. Se ne seguono le tecniche, non si copiano scene o codice.

Provati e non usati: [Rough.js](https://github.com/pshihn/rough), [points-on-path](https://github.com/pshihn/points-on-path) e [SVGO](https://github.com/svg/svgo), utili solo ai disegni vettoriali scartati. Valutati e mai installati: [d3-delaunay](https://github.com/d3/d3-delaunay), [Trianglify](https://github.com/qrohlf/trianglify) (GPL-3.0), [p5.brush](https://github.com/acamposuribe/p5.brush). I motivi sono nell'ADR 0026.

## Librerie dell'app

Le versioni sono in `package.json`.

- [Preact](https://preactjs.com) e [Vite](https://vite.dev): interfaccia e build della PWA.
- [Capacitor](https://capacitorjs.com): l'app Android.
- [SimpleWebAuthn](https://simplewebauthn.dev) e [capacitor-passkey di Capgo](https://github.com/Cap-go/capacitor-passkey): accesso con passkey.
- [jsQR](https://github.com/cozmo/jsQR) e [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator): lettura e creazione dei QR di invito.
- [jose](https://github.com/panva/jose): token firmati.

## Sviluppo, test e revisione

- [Playwright](https://playwright.dev) con [axe-core](https://github.com/dequelabs/axe-core-npm/tree/develop/packages/playwright) di Deque ([guida](https://playwright.dev/docs/accessibility-testing)): test end to end e di accessibilità. [Vitest](https://vitest.dev): test unitari.
- [Cloudflare Workers](https://developers.cloudflare.com/workers/), [D1](https://developers.cloudflare.com/d1/) e [Wrangler](https://developers.cloudflare.com/workers/wrangler/): il servizio di BackendBalilla e il suo database, provati anche in locale.
- [Graphify](https://graphify.com) ([app GitHub Graphify Labs](https://github.com/marketplace/graphify-labs)): revisione automatica delle pull request sul grafo del codice.

## Riferimenti tecnici

- [WebAuthn livello 3 (W3C)](https://www.w3.org/TR/webauthn-3/): le passkey.
- [WCAG 2.2, novità (W3C)](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/): accessibilità, tra cui le aree di tocco.
- [`env()` e safe area (MDN)](https://developer.mozilla.org/en-US/docs/Web/CSS/env): margini per barra di stato e gesti su Android 15.
