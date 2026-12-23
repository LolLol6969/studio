import { ShoppingBag } from 'lucide-react';

interface HeaderProps {
  studioName: string;
  cartCount: number;
  onOpenCart: () => void;
}

export function Header({ studioName, cartCount, onOpenCart }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#F7F5F0]/95 backdrop-blur-sm border-b border-[#E2DDD2]">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-serif text-2xl font-semibold tracking-tight text-[#1C1B18] whitespace-nowrap shrink-0"
        >
          {studioName}
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm text-[#69645A]">
          <a
            href="#menu"
            className="hover:text-[#1C1B18] transition-colors whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4"
          >
            Menu
          </a>
          <a
            href="#contatti"
            className="hover:text-[#1C1B18] transition-colors whitespace-nowrap shrink-0 py-1 hover:underline underline-offset-4"
          >
            Contatti
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium tracking-wide text-[#F7F5F0] bg-[#234232] hover:bg-[#1A3326] transition-colors rounded-md whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#234232]"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span className="tabular-nums">Borsa ({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
