import { useState } from 'react';
import { Phone } from 'lucide-react';
import { ALEXANDRE_PROFILE } from './data/alexandreProfile';
import { ChachWorkspace, type AssistantMode } from './components/ChachWorkspace';
import { DossierSection } from './components/DossierSection';

export default function App() {
  const [mode, setMode] = useState<AssistantMode>('chat');
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);

  const handleOpenVoiceFromHeader = () => {
    setMode('voice');
    document.getElementById('assistant')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAskAboutTopic = (prompt: string) => {
    setQueuedPrompt(prompt);
    document.getElementById('assistant')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#1A1917]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E2DDD2] bg-[#F7F4EE]/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#assistant"
            className="font-display text-[19px] font-medium tracking-tight text-[#1A1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
          >
            {ALEXANDRE_PROFILE.fullName}
          </a>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-7 text-[14px] font-medium text-[#5C5852]"
          >
            <a
              href="#assistant"
              className="transition-colors hover:text-[#1A1917] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Assistant
            </a>
            <a
              href="#experiences"
              className="transition-colors hover:text-[#1A1917] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Expériences
            </a>
            <a
              href="#formation"
              className="transition-colors hover:text-[#1A1917] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Formation
            </a>
            <a
              href="#contact"
              className="transition-colors hover:text-[#1A1917] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleOpenVoiceFromHeader}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1C3D5A] px-4 py-2 text-[13px] font-semibold text-[#FDFBF7] transition-colors hover:bg-[#142D44] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Appeler Chach</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-[1200px] px-6 pt-10 pb-8 lg:pt-14">
        {/* Hero Split: Editorial Profile Left + Chach Interactive Console Right */}
        <section
          id="assistant"
          className="scroll-mt-24 grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12"
        >
          {/* Left Editorial Summary */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-[13px] font-medium text-[#5C5852]">
                Assistant recruteur · Français, English, Español, Português, 한국어
              </p>

              <h1 className="mt-4 font-display text-[clamp(2.25rem,3.6vw,3.15rem)] font-medium leading-[1.12] tracking-tight text-[#1A1917]">
                Échangez avec Chach sur le parcours d’Alexandre.
              </h1>

              <p className="mt-5 text-[15.5px] leading-[1.65] text-[#5C5852]">
                {ALEXANDRE_PROFILE.summary}
              </p>
            </div>

            <div className="mt-8 border-t border-[#E2DDD2] pt-6">
              <p className="text-[13px] font-semibold text-[#1A1917]">
                {ALEXANDRE_PROFILE.headline}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-[#5C5852]">
                <span>{ALEXANDRE_PROFILE.status}</span>
                <span aria-hidden="true">·</span>
                <span>{ALEXANDRE_PROFILE.location}</span>
                <span aria-hidden="true">·</span>
                <span>{ALEXANDRE_PROFILE.mobility}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12.5px] text-[#1C3D5A] tabular-nums">
                <a
                  href={ALEXANDRE_PROFILE.phoneHref}
                  className="hover:underline underline-offset-4"
                >
                  {ALEXANDRE_PROFILE.phone}
                </a>
                <span aria-hidden="true" className="text-[#7C776F]">
                  ·
                </span>
                <a
                  href={ALEXANDRE_PROFILE.emailHref}
                  className="hover:underline underline-offset-4"
                >
                  {ALEXANDRE_PROFILE.email}
                </a>
              </div>
            </div>
          </div>

          {/* Right Chach Chat + Live Voice Workspace */}
          <div className="lg:col-span-7">
            <ChachWorkspace
              mode={mode}
              onModeChange={setMode}
              queuedPrompt={queuedPrompt}
              onConsumeQueuedPrompt={() => setQueuedPrompt(null)}
            />
          </div>
        </section>

        {/* Below-the-fold KPI Strip + Executive Dossier */}
        <DossierSection onAskAboutTopic={handleAskAboutTopic} />
      </main>
    </div>
  );
}
