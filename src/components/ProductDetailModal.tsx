import { useState, useEffect } from 'react';
import { X, Plus, Sparkles, ArrowRight } from 'lucide-react';
import type { MenuItemDTO } from '../types.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface ProductDetailModalProps {
  item: MenuItemDTO | null;
  onClose: () => void;
  onAddToCart: (item: MenuItemDTO, grams: number) => void;
  onSelectSimilar: (item: MenuItemDTO) => void;
}

const WEIGHT_OPTIONS = [
  { grams: 1, discount: 1, label: '1 g' },
  { grams: 3, discount: 0.95, label: '3 g' },
  { grams: 5, discount: 0.9, label: '5 g' },
  { grams: 10, discount: 0.85, label: '10 g' },
];

export function formatEuro(cents: number): string {
  return `€${(cents / 100).toFixed(2).replace('.', ',')}`;
}

export function unitPriceCents(item: MenuItemDTO, grams: number): number {
  const opt = WEIGHT_OPTIONS.find((w) => w.grams === grams) ?? WEIGHT_OPTIONS[0];
  return Math.round(item.pricePerGramCents * opt.grams * opt.discount);
}

export function ProductDetailModal({
  item,
  onClose,
  onAddToCart,
  onSelectSimilar,
}: ProductDetailModalProps) {
  const [selectedGrams, setSelectedGrams] = useState(3);
  const [similarItems, setSimilarItems] = useState<MenuItemDTO[]>([]);
  const [loadingSimilar, setLoadingSimilar] = useState(false);
  const [similarError, setSimilarError] = useState('');

  useEffect(() => {
    setSelectedGrams(3);
    setSimilarItems([]);
    setSimilarError('');
  }, [item?.id]);

  if (!item) return null;

  const currentPriceCents = unitPriceCents(item, selectedGrams);

  const handleFindSimilar = async () => {
    setLoadingSimilar(true);
    setSimilarError('');
    try {
      const res = await fetch('/api/search/semantic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `${item.name} ${item.category} ${item.terpenes} ${item.notes}`,
          excludeId: item.id,
        }),
      });
      const data = (await res.json()) as { items?: MenuItemDTO[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Impossibile trovare abbinamenti.');
      setSimilarItems((data.items ?? []).slice(0, 3));
    } catch (err) {
      setSimilarError(err instanceof Error ? err.message : 'Errore nella ricerca affinità.');
    } finally {
      setLoadingSimilar(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1C1B18]/50 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[#F7F5F0] border border-[#E2DDD2] rounded-lg shadow-2xl grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Chiudi scheda prodotto"
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-[#F7F5F0]/90 border border-[#E2DDD2] flex items-center justify-center text-[#1C1B18] hover:bg-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="bg-white min-h-[280px] md:min-h-[460px] p-8 flex items-center justify-center border-b md:border-b-0 md:border-r border-[#EFECE5]">
          <ResilientImage
            src={item.imageUrl}
            alt={item.name}
            accentHex={item.accentHex}
            className="w-full h-full max-h-[380px] object-contain"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#69645A]">
              <span>{item.category === 'hash' ? 'Hash Artigianale' : 'Hemp Weed'}</span>
              <span aria-hidden="true">·</span>
              <span>{item.origin}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{item.potency}</span>
            </div>

            <div>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1B18] leading-tight">
                {item.name}
              </h2>
              <p className="mt-2 font-mono text-lg text-[#234232] tabular-nums">
                {formatEuro(currentPriceCents)}{' '}
                <span className="font-sans text-xs text-[#69645A]">
                  ({formatEuro(item.pricePerGramCents)}/g base)
                </span>
              </p>
            </div>

            <p className="text-[15px] leading-relaxed text-[#433F38]">{item.notes}</p>

            <div className="pt-3 border-t border-[#E2DDD2] space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#69645A]">Profilo Terpenico</span>
                <span className="text-right text-[#1C1B18]">{item.terpenes}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#69645A]">Lavorazione</span>
                <span className="text-right text-[#1C1B18]">{item.extractionMethod}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#69645A]">Disponibilità</span>
                <span className="text-right text-[#1C1B18]">
                  {item.available ? 'In atelier' : 'Esaurito'}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <span className="block text-xs text-[#69645A] mb-2">Formato peso</span>
              <div className="grid grid-cols-4 gap-2">
                {WEIGHT_OPTIONS.map((opt) => {
                  const active = selectedGrams === opt.grams;
                  return (
                    <button
                      key={opt.grams}
                      type="button"
                      onClick={() => setSelectedGrams(opt.grams)}
                      className={`py-2.5 px-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap tabular-nums ${
                        active
                          ? 'bg-[#234232] text-[#F7F5F0] border-[#234232]'
                          : 'bg-white text-[#1C1B18] border-[#E2DDD2] hover:border-[#9A7B4F]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <button
              type="button"
              disabled={!item.available}
              onClick={() => {
                if (!item.available) return;
                onAddToCart(item, selectedGrams);
                onClose();
              }}
              className="w-full py-3 px-5 rounded-md bg-[#234232] hover:bg-[#1A3326] disabled:bg-[#1C1B18] disabled:opacity-65 disabled:cursor-not-allowed text-[#F7F5F0] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              {item.available ? (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Aggiungi alla Borsa — {formatEuro(currentPriceCents)}</span>
                </>
              ) : (
                <span className="font-mono text-xs uppercase tracking-[0.2em]">Sold Out</span>
              )}
            </button>

            <div className="pt-3 border-t border-[#E2DDD2]">
              <button
                type="button"
                onClick={handleFindSimilar}
                disabled={loadingSimilar}
                className="text-xs font-medium text-[#234232] hover:text-[#1A3326] inline-flex items-center gap-1.5 underline underline-offset-4 disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{loadingSimilar ? 'Calcolo affinità...' : 'Trova lotti simili per aroma'}</span>
              </button>

              {similarError && <p className="mt-2 text-xs text-red-700">{similarError}</p>}

              {similarItems.length > 0 && (
                <div className="mt-3 space-y-2">
                  {similarItems.map((sim) => (
                    <button
                      key={sim.id}
                      type="button"
                      onClick={() => onSelectSimilar(sim)}
                      className="w-full flex items-center justify-between gap-3 py-2 px-3 rounded-md bg-white border border-[#E2DDD2] hover:border-[#234232] text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#1C1B18] truncate">{sim.name}</div>
                        <div className="text-xs text-[#69645A] truncate">
                          {sim.terpenes}
                          {typeof sim.similarityScore === 'number'
                            ? ` · Affinità ${Math.round(sim.similarityScore * 100)}%`
                            : ''}
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[#69645A] shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
