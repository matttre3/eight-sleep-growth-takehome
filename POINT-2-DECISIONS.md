# Punto 2 Scelte di esperienza e misurazione

Il punto 2 completa configuratore, carrello e raccolta email, senza checkout e senza inviare email. La pagina conserva il linguaggio visivo di brand.md. Le scelte sotto sono ipotesi ragionate per sostenere la conversione; non sono risultati di un esperimento e non dimostrano che questa variante converta più delle alternative.

## Il percorso principale resta il prodotto

Il flusso è confronto, prezzi, selezione di modello e misura, aggiunta al carrello. L'email non è richiesta per consultare un prezzo o aggiungere un prodotto. Chi è pronto può procedere senza iscriversi.

Il configuratore legge tutte le combinazioni da products.json. Non duplica i prezzi nel componente e non assume che l'ordine delle righe del file sia significativo. Quando viene selezionato un profilo del sonno, il modello consigliato viene preselezionato; resta modificabile. La misura non viene indovinata e Add to cart rimane disabilitato finché la configurazione non è valida.

Questa scelta riduce le ambiguità: si vede cosa si sta scegliendo e il costo corrispondente. Il compromesso è un passaggio esplicito per la misura, preferito al rischio di aggiungere una configurazione non voluta.

## Prezzo del prodotto e abbonamento sono distinti

Per ogni configurazione mostriamo prezzo corrente, prezzo precedente fornito nel catalogo, costo obbligatorio del primo anno di Autopilot e totale del primo anno. Il rinnovo annuale viene dichiarato anche nel carrello.

Esempio: Drift Cover Queen costa 1.999 USD. Con 179 USD per il primo anno di Autopilot, il totale iniziale è 2.178 USD. Il rinnovo successivo dell'abbonamento è 179 USD all'anno.

Esporre il costo obbligatorio prima dell'aggiunta evita una sorpresa nel carrello. Non sappiamo se questo aumenterà il numero grezzo di aggiunte; serve soprattutto a rendere quell'azione più informata.

## Il carrello dà una conferma verificabile

Add to cart aggiorna davvero lo stato, apre il pannello e aggiorna il contatore nella navigazione. Il pannello mostra modello, misura, quantità, subtotale prodotti, abbonamenti e totale del primo anno. Si può rimuovere un'intera riga o svuotare tutto. Il carrello vuoto propone di tornare al configuratore.

Aggiungere nuovamente lo stesso SKU aumenta la quantità sulla stessa riga. Il contatore rappresenta il numero di unità, non il numero di configurazioni diverse. Ogni unità Drift ha un abbonamento Autopilot: è un'assunzione esplicita del prototipo, da confermare con il team prodotto. Il limite tecnico è 99 unità per SKU.

Nel browser persistono solo SKU e quantità. Prezzi e nomi vengono sempre ricalcolati dal catalogo, così dati locali alterati o obsoleti non cambiano il prezzo del prodotto. Uno storage non disponibile lascia funzionare il carrello nella pagina e mostra che non potrà essere conservato per la visita successiva.

Il pannello usa un dialog modale con focus iniziale, ciclo da tastiera, Escape e ritorno al controllo da cui è stato aperto. Aprirlo dopo l'aggiunta conferma immediatamente il risultato, ma interrompe brevemente la lettura: è un compromesso consapevole, non una vittoria di conversione già misurata.

## I due form sono alternative secondarie

Dopo il configuratore rimane il modulo compatto:

> Still considering the Drift?
>
> Get product updates and a closer look at how the Drift works.
>
> Keep me updated

Arriva dopo che il visitatore ha potuto vedere i prezzi. Il pulsante è secondario, mentre Add to cart mantiene il blu e la priorità visiva. L'obiettivo è offrire continuità a chi non ha ancora deciso, limitando la competizione con l'azione principale.

Un secondo modulo, con titolo Get to know the Drift., è dopo FeatureTabs e prima del selettore di profilo: il prodotto è già stato presentato e sono stati spiegati temperatura, elevazione e audio. Tra questo modulo e quello dopo i prezzi ci sono otto sezioni. Il modulo nel footer è stato rimosso per evitare un terzo invito ravvicinato.

Entrambi propongono gli stessi aggiornamenti prodotto, non due newsletter diverse. Dopo l'iscrizione entrambi mostrano la conferma e smettono di chiedere l'email; nel browser conserviamo solo un indicatore di avvenuta iscrizione, non l'indirizzo. Il server deduplica per email e scopo e registra la posizione del primo invio riuscito: after_features oppure after_pricing. Le vecchie iscrizioni sleep_tips restano distinte; rimuovere il modulo dal footer non le cancella né cambia il loro consenso.

