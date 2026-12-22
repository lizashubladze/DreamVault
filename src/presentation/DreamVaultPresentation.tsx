import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudMoon,
  Compass,
  ExternalLink,
  Gamepad2,
  Globe,
  ImageOff,
  LightbulbOff,
  Link2,
  Maximize2,
  Minimize2,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Sparkles,
  StickyNote,
  Timer,
} from 'lucide-react';
import heroPortalImg from '../assets/images/dreamvault_hero_portal_1797881896764.jpg';
import aiMemoryImg from '../assets/images/dreamvault_ai_memory_1797881896058.jpg';
import worldPreviewImg from '../assets/images/dreamvault_world_preview_1797881897792.jpg';
import { LumiPreview } from '../website/LumiPreview';
import { StarfieldBackdrop } from '../website/StarfieldBackdrop';
import {
  hasExternalWebsiteUrl,
  loadPresentationDraft,
  PresentationDraft,
  resetPresentationDraft,
  savePresentationDraft,
  SLIDES,
  TOTAL_PRESENTATION_SECONDS,
  WEBSITE_URL,
} from './config';

interface DreamVaultPresentationProps {
  onOpenInternalWebsite: () => void;
}

const TIMELINE_STEPS = [
  { step: '01', label: 'Concept' },
  { step: '02', label: 'Design' },
  { step: '03', label: 'AI Build' },
  { step: '04', label: 'Iterate' },
];

