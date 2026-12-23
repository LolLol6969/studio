export interface SeedMenuItem {
  slug: string;
  name: string;
  category: 'hash' | 'weed';
  origin: string;
  potency: string;
  terpenes: string;
  notes: string;
  extractionMethod: string;
  pricePerGramCents: number;
  available: boolean;
  isFeatured: boolean;
  imageUrl: string;
  accentHex: string;
  sortOrder: number;
}

export const HERO_IMAGE_URL = '/src/assets/images/hero_oo_studio_1797935629496.jpg';

export const CONTACT_EMAIL = 'orlandobusiness25@gmail.com';

export const SEED_MENU_ITEMS: SeedMenuItem[] = [
  {
    slug: 'piatella-cold-cure',
    name: 'Piatella Cold Cure',
    category: 'hash',
    origin: 'Selezione Atelier',
    potency: '~60% Blend',
    terpenes: 'Mircene · Cariofillene · Limonene',
    notes:
      'Stagionatura a freddo dalla consistenza chiara, burrosa e stratificata. Profilo aromatico morbido con note di agrumi maturi, resina dolce e spezie delicate.',
    extractionMethod: 'Cold-Cure Ice Water',
    pricePerGramCents: 1800,
    available: false,
    isFeatured: true,
    imageUrl: '/src/assets/images/clean_piatella_only_1798055996707.jpg',
    accentHex: '#C4A662',
    sortOrder: 1,
  },
  {
    slug: 'moroccan-reserve',
    name: 'Moroccan Reserve',
    category: 'hash',
    origin: 'Lotto Tradizionale',
    potency: '~48% Blend',
    terpenes: 'Pinene · Umulene · Cariofillene',
    notes:
      'Panetto scuro e compatto lavorato secondo tradizione marocchina. Texture piena e profumo intenso di legno di cedro, pepe nero e terra calda.',
    extractionMethod: 'Pressatura Classica',
    pricePerGramCents: 1300,
    available: false,
    isFeatured: true,
    imageUrl: '/src/assets/images/clean_moroccan_only_1798055998049.jpg',
    accentHex: '#40342A',
    sortOrder: 2,
  },
  {
    slug: 'dry-sift-gold',
    name: 'Dry Sift Gold',
    category: 'hash',
    origin: 'Micro-Lotto Dry',
    potency: '~52% Blend',
    terpenes: 'Limonene · Pinene · Terpinolene',
    notes:
      'Ovetto di hash scuro dal cuore dorato e friabile ottenuto con setacciatura a secco. Bouquet pulito con accenni di pino balsamico e spezie leggere.',
    extractionMethod: 'Dry Sift Selezionato',
    pricePerGramCents: 1600,
    available: false,
    isFeatured: true,
    imageUrl: '/src/assets/images/clean_drysift_only_1798055999678.jpg',
    accentHex: '#8C6B32',
    sortOrder: 3,
  },
  {
    slug: 'bubble-gum-indoor',
    name: 'Bubble Gum Indoor',
    category: 'weed',
    origin: 'Coltivazione Indoor',
    potency: '~46% Blend',
    terpenes: 'Mircene · Limonene · Linalolo',
    notes:
      'Cime dense color verde oliva ricoperte di tricomi cristallini. Aroma dolce e vellutato con note di frutta matura, vaniglia e leggere sfumature floreali.',
    extractionMethod: 'Slow Cure 30 Giorni',
    pricePerGramCents: 1400,
    available: false,
    isFeatured: true,
    imageUrl: '/src/assets/images/clean_bubblegum_only_1798055997795.jpg',
    accentHex: '#4D613B',
    sortOrder: 4,
  },
  {
    slug: 'green-crack-craft',
    name: 'Green Crack Craft',
    category: 'weed',
    origin: 'Indoor Small Batch',
    potency: '~50% Blend',
    terpenes: 'Terpinolene · Cariofillene · Limonene',
    notes:
      'Fiori compatti dai riflessi viola scuro e pistilli ramati vivaci. Carattere deciso e fruttato con note di mango, agrumi freschi ed erbe mediterranee.',
    extractionMethod: 'Trimming a Mano',
    pricePerGramCents: 1500,
    available: false,
    isFeatured: true,
    imageUrl: '/src/assets/images/clean_greencrack_only_1798055998510.jpg',
    accentHex: '#4E3D4B',
    sortOrder: 5,
  },
];