La presenza del modulo alto è un'ipotesi per intercettare chi legge solo la prima parte della pagina. Per capire se aggiunge valore serve confrontare il totale di iscritti unici e il tasso complessivo di aggiunta al carrello con una variante che non lo contiene. I soli conteggi per posizione non dimostrano conversioni incrementali e non sono tassi per esposizione.

Non promettiamo sconti, guide scaricabili o messaggi immediati. Il prototipo registra i contatti localmente e conferma l'iscrizione nella pagina; una campagna email reale richiederebbe successivamente un sistema di invio e disiscrizione.

## Cosa significa collegare email e carrello

Ogni browser riceve un UUID casuale, indipendente dall'email. Lo stesso anon_id compare negli eventi prima e dopo l'iscrizione e rimane dopo il ricaricamento quando lo storage è disponibile. Non è un login e non riconosce automaticamente una persona su più dispositivi.

email_capture nasce sul server dopo il salvataggio di una nuova iscrizione. add_to_cart nasce dopo una modifica valida del carrello; non viene generato da una semplice visualizzazione del pulsante, dall'apertura del pannello o dal ripristino di articoli esistenti.

Le aggiunte ripetute sono azioni reali e aumentano la quantità. Per misurare la conversione contiamo i visitatori distinti, non il numero di clic. Gli eventi includono gli ID, la posizione o lo SKU e gli importi necessari. L'indirizzo email è conservato in subscribers.jsonl, separato da events.jsonl; non è copiato né trasformato in hash negli analytics.

Questo permette di distinguere chi lascia solo l'email, chi aggiunge solo al carrello, chi fa entrambe le azioni e in quale ordine. Il report separa inoltre le due posizioni di raccolta e conserva la distinzione tra aggiornamenti prodotto e vecchie iscrizioni alla newsletter, evitando di trattare indistintamente tutti i contatti come interesse commerciale.

Un indirizzo già iscritto alla stessa proposta non produce una nuova acquisizione. Il report misura nuove iscrizioni osservate in questo browser, non tutte le persone che hanno mai digitato quell'indirizzo.

## Il report e il suo uso corretto

Dalla cartella starter:

```sh
npm run report:conversions
# Oppure: npm run report:conversions -- /percorso/events.jsonl
```

Il report espone visitatori con email, con carrello, con entrambe le azioni, ordine delle prime azioni e sovrapposizione distinta per tipo di iscrizione. Una seconda vista misura email seguita da carrello entro 14 giorni. Per il tasso finale include solo chi ha avuto tutti i 14 giorni disponibili; gli altri rimangono in attesa di osservazione.

I 14 giorni sono una scelta iniziale da discutere. Non sono dimostrati dai dati e non vanno confusi con il ritardo mediano di acquisto indicato nel brief, che riguarda un'altra azione. Il report esclude gli ID derivati dall'email del vecchio starter perché non costituiscono identità di visitatore affidabili. Non ripara retroattivamente lo storico.

Se una variante aumenta le email, guarderei anche il tasso complessivo di visitatori che aggiungono al carrello e la successiva attività degli iscritti. Un aumento delle sole email non basta per dichiarare un miglioramento commerciale. D'altra parte, una persona che si iscrive e poi aggiunge al carrello non dimostra che sia stato il form a convincerla. Per misurare un effetto causale serve un A/B test con assegnazione ed esposizione corrette, previsto nei punti successivi.

## Affidabilità e limiti

Gli eventi client hanno un event_id, vengono conservati singolarmente nel browser finché il server non li conferma e usano fetch keepalive. All'uscita viene tentato anche sendBeacon. Gli invii non confermati sono ritentati alla visita successiva e il server deduplica lo stesso event_id, anche dopo riavvio. Un evento non può essere garantito se il browser non permette lo storage o se il visitatore non torna mai dopo una perdita di rete persistente.

Venticinque test automatici coprono catalogo, importi, ripristino carrello, identità, iscrizioni, scopi distinti, deduplicazione e report. Le prove in Chrome hanno verificato tutte le configurazioni, entrambi gli ordini email/carrello, rimozione, svuotamento, persistenza, focus, errori del form, rete interrotta e chiusura effettiva della scheda. Layout controllato a 320, 390, 768 e 1440px. Non sono stati usati dispositivi fisici o eseguiti test con screen reader.

JSONL è una persistenza locale per il take-home, non un database di produzione. Il punto 3 rimane necessario per l'audit completo del funnel, l'attribuzione UTM, bounce, scroll e controlli di qualità. Il punto 2 prepara conversioni collegabili e un report verificabile, senza dichiarare conclusi i punti successivi.

## Aggiornamento del punto 3

L'audit successivo e i fix analytics sono ora implementati. Le vecchie note sui limiti del trasporto e sulle attività del punto 3 descrivono lo stato alla chiusura del punto 2. Per la versione corrente, con 42 test e report settimanale, vedere POINT-3.md.
