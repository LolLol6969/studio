export type MenuCategory = 'hash' | 'weed';

export interface MenuItemDTO {
  id: number;
  slug: string;
  name: string;
  category: MenuCategory;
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
  similarityScore?: number;
}

export interface StudioSettingsDTO {
  studioName: string;
  contactEmail: string;
  telegramBotHandle: string;
  telegramDisplayLabel: string;
  welcomeNote: string;
  cityLabel: string;
  updatedAt?: string | null;
}

export interface CartItem {
  item: MenuItemDTO;
  grams: number;
  quantity: number;
}

export interface CitationSource {
  url: string;
  title?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  modelUsed?: string;
  sources?: CitationSource[];
  timestamp: number;
}

export interface OrderReceipt {
  id: number;
  customerName: string;
  totalCents: number;
  channel: string;
  status: string;
  summaryText: string;
  createdAt: string;
}
