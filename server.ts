import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';
import {
  CHACH_SYSTEM_INSTRUCTION,
  CHACH_VOICE_SYSTEM_INSTRUCTION,
} from './src/data/alexandreProfile.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY;
}

const ai = new GoogleGenAI({
  apiKey: getApiKey(),
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Live API (BidiGenerateContent) and /voices require v1beta
const liveAi = new GoogleGenAI({
  apiKey: getApiKey(),
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

const ALLOWED_MALE_VOICES = new Set(['Charon', 'Fenrir', 'Puck', 'Orus']);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasApiKey: Boolean(getApiKey()) });
  });

  app.post('/api/chat', async (req, res) => {
    if (!getApiKey()) {
      res.status(500).json({
        error: 'Configuration API manquante. Veuillez vérifier GEMINI_API_KEY dans les secrets.',
      });
      return;
    }

    const body = req.body as { messages?: ChatMessageInput[] };
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const validMessages = messages.filter(
      (m) =>
        (m.role === 'user' || m.role === 'model') &&
        typeof m.text === 'string' &&
        m.text.trim().length > 0
    );

    if (validMessages.length === 0) {
      res.status(400).json({ error: 'Veuillez saisir un message.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const contents = validMessages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    const formatGeminiError = (err: unknown): string => {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
        return 'Le service est temporairement très sollicité. Merci de réessayer dans quelques secondes.';
      }
      if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
        return 'Limite de requêtes atteinte pour le moment. Merci de patienter quelques instants.';
      }
      if (raw.includes('403') || raw.includes('400') || raw.includes('API_KEY_INVALID')) {
        return 'Clé API invalide ou non autorisée. Vérifiez la configuration dans Settings > Secrets.';
      }
      return 'Erreur lors de la génération de la réponse.';
    };

    try {
      let stream: Awaited<ReturnType<typeof ai.models.generateContentStream>> | null = null;
      const maxAttempts = 3;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          stream = await ai.models.generateContentStream({
            model: 'gemini-4-hydrogen',
            contents,
            config: {
              systemInstruction: CHACH_SYSTEM_INSTRUCTION,
            },
          });
          break;
        } catch (attemptErr: unknown) {
          const msg = attemptErr instanceof Error ? attemptErr.message : '';
          const isTransient =
            msg.includes('503') ||
            msg.includes('UNAVAILABLE') ||
            msg.includes('429') ||
            msg.includes('RESOURCE_EXHAUSTED');

          if (!isTransient || attempt === maxAttempts) {
            throw attemptErr;
          }
          await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        }
      }

      if (stream) {
        for await (const chunk of stream) {
          const text = chunk.text;
          if (text) {
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
          }
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err: unknown) {
      console.error('Gemini chat stream error:', err);
      res.write(`data: ${JSON.stringify({ error: formatGeminiError(err) })}\n\n`);
      res.end();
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
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/live' });

  wss.on('connection', async (clientWs, req) => {
    if (!getApiKey()) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          error: 'Configuration API manquante pour la session vocale.',
        })
      );
      clientWs.close();
      return;
    }

    const requestUrl = new URL(req.url || '/ws/live', `http://${req.headers.host || 'localhost'}`);
    const requestedVoice = requestUrl.searchParams.get('voice') || 'Charon';
    const voiceName = ALLOWED_MALE_VOICES.has(requestedVoice) ? requestedVoice : 'Charon';

    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let isClosing = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName,
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: CHACH_VOICE_SYSTEM_INSTRUCTION,
        },
        callbacks: {
          onopen: () => {
            safeSend({ type: 'ready', voiceName });
          },
          onmessage: (message: LiveServerMessage) => {
            const serverContent = message.serverContent;
            if (!serverContent) return;

            if (serverContent.inputTranscription?.text) {
              safeSend({
                type: 'input_transcript',
                text: serverContent.inputTranscription.text,
              });
            }

            if (serverContent.outputTranscription?.text) {
              safeSend({
                type: 'output_transcript',
                text: serverContent.outputTranscription.text,
              });
            }

            for (const part of serverContent.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                safeSend({
                  type: 'audio',
                  data: part.inlineData.data,
                });
              }
            }

            if (serverContent.interrupted) {
              safeSend({ type: 'interrupted' });
            }

            if (serverContent.turnComplete) {
              safeSend({ type: 'turn_complete' });
            }
          },
          onerror: (err: unknown) => {
            console.error('Gemini Live session error:', err);
            const message =
              err instanceof Error ? err.message : 'Erreur de connexion vocale avec Gemini Live.';
            safeSend({ type: 'error', error: message });
          },
          onclose: () => {
            if (!isClosing) {
              safeSend({ type: 'closed' });
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.close();
              }
            }
          },
        },
      });
    } catch (err: unknown) {
      console.error('Failed to connect to Gemini Live:', err);
      const message =
        err instanceof Error ? err.message : 'Impossible de démarrer la session vocale.';
      safeSend({ type: 'error', error: message });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const parsed = JSON.parse(raw.toString()) as {
          audio?: string;
          text?: string;
        };
        if (parsed.audio) {
          session.sendRealtimeInput({
            audio: {
              data: parsed.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (parsed.text && parsed.text.trim()) {
          session.sendRealtimeInput({
            text: parsed.text.trim(),
          });
        }
      } catch (err) {
        console.error('Invalid client WS message:', err);
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      try {
        session?.close();
      } catch {
        // Ignore close cleanup errors
      }
      session = null;
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server error:', err);
  process.exit(1);
});
