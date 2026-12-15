import { useState } from 'react';
import { ArrowUpRight, Check, Copy, Mail, Phone } from 'lucide-react';
import { ALEXANDRE_PROFILE } from '../data/alexandreProfile';

interface DossierSectionProps {
  onAskAboutTopic: (prompt: string) => void;
}

export function DossierSection({ onAskAboutTopic }: DossierSectionProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(ALEXANDRE_PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      // Clipboard fallback not needed; mailto link remains available
    }
  };

  return (
    <>
      {/* 4-Column Key Highlights Strip */}
      <section aria-label="Repères clés du profil" className="mt-10 border-y border-[#E2DDD2] py-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#E2DDD2]">
          {ALEXANDRE_PROFILE.metrics.map((metric, index) => (
            <div
              key={metric.label}
              className={index === 0 ? 'lg:pr-8' : index === 3 ? 'lg:pl-8' : 'lg:px-8'}
            >
              <p className="text-[12px] font-medium text-[#7C776F]">{metric.label}</p>
              <p className="mt-1 font-display text-[24px] font-medium tracking-tight text-[#1A1917] tabular-nums">
                {metric.value}
              </p>
              <p className="mt-0.5 font-mono text-[12px] text-[#5C5852] tabular-nums">
                {metric.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Expériences Professionnelles */}
      <section id="experiences" className="scroll-mt-24 py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-[28px] font-medium tracking-tight text-[#1A1917]">
              Expériences professionnelles
            </h2>
            <p className="mt-2.5 max-w-xs text-[15px] leading-[1.6] text-[#5C5852]">
              De la prospection terrain B2B à l’organisation d’études qualitatives et à la communication visuelle.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#E2DDD2] border-t border-b border-[#E2DDD2]">
            {ALEXANDRE_PROFILE.experiences.map((exp) => (
              <article key={exp.id} className="py-7 first:pt-6 last:pb-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[18px] font-semibold tracking-tight text-[#1A1917]">
                    {exp.role}
                  </h3>
                  <span className="font-mono text-[12.5px] text-[#5C5852] tabular-nums">
                    {exp.period}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-[13.5px] text-[#5C5852]">
                  <span className="font-medium text-[#1A1917]">{exp.company}</span>
                  <span aria-hidden="true">·</span>
                  <span>{exp.contractType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{exp.location}</span>
                </div>

                <ul className="mt-4 space-y-2 text-[15px] leading-[1.6] text-[#5C5852]">
                  {exp.highlights.map((item, idx) => (
                    <li key={idx} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-[0.62em] h-1 w-1 shrink-0 rounded-full bg-[#1C3D5A]"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAboutTopic(
                        `Peux-tu me détailler l'expérience d'Alexandre en tant que ${exp.role} chez ${exp.company} et ce qu'elle apporte pour un poste commercial ?`
                      )
                    }
                    className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-[#1C3D5A] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
                  >
                    <span>Demander des précisions à Chach</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Formation Académique */}
      <section id="formation" className="scroll-mt-24 border-t border-[#E2DDD2] py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-[28px] font-medium tracking-tight text-[#1A1917]">
              Formation
            </h2>
            <p className="mt-2.5 max-w-xs text-[15px] leading-[1.6] text-[#5C5852]">
              Un cursus grande école orienté commerce international, négociation et gestion de projet.
            </p>
          </div>

          <div className="lg:col-span-8 space-y-6">
            {ALEXANDRE_PROFILE.education.map((edu) => (
              <div
                key={edu.id}
                className="rounded-xl border border-[#E2DDD2] bg-[#FDFBF7] p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-[17px] font-semibold text-[#1A1917]">
                    {edu.school}
                  </h3>
                  <span className="font-mono text-[12.5px] text-[#5C5852] tabular-nums">
                    {edu.period}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[13.5px] text-[#5C5852]">
                  <span className="font-medium text-[#1C3D5A]">{edu.degree}</span>
                  <span aria-hidden="true">·</span>
                  <span>{edu.location}</span>
                </div>
                <p className="mt-3 text-[15px] leading-[1.6] text-[#5C5852]">
                  {edu.details}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compétences, Langues & Engagements */}
      <section className="border-t border-[#E2DDD2] py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <h3 className="font-display text-[20px] font-medium text-[#1A1917]">
              Langues & Outils
            </h3>
            <dl className="mt-4 space-y-3 border-t border-[#E2DDD2] pt-4 text-[14.5px]">
              {ALEXANDRE_PROFILE.languages.map((lang) => (
                <div key={lang.name} className="flex items-baseline justify-between gap-4">
                  <dt className="font-medium text-[#1A1917]">{lang.name}</dt>
                  <dd className="font-mono text-[13px] text-[#5C5852] tabular-nums">
                    {lang.level}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 border-t border-[#E2DDD2] pt-4 text-[14px] leading-[1.6] text-[#5C5852]">
              <span className="font-medium text-[#1A1917]">Outils : </span>
              {ALEXANDRE_PROFILE.tools.join(' · ')}
            </p>
          </div>

          <div>
            <h3 className="font-display text-[20px] font-medium text-[#1A1917]">
              Savoir-être
            </h3>
            <ul className="mt-4 space-y-2.5 border-t border-[#E2DDD2] pt-4 text-[15px] text-[#5C5852]">
              {ALEXANDRE_PROFILE.softSkills.map((skill) => (
                <li key={skill} className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-1 w-1 shrink-0 rounded-full bg-[#1C3D5A]"
                  />
                  <span>{skill}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-[20px] font-medium text-[#1A1917]">
              Engagements & Intérêts
            </h3>
            <ul className="mt-4 space-y-2.5 border-t border-[#E2DDD2] pt-4 text-[14.5px] leading-[1.55] text-[#5C5852]">
              {ALEXANDRE_PROFILE.engagements.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[0.6em] h-1 w-1 shrink-0 rounded-full bg-[#1C3D5A]"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-[#E2DDD2] pt-4 text-[14px] leading-[1.6] text-[#5C5852]">
              <span className="font-medium text-[#1A1917]">Centres d’intérêt : </span>
              {ALEXANDRE_PROFILE.interests.join(' · ')}
            </p>
          </div>
        </div>
      </section>

      {/* Contact Direct */}
      <footer id="contact" className="scroll-mt-24 border-t border-[#E2DDD2] py-14">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div>
            <p className="text-[13px] font-medium text-[#5C5852]">
              Pour une prise de rendez-vous, des prétentions ou une disponibilité après août 2027
            </p>
            <h2 className="mt-2 font-display text-[28px] font-medium tracking-tight text-[#1A1917]">
              Contacter directement Alexandre Herranz
            </h2>
            <p className="mt-2 text-[14px] text-[#5C5852]">
              {ALEXANDRE_PROFILE.location} · {ALEXANDRE_PROFILE.mobility}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={ALEXANDRE_PROFILE.phoneHref}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#E2DDD2] bg-[#FDFBF7] px-4 py-2.5 font-mono text-[13.5px] font-medium text-[#1A1917] tabular-nums transition-colors hover:border-[#1C3D5A]/50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
            >
              <Phone className="h-4 w-4 text-[#1C3D5A]" aria-hidden="true" />
              <span>{ALEXANDRE_PROFILE.phone}</span>
            </a>

            <a
              href={ALEXANDRE_PROFILE.emailHref}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1C3D5A] px-4 py-2.5 text-[13.5px] font-semibold text-[#FDFBF7] transition-colors hover:bg-[#142D44] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>{ALEXANDRE_PROFILE.email}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label="Copier l'adresse email d'Alexandre Herranz"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2DDD2] bg-[#FDFBF7] px-3.5 py-2.5 text-[13px] font-medium text-[#5C5852] transition-colors hover:text-[#1A1917] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C3D5A]"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-4 w-4 text-[#1C3D5A]" aria-hidden="true" />
                  <span>Copié</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copier</span>
                </>
              )}
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
