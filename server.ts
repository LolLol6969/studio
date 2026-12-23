import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, type WebSocket } from 'ws';
import { Modality, type LiveServerMessage } from '@google/genai';
import {
  createMenuItem,
  createMenuOrder,
  deleteMenuItem,
  ensureSeededMenu,
  getStudioSettings,
  getUserByUid,
  listMenuItems,
  listRecentOrders,
  saveStudioSettings,
  updateMenuItem,
  upsertUser,
} from './src/db/repository.ts';
import { INITIAL_ADMIN_EMAIL, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  ai,
  cosineSimilarity,
  extractCitationsFromInteraction,
  extractTextFromInteraction,
  formatGeminiError,
  liveAi,
} from './src/lib/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '4mb' }));

// Lazy one-time seed promise (no eager startup DB probe)
let seedPromise: Promise<void> | null = null;
function ensureReady(): Promise<void> {
  if (!seedPromise) {
    seedPromise = ensureSeededMenu().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function isAdminUser(uid: string, email: string | undefined): Promise<boolean> {
  if (email && email.toLowerCase() === INITIAL_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const user = await getUserByUid(uid);
  return user?.role === 'admin';
}

function sanitizeImageUrl(url: string): string {
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/')) return trimmed;
  if (trimmed.startsWith('data:image/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString();
  } catch {
    // Fallback below
  }
  return '/src/assets/images/clean_piatella_only_1798055996707.jpg';
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || `item-${Date.now()}`
  );
}

// ---------------------------------------------------------------------------
// Auth helper route
// ---------------------------------------------------------------------------
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const user = await upsertUser(uid, email, INITIAL_ADMIN_EMAIL);
    res.json({
      uid: user.uid,
      email: user.email,
      role: user.role,
      isAdmin: user.role === 'admin',
    });
  } catch (err) {
    console.error('GET /api/auth/me error:', err);
    res.status(500).json({ error: 'Errore nel controllo sessione.' });
  }
});

// ---------------------------------------------------------------------------
// Menu Catalog (Cloud SQL PostgreSQL)
// ---------------------------------------------------------------------------
app.get('/api/menu', async (_req: Request, res: Response) => {
  try {
    await ensureReady();
    const rows = await listMenuItems();
    res.json({
      items: rows.map(({ embeddingJson: _emb, ...rest }) => rest),
    });
  } catch (err) {
    console.error('GET /api/menu error:', err);
    const message = err instanceof Error ? err.message : 'Errore nel caricamento del menu.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/menu', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureReady();
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    await upsertUser(uid, email, INITIAL_ADMIN_EMAIL);
    if (!(await isAdminUser(uid, email))) {
      res.status(403).json({ error: 'Solo il gestore OO Studio può modificare il menu.' });
      return;
    }

    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const category = body.category === 'hash' || body.category === 'weed' ? body.category : null;
    const priceEuro = Number(body.pricePerGramEuro);

    if (!name || !category || !Number.isFinite(priceEuro) || priceEuro <= 0 || priceEuro > 500) {
      res.status(400).json({ error: 'Inserisci nome, categoria valida e prezzo al grammo.' });
      return;
    }

    const created = await createMenuItem({
      slug: `${slugify(name)}-${Date.now().toString(36)}`,
      name: name.slice(0, 80),
      category,
      origin: String(body.origin ?? 'Selezione Atelier').trim().slice(0, 60),
      potency: String(body.potency ?? '~45% Blend').trim().slice(0, 40),
      terpenes: String(body.terpenes ?? 'Mircene · Limonene').trim().slice(0, 100),
      notes: String(body.notes ?? '').trim().slice(0, 600),
      extractionMethod: String(body.extractionMethod ?? 'Lavorazione Artigianale').trim().slice(0, 60),
      pricePerGramCents: Math.round(priceEuro * 100),
      available: body.available !== false,
      isFeatured: Boolean(body.isFeatured),
      imageUrl: sanitizeImageUrl(String(body.imageUrl ?? '')),
      accentHex: /^#[0-9a-fA-F]{6}$/.test(String(body.accentHex ?? '')) ? String(body.accentHex) : '#234232',
      sortOrder: Number.isFinite(Number(body.sortOrder)) ? Number(body.sortOrder) : 50,
    });

    const { embeddingJson: _emb, ...publicItem } = created;
    res.status(201).json({ item: publicItem });
  } catch (err) {
    console.error('POST /api/menu error:', err);
    const message = err instanceof Error ? err.message : 'Errore nel salvataggio prodotto.';
    res.status(500).json({ error: message });
  }
});

