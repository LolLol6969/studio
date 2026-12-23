import { useEffect } from 'react';
import { X } from 'lucide-react';

export type LegalDocType = 'privacy' | 'cookies' | 'terms';

interface LegalModalProps {
  activeDoc: LegalDocType | null;
  contactEmail: string;
  studioName: string;
  onChangeDoc: (doc: LegalDocType) => void;
  onClose: () => void;
}

const DOC_TABS: { id: LegalDocType; label: string }[] = [
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'cookies', label: 'Cookie Policy' },
  { id: 'terms', label: 'Termini e Condizioni' },
];

export function LegalModal({
  activeDoc,
  contactEmail,
  studioName,
  onChangeDoc,
  onClose,
}: LegalModalProps) {
  useEffect(() => {
    if (!activeDoc) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeDoc, onClose]);

  if (!activeDoc) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1C1B18]/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={DOC_TABS.find((t) => t.id === activeDoc)?.label ?? 'Documenti legali'}
    >
      <div
        className="relative w-full max-w-3xl max-h-[88vh] flex flex-col bg-[#F7F5F0] border border-[#E2DDD2] rounded-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-5 pb-4 border-b border-[#E2DDD2] flex items-center justify-between gap-4 bg-[#F7F5F0]">
          <div className="flex flex-wrap items-center gap-2">
            {DOC_TABS.map((tab) => {
              const active = activeDoc === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeDoc(tab.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#234232] text-[#F7F5F0]'
                      : 'bg-[#EFECE5] text-[#69645A] hover:text-[#1C1B18]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi documento legale"
            className="w-9 h-9 shrink-0 rounded-full bg-white border border-[#E2DDD2] flex items-center justify-center text-[#1C1B18] hover:bg-[#EFECE5] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-sm leading-relaxed text-[#433F38]">
          {activeDoc === 'privacy' && (
            <>
              <div>
                <h2 className="font-serif text-3xl font-medium text-[#1C1B18]">Privacy Policy</h2>
                <p className="mt-1 text-xs text-[#69645A]">
                  Informativa ai sensi del Regolamento (UE) 2016/679 (GDPR) · Ultimo aggiornamento:
                  Dicembre 2026
                </p>
              </div>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">1. Titolare del trattamento</h3>
                <p>
                  Il titolare del trattamento dei dati è <strong>{studioName}</strong>. Per
                  qualsiasi richiesta relativa ai dati personali è possibile scrivere a{' '}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-[#234232] underline underline-offset-4"
                  >
                    {contactEmail}
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">2. Dati raccolti</h3>
                <p>
                  La semplice navigazione sul menu non richiede registrazione né raccoglie dati
                  personali identificativi. Eventuali dati (come nome, indirizzo email e contenuto
                  della richiesta) vengono trattati esclusivamente quando l’utente sceglie di
                  contattare direttamente {studioName} via email.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">3. Finalità e base giuridica</h3>
                <p>
                  I dati inviati spontaneamente via email vengono utilizzati solo per rispondere a
                  richieste informative sulla disponibilità dei prodotti e sulle condizioni
                  commerciali (art. 6, par. 1, lett. b e f GDPR). Non vengono ceduti a terzi né
                  utilizzati per attività di profilazione o marketing automatizzato.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">4. Conservazione dei dati</h3>
                <p>
                  La corrispondenza email viene conservata per il tempo strettamente necessario a
                  evadere la richiesta e adempiere agli eventuali obblighi di legge vigenti.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">5. Diritti dell’interessato</h3>
                <p>
                  In ogni momento è possibile richiedere accesso, rettifica, cancellazione,
                  limitazione o opposizione al trattamento dei propri dati (artt. 15–22 GDPR)
                  scrivendo a{' '}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-[#234232] underline underline-offset-4"
                  >
                    {contactEmail}
                  </a>
                  . Resta salvo il diritto di proporre reclamo al Garante per la protezione dei dati
                  personali.
                </p>
              </section>
            </>
          )}

          {activeDoc === 'cookies' && (
            <>
              <div>
                <h2 className="font-serif text-3xl font-medium text-[#1C1B18]">Cookie Policy</h2>
                <p className="mt-1 text-xs text-[#69645A]">
                  Informativa sull’uso dei cookie e tecnologie simili · Ultimo aggiornamento:
                  Dicembre 2026
                </p>
              </div>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">1. Cosa sono i cookie</h3>
                <p>
                  I cookie sono piccoli file di testo che i siti web memorizzano nel browser
                  dell’utente per garantire il corretto funzionamento delle pagine e migliorare
                  l’esperienza di navigazione.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">2. Cookie utilizzati da questo sito</h3>
                <p>
                  {studioName} utilizza esclusivamente cookie tecnici strettamente necessari
                  all’erogazione del servizio (ad esempio per il caricamento delle risorse grafiche e
                  la gestione della navigazione). <strong>Non</strong> vengono utilizzati cookie di
                  profilazione pubblicitaria né tracker di marketing di terze parti.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">3. Risorse esterne</h3>
                <p>
                  Per la resa tipografica possono essere caricati font web tramite Google Fonts, che
                  potrebbe ricevere dati tecnici di connessione (come indirizzo IP e browser) secondo
                  la propria informativa privacy.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">4. Gestione dei cookie</h3>
                <p>
                  L’utente può disabilitare o eliminare i cookie in qualsiasi momento dalle
                  impostazioni del proprio browser (Chrome, Safari, Firefox, Edge). Per domande
                  scrivere a{' '}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-[#234232] underline underline-offset-4"
                  >
                    {contactEmail}
                  </a>
                  .
                </p>
              </section>
            </>
          )}

          {activeDoc === 'terms' && (
            <>
              <div>
                <h2 className="font-serif text-3xl font-medium text-[#1C1B18]">
                  Termini e Condizioni
                </h2>
                <p className="mt-1 text-xs text-[#69645A]">
                  Condizioni di utilizzo del catalogo online · Ultimo aggiornamento: Dicembre 2026
                </p>
              </div>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">1. Oggetto e natura del sito</h3>
                <p>
                  Questo sito costituisce un catalogo botanico informativo curato da{' '}
                  <strong>{studioName}</strong>. Le schede prodotto, le immagini e i prezzi hanno
                  scopo illustrativo e non costituiscono offerta vincolante né transazione di
                  e-commerce automatico.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">2. Requisiti di età e conformità</h3>
                <p>
                  La consultazione e le eventuali richieste di informazioni sono riservate
                  esclusivamente a soggetti maggiorenni (18+) nel rispetto delle normative vigenti
                  nel Paese di residenza. I prodotti presenti nel menu sono indicati come conformi
                  alle leggi applicabili.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">3. Disponibilità dei prodotti</h3>
                <p>
                  I lotti contrassegnati come <strong>Sold Out</strong> non sono attualmente
                  disponibili né ordinabili. Eventuali aggiornamenti futuri possono essere richiesti
                  via email a{' '}
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-[#234232] underline underline-offset-4"
                  >
                    {contactEmail}
                  </a>
                  .
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">4. Proprietà intellettuale</h3>
                <p>
                  Testi, grafiche, marchio e immagini presenti sul sito appartengono a {studioName}{' '}
                  o ai rispettivi aventi diritto e non possono essere riprodotti senza
                  autorizzazione.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-medium text-[#1C1B18]">5. Modifiche ai termini</h3>
                <p>
                  {studioName} si riserva di aggiornare i presenti Termini e Condizioni in qualsiasi
                  momento pubblicando la versione rivista in questa sezione.
                </p>
              </section>
            </>
          )}

          <p className="pt-4 border-t border-[#E2DDD2] text-xs text-[#69645A]">
            Nota: questo testo è un modello informativo standard. Prima della pubblicazione
            definitiva verifica e completa i dati anagrafici e fiscali del titolare (nome completo,
            sede legale, eventuale P.IVA) secondo la normativa applicabile.
          </p>
        </div>
      </div>
    </div>
  );
}
