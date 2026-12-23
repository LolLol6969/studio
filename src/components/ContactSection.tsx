import { useState } from 'react';
import { Mail, Copy, Check } from 'lucide-react';

interface ContactSectionProps {
  contactEmail: string;
}

export function ContactSection({ contactEmail }: ContactSectionProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(contactEmail);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <section id="contatti" className="max-w-6xl mx-auto px-6 py-20 border-t border-[#E2DDD2]">
      <div className="max-w-xl mx-auto text-center space-y-6">
        <div className="space-y-2">
          <p className="text-xs text-[#69645A]">Contatti</p>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1B18]">
            Scrivici via Email
          </h2>
        </div>

        <div className="p-8 rounded-lg bg-white border border-[#E2DDD2] flex flex-col items-center gap-5">
          <div className="inline-flex items-center gap-2 text-xs text-[#69645A]">
            <Mail className="w-4 h-4 text-[#234232]" strokeWidth={1.6} />
            <span>Email diretta</span>
          </div>

          <a
            href={`mailto:${contactEmail}`}
            className="font-serif text-2xl sm:text-3xl text-[#1C1B18] hover:text-[#234232] transition-colors break-all"
          >
            {contactEmail}
          </a>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href={`mailto:${contactEmail}`}
              className="px-5 py-2.5 rounded-md bg-[#234232] hover:bg-[#1A3326] text-[#F7F5F0] text-xs font-medium transition-colors"
            >
              Scrivi ora
            </a>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="px-4 py-2.5 rounded-md border border-[#E2DDD2] text-xs font-medium text-[#1C1B18] inline-flex items-center gap-1.5 hover:bg-[#EFECE5] transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiata' : 'Copia email'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