function formatSeconds(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(clamped / 60)).padStart(2, '0');
  const ss = String(clamped % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function DreamVaultPresentation({
  onOpenInternalWebsite,
}: DreamVaultPresentationProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [draft, setDraft] = useState<PresentationDraft>(() => loadPresentationDraft());
  const [editMode, setEditMode] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);

  // 40-second rehearsal timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const currentSlide = SLIDES[slideIndex];
  const externalConfigured = hasExternalWebsiteUrl(WEBSITE_URL);

  useEffect(() => {
    savePresentationDraft(draft);
  }, [draft]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (prev + 1 >= TOTAL_PRESENTATION_SECONDS) {
          setTimerRunning(false);
          return TOTAL_PRESENTATION_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const goNext = useCallback(() => {
    setSlideIndex((prev) => Math.min(SLIDES.length - 1, prev + 1));
  }, []);

  const goPrev = useCallback(() => {
    setSlideIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleGoToWebsite = useCallback(() => {
    if (hasExternalWebsiteUrl(WEBSITE_URL)) {
      window.location.assign(WEBSITE_URL.trim());
    } else {
      onOpenInternalWebsite();
    }
  }, [onOpenInternalWebsite]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || target?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Escape' && presentationMode) {
        setPresentationMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, presentationMode]);


  const toggleToolUsed = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      tools: prev.tools.map((t) =>
        t.id === id ? { ...t, used: !t.used } : t
      ),
    }));
  };

  const updateToolField = (id: string, field: 'name' | 'role', value: string) => {
    setDraft((prev) => ({
      ...prev,
      tools: prev.tools.map((t) =>
        t.id === id ? { ...t, [field]: value } : t
      ),
    }));
  };

  const updateImprovement = (
    id: string,
    field: 'before' | 'after',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      improvements: prev.improvements.map((imp) =>
        imp.id === id ? { ...imp, [field]: value, isPlaceholder: false } : imp
      ),
    }));
  };

  const updateNote = (index: number, value: string) => {
    setDraft((prev) => {
      const next = [...prev.speakerNotes];
      next[index] = value;
      return { ...prev, speakerNotes: next };
    });
  };

  const handleResetDraft = () => {
    setDraft(resetPresentationDraft());
  };

  const progressRatio = ((slideIndex + 1) / SLIDES.length) * 100;

  return (
    <div className="dv-site-root relative flex min-h-[100dvh] w-full flex-col overflow-x-clip text-[#f5f2ff]">
      <StarfieldBackdrop />

      {/* Top Presenter Bar — ultra minimal in Presentation Mode */}
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[#B99AFF]/15 bg-[#1B1238]/65 px-4 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <svg
            width="22"
            height="22"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M14 2.5C7.649 2.5 2.5 7.649 2.5 14C2.5 20.351 7.649 25.5 14 25.5C18.672 25.5 22.694 22.712 24.496 18.705C22.845 19.658 20.927 20.2 18.88 20.2C12.76 20.2 7.8 15.24 7.8 9.12C7.8 6.956 8.421 4.938 9.494 3.232C10.903 2.758 12.421 2.5 14 2.5Z"
              fill="url(#dvPresLogoGrad)"
            />
            <path
              d="M19.5 6.5L20.65 9.35L23.5 10.5L20.65 11.65L19.5 14.5L18.35 11.65L15.5 10.5L18.35 9.35L19.5 6.5Z"
              fill="#9EDFFF"
            />
            <defs>
              <linearGradient
                id="dvPresLogoGrad"
                x1="2.5"
                y1="2.5"
                x2="24.5"
                y2="25.5"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#B99AFF" />
                <stop offset="0.6" stopColor="#F2B8E5" />
                <stop offset="1" stopColor="#9EDFFF" />
              </linearGradient>
            </defs>
          </svg>
          <span className="font-display text-sm font-bold tracking-[0.16em] text-[#f5f2ff] whitespace-nowrap">
            DREAMVAULT
          </span>
          {!presentationMode && (
            <span className="hidden text-xs text-[#e9d5ff]/60 sm:inline whitespace-nowrap">
              · Pitch Deck · {currentSlide.label} ({currentSlide.durationSec}s)
            </span>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {!presentationMode && (
            <>
              {/* 40-second rehearsal timer */}
              <div className="hidden items-center gap-1.5 rounded-lg border border-[#B99AFF]/20 bg-[#1B1238]/75 px-2.5 py-1.5 text-xs tabular-nums md:flex">
                <Timer className="h-3.5 w-3.5 text-[#9EDFFF]" />
                <span
                  className={
                    elapsedSec >= TOTAL_PRESENTATION_SECONDS
                      ? 'font-semibold text-[#F2B8E5]'
                      : 'text-[#e9d5ff]/90'
                  }
                >
                  {formatSeconds(elapsedSec)} / {formatSeconds(TOTAL_PRESENTATION_SECONDS)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  aria-label={timerRunning ? 'Pause pitch timer' : 'Start pitch timer'}
                  className="ml-1 rounded p-0.5 text-[#9EDFFF] hover:bg-white/10 cursor-pointer"
                >
                  {timerRunning ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setElapsedSec(0);
                  }}
                  aria-label="Reset pitch timer"
                  className="rounded p-0.5 text-[#e9d5ff]/65 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setEditMode((e) => !e)}
                aria-pressed={editMode}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  editMode
                    ? 'border-[#F2B8E5]/60 bg-[#7251B5]/60 text-white'
                    : 'border-[#B99AFF]/25 bg-white/5 text-[#e9d5ff]/85 hover:bg-white/10'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{editMode ? 'Done' : 'Edit'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowNotes((n) => !n)}
                aria-pressed={showNotes}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  showNotes
                    ? 'border-[#9EDFFF]/60 bg-[#7251B5]/55 text-white'
                    : 'border-[#B99AFF]/25 bg-white/5 text-[#e9d5ff]/85 hover:bg-white/10'
                }`}
              >
                <StickyNote className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Notes (ქარ)</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setPresentationMode((p) => {
                if (!p) {
                  setEditMode(false);
                  setShowNotes(false);
                }
                return !p;
              });
            }}
            aria-label={
              presentationMode ? 'Exit presentation mode' : 'Enter presentation mode'
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#B99AFF]/25 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-[#e9d5ff]/90 transition-colors hover:bg-white/12 whitespace-nowrap cursor-pointer"
          >
            {presentationMode ? (
              <>
                <Minimize2 className="h-3.5 w-3.5 text-[#9EDFFF]" />
                <span className="hidden sm:inline">Exit Present</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5 text-[#B99AFF]" />
                <span className="hidden sm:inline">Present</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Slide Stage */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-4 sm:px-8 sm:py-6">
        <div
          key={slideIndex}
          className="dv-slide-enter mx-auto flex w-full max-w-6xl flex-col justify-center"
        >
          {/* ================= SLIDE 1 — STARTUP NAME & VALUE PROPOSITION ================= */}
          {slideIndex === 0 && (
            <section
              aria-label="Slide 1: DreamVault"
              className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10"
            >
              <div className="min-w-0 text-center lg:col-span-5 lg:text-left">
                <p className="text-sm font-medium tracking-[0.18em] text-[#F2B8E5] uppercase">
                  AI Dream Archive
                </p>
                <h1
                  className="font-display mt-3 font-bold tracking-[0.06em] text-[#f5f2ff] drop-shadow-[0_8px_40px_rgba(114,81,181,0.55)]"
                  style={{ fontSize: 'clamp(2rem, 3.3vw, 3.1rem)', lineHeight: 1.08 }}
                >
                  DREAMVAULT
                </h1>
                <p className="font-display mt-3 text-lg font-semibold text-[#9EDFFF] sm:text-xl">
                  &ldquo;Never Lose a Dream Again.&rdquo;
                </p>
                <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-[#e9d5ff]/92 sm:text-lg lg:mx-0">
                  Turn forgotten dreams into unforgettable visual memories.
                </p>
                <p className="mx-auto mt-2.5 max-w-md text-xs text-[#e9d5ff]/65 sm:text-sm lg:mx-0">
                  AI dream capture for creative minds.
                </p>
              </div>

              {/* Right visual column: portal artwork & original Lumi side-by-side with ZERO overlap */}
              <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:items-stretch lg:col-span-7">
                <div className="dv-float-slow relative flex min-w-0 flex-1 overflow-hidden rounded-3xl border border-[#B99AFF]/35 bg-[#231747]/70 shadow-[0_30px_90px_rgba(114,81,181,0.45)]">
                  <div className="aspect-[16/11] w-full overflow-hidden sm:aspect-auto sm:min-h-[240px]">
                    <img
                      src={heroPortalImg}
                      alt="Glowing DreamVault crystal portal floating above twilight clouds"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1B1238]/65 via-transparent to-[#1B1238]/10"
                    aria-hidden="true"
                  />
                </div>

                {/* Original Lumi Dream Keeper asset in its own clean glass panel */}
                <div className="flex shrink-0 flex-col items-center justify-center rounded-3xl border border-[#B99AFF]/25 bg-[#1B1238]/70 px-3 py-3 backdrop-blur-md shadow-xl">
                  <LumiPreview compact />
                  <p className="mt-1.5 text-[11px] font-medium tracking-wide text-[#e9d5ff]/75">
                    Lumi · Dream Keeper
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* ================= SLIDE 2 — CUSTOMER PROBLEM & INITIAL HYPOTHESIS ================= */}
          {slideIndex === 1 && (
            <section
              aria-label="Slide 2: Why DreamVault Matters"
              className="relative mx-auto w-full max-w-5xl"
            >
              {/* Soft ambient floating glow accents unique to Slide 2 */}
              <div
                className="pointer-events-none absolute -top-10 left-[12%] h-48 w-48 rounded-full opacity-25 blur-3xl"
                style={{ background: 'radial-gradient(circle, #B99AFF 0%, transparent 70%)' }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute bottom-0 right-[10%] h-56 w-56 rounded-full opacity-20 blur-3xl"
                style={{ background: 'radial-gradient(circle, #F2B8E5 0%, transparent 70%)' }}
                aria-hidden="true"
              />

              <div className="relative text-center">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#9EDFFF] uppercase">
                  Initial Problem Hypothesis · 12s
                </p>
                <h2
                  className="font-display text-balance mt-2.5 font-bold text-[#f5f2ff] drop-shadow-[0_6px_30px_rgba(114,81,181,0.45)]"
                  style={{ fontSize: 'clamp(2.1rem, 4.5vw, 3.5rem)' }}
                >
                  Why DreamVault Matters
                </h2>
                <p className="mt-2.5 font-display text-base font-medium tracking-wide text-[#F2B8E5] sm:text-xl">
                  Every forgotten dream is a lost story.
                </p>
              </div>

              {/* Three Insight Cards */}
              <div className="relative mt-9 grid grid-cols-1 gap-5 md:grid-cols-3">
                {[
                  {
                    index: '01',
                    title: 'Forgotten Dreams',
                    text: 'Dreams fade quickly after waking up.',
                    icon: CloudMoon,
                    accent: '#B99AFF',
                    glow: 'rgba(185, 154, 255, 0.22)',
                    border: 'rgba(185, 154, 255, 0.3)',
                  },
                  {
                    index: '02',
                    title: 'Lost Ideas',
                    text: 'Creative details are difficult to preserve.',
                    icon: LightbulbOff,
                    accent: '#F2B8E5',
                    glow: 'rgba(242, 184, 229, 0.22)',
                    border: 'rgba(242, 184, 229, 0.3)',
                  },
                  {
                    index: '03',
                    title: 'No Visual Memories',
                    text: 'Words cannot fully recreate dream imagery.',
                    icon: ImageOff,
                    accent: '#9EDFFF',
                    glow: 'rgba(158, 223, 255, 0.22)',
                    border: 'rgba(158, 223, 255, 0.3)',
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <article
                      key={card.index}
                      className="dv-site-card group relative flex min-h-[205px] flex-col justify-between overflow-hidden rounded-3xl p-6 sm:p-7"
                      style={{ borderColor: card.border }}
                    >
                      <div
                        className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full opacity-70 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                        style={{
                          background: `radial-gradient(circle, ${card.glow} 0%, transparent 72%)`,
                        }}
                        aria-hidden="true"
                      />

                      <div className="relative">
                        <div className="flex items-center justify-between gap-3">
                          <div
                            className="flex h-12 w-12 items-center justify-center rounded-2xl border bg-[#1B1238]/80"
                            style={{
                              borderColor: card.border,
                              color: card.accent,
                              boxShadow: `0 0 24px ${card.glow}`,
                            }}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <span
                            className="text-xs font-semibold tabular-nums tracking-wider"
                            style={{ color: card.accent }}
                          >
                            {card.index}
                          </span>
                        </div>

                        <h3 className="font-display mt-5 text-lg font-bold tracking-wide text-[#f5f2ff] sm:text-xl">
                          {card.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#e9d5ff]/88 sm:text-[15px]">
                          {card.text}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Highlighted Initial Hypothesis Section */}
              <div className="relative mt-6 overflow-hidden rounded-3xl border border-[#B99AFF]/35 bg-gradient-to-r from-[#26184c]/85 via-[#301e5e]/80 to-[#22194a]/85 px-6 py-6 text-center shadow-[0_20px_60px_rgba(114,81,181,0.3)] backdrop-blur-md sm:px-10 sm:py-7">
                <div
                  className="pointer-events-none absolute left-1/2 top-0 h-28 w-2/3 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
                  style={{
                    background:
                      'radial-gradient(ellipse, #B99AFF 0%, #F2B8E5 45%, transparent 75%)',
                  }}
                  aria-hidden="true"
                />

                <div className="relative">
                  <p className="text-xs font-semibold tracking-[0.18em] text-[#F2B8E5] uppercase">
                    Our Initial Hypothesis
                  </p>
                  <p className="font-display text-balance mx-auto mt-2.5 max-w-3xl text-lg font-bold leading-snug text-[#f5f2ff] sm:text-2xl">
                    &ldquo;People need a better way to capture and visualize their dreams.&rdquo;
                  </p>
                  <p className="mt-3 inline-flex items-center justify-center gap-2 text-xs font-medium text-[#9EDFFF]/90">
                    <Compass className="h-3.5 w-3.5 shrink-0" />
                    <span>Customer interviews: next validation step</span>
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* ================= SLIDE 3 — PROCESS, TOOLS & BEST PROMPT ================= */}
          {slideIndex === 2 && (
            <section
              aria-label="Slide 3: From Imagination to Innovation"
              className="mx-auto w-full max-w-5xl"
            >
              <div className="text-center">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#B99AFF] uppercase">
                  Process &amp; Tools · 10s
                </p>
                <h2
                  className="font-display text-balance mt-2 font-bold text-[#f5f2ff]"
                  style={{ fontSize: 'clamp(1.9rem, 4.2vw, 3.25rem)' }}
                >
                  From Imagination to Innovation
                </h2>
              </div>

              {/* Compact Visual Timeline */}
              <div className="relative mx-auto mt-7 max-w-2xl">
                <div
                  className="pointer-events-none absolute left-[10%] right-[10%] top-4 h-px bg-gradient-to-r from-[#B99AFF]/30 via-[#F2B8E5]/70 to-[#9EDFFF]/50"
                  aria-hidden="true"
                />
                <div className="relative z-10 grid grid-cols-4 gap-2 text-center">
                  {TIMELINE_STEPS.map((st) => (
                    <div key={st.step} className="flex flex-col items-center">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#B99AFF]/45 bg-[#1B1238] text-xs font-bold tabular-nums text-[#9EDFFF]">
                        {st.step}
                      </span>
                      <span className="mt-1.5 text-xs font-medium text-[#e9d5ff]/85">
                        {st.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tools Grid + Best Prompt Spotlight */}
              <div className="mt-8 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-7">
                  {draft.tools.map((tool) => (
                    <div
                      key={tool.id}
                      className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                        tool.used
                          ? 'dv-site-card border-[#9EDFFF]/35'
                          : 'border-[#B99AFF]/15 bg-[#1B1238]/45 opacity-75'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        {editMode ? (
                          <input
                            type="text"
                            value={tool.name}
                            onChange={(e) =>
                              updateToolField(tool.id, 'name', e.target.value)
                            }
                            aria-label="Tool name"
                            className="dv-site-input w-full rounded-lg px-2.5 py-1 text-sm font-semibold"
                          />
                        ) : (
                          <h3 className="font-display text-sm font-bold text-[#f5f2ff] sm:text-base">
                            {tool.name}
                          </h3>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleToolUsed(tool.id)}
                          aria-label={`Toggle ${tool.name} used status`}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                            tool.used
                              ? 'bg-[#86efac]/15 text-[#86efac]'
                              : 'bg-white/5 text-[#e9d5ff]/55'
                          }`}
                        >
                          {tool.used && <Check className="h-3 w-3" />}
                          {tool.used ? 'Used' : 'Optional'}
                        </button>
                      </div>

                      {editMode ? (
                        <input
                          type="text"
                          value={tool.role}
                          onChange={(e) =>
                            updateToolField(tool.id, 'role', e.target.value)
                          }
                          aria-label="Tool description"
                          className="dv-site-input mt-2 w-full rounded-lg px-2.5 py-1 text-xs"
                        />
                      ) : (
                        <p className="mt-2 text-xs text-[#e9d5ff]/75">{tool.role}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Highlighted Our Best Prompt */}
                <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#F2B8E5]/35 bg-[#231747]/75 lg:col-span-5">
                  <img
                    src={aiMemoryImg}
                    alt="Dream journal transforming into luminous painted memories"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover opacity-35"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1B1238]/95 via-[#1B1238]/72 to-[#1B1238]/55"
                    aria-hidden="true"
                  />
                  <div className="relative flex h-full flex-col justify-between p-6">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#F2B8E5] uppercase">
                        <Sparkles className="h-3.5 w-3.5" />
                        Our Best Prompt
                      </p>
                      {editMode ? (
                        <textarea
                          value={draft.bestPrompt}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              bestPrompt: e.target.value,
                            }))
                          }
                          rows={3}
                          aria-label="Our Best Prompt"
                          className="dv-site-input mt-3 w-full resize-none rounded-xl p-3 text-sm"
                        />
                      ) : (
                        <blockquote className="font-display mt-3 text-xl font-bold leading-snug text-[#f5f2ff] sm:text-2xl">
                          &ldquo;{draft.bestPrompt}&rdquo;
                        </blockquote>
                      )}
                    </div>
                    <p className="mt-4 text-xs leading-relaxed text-[#9EDFFF]/90">
                      Guided DreamVault&rsquo;s visual identity and AI memory concept.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ================= SLIDE 4 — BEFORE / AFTER & WEBSITE ACCESS ================= */}
          {slideIndex === 3 && (
            <section
              aria-label="Slide 4: From Idea to Experience"
              className="relative mx-auto w-full max-w-5xl"
            >
              {/* Soft ambient glow halos for Slide 4 */}
              <div
                className="pointer-events-none absolute -top-8 right-[8%] h-48 w-48 rounded-full opacity-25 blur-3xl"
                style={{ background: 'radial-gradient(circle, #9EDFFF 0%, transparent 72%)' }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute bottom-10 left-[6%] h-48 w-48 rounded-full opacity-20 blur-3xl"
                style={{ background: 'radial-gradient(circle, #F2B8E5 0%, transparent 72%)' }}
                aria-hidden="true"
              />

              <div className="relative text-center">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#F2B8E5] uppercase">
                  Evolution · 10s
                </p>
                <h2
                  className="font-display text-balance mt-2 font-bold text-[#f5f2ff] drop-shadow-[0_6px_30px_rgba(114,81,181,0.45)]"
                  style={{ fontSize: 'clamp(2.05rem, 4.4vw, 3.45rem)' }}
                >
                  From Idea to Experience
                </h2>
                <p className="mt-2 font-display text-sm font-medium tracking-wide text-[#9EDFFF] sm:text-lg">
                  DreamVault evolved into a connected digital experience.
                </p>
              </div>

              {/* Column Labels (Desktop) */}
              <div className="relative mt-5 hidden grid-cols-12 items-center gap-3 px-2 sm:grid">
                <p className="col-span-5 text-xs font-semibold tracking-[0.16em] text-[#b2a4c7]/75 uppercase">
                  Before
                </p>
                <div className="col-span-1" />
                <p className="col-span-6 text-xs font-semibold tracking-[0.16em] text-[#9EDFFF] uppercase">
                  After — DreamVault Today
                </p>
              </div>

              {/* 3-Row Premium BEFORE → AFTER Comparison */}
              <div className="relative mt-2.5 space-y-2.5">
                {draft.improvements.map((imp, idx) => {
                  const rowIcons = [Globe, Link2, Gamepad2];
                  const RowIcon = rowIcons[idx % rowIcons.length];
                  const accents = ['#B99AFF', '#F2B8E5', '#9EDFFF'];
                  const glows = [
                    'rgba(185, 154, 255, 0.24)',
                    'rgba(242, 184, 229, 0.24)',
                    'rgba(158, 223, 255, 0.24)',
                  ];
                  const accent = accents[idx % accents.length];
                  const glow = glows[idx % glows.length];
                  const categoryLabel =
                    imp.category ??
                    ['Website Development', 'Game Integration', 'Game Experience'][idx] ??
                    `Improvement 0${idx + 1}`;

                  return (
                    <div
                      key={imp.id}
                      className="grid grid-cols-1 items-stretch gap-2 sm:grid-cols-12 sm:gap-3"
                    >
                      {/* BEFORE column — muted purple & grey */}
                      <div className="flex flex-col justify-center rounded-2xl border border-[#8f7da8]/20 bg-[#211936]/55 px-4 py-3.5 backdrop-blur-sm sm:col-span-5 sm:px-5 sm:py-4">
                        <p className="text-[11px] font-semibold tracking-wider text-[#a99abc]/75 uppercase">
                          0{idx + 1} · {categoryLabel}
                          <span className="ml-1.5 sm:hidden">· Before</span>
                        </p>
                        {editMode ? (
                          <input
                            type="text"
                            value={imp.before}
                            onChange={(e) =>
                              updateImprovement(imp.id, 'before', e.target.value)
                            }
                            aria-label={`${categoryLabel} before`}
                            className="dv-site-input mt-1.5 w-full rounded-lg px-2.5 py-1.5 text-sm"
                          />
                        ) : (
                          <p className="mt-1.5 text-sm leading-snug text-[#cbc0d8]/75">
                            {imp.before}
                          </p>
                        )}
                      </div>

                      {/* Arrow connector */}
                      <div className="flex items-center justify-center sm:col-span-1">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#B99AFF]/30 bg-[#1B1238]/80 text-[#9EDFFF] shadow-[0_0_16px_rgba(158,223,255,0.2)]">
                          <ArrowRight className="hidden h-4 w-4 sm:block" />
                          <ArrowDown className="h-4 w-4 sm:hidden" />
                        </span>
                      </div>

                      {/* AFTER column — visually prominent glowing lavender / pink / sky-blue card */}
                      <div
                        className="relative flex items-start gap-3.5 overflow-hidden rounded-2xl border bg-gradient-to-r from-[#2c1e57]/85 via-[#331f5f]/80 to-[#1f2352]/85 px-4 py-3.5 backdrop-blur-md sm:col-span-6 sm:items-center sm:px-5 sm:py-4"
                        style={{
                          borderColor: `${accent}66`,
                          boxShadow: `0 10px 30px ${glow}`,
                        }}
                      >
                        <div
                          className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-55 blur-2xl"
                          style={{
                            background: `radial-gradient(circle, ${glow} 0%, transparent 72%)`,
                          }}
                          aria-hidden="true"
                        />
                        <div
                          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border bg-[#1B1238]/80"
                          style={{ borderColor: `${accent}55`, color: accent }}
                        >
                          <RowIcon className="h-4.5 w-4.5" />
                        </div>
                        <div className="relative min-w-0 flex-1">
                          <p
                            className="text-[11px] font-semibold tracking-wider uppercase sm:hidden"
                            style={{ color: accent }}
                          >
                            After · {categoryLabel}
                          </p>
                          {editMode ? (
                            <input
                              type="text"
                              value={imp.after}
                              onChange={(e) =>
                                updateImprovement(imp.id, 'after', e.target.value)
                              }
                              aria-label={`${categoryLabel} after`}
                              className="dv-site-input mt-1 w-full rounded-lg px-2.5 py-1.5 text-sm sm:mt-0"
                            />
                          ) : (
                            <p className="mt-0.5 text-sm font-semibold leading-snug text-[#f5f2ff] sm:mt-0 sm:text-[15px]">
                              {imp.after}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Final Prominent Call to Action */}
              <div className="relative mt-4 overflow-hidden rounded-3xl border border-[#B99AFF]/40 shadow-[0_24px_80px_rgba(114,81,181,0.4)]">
                <img
                  src={worldPreviewImg}
                  alt="Interconnected floating dream islands leading to the DreamVault portal"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover opacity-50"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1B1238]/92 via-[#1B1238]/80 to-[#1B1238]/76"
                  aria-hidden="true"
                />
                <div className="relative flex flex-col items-center justify-between gap-4 px-6 py-5 text-center sm:flex-row sm:px-8 sm:py-6 sm:text-left">
                  <div>
                    <h3 className="font-display text-xl font-bold text-[#f5f2ff] sm:text-2xl">
                      Explore the DreamVault experience.
                    </h3>
                    <p className="mt-1 text-xs text-[#e9d5ff]/75">
                      {externalConfigured
                        ? `Linked directly to: ${WEBSITE_URL}`
                        : 'External URL not added yet — paste it into WEBSITE_URL in src/presentation/config.ts (currently opens the connected DreamVault website).'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoToWebsite}
                    className="dv-site-cta inline-flex shrink-0 items-center gap-2.5 rounded-2xl px-9 py-4 text-base font-bold whitespace-nowrap cursor-pointer"
                  >
                    <span>Go To Website</span>
                    <ExternalLink className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Collapsible Editable Georgian Speaker Notes Tray */}
      {showNotes && !presentationMode && (
        <aside
          aria-label="Georgian speaker notes"
          className="relative z-30 border-t border-[#9EDFFF]/25 bg-[#160e2f]/95 px-4 py-4 backdrop-blur-md sm:px-8"
        >
          <div className="mx-auto max-w-5xl">
            <div className="mb-2 flex items-center justify-between gap-4">
              <p className="text-xs font-semibold text-[#9EDFFF]">
                Speaker Notes (ქართული) · Slide {currentSlide.number}/4 · Target{' '}
                {currentSlide.durationSec}s
              </p>
              <button
                type="button"
                onClick={handleResetDraft}
                className="text-xs font-medium text-[#e9d5ff]/60 transition-colors hover:text-[#F2B8E5] cursor-pointer"
              >
                Reset edits
              </button>
            </div>
            <textarea
              value={draft.speakerNotes[slideIndex] ?? ''}
              onChange={(e) => updateNote(slideIndex, e.target.value)}
              rows={2}
              aria-label={`Slide ${currentSlide.number} Georgian speaker note`}
              className="dv-site-input w-full resize-none rounded-xl px-3.5 py-2.5 text-sm leading-relaxed text-[#f5f2ff]"
            />
          </div>
        </aside>
      )}

      {/* Bottom Slide Navigation Bar */}
      <footer className="relative z-30 shrink-0 border-t border-[#B99AFF]/15 bg-[#1B1238]/75 backdrop-blur-md">
        {/* Progress hairline */}
        <div className="h-0.5 w-full bg-[#B99AFF]/15" aria-hidden="true">
          <div
            className="h-full bg-gradient-to-r from-[#B99AFF] via-[#F2B8E5] to-[#9EDFFF] transition-transform duration-300 origin-left"
            style={{ transform: `scaleX(${progressRatio / 100})` }}
          />
        </div>

        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
          <button
            type="button"
            onClick={goPrev}
            disabled={slideIndex === 0}
            aria-label="Previous slide"
            className="dv-site-btn-ghost inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-35 disabled:cursor-not-allowed sm:text-sm whitespace-nowrap cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>

          {/* Clickable slide indicators: 1/4, 2/4, 3/4, 4/4 */}
          <div className="flex items-center gap-3">
            <span
              className="text-xs font-bold tabular-nums text-[#f5f2ff] sm:text-sm"
              aria-live="polite"
            >
              {currentSlide.number}/4
            </span>
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Slide selector">
              {SLIDES.map((s) => {
                const active = s.index === slideIndex;
                return (
                  <button
                    key={s.number}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Go to slide ${s.number}: ${s.title}`}
                    onClick={() => setSlideIndex(s.index)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      active
                        ? 'w-7 bg-gradient-to-r from-[#B99AFF] to-[#F2B8E5]'
                        : 'w-2 bg-[#B99AFF]/35 hover:bg-[#9EDFFF]/70'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {slideIndex < SLIDES.length - 1 ? (
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="dv-site-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold sm:text-sm whitespace-nowrap cursor-pointer"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGoToWebsite}
              className="dv-site-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold sm:text-sm whitespace-nowrap cursor-pointer"
            >
              Go To Website
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
