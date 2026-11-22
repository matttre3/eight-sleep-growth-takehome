# Punto 3 Analytics completati

Questa checklist segue gli otto passaggi concordati. Le soglie sono nostre convenzioni documentate, non prescrizioni attribuite a Eight Sleep.

1. [x] Un solo bootstrap page_view; nessun doppio conteggio da main e App o dal replay StrictMode.
2. [x] Cinque UTM, parser compatibile con valori codificati, referrer limitato al dominio, canale e attribuzione d'ingresso persistente nella sessione.
3. [x] Sessioni dopo 30 minuti di inattività osservata; engagement dopo dieci secondi visibili/focalizzati o interazione significativa; sessioni aperte escluse dal bounce definitivo.
4. [x] Profondità massima e soglie 25, 50, 75, 90 e 100 senza doppioni; progressi cumulativi e registrazione all'uscita.
5. [x] Esposizioni qualificate dei due form e del configuratore, CTA e interazioni, senza categorie personali del profilo. Contratto client/server esteso insieme.
6. [x] Timeout, due worker, retry con backoff e jitter, outbox persistente, migrazione, scadenza, limite e diagnostica; recupero dopo chiusura della scheda.
7. [x] Tipi e UUID rigorosi, timestamp UTC e controllo futuro, log corrotti tollerati, boundary degli append e inizializzazione ritentabile.
8. [x] Report settimanale con cinque indicatori, denominatori espliciti, coorte matura, dettagli per canale e form; test, esempio sintetico e README.

## Prove al completamento originale del punto 3

- Build superata.
- 42 test automatici in nove file superati.
- Prova con collector locale reale: validation/analytics-step3.json.
- Regressione browser opzionale: npm run test:browser, con dev server acceso, Node 22+ e Chrome installato.
- Report deterministico verificabile: npm run report:demo.
- Nessun invio di email o implementazione di checkout.

## Collegamento alla consegna

L'audit originale distingueva difetti effettivi e misurazioni mancanti. Le correzioni rispondono a provenienza, bounce, profondità prima dell'uscita, posizione della raccolta email, sopravvivenza degli eventi alla chiusura e minimizzazione dei dati. Il README descrive cosa era sbagliato e come i nuovi controlli aiutano a rilevarlo prima.

Al momento di questa checklist i punti 4 e 5 erano ancora aperti. La consegna finale include ora il protocollo in POINT-4.md e il verdetto storico in POINT-5.md.


## Correzioni dell’audit finale

Il controllo delle viste non dipende più dalle soglie fisse dell’IntersectionObserver: ricalcola la geometria su scroll, resize e cambi di layout, con un secondo continuo in primo piano e controllo finale prima dell’evento. Le viste ordinarie possono qualificare metà della porzione grande quanto il viewport; l’esposizione sperimentale richiede invece l’intero blocco reale. Un dialog aperto esclude lo sfondo. Il test browser riproduce il vecchio caso di sezione alta, viewport corto, resize e dialog che copre il contenuto.

La definizione di email_form_view include anche un submit dell’utente come prova di uso, anche prima di un secondo. Questa eccezione non vale per experiment_exposure. Le conferme di iscrizione non sono nuovi form visti.

Aggiunti vettori attesi per l’assegnazione e UUID alfabetici per il case; test UTM espliciti su duplicati, ultimo valore vuoto, + e %2B. Il parser conserva la convenzione last-normalized-value-wins. La suite finale e i limiti delle verifiche sono riportati in validation/final-review.md.
