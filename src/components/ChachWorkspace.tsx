import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { SUGGESTED_QUESTIONS } from '../data/alexandreProfile';
import { useLiveVoice, type MaleVoiceName } from '../hooks/useLiveVoice';
import { RichMessage } from './RichMessage';

export type AssistantMode = 'chat' | 'voice';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface ChachWorkspaceProps {
  mode: AssistantMode;
  onModeChange: (mode: AssistantMode) => void;
  queuedPrompt: string | null;
  onConsumeQueuedPrompt: () => void;
}

const VOICE_OPTIONS: { id: MaleVoiceName; label: string; style: string }[] = [
  { id: 'Charon', label: 'Charon', style: 'Posée et grave' },
  { id: 'Fenrir', label: 'Fenrir', style: 'Dynamique et claire' },
  { id: 'Puck', label: 'Puck', style: 'Directe et fluide' },
];

const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'model',
  text: "Bonjour, je suis **Chach**, l'assistant personnel d'Alexandre Herranz. Je peux vous présenter son parcours à l'ESCE, son alternance actuelle chez Transgourmet ou ses expériences internationales — en français, anglais, espagnol, portugais ou coréen.",
};

export function ChachWorkspace({
  mode,
  onModeChange,
  queuedPrompt,
  onConsumeQueuedPrompt,
}: ChachWorkspaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME_MESSAGE]);
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const voiceScrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const {
    status: voiceStatus,
    isMuted,
    voiceName,
    setVoiceName,
    errorMessage: voiceError,
    transcripts,
    audioLevel,
    startCall,
    stopCall,
    toggleMute,
    clearTranscripts,
  } = useLiveVoice();

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isStreaming]);

  useEffect(() => {
    const el = voiceScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [transcripts]);

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isStreaming) return;

    setChatError(null);
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const modelId = `model-${Date.now()}`;
    const placeholderModel: ChatMessage = {
      id: modelId,
      role: 'model',
      text: '',
    };

    const historyForApi = [...messages, userMessage].map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev, userMessage, placeholderModel]);
    setInputValue('');
    setIsStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyForApi }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorMsg = 'Impossible de joindre Chach pour le moment.';
        try {
          const errBody = (await response.json()) as { error?: string };
          if (errBody.error) errorMsg = errBody.error;
        } catch {
          // Ignore non-JSON error body
        }
        throw new Error(errorMsg);
      }

      if (!response.body) {
        throw new Error('Réponse vide du serveur.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const eventChunk of events) {
          const lines = eventChunk.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const jsonStr = line.slice(6).trim();
            if (!jsonStr) continue;

            const payload = JSON.parse(jsonStr) as {
              text?: string;
              done?: boolean;
              error?: string;
            };

            if (payload.error) {
              throw new Error(payload.error);
            }

            if (payload.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === modelId ? { ...m, text: m.text + payload.text } : m
                )
              );
            }
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Une erreur est survenue lors de la réponse.';
      setChatError(errMsg);
      setMessages((prev) => prev.filter((m) => m.id !== modelId || m.text.length > 0));
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  };

  useEffect(() => {
    if (queuedPrompt) {
      onModeChange('chat');
      sendMessage(queuedPrompt);
      onConsumeQueuedPrompt();
    }
  }, [queuedPrompt]);

  const handleResetChat = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setChatError(null);
    setIsStreaming(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  const handleModeSwitch = (nextMode: AssistantMode) => {
    if (nextMode === 'chat' && voiceStatus !== 'idle') {
      stopCall();
    }
    onModeChange(nextMode);
  };

  const isCallActive =
    voiceStatus === 'connecting' ||
    voiceStatus === 'listening' ||
    voiceStatus === 'speaking';

  const voiceStatusLabel =
    voiceStatus === 'connecting'
      ? 'Connexion en cours...'
      : voiceStatus === 'speaking'
        ? 'Chach vous répond'
        : voiceStatus === 'listening'
          ? isMuted
            ? 'Microphone coupé'
            : 'À votre écoute'
          : voiceStatus === 'error'
            ? 'Connexion interrompue'
            : 'Prêt pour un échange vocal';

  const barMultipliers = [0.35, 0.65, 0.95, 1.0, 0.85, 0.55, 0.4];

  return (
    <div className="flex h-full flex-col rounded-2xl border border-[#E2DDD2] bg-[#FDFBF7] shadow-[0_12px_36px_-24px_rgba(26,25,23,0.18)]">
      {/* Console Header: Segmented Mode Control + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2DDD2] px-5 py-4 sm:px-6">
        <div
          role="tablist"
          aria-label="Mode d'interaction avec Chach"
          className="inline-flex items-center gap-1 rounded-lg bg-[#EFEAE0] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'chat'}
            onClick={() => handleModeSwitch('chat')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A] ${
              mode === 'chat'
                ? 'bg-[#FDFBF7] text-[#1A1917] shadow-xs'
                : 'text-[#5C5852] hover:text-[#1A1917]'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Échange écrit</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'voice'}
            onClick={() => handleModeSwitch('voice')}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A] ${
              mode === 'voice'
                ? 'bg-[#FDFBF7] text-[#1A1917] shadow-xs'
                : 'text-[#5C5852] hover:text-[#1A1917]'
            }`}
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Appel vocal</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          {mode === 'chat' && messages.length > 1 && (
            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[#5C5852] transition-colors hover:bg-[#EFEAE0] hover:text-[#1A1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Réinitialiser</span>
            </button>
          )}
          {mode === 'voice' && transcripts.length > 0 && !isCallActive && (
            <button
              type="button"
              onClick={clearTranscripts}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium text-[#5C5852] transition-colors hover:bg-[#EFEAE0] hover:text-[#1A1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Effacer la transcription</span>
            </button>
          )}
        </div>
      </div>

      {mode === 'chat' ? (
        <div className="flex flex-1 flex-col">
          {/* Suggested Questions Bar */}
          <div className="border-b border-[#E2DDD2]/70 px-5 py-3.5 sm:px-6">
            <p className="mb-2 text-[12px] font-medium text-[#5C5852]">
              Questions fréquentes des recruteurs
            </p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  disabled={isStreaming}
                  onClick={() => sendMessage(q.prompt)}
                  className="min-h-[40px] rounded-lg border border-[#E2DDD2] bg-[#F7F4EE] px-3 py-2 text-left text-[13px] font-medium text-[#1A1917] transition-colors hover:border-[#1C3D5A]/40 hover:bg-[#E9EFF4]/60 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Messages Stream */}
          <div
            ref={chatScrollRef}
            className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6 max-h-[380px] min-h-[290px]"
          >
            {messages.map((message) => {
              const isUser = message.role === 'user';
              return (
                <div
                  key={message.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-2 text-[12px] font-medium text-[#7C776F]">
                    <span>{isUser ? 'Vous' : 'Chach'}</span>
                  </div>
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 ${
                      isUser
                        ? 'bg-[#1C3D5A] text-[#FDFBF7]'
                        : 'border border-[#E2DDD2] bg-[#F7F4EE] text-[#1A1917]'
                    }`}
                  >
                    {isUser ? (
                      <p className="text-[15px] leading-[1.6] text-[#FDFBF7]">
                        {message.text}
                      </p>
                    ) : message.text ? (
                      <RichMessage text={message.text} />
                    ) : (
                      <p className="text-[14px] text-[#5C5852]">
                        Chach rédige sa réponse…
                      </p>
                    )}
                  </div>
                </div>
              );
            })}

            {chatError && (
              <div
                role="alert"
                className="rounded-xl border border-[#B91C1C]/25 bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#991B1B]"
              >
                {chatError}
              </div>
            )}
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(inputValue);
            }}
            className="border-t border-[#E2DDD2] px-5 py-4 sm:px-6"
          >
            <div className="flex items-end gap-3">
              <label htmlFor="chach-chat-input" className="sr-only">
                Poser une question à Chach
              </label>
              <textarea
                id="chach-chat-input"
                ref={inputRef}
                rows={1}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Posez une question en français, anglais, espagnol…"
                className="min-h-[44px] max-h-32 flex-1 resize-none rounded-xl border border-[#E2DDD2] bg-[#F7F4EE] px-4 py-2.5 text-[15px] text-[#1A1917] placeholder:text-[#7C776F] focus:border-[#1C3D5A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={isStreaming || inputValue.trim().length === 0}
                aria-label="Envoyer la question"
                className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-[#1C3D5A] text-[#FDFBF7] transition-colors hover:bg-[#142D44] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          {/* Voice Presence & Acoustic Visualizer */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2DDD2] bg-[#F7F4EE] px-5 py-7 text-center">
            <div className="mb-4 flex items-center gap-2 text-[13px] font-medium text-[#5C5852]">
              <Volume2 className="h-4 w-4 text-[#1C3D5A]" aria-hidden="true" />
              <span>{voiceStatusLabel}</span>
            </div>

            {/* Minimalist Acoustic Waveform */}
            <div
              aria-hidden="true"
              className="mb-6 flex h-16 items-center justify-center gap-2"
            >
              {barMultipliers.map((mult, idx) => {
                const activeScale = isCallActive
                  ? Math.max(0.2, Math.min(1, audioLevel * mult + 0.16))
                  : 0.18;
                return (
                  <span
                    key={idx}
                    style={{
                      transform: `scaleY(${activeScale})`,
                    }}
                    className={`block h-14 w-1.5 origin-center rounded-full transition-transform duration-150 ${
                      voiceStatus === 'speaking'
                        ? 'bg-[#1C3D5A]'
                        : isCallActive
                          ? 'bg-[#1A1917]'
                          : 'bg-[#C7C0B4]'
                    }`}
                  />
                );
              })}
            </div>

            {/* Voice Selection (before starting call) */}
            {!isCallActive && (
              <div className="mb-5 w-full max-w-md">
                <p className="mb-2 text-[12px] font-medium text-[#5C5852]">
                  Timbre de voix masculine de Chach
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {VOICE_OPTIONS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVoiceName(v.id)}
                      className={`min-h-[44px] rounded-lg border px-2.5 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A] ${
                        voiceName === v.id
                          ? 'border-[#1C3D5A] bg-[#E9EFF4] text-[#1A1917]'
                          : 'border-[#E2DDD2] bg-[#FDFBF7] text-[#5C5852] hover:text-[#1A1917]'
                      }`}
                    >
                      <span className="block text-[13px] font-semibold">{v.label}</span>
                      <span className="block text-[11px] text-[#5C5852]">{v.style}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Primary Voice Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              {!isCallActive ? (
                <button
                  type="button"
                  onClick={() => startCall(voiceName)}
                  className="inline-flex min-h-[44px] items-center gap-2.5 rounded-xl bg-[#1C3D5A] px-6 py-2.5 text-[14px] font-semibold text-[#FDFBF7] transition-colors hover:bg-[#142D44] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  <span>Démarrer l’entretien vocal</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2.5 text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A] ${
                      isMuted
                        ? 'border-[#1C3D5A] bg-[#E9EFF4] text-[#1C3D5A]'
                        : 'border-[#E2DDD2] bg-[#FDFBF7] text-[#1A1917] hover:bg-[#EFEAE0]'
                    }`}
                  >
                    {isMuted ? (
                      <>
                        <MicOff className="h-4 w-4" aria-hidden="true" />
                        <span>Réactiver le micro</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" aria-hidden="true" />
                        <span>Couper le micro</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={stopCall}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1A1917] px-5 py-2.5 text-[14px] font-semibold text-[#FDFBF7] transition-colors hover:bg-[#33302B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
                  >
                    <PhoneOff className="h-4 w-4" aria-hidden="true" />
                    <span>Terminer l’appel</span>
                  </button>
                </>
              )}
            </div>

            {voiceError && (
              <div
                role="alert"
                className="mt-4 w-full max-w-md rounded-lg border border-[#B91C1C]/25 bg-[#FEF2F2] px-4 py-2.5 text-[13px] text-[#991B1B]"
              >
                {voiceError}
              </div>
            )}
          </div>

          {/* Live Transcript Log */}
          <div className="mt-4">
            <p className="mb-2 text-[12px] font-medium text-[#5C5852]">
              Transcription en direct
            </p>
            <div
              ref={voiceScrollRef}
              className="h-[155px] space-y-3 overflow-y-auto rounded-xl border border-[#E2DDD2] bg-[#F7F4EE]/60 p-4"
            >
              {transcripts.length === 0 ? (
                <p className="text-[13px] leading-[1.6] text-[#7C776F]">
                  Lancez l’appel puis posez vos questions à voix haute. Chach vous répondra en temps réel dans votre langue (FR, EN, ES, PT, KO).
                </p>
              ) : (
                transcripts.map((entry) => (
                  <div key={entry.id} className="text-[13.5px] leading-[1.55]">
                    <span className="font-semibold text-[#1A1917]">
                      {entry.role === 'user' ? 'Vous : ' : 'Chach : '}
                    </span>
                    <span className="text-[#5C5852]">{entry.text}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
