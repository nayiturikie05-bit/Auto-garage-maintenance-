import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getApiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Please check your GEMINI_API_KEY in the Settings > Secrets panel.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a moment and try again, or verify your API billing tier.',
    };
  }
  return { status: 500, message: raw || 'Unable to process AI request.' };
}

const SAFETY_DISCLAIMER =
  'Note: AI diagnostic insights and cost estimates are advisory only and must never replace hands-on physical inspection, calibrated diagnostic testing, or safety-critical certification by a qualified mechanic.';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'AUTO GARAGE & MAINTENANCE PRO' });
  });

  // 1. Multilingual AI Automotive Assistant (supports optional uploaded image)
  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets to enable the AI Automotive Assistant.',
        });
      }

      const {
        prompt,
        language = 'English',
        currency = 'USD',
        region = 'Rwanda (East Africa)',
        vehicleContext,
        imageBase64,
        imageMimeType,
        history = [],
      } = req.body ?? {};

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: 'Please enter a vehicle issue, question, or diagnostic request.' });
      }

      const safeHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m: { role?: string; text?: string }) => {
              const role = m.role === 'assistant' ? 'Assistant' : 'User';
              const text = typeof m.text === 'string' ? m.text.slice(0, 1200) : '';
              return text ? `${role}: ${text}` : '';
            })
            .filter(Boolean)
            .join('\n')
        : '';

      const systemInstruction = `You are the senior automotive diagnostic advisor for AUTO GARAGE & MAINTENANCE PRO (a division of AUTO MOBILE MULTINATIONAL CORPORATION, headquartered in Kigali, Rwanda).
Respond strictly in ${language}.
Use clear, structured headings and practical, workshop-ready guidance suitable for both mechanics and vehicle owners.
When estimating repair costs, use realistic local garage pricing ranges in ${currency} for the ${region} market, clearly labeling estimates as approximate.
When an image is supplied, carefully describe visible wear, leaks, damage, corrosion, tire tread issues, warning indicators, or component conditions — and state clearly what cannot be verified from a photograph alone.
Never fabricate OBD readings. Always conclude with a short, plain-language reminder that AI recommendations do not replace professional hands-on inspections or safety-critical testing.`;

      const userText = [
        vehicleContext ? `Vehicle Context: ${String(vehicleContext).slice(0, 600)}` : '',
        safeHistory ? `Recent Conversation:\n${safeHistory}` : '',
        `Current Request: ${prompt.trim().slice(0, 3000)}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const inputBlocks: Array<Record<string, string>> = [];
      if (imageBase64 && typeof imageBase64 === 'string' && imageMimeType && typeof imageMimeType === 'string') {
        const cleanData = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const allowedMime = ['image/jpeg', 'image/png', 'image/webp'];
        if (allowedMime.includes(imageMimeType) && cleanData.length < 9_000_000) {
          inputBlocks.push({
            type: 'image',
            mime_type: imageMimeType,
            data: cleanData,
          });
        }
      }
      inputBlocks.push({ type: 'text', text: userText });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: inputBlocks as never,
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'No response text was returned by the AI model.' });
      }

      return res.json({ reply, disclaimer: SAFETY_DISCLAIMER });
    } catch (err) {
      const { status, message } = getApiErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 2. OBD-II Diagnostic Trouble Code (DTC) Interpreter
  app.post('/api/ai/dtc', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
      }

      const { code, vehicleSummary = '', currency = 'USD', region = 'Rwanda' } = req.body ?? {};
      const cleanCode = String(code ?? '').trim().toUpperCase();
      if (!cleanCode || !/^[PCBU][0-9A-F]{4}$/.test(cleanCode)) {
        return res.status(400).json({ error: 'Enter a valid 5-character OBD-II code such as P0300, P0420, C0035, or U0100.' });
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are a master automotive diagnostic technician. Return accurate, concise structured JSON explaining the requested OBD-II trouble code. Use approximate garage pricing for the specified currency and region.',
        input: `Analyze OBD-II DTC code ${cleanCode}. Vehicle: ${String(vehicleSummary).slice(0, 240) || 'General modern passenger/commercial vehicle'}. Currency: ${currency}. Region: ${region}.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              title: { type: 'string' },
              system: { type: 'string' },
              severity: { type: 'string', description: 'Low, Moderate, High, or Critical' },
              driveSafety: { type: 'string' },
              summary: { type: 'string' },
              commonCauses: { type: 'array', items: { type: 'string' } },
              inspectionSteps: { type: 'array', items: { type: 'string' } },
              estimatedLaborHours: { type: 'string' },
              estimatedCostRange: { type: 'string' },
              relatedParts: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'code',
              'title',
              'system',
              'severity',
              'driveSafety',
              'summary',
              'commonCauses',
              'inspectionSteps',
              'estimatedLaborHours',
              'estimatedCostRange',
              'relatedParts',
            ],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        return res.status(502).json({ error: 'Empty diagnostic payload received.' });
      }
      return res.json({ result: JSON.parse(rawJson), disclaimer: SAFETY_DISCLAIMER });
    } catch (err) {
      const { status, message } = getApiErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 3. Manufacturer-Aware Preventive Maintenance Schedule Generator
  app.post('/api/ai/schedule', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
      }

      const { brand, model, year, fuelType, transmission, mileageKm, operatingCondition, currency = 'USD' } = req.body ?? {};
      if (!brand || !model) {
        return res.status(400).json({ error: 'Vehicle brand and model are required.' });
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'You are an automotive OEM service planner. Generate maintenance items tailored to the exact vehicle manufacturer specifications, fuel/powertrain type, current odometer mileage, and operating conditions rather than generic one-size-fits-all schedules. Never invent fake warranty policies.',
        input: `Vehicle: ${year || ''} ${brand} ${model}. Fuel: ${fuelType || 'Petrol'}. Transmission: ${transmission || 'Automatic'}. Current Mileage: ${Number(mileageKm) || 0} km. Operating Condition: ${operatingCondition || 'Mixed urban and highway'}. Cost currency: ${currency}. Provide 7 prioritized maintenance tasks.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              vehicleSummary: { type: 'string' },
              conditionNote: { type: 'string' },
              tasks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    activity: { type: 'string' },
                    intervalSpec: { type: 'string' },
                    nextDueKm: { type: 'string' },
                    priority: { type: 'string', description: 'Routine, Soon, or Urgent' },
                    estimatedCost: { type: 'string' },
                    notes: { type: 'string' },
                  },
                  required: ['activity', 'intervalSpec', 'nextDueKm', 'priority', 'estimatedCost', 'notes'],
                },
              },
            },
            required: ['vehicleSummary', 'conditionNote', 'tasks'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        return res.status(502).json({ error: 'Empty maintenance schedule received.' });
      }
      return res.json({ schedule: JSON.parse(rawJson), disclaimer: SAFETY_DISCLAIMER });
    } catch (err) {
      const { status, message } = getApiErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 4. Repair Job Card Documentation Generator
  app.post('/api/ai/repair-doc', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
        });
      }

      const { jobNumber, vehicle, issue, partsUsed, mechanicNotes, laborHours, currency = 'USD', totalAmount } = req.body ?? {};
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Write a crisp, formal Digital Service Report suitable for a customer handover from a luxury international automotive service center. Use clear sections: Complaint & Intake, Inspection Findings, Work Performed, Parts & Quality Control, and Post-Service Recommendations. Include a brief safety inspection notice.',
        input: `Job Card: ${jobNumber || 'N/A'}\nVehicle: ${vehicle || 'N/A'}\nReported Issue: ${issue || 'General service'}\nParts Used: ${partsUsed || 'None listed'}\nTechnician Notes: ${mechanicNotes || 'Standard service completed'}\nLabor Hours: ${laborHours || 0}\nTotal: ${currency} ${totalAmount || 0}`,
        store: false,
      });

      return res.json({ report: interaction.output_text?.trim() || '', disclaimer: SAFETY_DISCLAIMER });
    } catch (err) {
      const { status, message } = getApiErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AUTO GARAGE & MAINTENANCE PRO server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
