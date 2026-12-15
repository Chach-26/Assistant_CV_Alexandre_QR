import { useCallback, useEffect, useRef, useState } from 'react';

export type VoiceCallStatus =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'speaking'
  | 'error';

export type MaleVoiceName = 'Charon' | 'Fenrir' | 'Puck';

export interface VoiceTranscriptEntry {
  id: string;
  role: 'user' | 'model';
  text: string;
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return float32;
}

function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * 3.5);
}

export function useLiveVoice() {
  const [status, setStatus] = useState<VoiceCallStatus>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [voiceName, setVoiceName] = useState<MaleVoiceName>('Charon');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<VoiceTranscriptEntry[]>([]);
  const [audioLevel, setAudioLevel] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const activePlaybackNodesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const isMutedRef = useRef<boolean>(false);
  const isActiveRef = useRef<boolean>(false);
  const speakingTimerRef = useRef<number | null>(null);
  const activeTurnRoleRef = useRef<'user' | 'model' | null>(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const stopPlaybackQueue = useCallback(() => {
    for (const node of activePlaybackNodesRef.current) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    activePlaybackNodesRef.current.clear();
    nextStartTimeRef.current = 0;
  }, []);

  const cleanupAudioAndSocket = useCallback(() => {
    isActiveRef.current = false;
    activeTurnRoleRef.current = null;

    if (speakingTimerRef.current !== null) {
      window.clearTimeout(speakingTimerRef.current);
      speakingTimerRef.current = null;
    }

    stopPlaybackQueue();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      try {
        processorRef.current.disconnect();
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore
      }
      sourceNodeRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore
      }
      wsRef.current = null;
    }

    setAudioLevel(0);
  }, [stopPlaybackQueue]);

  const appendTranscriptChunk = useCallback((role: 'user' | 'model', chunk: string) => {
    if (!chunk) return;
    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role && activeTurnRoleRef.current === role) {
        const needsSpace =
          !last.text.endsWith(' ') &&
          !chunk.startsWith(' ') &&
          !/^[.,!?;:')]/.test(chunk);
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text}${needsSpace ? ' ' : ''}${chunk}`,
        };
        return updated;
      }
      activeTurnRoleRef.current = role;
      return [
        ...prev,
        {
          id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role,
          text: chunk.trimStart(),
        },
      ];
    });
  }, []);

  const playAudioChunk = useCallback((base64Pcm: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;

    const float32 = base64Pcm16ToFloat32(base64Pcm);
    if (float32.length === 0) return;

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startTime = Math.max(ctx.currentTime, nextStartTimeRef.current);
    source.start(startTime);
    nextStartTimeRef.current = startTime + buffer.duration;

    activePlaybackNodesRef.current.add(source);
    source.onended = () => {
      activePlaybackNodesRef.current.delete(source);
    };

    const rms = computeRms(float32);
    setAudioLevel(rms);
    setStatus('speaking');

    if (speakingTimerRef.current !== null) {
      window.clearTimeout(speakingTimerRef.current);
    }
    const msRemaining = Math.max(180, (nextStartTimeRef.current - ctx.currentTime) * 1000 + 120);
    speakingTimerRef.current = window.setTimeout(() => {
      if (isActiveRef.current) {
        setStatus('listening');
        setAudioLevel(0);
      }
    }, msRemaining);
  }, []);

  const startCall = useCallback(async (selectedVoice?: MaleVoiceName) => {
    cleanupAudioAndSocket();
    setErrorMessage(null);
    setStatus('connecting');
    setIsMuted(false);
    isMutedRef.current = false;

    const chosenVoice = selectedVoice ?? voiceName;

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Votre navigateur ne permet pas l'accès au microphone sur cette page."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      if (inputCtx.state === 'suspended') await inputCtx.resume();
      if (outputCtx.state === 'suspended') await outputCtx.resume();
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws/live?voice=${encodeURIComponent(chosenVoice)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        isActiveRef.current = true;

        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        sourceNodeRef.current = source;
        processorRef.current = processor;

        processor.onaudioprocess = (event) => {
          if (!isActiveRef.current || isMutedRef.current) return;
          if (ws.readyState !== WebSocket.OPEN) return;

          const inputData = event.inputBuffer.getChannelData(0);
          const rms = computeRms(inputData);
          if (activePlaybackNodesRef.current.size === 0) {
            setAudioLevel(rms);
          }

          const base64 = float32ToPcm16Base64(inputData);
          ws.send(JSON.stringify({ audio: base64 }));
        };

        source.connect(processor);
        processor.connect(inputCtx.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type?: string;
            data?: string;
            text?: string;
            error?: string;
          };

          if (msg.type === 'ready') {
            setStatus('listening');
          } else if (msg.type === 'audio' && msg.data) {
            playAudioChunk(msg.data);
          } else if (msg.type === 'input_transcript' && msg.text) {
            appendTranscriptChunk('user', msg.text);
          } else if (msg.type === 'output_transcript' && msg.text) {
            appendTranscriptChunk('model', msg.text);
          } else if (msg.type === 'interrupted') {
            stopPlaybackQueue();
            activeTurnRoleRef.current = null;
            setStatus('listening');
          } else if (msg.type === 'turn_complete') {
            activeTurnRoleRef.current = null;
          } else if (msg.type === 'error') {
            setErrorMessage(
              msg.error || 'Une erreur est survenue pendant la session vocale.'
            );
            setStatus('error');
            cleanupAudioAndSocket();
          } else if (msg.type === 'closed') {
            if (isActiveRef.current) {
              setStatus('idle');
              cleanupAudioAndSocket();
            }
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      ws.onerror = () => {
        setErrorMessage("Impossible d'établir la connexion vocale en direct.");
        setStatus('error');
        cleanupAudioAndSocket();
      };

      ws.onclose = () => {
        if (isActiveRef.current) {
          setStatus('idle');
          cleanupAudioAndSocket();
        }
      };
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Impossible d'accéder au microphone pour démarrer l'appel.";
      setErrorMessage(msg);
      setStatus('error');
      cleanupAudioAndSocket();
    }
  }, [
    appendTranscriptChunk,
    cleanupAudioAndSocket,
    playAudioChunk,
    stopPlaybackQueue,
    voiceName,
  ]);

  const stopCall = useCallback(() => {
    cleanupAudioAndSocket();
    setStatus('idle');
  }, [cleanupAudioAndSocket]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      return next;
    });
  }, []);

  const clearTranscripts = useCallback(() => {
    setTranscripts([]);
    activeTurnRoleRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanupAudioAndSocket();
    };
  }, [cleanupAudioAndSocket]);

  return {
    status,
    isMuted,
    voiceName,
    setVoiceName,
    errorMessage,
    transcripts,
    audioLevel,
    startCall,
    stopCall,
    toggleMute,
    clearTranscripts,
  };
}