app.put('/api/menu/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureReady();
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    await upsertUser(uid, email, INITIAL_ADMIN_EMAIL);
    if (!(await isAdminUser(uid, email))) {
      res.status(403).json({ error: 'Solo il gestore OO Studio può modificare il menu.' });
      return;
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID prodotto non valido.' });
      return;
    }

    const body = req.body ?? {};
    const patch: Parameters<typeof updateMenuItem>[1] = {};
    if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim().slice(0, 80);
    if (body.category === 'hash' || body.category === 'weed') patch.category = body.category;
    if (typeof body.origin === 'string') patch.origin = body.origin.trim().slice(0, 60);
    if (typeof body.potency === 'string') patch.potency = body.potency.trim().slice(0, 40);
    if (typeof body.terpenes === 'string') patch.terpenes = body.terpenes.trim().slice(0, 100);
    if (typeof body.notes === 'string') patch.notes = body.notes.trim().slice(0, 600);
    if (typeof body.extractionMethod === 'string') {
      patch.extractionMethod = body.extractionMethod.trim().slice(0, 60);
    }
    if (typeof body.available === 'boolean') patch.available = body.available;
    if (typeof body.isFeatured === 'boolean') patch.isFeatured = body.isFeatured;
    if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
      patch.imageUrl = sanitizeImageUrl(body.imageUrl);
    }
    if (body.pricePerGramEuro !== undefined) {
      const priceEuro = Number(body.pricePerGramEuro);
      if (!Number.isFinite(priceEuro) || priceEuro <= 0 || priceEuro > 500) {
        res.status(400).json({ error: 'Prezzo al grammo non valido.' });
        return;
      }
      patch.pricePerGramCents = Math.round(priceEuro * 100);
    }
    // Reset cached embedding when descriptive fields change
    if (patch.name || patch.terpenes || patch.notes || patch.category || patch.extractionMethod) {
      patch.embeddingJson = null;
    }

    const updated = await updateMenuItem(id, patch);
    if (!updated) {
      res.status(404).json({ error: 'Prodotto non trovato.' });
      return;
    }
    const { embeddingJson: _emb, ...publicItem } = updated;
    res.json({ item: publicItem });
  } catch (err) {
    console.error('PUT /api/menu/:id error:', err);
    const message = err instanceof Error ? err.message : 'Errore durante l’aggiornamento.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/menu/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureReady();
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    await upsertUser(uid, email, INITIAL_ADMIN_EMAIL);
    if (!(await isAdminUser(uid, email))) {
      res.status(403).json({ error: 'Solo il gestore OO Studio può eliminare prodotti.' });
      return;
    }

    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'ID prodotto non valido.' });
      return;
    }

    const deleted = await deleteMenuItem(id);
    if (!deleted) {
      res.status(404).json({ error: 'Prodotto non trovato.' });
      return;
    }
    res.json({ deletedId: deleted.id });
  } catch (err) {
    console.error('DELETE /api/menu/:id error:', err);
    const message = err instanceof Error ? err.message : 'Errore durante l’eliminazione.';
    res.status(500).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Studio Contact Settings (Email & Telegram Bot editable by owner)
// ---------------------------------------------------------------------------
app.get('/api/settings', async (_req: Request, res: Response) => {
  try {
    await ensureReady();
    const settings = await getStudioSettings();
    res.json({
      settings: settings ?? {
        studioName: 'OO Studio',
        contactEmail: 'orlandobusiness25@gmail.com',
        telegramBotHandle: '',
        telegramDisplayLabel: '',
        welcomeNote:
          'Selezione curata di fiori di canapa indoor e resine artigianali. Scrivici via email per disponibilità aggiornate.',
        cityLabel: 'Boutique Botanical Menu',
        updatedAt: null,
      },
    });
  } catch (err) {
    console.error('GET /api/settings error:', err);
    res.status(500).json({ error: 'Errore nel caricamento dei contatti.' });
  }
});

app.put('/api/settings', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureReady();
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    await upsertUser(uid, email, INITIAL_ADMIN_EMAIL);
    if (!(await isAdminUser(uid, email))) {
      res.status(403).json({ error: 'Solo il gestore OO Studio può aggiornare i contatti.' });
      return;
    }

    const body = req.body ?? {};
    const contactEmail = typeof body.contactEmail === 'string' ? body.contactEmail.trim() : '';
    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      res.status(400).json({ error: 'Formato email non valido.' });
      return;
    }

    const rawHandle = typeof body.telegramBotHandle === 'string' ? body.telegramBotHandle.trim() : '';
    const cleanedHandle = rawHandle
      .replace(/^https?:\/\/t\.me\//i, '')
      .replace(/^@+/, '')
      .replace(/\/.*$/, '')
      .trim();

    if (cleanedHandle && !/^[a-zA-Z0-9_]{3,32}$/.test(cleanedHandle)) {
      res.status(400).json({
        error: 'Username bot Telegram non valido (usa solo lettere, numeri e underscore, es. oo_studio_bot).',
      });
      return;
    }

    const saved = await saveStudioSettings({
      studioName: String(body.studioName ?? 'OO Studio').trim().slice(0, 60) || 'OO Studio',
      contactEmail: contactEmail.slice(0, 120),
      telegramBotHandle: cleanedHandle,
      telegramDisplayLabel:
        String(body.telegramDisplayLabel ?? 'Bot Telegram OO Studio').trim().slice(0, 80) ||
        'Bot Telegram OO Studio',
      welcomeNote: String(body.welcomeNote ?? '').trim().slice(0, 400),
      cityLabel: String(body.cityLabel ?? 'Boutique Botanical Menu').trim().slice(0, 80),
      updatedByUid: uid,
    });

    res.json({ settings: saved });
  } catch (err) {
    console.error('PUT /api/settings error:', err);
    res.status(500).json({ error: 'Impossibile salvare i contatti.' });
  }
});

