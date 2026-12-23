import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  role: text('role').notNull().default('customer'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const menuItems = pgTable('menu_items', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(), // 'hash' | 'weed'
  origin: text('origin').notNull(),
  potency: text('potency').notNull(),
  terpenes: text('terpenes').notNull(),
  notes: text('notes').notNull(),
  extractionMethod: text('extraction_method').notNull(),
  pricePerGramCents: integer('price_per_gram_cents').notNull(),
  available: boolean('available').notNull().default(true),
  isFeatured: boolean('is_featured').notNull().default(false),
  imageUrl: text('image_url').notNull(),
  accentHex: text('accent_hex').notNull().default('#234232'),
  embeddingJson: text('embedding_json'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const studioSettings = pgTable('studio_settings', {
  id: integer('id').primaryKey(),
  studioName: text('studio_name').notNull().default('OO Studio'),
  contactEmail: text('contact_email').notNull().default(''),
  telegramBotHandle: text('telegram_bot_handle').notNull().default(''),
  telegramDisplayLabel: text('telegram_display_label').notNull().default('Bot Telegram OO Studio'),
  welcomeNote: text('welcome_note')
    .notNull()
    .default('Selezione curata di fiori di canapa indoor e resine artigianali. Contattaci su Email o Telegram per disponibilità in tempo reale.'),
  cityLabel: text('city_label').notNull().default('Boutique Botanical Menu'),
  updatedByUid: text('updated_by_uid'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const menuOrders = pgTable('menu_orders', {
  id: serial('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  customerContact: text('customer_contact').notNull(),
  itemsJson: text('items_json').notNull(),
  totalCents: integer('total_cents').notNull(),
  channel: text('channel').notNull().default('telegram'), // 'email' | 'telegram' | 'copy'
  note: text('note').notNull().default(''),
  status: text('status').notNull().default('ricevuto'),
  userId: integer('user_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(menuOrders),
}));

export const menuOrdersRelations = relations(menuOrders, ({ one }) => ({
  customer: one(users, {
    fields: [menuOrders.userId],
    references: [users.id],
  }),
}));
