# Punto 2 Raccolta email e carrello

Questo documento è la checklist del secondo punto della consegna. Aggiorniamo le caselle dopo aver implementato e verificato ogni attività. Non comprende checkout, pagamenti o invio di email automatiche.

## 2.1 Identità anonima del visitatore

Per collegare iscrizione e carrello serve un ID che non cambi quando viene comunicata l'email.

- [x] Analizzare l'identificazione dello starter.
- [x] Correggere la collisione: prima tutti i visitatori senza email ricevevano l'hash della stessa stringa vuota.
- [x] Usare un UUID anonimo casuale, salvato in localStorage.
- [x] Mantenere lo stesso ID dopo iscrizione e ricaricamento.
- [x] Rimuovere la vecchia email salvata nel browser; non derivare l'ID dall'indirizzo.
- [x] Prevedere un ID in memoria se lo storage è bloccato. In questo caso non possiamo garantire la continuità dopo una ricarica.
- [x] Verificare ID diversi per visitatori distinti e persistenza con test automatici.

Verifica: starter/src/lib/identity.test.ts e prova nel browser prima/dopo iscrizione e ricaricamento. L'identità riconosce questo browser, non la persona su dispositivi diversi.

## 2.2 Prezzi e configurazione

Prima di aggiungere un prodotto al carrello bisogna conoscere SKU e costo esatti.

- [x] Collegare modello e misura alle otto configurazioni in products.json.
- [x] Mostrare prezzo corrente e prezzo precedente corretti, in USD.
- [x] Indicare separatamente prodotto e Autopilot obbligatorio da 179 USD all'anno.
- [x] Rendere chiaro il totale iniziale e il successivo costo annuale, senza suggerire che il rinnovo sia incluso per sempre.
- [x] Abilitare Add to cart solo con una configurazione valida.
- [x] Verificare tutte le combinazioni di modello e misura.

## 2.3 Carrello

Il carrello deve consentire di rivedere la selezione. Non serve implementare l'acquisto.

- [x] Definire comportamento per SKU aggiunto più volte e quantità; rendere coerente il contatore.
- [x] Conservare gli articoli durante i ricaricamenti, gestendo dati locali non validi.
- [x] Collegare Add to cart allo stato condiviso del carrello.
- [x] Aggiungere il contatore nella navigazione.
- [x] Aprire un pannello con modello, misura, quantità e prezzi.
- [x] Mostrare abbonamento e totale senza conteggiare due volte Autopilot per lo stesso articolo.
- [x] Consentire rimozione di un articolo e svuotamento.
- [x] Gestire carrello vuoto, chiusura, Escape, focus e navigazione da tastiera.
- [x] Verificare il pannello a 390 e 1440px e controllare anche 320px.
- [x] Fermarsi al carrello: nessun checkout, indirizzo di spedizione, pagamento o ordine.

## 2.4 Raccolta email

Sono presenti due moduli per gli aggiornamenti sul prodotto: dopo FeatureTabs, prima di ProfilePicker, e dopo il configuratore dei prezzi. Tra i due ci sono otto sezioni. Il modulo del footer è rimosso. Entrambi usano CTA secondarie e la stessa conferma condivisa; dopo un invio riuscito non chiedono nuovamente l’email, anche al ricaricamento nello stesso browser.

- [x] Usare i testi concordati sul prodotto: Still considering the Drift? Get product updates and a closer look at how the Drift works. CTA Keep me updated.
- [x] Non promettere sconti, guide, risposte automatiche o invii immediati non implementati.
- [x] Inserire il modulo dopo il configuratore dei prezzi, con peso visivo secondario rispetto ad Add to cart.
- [x] Riutilizzare componente e servizio nelle due posizioni, rimuovendo il modulo dal footer.
- [x] Raccogliere solo l'email per gli aggiornamenti prodotto e preservare separatamente eventuali vecchie iscrizioni ai consigli sul sonno.
- [x] Validare email, placement e identificativi sul server; limitare la dimensione della richiesta.
- [x] Implementare POST /api/subscribe con salvataggio reale locale.
- [x] Salvare i contatti in starter/subscribers.jsonl, separati dagli analytics e ignorati da Git.
- [x] Gestire invio in corso, successo, errore, timeout e indirizzo già iscritto.
- [x] Evitare iscrizioni duplicate, anche con richieste concorrenti o dopo riavvio.
- [x] Registrare email_capture sul server dopo aver salvato il contatto, senza email nell'evento.
- [x] Recuperare un evento mancante al successivo tentativo senza duplicare il contatto.
- [x] Verificare unit test per validazione, duplicati, separazione dei dati e recupero evento.
- [x] Confermare visivamente la nuova posizione dopo Pricing e la resa responsive dopo lo spostamento (320, 390 e 1440px).

Scelta tecnica: archivio JSONL adatto al prototipo locale, senza servizi esterni e senza inviare messaggi. Un vero programma newsletter richiederebbe in seguito gestione disiscrizioni e invii; non fanno parte della consegna implementata qui. Questa applicazione conferma solo che il contatto è stato registrato.

## 2.5 Tracciamento congiunto e verifica finale

Il punto 2 richiede di poter rispondere: chi lascia l'email è anche chi aggiunge al carrello?

- [x] email_capture contiene anon_id e session_id, senza indirizzo email o hash dell'indirizzo.
- [x] Distinguere placement=after_features e placement=after_pricing. Conservare footer nei report solo per lo storico.
- [x] Registrare add_to_cart solo quando il carrello viene aggiornato correttamente.
- [x] Includere SKU, quantità, valuta e importi necessari, senza dati personali.
- [x] Verificare email prima del carrello e carrello prima dell'email con lo stesso anon_id.
- [x] Preparare uno script o una query che colleghi le due conversioni per visitatore.
- [x] Verificare che ricaricamenti e interazioni ripetute non creino conversioni false.
- [x] Completare il controllo di consegna degli eventi durante la chiusura della scheda, coordinandolo con il punto 3 sugli analytics.
- [x] Documentare decisioni, limiti e verifiche nel README.
- [x] Eseguire build e test finali e predisporre le modifiche per un commit dedicato al punto 2.

## Verifiche disponibili

Dalla cartella starter:

```sh
npm run build
npm test -- --maxWorkers=2 --minWorkers=1
npm run report:conversions
npm run dev
```

Venticinque test automatici verificano identità, catalogo, carrello, iscrizioni, deduplicazione e report. Una prova aggiuntiva verifica due moduli senza duplicati nel footer, otto sezioni di distanza, ID HTML univoci, conferma condivisa e un singolo evento attribuito al primo form usato. Le prove browser coprono tutte le configurazioni, email prima del carrello e ordine inverso, focus, errori, persistenza, eventi con rete interrotta e chiusura effettiva della scheda. Le viste sono state controllate a 320, 390, 768 e 1440px. I record sintetici delle prove vengono rimossi dopo il controllo.

Assunzioni esplicite: lo stesso SKU incrementa la quantità; il contatore indica unità; il limite è 99 unità per SKU; Autopilot viene conteggiato una volta per unità Drift. La documentazione delle decisioni e dei limiti è in [POINT-2-DECISIONS.md](POINT-2-DECISIONS.md).

## Fuori da questo intervento

Il punto 2 è implementato e verificato. L’audit completo degli analytics, l’attribuzione UTM completa, bounce, scroll, gli esperimenti e l’analisi hero_ecap_v3 restano nei successivi punti della consegna. Non sono implementati checkout, pagamenti o invio di email.
