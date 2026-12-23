import { useState } from 'react';
import { X, Minus, Plus, Mail, Copy, Check, Trash2 } from 'lucide-react';
import type { CartItem, OrderReceipt } from '../types.ts';
import { formatEuro, unitPriceCents } from './ProductDetailModal.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  studioName: string;
  contactEmail: string;
  onUpdateQty: (productId: number, grams: number, delta: number) => void;
  onRemove: (productId: number, grams: number) => void;
  onClear: () => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  studioName,
  contactEmail,
  onUpdateQty,
  onRemove,
  onClear,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const totalCents = cart.reduce(
    (sum, line) => sum + unitPriceCents(line.item, line.grams) * line.quantity,
    0
  );

  const buildDraftSummary = () => {
    const lines = cart.map((line) => {
      const lineCents = unitPriceCents(line.item, line.grams) * line.quantity;
      return `- ${line.quantity}× ${line.item.name} (${line.grams}g) — ${formatEuro(lineCents)}`;
    });
    return [
      `${studioName} — Richiesta Menu`,
      customerName ? `Cliente: ${customerName}` : null,
      customerContact ? `Recapito: ${customerContact}` : null,
      '',
      ...lines,
      '',
      `Totale stimato: ${formatEuro(totalCents)}`,
      note ? `Note: ${note}` : null,
    ]
      .filter((x) => x !== null)
      .join('\n');
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Copia non riuscita: seleziona manualmente il riepilogo.');
    }
  };

  const handleSubmitOrder = async (channel: 'email' | 'copy') => {
    if (!customerName.trim()) {
      setError('Inserisci il tuo nome prima di inviare la richiesta.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerContact: customerContact.trim(),
          note: note.trim(),
          channel,
          items: cart.map((c) => ({
            productId: c.item.id,
            grams: c.grams,
            quantity: c.quantity,
          })),
        }),
      });
      const data = (await res.json()) as { receipt?: OrderReceipt; error?: string };
      if (!res.ok || !data.receipt) {
        throw new Error(data.error || 'Impossibile inviare la richiesta.');
      }
      setReceipt(data.receipt);
      onClear();

      if (channel === 'copy') {
        await handleCopy(data.receipt.summaryText);
      } else if (channel === 'email' && contactEmail) {
        const subject = encodeURIComponent(`${studioName} — Richiesta #${data.receipt.id}`);
        const body = encodeURIComponent(data.receipt.summaryText);
        window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Errore durante la conferma.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C1B18]/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Borsa OO Studio"
    >
      <aside
        className="w-full max-w-md h-full bg-[#F7F5F0] border-l border-[#E2DDD2] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-[#E2DDD2] flex items-center justify-between">
          <h2 className="font-serif text-2xl font-medium text-[#1C1B18]">La tua Borsa</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi borsa"
            className="w-9 h-9 rounded-md border border-[#E2DDD2] flex items-center justify-center text-[#1C1B18] hover:bg-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {receipt ? (
            <div className="p-5 rounded-lg bg-white border border-[#E2DDD2] space-y-4">
              <div className="text-xs text-[#234232] font-medium">
                Richiesta #{receipt.id} registrata
              </div>
              <p className="text-sm text-[#433F38]">
                Il riepilogo è pronto. Invialo direttamente via email o copialo qui sotto.
              </p>
              <pre className="p-3 rounded-md bg-[#F7F5F0] border border-[#E2DDD2] text-xs font-mono whitespace-pre-wrap text-[#1C1B18]">
                {receipt.summaryText}
              </pre>
              <div className="flex flex-col gap-2">
                <a
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent(
                    `${studioName} — Richiesta #${receipt.id}`
                  )}&body=${encodeURIComponent(receipt.summaryText)}`}
                  className="w-full py-2.5 px-4 rounded-md bg-[#234232] text-[#F7F5F0] text-xs font-medium inline-flex items-center justify-center gap-2 hover:bg-[#1A3326]"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Apri in Email ({contactEmail})</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopy(receipt.summaryText)}
                  className="w-full py-2.5 px-4 rounded-md border border-[#E2DDD2] bg-white text-[#1C1B18] text-xs font-medium inline-flex items-center justify-center gap-2 hover:bg-[#EFECE5]"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Riepilogo copiato' : 'Copia riepilogo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceipt(null)}
                  className="pt-2 text-xs text-[#69645A] hover:text-[#1C1B18] underline underline-offset-4"
                >
                  Nuova richiesta
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="font-serif text-xl text-[#1C1B18]">La borsa è vuota</p>
              <p className="text-sm text-[#69645A]">
                Seleziona un fiore o un hash dal menu per preparare la tua richiesta.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#E2DDD2]">
                {cart.map((line) => {
                  const unitCents = unitPriceCents(line.item, line.grams);
                  return (
                    <div
                      key={`${line.item.id}-${line.grams}`}
                      className="py-4 flex items-start gap-4"
                    >
                      <div className="w-16 h-16 rounded-md border border-[#E2DDD2] bg-white p-1.5 shrink-0 flex items-center justify-center overflow-hidden">
                        <ResilientImage
                          src={line.item.imageUrl}
                          alt={line.item.name}
                          accentHex={line.item.accentHex}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-medium text-[#1C1B18] truncate">
                            {line.item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemove(line.item.id, line.grams)}
                            aria-label={`Rimuovi ${line.item.name}`}
                            className="text-[#69645A] hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-[#69645A] mt-0.5 tabular-nums">
                          {line.grams} g · {formatEuro(unitCents)} cad.
                        </p>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#E2DDD2] rounded-md bg-white">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(line.item.id, line.grams, -1)}
                              aria-label="Diminuisci quantità"
                              className="w-8 h-8 flex items-center justify-center text-[#1C1B18] hover:bg-[#EFECE5]"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center text-xs font-mono tabular-nums">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(line.item.id, line.grams, 1)}
                              aria-label="Aumenta quantità"
                              className="w-8 h-8 flex items-center justify-center text-[#1C1B18] hover:bg-[#EFECE5]"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-mono text-sm text-[#1C1B18] tabular-nums">
                            {formatEuro(unitCents * line.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#E2DDD2] space-y-3">
                <h3 className="text-xs font-medium text-[#69645A]">Dettagli per la richiesta</h3>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Il tuo nome"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md bg-white border border-[#E2DDD2] text-[#1C1B18] placeholder:text-[#8E887C] focus:outline-none focus:border-[#234232]"
                />
                <input
                  type="text"
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                  placeholder="La tua email (opzionale)"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md bg-white border border-[#E2DDD2] text-[#1C1B18] placeholder:text-[#8E887C] focus:outline-none focus:border-[#234232]"
                />
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Note di consegna o domande"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md bg-white border border-[#E2DDD2] text-[#1C1B18] placeholder:text-[#8E887C] focus:outline-none focus:border-[#234232]"
                />
              </div>
            </>
          )}

          {error && <p className="text-xs text-red-700">{error}</p>}
        </div>

        {!receipt && cart.length > 0 && (
          <div className="px-6 py-5 border-t border-[#E2DDD2] bg-white space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#69645A]">Totale stimato</span>
              <span className="font-mono text-lg font-medium text-[#1C1B18] tabular-nums">
                {formatEuro(totalCents)}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitOrder('email')}
                className="w-full py-2.5 px-4 rounded-md bg-[#234232] hover:bg-[#1A3326] disabled:opacity-60 text-[#F7F5F0] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Invia richiesta via Email</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleCopy(buildDraftSummary())}
                className="py-2.5 px-3 rounded-md border border-[#E2DDD2] hover:border-[#234232] bg-white text-[#1C1B18] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiato' : 'Copia riepilogo'}</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