// ---------------------------------------------------------------------------
// Orders / Inquiry Summaries (Server-authoritative totals)
// ---------------------------------------------------------------------------
app.post('/api/orders', async (req: Request, res: Response) => {
  try {
    await ensureReady();
    const body = req.body ?? {};
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerContact = typeof body.customerContact === 'string' ? body.customerContact.trim() : '';
    const channel = body.channel === 'email' || body.channel === 'telegram' || body.channel === 'copy'
      ? body.channel
      : 'telegram';
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 400) : '';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || rawItems.length === 0) {
      res.status(400).json({ error: 'Inserisci il nome e almeno un prodotto in borsa.' });
      return;
    }

    const catalog = await listMenuItems();
    const byId = new Map(catalog.map((c) => [c.id, c]));
    let totalCents = 0;
    const normalizedItems: Array<{ name: string; category: string; grams: number; quantity: number; lineCents: number }> = [];

    for (const raw of rawItems) {
      const id = Number(raw?.productId);
      const grams = Number(raw?.grams);
      const quantity = Number(raw?.quantity);
      const product = byId.get(id);
      if (!product || ![1, 3, 5, 10].includes(grams) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        res.status(400).json({ error: 'Selezione prodotto non valida.' });
        return;
      }
      const discount = grams === 10 ? 0.85 : grams === 5 ? 0.9 : grams === 3 ? 0.95 : 1;
      const unitCents = Math.round(product.pricePerGramCents * grams * discount);
      const lineCents = unitCents * quantity;
      totalCents += lineCents;
      normalizedItems.push({
        name: product.name,
        category: product.category,
        grams,
        quantity,
        lineCents,
      });
    }

    const order = await createMenuOrder({
      customerName: customerName.slice(0, 80),
      customerContact: customerContact.slice(0, 120) || 'Non indicato',
      itemsJson: JSON.stringify(normalizedItems),
      totalCents,
      channel,
      note,
    });

    const lines = normalizedItems.map(
      (i) => `- ${i.quantity}× ${i.name} (${i.grams}g) — €${(i.lineCents / 100).toFixed(2)}`
    );
    const summaryText = [
      `OO Studio — Richiesta #${order.id}`,
      `Cliente: ${order.customerName}`,
      customerContact ? `Recapito: ${customerContact}` : null,
      '',
      ...lines,
      '',
      `Totale stimato: €${(totalCents / 100).toFixed(2)}`,
      note ? `Note: ${note}` : null,
    ]
      .filter((l) => l !== null)
      .join('\n');

    res.status(201).json({
      receipt: {
        id: order.id,
        customerName: order.customerName,
        totalCents: order.totalCents,
        channel: order.channel,
        status: order.status,
        summaryText,
        createdAt: order.createdAt?.toISOString() ?? new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('POST /api/orders error:', err);
    res.status(500).json({ error: 'Errore nella registrazione della richiesta.' });
  }
});

app.get('/api/orders', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureReady();
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    await upsertUser(uid, email, INITIAL_ADMIN_EMAIL);
    if (!(await isAdminUser(uid, email))) {
      res.status(403).json({ error: 'Accesso riservato al gestore.' });
      return;
    }
    const orders = await listRecentOrders();
    res.json({ orders });
  } catch (err) {
    console.error('GET /api/orders error:', err);
    res.status(500).json({ error: 'Errore nel caricamento richieste.' });
  }
});

