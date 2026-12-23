import { asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { menuItems, menuOrders, studioSettings, users } from './schema.ts';
import { SEED_MENU_ITEMS } from '../data/seedCatalog.ts';

export async function upsertUser(uid: string, email: string, initialAdminEmail: string) {
  try {
    const isInitialAdmin = email.toLowerCase() === initialAdminEmail.toLowerCase();
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        role: isInitialAdmin ? 'admin' : 'customer',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: isInitialAdmin ? { email, role: 'admin' } : { email },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Impossibile aggiornare il profilo utente.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Errore nel recupero dell’utente.', { cause: error });
  }
}

export async function ensureSeededMenu() {
  try {
    const existing = await db.select({ id: menuItems.id }).from(menuItems).limit(1);
    if (existing.length === 0) {
      await db
        .insert(menuItems)
        .values(
          SEED_MENU_ITEMS.map((item) => ({
            slug: item.slug,
            name: item.name,
            category: item.category,
            origin: item.origin,
            potency: item.potency,
            terpenes: item.terpenes,
            notes: item.notes,
            extractionMethod: item.extractionMethod,
            pricePerGramCents: item.pricePerGramCents,
            available: item.available,
            isFeatured: item.isFeatured,
            imageUrl: item.imageUrl,
            accentHex: item.accentHex,
            sortOrder: item.sortOrder,
          }))
        )
        .onConflictDoNothing({ target: menuItems.slug });
    }

    const settingsRows = await db
      .select({ id: studioSettings.id })
      .from(studioSettings)
      .where(eq(studioSettings.id, 1))
      .limit(1);

    if (settingsRows.length === 0) {
      await db
        .insert(studioSettings)
        .values({
          id: 1,
          studioName: 'OO Studio',
          contactEmail: 'orlandobusiness25@gmail.com',
          telegramBotHandle: '',
          telegramDisplayLabel: '',
          welcomeNote:
            'Selezione curata di fiori di canapa indoor e resine artigianali. Scrivici via email per disponibilità aggiornate.',
          cityLabel: 'Boutique Botanical Menu',
        })
        .onConflictDoNothing({ target: studioSettings.id });
    }
  } catch (error) {
    console.error('Database seed failed:', error);
    throw new Error('Impossibile inizializzare il menu nel database.', { cause: error });
  }
}

export async function listMenuItems() {
  try {
    return await db
      .select({
        id: menuItems.id,
        slug: menuItems.slug,
        name: menuItems.name,
        category: menuItems.category,
        origin: menuItems.origin,
        potency: menuItems.potency,
        terpenes: menuItems.terpenes,
        notes: menuItems.notes,
        extractionMethod: menuItems.extractionMethod,
        pricePerGramCents: menuItems.pricePerGramCents,
        available: menuItems.available,
        isFeatured: menuItems.isFeatured,
        imageUrl: menuItems.imageUrl,
        accentHex: menuItems.accentHex,
        sortOrder: menuItems.sortOrder,
        embeddingJson: menuItems.embeddingJson,
      })
      .from(menuItems)
      .orderBy(asc(menuItems.sortOrder), asc(menuItems.id));
  } catch (error) {
    console.error('Database listMenuItems failed:', error);
    throw new Error('Errore nel caricamento del menu.', { cause: error });
  }
}

export async function createMenuItem(data: {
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
}) {
  try {
    const inserted = await db.insert(menuItems).values(data).returning();
    return inserted[0];
  } catch (error) {
    console.error('Database createMenuItem failed:', error);
    throw new Error('Impossibile salvare il nuovo prodotto.', { cause: error });
  }
}

export async function updateMenuItem(
  id: number,
  data: Partial<{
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
    embeddingJson: string | null;
    sortOrder: number;
  }>
) {
  try {
    const updated = await db
      .update(menuItems)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(menuItems.id, id))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('Database updateMenuItem failed:', error);
    throw new Error('Impossibile aggiornare il prodotto.', { cause: error });
  }
}

export async function deleteMenuItem(id: number) {
  try {
    const deleted = await db.delete(menuItems).where(eq(menuItems.id, id)).returning({ id: menuItems.id });
    return deleted[0] ?? null;
  } catch (error) {
    console.error('Database deleteMenuItem failed:', error);
    throw new Error('Impossibile eliminare il prodotto.', { cause: error });
  }
}

export async function getStudioSettings() {
  try {
    const rows = await db
      .select({
        studioName: studioSettings.studioName,
        contactEmail: studioSettings.contactEmail,
        telegramBotHandle: studioSettings.telegramBotHandle,
        telegramDisplayLabel: studioSettings.telegramDisplayLabel,
        welcomeNote: studioSettings.welcomeNote,
        cityLabel: studioSettings.cityLabel,
        updatedAt: studioSettings.updatedAt,
      })
      .from(studioSettings)
      .where(eq(studioSettings.id, 1))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database getStudioSettings failed:', error);
    throw new Error('Errore nel caricamento delle impostazioni contatti.', { cause: error });
  }
}

export async function saveStudioSettings(data: {
  studioName: string;
  contactEmail: string;
  telegramBotHandle: string;
  telegramDisplayLabel: string;
  welcomeNote: string;
  cityLabel: string;
  updatedByUid: string;
}) {
  try {
    const rows = await db
      .insert(studioSettings)
      .values({
        id: 1,
        ...data,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: studioSettings.id,
        set: {
          ...data,
          updatedAt: new Date(),
        },
      })
      .returning({
        studioName: studioSettings.studioName,
        contactEmail: studioSettings.contactEmail,
        telegramBotHandle: studioSettings.telegramBotHandle,
        telegramDisplayLabel: studioSettings.telegramDisplayLabel,
        welcomeNote: studioSettings.welcomeNote,
        cityLabel: studioSettings.cityLabel,
        updatedAt: studioSettings.updatedAt,
      });
    return rows[0];
  } catch (error) {
    console.error('Database saveStudioSettings failed:', error);
    throw new Error('Impossibile salvare le impostazioni contatti.', { cause: error });
  }
}

export async function createMenuOrder(data: {
  customerName: string;
  customerContact: string;
  itemsJson: string;
  totalCents: number;
  channel: string;
  note: string;
  userId?: number | null;
}) {
  try {
    const inserted = await db
      .insert(menuOrders)
      .values({
        customerName: data.customerName,
        customerContact: data.customerContact,
        itemsJson: data.itemsJson,
        totalCents: data.totalCents,
        channel: data.channel,
        note: data.note,
        status: 'ricevuto',
        userId: data.userId ?? null,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database createMenuOrder failed:', error);
    throw new Error('Impossibile registrare la richiesta d’ordine.', { cause: error });
  }
}

export async function listRecentOrders() {
  try {
    return await db
      .select({
        id: menuOrders.id,
        customerName: menuOrders.customerName,
        customerContact: menuOrders.customerContact,
        itemsJson: menuOrders.itemsJson,
        totalCents: menuOrders.totalCents,
        channel: menuOrders.channel,
        note: menuOrders.note,
        status: menuOrders.status,
        createdAt: menuOrders.createdAt,
      })
      .from(menuOrders)
      .orderBy(desc(menuOrders.createdAt))
      .limit(25);
  } catch (error) {
    console.error('Database listRecentOrders failed:', error);
    throw new Error('Errore nel recupero delle richieste.', { cause: error });
  }
}
