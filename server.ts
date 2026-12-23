import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import type { ClinicalDecisionResult, PatientCase } from './src/models/clinical.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const isProduction = process.env.NODE_ENV === 'production';

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const aiAvailable = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({ ok: true, aiAvailable });
  });

  app.post('/api/explain', async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Vysvětlení pomocí AI není aktivní (chybí GEMINI_API_KEY). Deterministický klinický engine PFTP pracuje plně samostatně.',
      });
      return;
    }

    const body = req.body as {
      patientCase?: PatientCase;
      decision?: ClinicalDecisionResult;
    };

    if (!body?.patientCase || !body?.decision) {
      res.status(400).json({ error: 'Chybí vstupní klinická data nebo výstup enginu.' });
      return;
    }

    const { patientCase, decision } = body;

    const systemInstruction = `Jsi zkušený český ortopedický konzultant zaměřený na patelofemorální chirurgii a výuku lékařů v předatestační přípravě.
Tvým ÚKOLEM je POUZE vysvětlit již stanovený výsledek deterministického rozhodovacího enginu PFTP v přesné české ortopedické terminologii.
PŘÍSNÁ OMEZENÍ:
1. NESMÍŠ měnit doporučenou strategii léčby, NESMÍŠ přidávat nové operační indikace ani rozporovat kontraindikace stanovené enginem.
2. Vysvětluj výhradně na základě poskytnutých dat pacienta a výstupu enginu.
3. Piš věcně, přehledně, bez úvodních frází, ve třech krátkých odstavcích/sekcích:
   - Biomechanická rozvaha nálezu
   - Logika zvoleného postupu a pořadí výkonů
   - Praktické perly a úskalí (vhodné i k atestaci)`;

    const userPrompt = JSON.stringify({
      pacient: {
        strana: patientCase.side === 'right' ? 'pravé koleno' : 'levé koleno',
        anamneza: patientCase.anamnesis,
        klinika: patientCase.clinical,
        zobrazovaciParametry: patientCase.imaging,
      },
      deterministickyVystupPFTP: {
        strategie: decision.strategyLabelCs,
        urgence: decision.urgencyLabelCs,
        shrnuti: decision.summaryCs,
        pissSkore: `${decision.riskStratification.pissScore}/${decision.riskStratification.pissMaxScore}`,
        anatomickeFaktory: decision.anatomicalFactors.map((f) => ({
          faktor: f.labelCs,
          hodnota: f.measuredValueCs,
          stav: f.status,
        })),
        doporuceneVykony: decision.recommendedProcedures.map((p) => ({
          vykon: p.nameCs,
          silaDoporuceni: p.strength,
          duvod: p.rationaleCs,
        })),
        kontraindikovaneVykony: decision.contraindicatedProcedures.map((p) => ({
          vykon: p.shortNameCs,
          duvod: p.rationaleCs,
        })),
      },
    });

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Vysvětli tento deterministický výstup PFTP:\n${userPrompt}`,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const explanation = interaction.output_text?.trim();
      if (!explanation) {
        res.status(502).json({
          error: 'AI model nevrátil textové vysvětlení. Zkuste akci prosím zopakovat.',
        });
        return;
      }

      res.json({ explanation });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Neočekávaná chyba při komunikaci s Gemini API.';
      console.error('Gemini API error in /api/explain:', message);
      res.status(502).json({
        error: `Nepodařilo se získat AI vysvětlení (${message}). Deterministické doporučení zůstává platné.`,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const isCloudPreview =
      Boolean(process.env.K_SERVICE) ||
      Boolean(process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL' && !process.env.APP_URL.includes('localhost'));
    const disableHmr = process.env.DISABLE_HMR === 'true' || isCloudPreview;

    if (disableHmr) {
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return \`\${pathname}?\${queryToInject}\${search ? '&' + search.slice(1) : ''}\${hash || ''}\`;
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: disableHmr ? false : { server: httpServer },
        hmr: disableHmr ? false : true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`PFTP server běží na http://0.0.0.0:${PORT}`);
  });
}

startServer();