// ---------------------------------------------------------------------------
// Semantic Search & Match (gemini-embedding-2)
// ---------------------------------------------------------------------------
app.post('/api/search/semantic', async (req: Request, res: Response) => {
  try {
    await ensureReady();
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const excludeId = Number(req.body?.excludeId) || 0;
    if (!query) {
      res.status(400).json({ error: 'Inserisci una descrizione o un profilo aromatico da cercare.' });
      return;
    }

    const catalog = await listMenuItems();
    const queryEmbResult = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: [query],
    });
    const queryVec = queryEmbResult.embeddings?.[0]?.values ?? [];
    if (!queryVec.length) {
      res.status(502).json({ error: 'Risposta embedding vuota.' });
      return;
    }

    const missingItems = catalog.filter((item) => !item.embeddingJson);
    if (missingItems.length > 0) {
      const texts = missingItems.map(
        (i) =>
          `${i.name}. Categoria: ${i.category === 'hash' ? 'Hash resina artigianale' : 'Hemp weed fiore'}. ` +
          `Origine: ${i.origin}. Metodo: ${i.extractionMethod}. Terpeni: ${i.terpenes}. Note: ${i.notes}. Potenza: ${i.potency}.`
      );
      const batchEmb = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: texts,
      });
      const embeddings = batchEmb.embeddings ?? [];
      await Promise.all(
        missingItems.map(async (item, idx) => {
          const vec = embeddings[idx]?.values;
          if (vec && vec.length) {
            item.embeddingJson = JSON.stringify(vec);
            await updateMenuItem(item.id, { embeddingJson: item.embeddingJson });
          }
        })
      );
    }

    const ranked = catalog
      .filter((item) => item.id !== excludeId)
      .map((item) => {
        let vec: number[] = [];
        try {
          if (item.embeddingJson) vec = JSON.parse(item.embeddingJson) as number[];
        } catch {
          vec = [];
        }
        const score = cosineSimilarity(queryVec, vec);
        const { embeddingJson: _emb, ...publicItem } = item;
        return {
          ...publicItem,
          similarityScore: Math.round(score * 1000) / 1000,
        };
      })
      .sort((a, b) => b.similarityScore - a.similarityScore);

    res.json({ items: ranked });
  } catch (err) {
    console.error('POST /api/search/semantic error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Multi-turn Sommelier Chatbot + Google Search Grounding
// ---------------------------------------------------------------------------
const ALLOWED_CHAT_MODELS = new Set([
  'gemini-helium',
  'gemini-4-carbon',
  'gemini-4-neon',
  'gemini-3.5-flash-lite',
]);

app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    await ensureReady();
    const body = req.body ?? {};
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const requestedModel = typeof body.model === 'string' ? body.model : 'gemini-helium';
    const model = ALLOWED_CHAT_MODELS.has(requestedModel) ? requestedModel : 'gemini-helium';
    const useSearch = Boolean(body.useSearch) && model === 'gemini-helium';
    const roleMode = typeof body.role === 'string' ? body.role : 'sommelier';

    if (messages.length === 0) {
      res.status(400).json({ error: 'Invia un messaggio.' });
      return;
    }

    const catalog = await listMenuItems();
    const catalogSummary = catalog
      .map(
        (i) =>
          `• ${i.name} (${i.category === 'hash' ? 'Hash' : 'Hemp Weed'}, ${i.potency}, €${(
            i.pricePerGramCents / 100
          ).toFixed(2)}/g): ${i.terpenes} — ${i.notes}`
      )
      .join('\n');

    const roleInstructions: Record<string, string> = {
      sommelier:
        'Sei il Sommelier Botanico di OO Studio. Parli italiano elegante, cordiale e conciso. Consiglia esclusivamente prodotti dal menu OO Studio qui sotto in base a profumi, terpeni, consistenza e metodo di lavorazione. Non inventare prezzi o articoli esterni.',
      esperto:
        'Sei un Tecnico dell’Estrazione e Botanica per OO Studio. Spieghi in italiano chiaro differenze tra static sift, piatella cold-cure, triple filtered dry, ice-o-lator e coltivazioni indoor/greenhouse, collegandole ai lotti del menu OO Studio.',
      concierge:
        'Sei il Concierge Clienti di OO Studio. Aiuti i clienti a preparare una richiesta ordinata, confrontare formati da 1g/3g/5g/10g (con sconti 5% su 3g, 10% su 5g, 15% su 10g) e inviare l’ordine via Email o Bot Telegram dalla sezione Contatti.',
    };

    const systemInstruction = `${roleInstructions[roleMode] ?? roleInstructions.sommelier}\n\nMenu attuale OO Studio:\n${catalogSummary}\n\nRispondi in modo naturale, strutturato e diretto senza eccessive lunghezze.`;

    const inputSteps = messages.slice(-14).map((m: { role?: string; text?: string }) => {
      const text = String(m?.text ?? '').trim();
      if (m?.role === 'assistant') {
        return { type: 'model_output' as const, content: [{ type: 'text' as const, text }] };
      }
      return { type: 'user_input' as const, content: [{ type: 'text' as const, text }] };
    });

    const interaction = await ai.interactions.create({
      model,
      input: inputSteps,
      system_instruction: systemInstruction,
      ...(useSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
      ...(model === 'gemini-3.5-flash-lite'
        ? { generation_config: { thinking_level: 'minimal' as const } }
        : {}),
      store: false,
    });

    const reply = extractTextFromInteraction(interaction);
    const sources = extractCitationsFromInteraction(interaction);

    res.json({
      reply: reply || 'Non ho ricevuto testo dalla risposta. Riprova.',
      modelUsed: model,
      sources,
    });
  } catch (err) {
    console.error('POST /api/chat error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Low-Latency Quick Suggestion (gemini-3.5-flash-lite)
// ---------------------------------------------------------------------------
app.post('/api/quick-pair', async (req: Request, res: Response) => {
  try {
    await ensureReady();
    const mood = typeof req.body?.mood === 'string' ? req.body.mood.trim().slice(0, 120) : '';
    if (!mood) {
      res.status(400).json({ error: 'Scegli un mood o un aroma.' });
      return;
    }

    const catalog = await listMenuItems();
    const listText = catalog
      .map((i) => `${i.name} [${i.category}]: ${i.terpenes} (€${(i.pricePerGramCents / 100).toFixed(2)}/g)`)
      .join(' | ');

    const started = Date.now();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'Sei l’assistente istantaneo di OO Studio. Rispondi in UNA o DUE frasi secche in italiano consigliando esattamente 1 prodotto del menu più adatto alla richiesta.',
      input: `Preferenza: "${mood}". Menu: ${listText}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });
    const latencyMs = Date.now() - started;

    res.json({
      suggestion: extractTextFromInteraction(interaction),
      latencyMs,
      modelUsed: 'gemini-3.5-flash-lite',
    });
  } catch (err) {
    console.error('POST /api/quick-pair error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Deep Research Agent (deep-research-preview-04-2026)
// ---------------------------------------------------------------------------
app.post('/api/research', async (req: Request, res: Response) => {
  try {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Inserisci un argomento di ricerca.' });
      return;
    }

    const interaction = await ai.interactions.create({
      agent: 'deep-research-preview-04-2026',
      input: `Ricerca approfondita in italiano per OO Studio (botanica, canapa legale e resine artigianali):\n\n${prompt}\n\nFornisci un report chiaro con sintesi esecutiva, punti chiave verificati e fonti citate.`,
      agent_config: {
        type: 'deep-research',
        thinking_summaries: 'auto',
      },
      background: true,
    });

    res.json({
      interactionId: interaction.id,
      status: interaction.status ?? 'in_progress',
    });
  } catch (err) {
    console.error('POST /api/research error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.get('/api/research/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id ?? '').trim();
    if (!id || id.length > 200) {
      res.status(400).json({ error: 'ID ricerca non valido.' });
      return;
    }

    const interaction = await ai.interactions.get(id);
    const thoughts: string[] = [];
    for (const step of interaction.steps ?? []) {
      if (step.type === 'thought' && Array.isArray(step.summary)) {
        const text = step.summary
          .filter((c): c is { type: 'text'; text: string } => c.type === 'text' && typeof c.text === 'string')
          .map((c) => c.text)
          .join('');
        if (text) thoughts.push(text);
      }
    }

    const reportText = extractTextFromInteraction(interaction);
    const sources = extractCitationsFromInteraction(interaction);

    res.json({
      id: interaction.id,
      status: interaction.status,
      thoughts: thoughts.slice(-6),
      reportText,
      sources,
      error: interaction.status === 'failed' ? 'Ricerca non riuscita.' : null,
    });
  } catch (err) {
    console.error('GET /api/research/:id error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// Image Generation with Aspect Ratio Control (gemini-nano-banana-3)
// ---------------------------------------------------------------------------
const ALLOWED_RATIOS = new Set(['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9']);

app.post('/api/images/generate', async (req: Request, res: Response) => {
  try {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const aspectRatio = ALLOWED_RATIOS.has(String(req.body?.aspectRatio))
      ? String(req.body.aspectRatio)
      : '4:3';

    if (!prompt) {
      res.status(400).json({ error: 'Inserisci una descrizione per l’immagine.' });
      return;
    }

    const styledPrompt = `Luxury European botanical apothecary studio photography for OO Studio. ${prompt}. Pale travertine stone, warm soft architectural daylight, neutral alabaster background, crisp editorial Leica 35mm aesthetic, no text or watermarks.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-nano-banana-3',
      input: styledPrompt,
      response_format: {
        type: 'image',
        aspect_ratio: aspectRatio,
        image_size: '1K',
      },
      store: false,
    });

    const img = interaction.output_image;
    if (!img?.data) {
      res.status(502).json({ error: 'Nessuna immagine restituita dal modello.' });
      return;
    }

    const mimeType = img.mime_type || 'image/png';
    res.json({
      imageUrl: `data:${mimeType};base64,${img.data}`,
      aspectRatio,
      mimeType,
    });
  } catch (err) {
    console.error('POST /api/images/generate error:', err);
    const { status, message } = formatGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// ---------------------------------------------------------------------------
// HTTP Server + Live Translation WebSocket Bridge (gemini-4-live-translate)
// ---------------------------------------------------------------------------
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws/live-translate' });

const ALLOWED_LANGS = new Set(['en', 'it', 'es', 'fr', 'de', 'pt']);

wss.on('connection', (clientWs: WebSocket, req) => {
  const url = new URL(req.url ?? '/ws/live-translate', 'http://localhost:3000');
  const rawLang = url.searchParams.get('target') ?? 'en';
  const targetLanguageCode = ALLOWED_LANGS.has(rawLang) ? rawLang : 'en';

  let closed = false;
  let sessionPromise: ReturnType<typeof liveAi.live.connect> | null = null;

  const startSession = async () => {
    try {
      sessionPromise = liveAi.live.connect({
        model: 'gemini-4-live-translate',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          translationConfig: {
            targetLanguageCode,
            echoTargetLanguage: false,
          },
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            if (closed || clientWs.readyState !== clientWs.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(JSON.stringify({ inputTranscript: content.inputTranscription.text }));
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(JSON.stringify({ outputTranscript: content.outputTranscription.text }));
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
          },
          onerror: (err) => {
            console.error('Live translate session error:', err);
            if (!closed && clientWs.readyState === clientWs.OPEN) {
              clientWs.send(JSON.stringify({ error: 'Connessione traduttore interrotta.' }));
            }
          },
        },
      });
      await sessionPromise;
      if (!closed && clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify({ ready: true, targetLanguageCode }));
      }
    } catch (err) {
      console.error('Failed to connect gemini-4-live-translate:', err);
      const { message } = formatGeminiError(err);
      if (!closed && clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify({ error: message }));
        clientWs.close();
      }
    }
  };

  void startSession();

  clientWs.on('message', (data) => {
    if (closed || !sessionPromise) return;
    try {
      const parsed = JSON.parse(data.toString()) as { audio?: string };
      if (typeof parsed.audio === 'string' && parsed.audio.length > 0) {
        void sessionPromise.then((session) => {
          if (!closed) {
            session.sendRealtimeInput({
              audio: { data: parsed.audio!, mimeType: 'audio/pcm;rate=16000' },
            });
          }
        });
      }
    } catch {
      // Ignore malformed chunks
    }
  });

  clientWs.on('close', () => {
    closed = true;
    if (sessionPromise) {
      void sessionPromise
        .then((session) => session.close())
        .catch(() => {});
    }
  });
});

// ---------------------------------------------------------------------------
// Frontend Serving (Vite dev middleware or static dist)
// ---------------------------------------------------------------------------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`OO Studio server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
