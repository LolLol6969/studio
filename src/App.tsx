import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, Plus, Search, X } from 'lucide-react';
import type { CartItem, MenuItemDTO } from './types.ts';
import { CONTACT_EMAIL } from './data/seedCatalog.ts';
import { Header } from './components/Header.tsx';
import { ResilientImage } from './components/ResilientImage.tsx';
import { ProductDetailModal, formatEuro } from './components/ProductDetailModal.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { ContactSection } from './components/ContactSection.tsx';
import { LegalModal, type LegalDocType } from './components/LegalModal.tsx';

type CategoryFilter = 'all' | 'hash' | 'weed';

const STUDIO_NAME = 'OO Studio';

export default function App() {
  const [menuItems, setMenuItems] = useState<MenuItemDTO[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState('');

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [semanticRanking, setSemanticRanking] = useState<MenuItemDTO[] | null>(null);
  const [searchingSemantic, setSearchingSemantic] = useState(false);
  const [searchError, setSearchError] = useState('');

  const [selectedProduct, setSelectedProduct] = useState<MenuItemDTO | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);

  const fetchMenu = useCallback(async () => {
    setLoadingMenu(true);
    setMenuError('');
    try {
      const res = await fetch('/api/menu');
      const data = (await res.json()) as { items?: MenuItemDTO[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Impossibile caricare il menu.');
      setMenuItems(data.items ?? []);
    } catch (err) {
      setMenuError(err instanceof Error ? err.message : 'Errore nel caricamento del menu.');
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    void fetchMenu();
  }, [fetchMenu]);

  const handleSemanticSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSemanticRanking(null);
      setSearchError('');
      return;
    }
    setSearchingSemantic(true);
    setSearchError('');
    try {
      const res = await fetch('/api/search/semantic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = (await res.json()) as { items?: MenuItemDTO[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'Errore nella ricerca per aroma.');
      setSemanticRanking(data.items ?? []);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Ricerca non disponibile.');
    } finally {
      setSearchingSemantic(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSemanticRanking(null);
    setSearchError('');
  };

  const visibleItems = useMemo(() => {
    const base = semanticRanking ?? menuItems;
    return base.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!semanticRanking && searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.terpenes.toLowerCase().includes(q) ||
          item.notes.toLowerCase().includes(q) ||
          item.extractionMethod.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menuItems, semanticRanking, category, searchQuery]);

  const handleAddToCart = (item: MenuItemDTO, grams: number) => {
    if (!item.available) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id && c.grams === grams);
      if (existing) {
        return prev.map((c) =>
          c.item.id === item.id && c.grams === grams ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { item, grams, quantity: 1 }];
    });
    setCartOpen(true);
  };

  const handleUpdateQty = (productId: number, grams: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.item.id === productId && c.grams === grams
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: number, grams: number) => {
    setCart((prev) => prev.filter((c) => !(c.item.id === productId && c.grams === grams)));
  };

  const cartCount = cart.reduce((sum, c) => sum + c.quantity, 0);

  return (
    <div id="top" className="min-h-screen bg-[#F7F5F0] text-[#1C1B18]">
      <Header
        studioName={STUDIO_NAME}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main>
        {/* HERO */}
        <section className="max-w-6xl mx-auto px-6 pt-12 pb-16 sm:pt-16 sm:pb-24">
          <div className="max-w-2xl flex flex-col gap-8">
            <div>
              <h1 className="font-serif text-5xl sm:text-6xl font-medium tracking-tight leading-[1.06] text-[#1C1B18]">
                Selezione botanica curata da {STUDIO_NAME}.
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href="#menu"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#234232] hover:bg-[#1A3326] text-[#F7F5F0] text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>Esplora il Menu</span>
                <ArrowDownRight className="w-4 h-4" />
              </a>
              <a
                href="#contatti"
                className="text-sm text-[#1C1B18] hover:text-[#234232] underline underline-offset-4 whitespace-nowrap"
              >
                Contatti
              </a>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-[#E2DDD2] grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm">
            <div>
              <div className="font-mono text-lg text-[#1C1B18] tabular-nums">
                {menuItems.filter((m) => m.category === 'hash').length || 3}
              </div>
              <div className="text-xs text-[#69645A]">Varietà Hash</div>
            </div>
            <div>
              <div className="font-mono text-lg text-[#1C1B18] tabular-nums">
                {menuItems.filter((m) => m.category === 'weed').length || 2}
              </div>
              <div className="text-xs text-[#69645A]">Fiori Hemp Weed</div>
            </div>
            <div>
              <div className="font-mono text-lg text-[#1C1B18] tabular-nums">1 – 10 g</div>
              <div className="text-xs text-[#69645A]">Formati disponibili</div>
            </div>
            <div>
              <div className="font-serif text-lg text-[#1C1B18]">Ordine diretto</div>
              <div className="text-xs text-[#69645A]">Via Email</div>
            </div>
          </div>
        </section>

        {/* MENU CATALOG */}
        <section id="menu" className="max-w-6xl mx-auto px-6 py-20 border-t border-[#E2DDD2]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs text-[#69645A] mb-2">Catalogo attuale</p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1B18]">
                Il Menu
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EFECE5] border border-[#E2DDD2]">
                {(
                  [
                    ['all', 'Tutti'],
                    ['hash', 'Hash'],
                    ['weed', 'Hemp Weed'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      category === key
                        ? 'bg-white text-[#1C1B18] shadow-sm'
                        : 'text-[#69645A] hover:text-[#1C1B18]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSemanticSearch} className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-[#69645A] absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (!e.target.value.trim()) setSemanticRanking(null);
                  }}
                  placeholder="Cerca aroma (es. agrumi, dolce)..."
                  className="w-full sm:w-64 pl-9 pr-8 py-2 text-xs rounded-md bg-white border border-[#E2DDD2] text-[#1C1B18] placeholder:text-[#8E887C] focus:outline-none focus:border-[#234232]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Azzera ricerca"
                    className="absolute right-2.5 text-[#69645A] hover:text-[#1C1B18]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>
            </div>
          </div>

          {semanticRanking && (
            <div className="mb-6 flex items-center justify-between text-xs text-[#234232]">
              <span>Ordinamento per affinità aromatica su “{searchQuery}”.</span>
              <button
                type="button"
                onClick={clearSearch}
                className="underline underline-offset-4 hover:text-[#1A3326]"
              >
                Ripristina ordine
              </button>
            </div>
          )}

          {searchingSemantic && (
            <p className="mb-6 text-xs text-[#69645A]">Confronto profili terpenici in corso...</p>
          )}
          {searchError && <p className="mb-6 text-xs text-red-700">{searchError}</p>}
          {menuError && <p className="mb-6 text-sm text-red-700">{menuError}</p>}

          {loadingMenu ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className="h-[360px] rounded-lg bg-[#EFECE5] border border-[#E2DDD2] animate-pulse"
                />
              ))}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="py-16 text-center rounded-lg border border-[#E2DDD2] bg-white">
              <p className="font-serif text-2xl text-[#1C1B18]">Nessun lotto trovato</p>
              <p className="text-sm text-[#69645A] mt-2">
                Prova a cambiare filtro o azzerare la ricerca.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {visibleItems.map((item) => {
                const isSoldOut = !item.available;
                return (
                  <article
                    key={item.id}
                    aria-disabled={isSoldOut || undefined}
                    onClick={() => {
                      if (!isSoldOut) setSelectedProduct(item);
                    }}
                    className={`relative rounded-lg bg-white border border-[#E2DDD2] overflow-hidden flex flex-col ${
                      isSoldOut
                        ? 'cursor-not-allowed select-none'
                        : 'group cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md'
                    }`}
                  >
                    <div className="aspect-[4/3] bg-white p-5 flex items-center justify-center overflow-hidden border-b border-[#F2EFE8]">
                      <ResilientImage
                        src={item.imageUrl}
                        alt={item.name}
                        accentHex={item.accentHex}
                        className={`w-full h-full object-contain transition-transform duration-500 ${
                          isSoldOut ? '' : 'group-hover:scale-[1.04]'
                        }`}
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs text-[#69645A]">
                          <span>{item.category === 'hash' ? 'Hash' : 'Hemp Weed'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{item.potency}</span>
                          {typeof item.similarityScore === 'number' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#234232] font-mono tabular-nums">
                                {Math.round(item.similarityScore * 100)}%
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1.5 font-serif text-2xl font-medium text-[#1C1B18] leading-snug">
                          {item.name}
                        </h3>
                        <p className="mt-1 text-xs text-[#69645A] truncate">{item.terpenes}</p>
                      </div>

                      <div className="pt-3 border-t border-[#EFECE5] flex items-center justify-between gap-3">
                        <span className="font-mono text-sm text-[#1C1B18] tabular-nums">
                          {formatEuro(item.pricePerGramCents)}{' '}
                          <span className="font-sans text-xs text-[#69645A]">/ g</span>
                        </span>
                        <button
                          type="button"
                          disabled={isSoldOut}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isSoldOut) handleAddToCart(item, 3);
                          }}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap transition-colors ${
                            isSoldOut
                              ? 'bg-white border-[#E2DDD2] text-[#1C1B18] cursor-not-allowed'
                              : 'bg-[#F7F5F0] border-[#E2DDD2] text-[#1C1B18] hover:bg-[#234232] hover:text-[#F7F5F0] hover:border-[#234232]'
                          }`}
                        >
                          {!isSoldOut && <Plus className="w-3.5 h-3.5" />}
                          <span>{isSoldOut ? 'Sold Out' : 'Aggiungi'}</span>
                        </button>
                      </div>
                    </div>

                    {isSoldOut && (
                      <div
                        className="absolute inset-0 z-10 flex items-center justify-center bg-transparent cursor-not-allowed"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`${item.name} Sold Out`}
                      >
                        <span className="px-6 py-2.5 rounded-sm bg-[#1C1B18] text-[#F7F5F0] font-mono text-xs font-medium uppercase tracking-[0.22em] shadow-sm">
                          Sold Out
                        </span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* CONTATTI (solo email) */}
        <ContactSection contactEmail={CONTACT_EMAIL} />
      </main>

      <footer className="border-t border-[#E2DDD2] bg-[#EFECE5]/60">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col gap-5 text-xs text-[#69645A]">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="font-serif text-base text-[#1C1B18]">{STUDIO_NAME}</span>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <a href="#menu" className="hover:text-[#1C1B18]">
                Menu
              </a>
              <a href="#contatti" className="hover:text-[#1C1B18]">
                Contatti
              </a>
              <button
                type="button"
                onClick={() => setLegalDoc('privacy')}
                className="hover:text-[#1C1B18] underline-offset-4 hover:underline"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('cookies')}
                className="hover:text-[#1C1B18] underline-offset-4 hover:underline"
              >
                Cookie Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalDoc('terms')}
                className="hover:text-[#1C1B18] underline-offset-4 hover:underline"
              >
                Termini e Condizioni
              </button>
            </div>
            <span>Menu botanico · Prodotti conformi alle normative vigenti</span>
          </div>
        </div>
      </footer>

      <ProductDetailModal
        item={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onSelectSimilar={(sim) => setSelectedProduct(sim)}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        studioName={STUDIO_NAME}
        contactEmail={CONTACT_EMAIL}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCartItem}
        onClear={() => setCart([])}
      />

      <LegalModal
        activeDoc={legalDoc}
        contactEmail={CONTACT_EMAIL}
        studioName={STUDIO_NAME}
        onChangeDoc={(doc) => setLegalDoc(doc)}
        onClose={() => setLegalDoc(null)}
      />
    </div>
  );
}
