import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  FolderHeart,
  Layers,
  Menu,
  Mic,
  Play,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import heroPortalImg from '../assets/images/dreamvault_hero_portal_1797881896764.jpg';
import aiMemoryImg from '../assets/images/dreamvault_ai_memory_1797881896058.jpg';
import worldPreviewImg from '../assets/images/dreamvault_world_preview_1797881897792.jpg';
import { LEVELS } from '../game/levels';
import { loadProgress } from '../game/storage';
import { AuthModalMode } from './AuthModal';
import { LumiPreview } from './LumiPreview';
import { SiteSession } from './session';
import { StarfieldBackdrop } from './StarfieldBackdrop';

interface DreamVaultWebsiteProps {
  session: SiteSession | null;
  onStartGame: () => void;
  onOpenHowToPlay: () => void;
  onOpenAuth: (mode: AuthModalMode) => void;
}

const PROBLEM_CARDS = [
  {
    index: '01',
    title: 'Forgotten Dreams',
    description:
      'Most dreams fade within minutes of waking, leaving behind only fragmented feelings before anyone can capture them.',
  },
  {
    index: '02',
    title: 'Lost Creativity',
    description:
      'Original worlds, stories, and artistic concepts sparked during sleep vanish before writers, designers, or dreamers can explore them.',
  },
  {
    index: '03',
    title: 'No Visual Memories',
    description:
      'Plain text notes rarely hold the atmosphere, lighting, and emotion of a dream—making past entries hard to revisit or share.',
  },
];

const SOLUTION_STEPS = [
  {
    step: 'Step 01',
    title: 'Capture your dream',
    description:
      'Record waking memories quickly by voice or short text notes before details dissolve.',
  },
  {
    step: 'Step 02',
    title: 'Visualize it with AI',
    description:
      'Transform written descriptions into expressive dream scenes that reflect mood, setting, and symbolism.',
  },
  {
    step: 'Step 03',
    title: 'Preserve it in your personal archive',
    description:
      'Organize every visualized memory inside a private vault you can revisit, theme, and expand over time.',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    title: 'Wake & Record',
    subtitle: 'Planned Input Flow',
    description:
      'Speak or type the core fragments you remember—places, feelings, symbols, and colors.',
  },
  {
    num: '02',
    title: 'Reconstruct Visually',
    subtitle: 'Planned AI Pipeline',
    description:
      'Guided prompts turn raw memories into cohesive dream imagery and short illustrated story panels.',
  },
  {
    num: '03',
    title: 'Archive & Explore',
    subtitle: 'Vault & Interactive World',
    description:
      'Save entries into themed collections and explore DreamVault concepts through our playable prototype.',
  },
];

const FEATURES = [
  {
    title: 'AI Dream Visualization',
    availability: 'Planned for MVP',
    isLive: false,
    icon: Sparkles,
    span: 'lg:col-span-2',
    description:
      'Convert dream descriptions into painterly visual scenes and memory cards tailored to the mood, setting, and symbols you describe.',
  },
  {
    title: 'Voice and Text Recording',
    availability: 'Planned for MVP',
    isLive: false,
    icon: Mic,
    span: 'lg:col-span-1',
    description:
      'Fast morning capture designed for sleepy hands—dictate a dream in seconds or write structured text entries.',
  },
  {
    title: 'Personal Dream Archive',
    availability: 'Planned for MVP',
    isLive: false,
    icon: Layers,
    span: 'lg:col-span-1',
    description:
      'A chronological, searchable library keeping every dream journal entry and generated scene safely organized.',
  },
  {
    title: 'Dream Collections',
    availability: 'Planned for MVP',
    isLive: false,
    icon: FolderHeart,
    span: 'lg:col-span-1',
    description:
      'Group recurring places, motifs, and story arcs into curated dream collections you can revisit for inspiration.',
  },
  {
    title: 'Creative Dream Exploration',
    availability: 'Available in Prototype',
    isLive: true,
    icon: Compass,
    span: 'lg:col-span-1',
    description:
      'Play DreamVault: Lost in Dreams—our live 7-level interactive story world introducing the vision, product, and grant plan.',
  },
];

const BUDGET_ITEMS = [
  {
    amount: 15000,
    percent: 50,
    label: 'AI and platform development',
    note: 'Core MVP architecture, dream capture flows, and visual reconstruction pipeline.',
    color: '#B99AFF',
  },
  {
    amount: 9000,
    percent: 30,
    label: 'Marketing and user acquisition',
    note: 'Creative community outreach, early tester campaigns, and onboarding launches.',
    color: '#F2B8E5',
  },
  {
    amount: 6000,
    percent: 20,
    label: 'Testing and product improvement',
    note: 'Usability testing, visual quality refinement, reliability, and feedback loops.',
    color: '#9EDFFF',
  },
];

function DreamVaultLogo() {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M14 2.5C7.649 2.5 2.5 7.649 2.5 14C2.5 20.351 7.649 25.5 14 25.5C18.672 25.5 22.694 22.712 24.496 18.705C22.845 19.658 20.927 20.2 18.88 20.2C12.76 20.2 7.8 15.24 7.8 9.12C7.8 6.956 8.421 4.938 9.494 3.232C10.903 2.758 12.421 2.5 14 2.5Z"
          fill="url(#dvLogoGrad)"
        />
        <path
          d="M19.5 6.5L20.65 9.35L23.5 10.5L20.65 11.65L19.5 14.5L18.35 11.65L15.5 10.5L18.35 9.35L19.5 6.5Z"
          fill="#9EDFFF"
        />
        <defs>
          <linearGradient id="dvLogoGrad" x1="2.5" y1="2.5" x2="24.5" y2="25.5" gradientUnits="userSpaceOnUse">
            <stop stopColor="#B99AFF" />
            <stop offset="0.6" stopColor="#F2B8E5" />
            <stop offset="1" stopColor="#9EDFFF" />
          </linearGradient>
        </defs>
      </svg>
      <span className="font-display text-lg font-bold tracking-[0.14em] text-[#f5f2ff]">
        DREAMVAULT
      </span>
    </span>
  );
}

export function DreamVaultWebsite({
  session,
  onStartGame,
  onOpenHowToPlay,
  onOpenAuth,
}: DreamVaultWebsiteProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const savedProgress = useMemo(() => loadProgress(), []);
  const completedCount = savedProgress.completedLevels.length;

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="home" className="dv-site-root relative min-h-screen w-full overflow-x-clip text-[#f5f2ff]">
      <StarfieldBackdrop />

      {/* A. Navigation Bar */}
      <header className="dv-site-nav sticky top-0 z-40 w-full">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            className="focus-visible:outline-2 focus-visible:outline-[#9EDFFF] rounded-lg"
            aria-label="DreamVault Home"
          >
            <DreamVaultLogo />
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-[#e9d5ff]/85 lg:flex" aria-label="Primary navigation">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('home');
              }}
              className="transition-colors hover:text-[#9EDFFF] whitespace-nowrap shrink-0"
            >
              Home
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('how-it-works');
              }}
              className="transition-colors hover:text-[#9EDFFF] whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('features');
              }}
              className="transition-colors hover:text-[#9EDFFF] whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('about');
              }}
              className="transition-colors hover:text-[#9EDFFF] whitespace-nowrap shrink-0"
            >
              About
            </a>
          </nav>

          {/* Desktop Auth & Primary Action */}
          <div className="hidden items-center gap-3 lg:flex shrink-0">
            {session ? (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-[#e9d5ff] transition-colors hover:bg-white/8 hover:text-[#9EDFFF] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserRound className="h-4 w-4 text-[#F2B8E5]" />
                <span className="max-w-[140px] truncate">{session.name}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#e9d5ff] transition-colors hover:bg-white/8 hover:text-[#9EDFFF] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Login
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="dv-site-cta rounded-xl px-4 py-2 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#B99AFF]/25 bg-white/6 text-[#f5f2ff] lg:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[#B99AFF]/15 bg-[#1B1238]/95 px-4 pb-5 pt-3 lg:hidden">
            <nav className="flex flex-col gap-1 text-sm font-medium text-[#e9d5ff]" aria-label="Mobile navigation">
              <button
                type="button"
                onClick={() => scrollToSection('home')}
                className="rounded-lg px-3 py-2.5 text-left hover:bg-white/8 cursor-pointer"
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('how-it-works')}
                className="rounded-lg px-3 py-2.5 text-left hover:bg-white/8 cursor-pointer"
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="rounded-lg px-3 py-2.5 text-left hover:bg-white/8 cursor-pointer"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('about')}
                className="rounded-lg px-3 py-2.5 text-left hover:bg-white/8 cursor-pointer"
              >
                About
              </button>
            </nav>
            <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[#B99AFF]/15 pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('login');
                }}
                className="dv-site-btn-ghost rounded-xl py-2.5 text-sm font-semibold cursor-pointer"
              >
                {session ? session.name : 'Login'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('signup');
                }}
                className="dv-site-cta rounded-xl py-2.5 text-sm font-bold cursor-pointer"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10">
        {/* B. Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pb-20 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8 lg:pt-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6">
              <p className="text-sm font-medium tracking-wide text-[#F2B8E5]">
                Never Lose a Dream Again.
              </p>
              <h1
                className="font-display text-balance mt-4 font-bold leading-[1.12] tracking-tight text-[#f5f2ff]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)' }}
              >
                Your Dreams Deserve to Be Remembered.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#e9d5ff]/85 sm:text-lg">
                Turn forgotten dreams into unforgettable visual stories with AI.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToSection('enter-dream-world')}
                  className="dv-site-cta inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold whitespace-nowrap cursor-pointer"
                >
                  Enter Your Dream World
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('how-it-works')}
                  className="dv-site-btn-ghost rounded-xl px-6 py-3.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
                >
                  Discover How It Works
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#B99AFF]/15 pt-5 text-xs text-[#e9d5ff]/70 sm:text-sm">
                <span>AI Concept &amp; MVP Proposal</span>
                <span className="text-[#B99AFF]/45" aria-hidden="true">·</span>
                <span>7-Level Playable Prototype</span>
                <span className="text-[#B99AFF]/45" aria-hidden="true">·</span>
                <span>30,000 GEL Proposed Grant</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="dv-float-slow relative overflow-hidden rounded-3xl border border-[#B99AFF]/30 bg-[#231747]/70 shadow-[0_24px_80px_rgba(114,81,181,0.38)]">
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <img
                    src={heroPortalImg}
                    alt="Glowing DreamVault celestial archway floating above lavender clouds under a crescent moon"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1B1238]/75 via-transparent to-[#1B1238]/15"
                  aria-hidden="true"
                />
                <div className="absolute bottom-0 left-0 right-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3.5 text-xs text-[#e9d5ff]/90 sm:text-sm">
                  <span className="font-display font-semibold tracking-wide text-[#f5f2ff]">
                    The DreamVault Vision
                  </span>
                  <span className="text-[#9EDFFF]">Capture · Visualize · Archive</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* C. Problem Section */}
        <section id="problem" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="border-t border-[#B99AFF]/15 pt-16 sm:pt-20">
            <p className="text-xs font-semibold tracking-wider text-[#F2B8E5] uppercase">
              The Problem
            </p>
            <h2 className="font-display text-balance mt-2.5 text-2xl font-bold text-[#f5f2ff] sm:text-4xl">
              Every Morning, A Little Magic Disappears.
            </h2>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {PROBLEM_CARDS.map((card) => (
                <article
                  key={card.index}
                  className="dv-site-card flex flex-col justify-between rounded-2xl p-6"
                >
                  <div>
                    <p className="text-xs font-semibold tabular-nums text-[#9EDFFF]">
                      {card.index}
                    </p>
                    <h3 className="font-display mt-3 text-xl font-bold text-[#f5f2ff]">
                      {card.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#e9d5ff]/80">
                      {card.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* D. Solution Section */}
        <section id="solution" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-wider text-[#9EDFFF] uppercase">
                The Solution
              </p>
              <h2 className="font-display text-balance mt-2.5 text-2xl font-bold text-[#f5f2ff] sm:text-4xl">
                Meet DreamVault.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#e9d5ff]/80 sm:text-base">
                DreamVault bridges fleeting nocturnal imagination and lasting visual storytelling in one serene personal archive.
              </p>

              <div className="mt-8 space-y-5">
                {SOLUTION_STEPS.map((item) => (
                  <div
                    key={item.step}
                    className="border-b border-[#B99AFF]/15 pb-5 last:border-b-0 last:pb-0"
                  >
                    <p className="text-xs font-semibold text-[#B99AFF]">{item.step}</p>
                    <h3 className="font-display mt-1 text-lg font-bold text-[#f5f2ff]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#e9d5ff]/80">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-stretch lg:col-span-6">
              <div className="relative w-full overflow-hidden rounded-3xl border border-[#B99AFF]/25 bg-[#231747]/65 shadow-[0_20px_70px_rgba(114,81,181,0.28)]">
                <img
                  src={aiMemoryImg}
                  alt="Dream journal glowing on floating lavender clouds transforming into illuminated starry landscapes inside a circular halo"
                  referrerPolicy="no-referrer"
                  className="h-full min-h-[280px] w-full object-cover lg:h-full"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1B1238]/70 via-transparent to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute bottom-0 left-0 right-0 px-5 py-4 text-xs text-[#e9d5ff]/90">
                  Concept illustration · Planned AI visualization experience
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* E. How It Works Section */}
        <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="border-t border-[#B99AFF]/15 pt-16 sm:pt-20">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#B99AFF] uppercase">
                How It Works
              </p>
              <h2 className="font-display text-balance mt-2.5 text-2xl font-bold text-[#f5f2ff] sm:text-4xl">
                From Waking Thought to Visual Story
              </h2>
            </div>

            <div className="relative mt-12">
              {/* Connecting ethereal hairline on desktop */}
              <div
                className="pointer-events-none absolute left-[16%] right-[16%] top-9 z-0 hidden h-px bg-gradient-to-r from-[#B99AFF]/20 via-[#F2B8E5]/60 to-[#9EDFFF]/40 md:block"
                aria-hidden="true"
              />

              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {HOW_IT_WORKS_STEPS.map((item) => (
                  <div
                    key={item.num}
                    className="dv-site-card relative flex flex-col rounded-2xl p-6"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#B99AFF]/35 bg-[#1B1238] font-display text-base font-bold tabular-nums text-[#9EDFFF]">
                      {item.num}
                    </div>
                    <p className="mt-5 text-xs font-medium text-[#F2B8E5]">
                      {item.subtitle}
                    </p>
                    <h3 className="font-display mt-1 text-xl font-bold text-[#f5f2ff]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#e9d5ff]/80">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* F. Features Section */}
        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="border-t border-[#B99AFF]/15 pt-16 sm:pt-20">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wider text-[#9EDFFF] uppercase">
                  Platform Capabilities
                </p>
                <h2 className="font-display text-balance mt-2.5 text-2xl font-bold text-[#f5f2ff] sm:text-4xl">
                  Built to Safeguard Human Imagination
                </h2>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-[#e9d5ff]/75">
                Each capability is transparently marked as either planned for the upcoming MVP or live in today&rsquo;s prototype.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <article
                    key={feat.title}
                    className={`dv-site-card flex flex-col justify-between rounded-2xl p-6 ${feat.span}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#B99AFF]/25 bg-[#1B1238]/75 text-[#B99AFF]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span
                          className={`text-xs font-semibold ${
                            feat.isLive ? 'text-[#86efac]' : 'text-[#F2B8E5]/90'
                          }`}
                        >
                          {feat.availability}
                        </span>
                      </div>
                      <h3 className="font-display mt-5 text-xl font-bold text-[#f5f2ff]">
                        {feat.title}
                      </h3>
                      <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#e9d5ff]/80">
                        {feat.description}
                      </p>
                    </div>

                    {feat.isLive && (
                      <div className="mt-6">
                        <button
                          type="button"
                          onClick={onStartGame}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9EDFFF] transition-colors hover:text-[#F2B8E5] cursor-pointer"
                        >
                          Open playable prototype
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* G. Grant Request Section */}
        <section id="grant" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="dv-site-card rounded-3xl p-6 sm:p-10 lg:p-12">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold tracking-wider text-[#F2B8E5] uppercase">
                  Proposed Grant Request
                </p>
                <h2 className="font-display text-balance mt-2.5 text-2xl font-bold text-[#f5f2ff] sm:text-3xl">
                  Help Us Preserve the Magic of Dreams.
                </h2>
                <p className="mt-6 font-display text-4xl font-bold tabular-nums text-[#9EDFFF] sm:text-5xl">
                  30,000 GEL
                </p>
                <p className="mt-2 text-xs text-[#e9d5ff]/70">
                  Proposed funding allocation to build and launch the DreamVault MVP.
                </p>

                <div className="mt-7 border-t border-[#B99AFF]/20 pt-5">
                  <p className="text-xs font-semibold tracking-wide text-[#B99AFF]">
                    Projected 6-Month Goal
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#f5f2ff]/90">
                    Develop a functional MVP and aim to reach{' '}
                    <span className="font-semibold tabular-nums text-[#9EDFFF]">
                      1,000 registered users
                    </span>{' '}
                    within 6 months.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                {/* Proportional visual allocation bar */}
                <div className="flex items-center justify-between text-xs text-[#e9d5ff]/75">
                  <span>Proposed Budget Allocation</span>
                  <span className="tabular-nums font-semibold text-[#f5f2ff]">
                    Total: 30,000 GEL (100%)
                  </span>
                </div>
                <div
                  className="mt-3 flex h-4 w-full overflow-hidden rounded-full bg-[#1B1238]"
                  role="img"
                  aria-label="Budget split: 50% AI and platform development, 30% Marketing, 20% Testing and improvement"
                >
                  {BUDGET_ITEMS.map((item) => (
                    <div
                      key={item.label}
                      style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                      className="h-full transition-opacity hover:opacity-90"
                      title={`${item.amount.toLocaleString()} GEL — ${item.label}`}
                    />
                  ))}
                </div>

                {/* Tabular allocation breakdown */}
                <div className="mt-6 space-y-4">
                  {BUDGET_ITEMS.map((item) => (
                    <div
                      key={item.label}
                      className="flex flex-col justify-between gap-2 border-b border-[#B99AFF]/15 pb-4 last:border-b-0 last:pb-0 sm:flex-row sm:items-start sm:gap-6"
                    >
                      <div className="min-w-0">
                        <h3 className="flex items-center gap-2.5 text-sm font-semibold text-[#f5f2ff] sm:text-base">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-sm"
                            style={{ backgroundColor: item.color }}
                            aria-hidden="true"
                          />
                          {item.label}
                        </h3>
                        <p className="mt-1 pl-5 text-xs leading-relaxed text-[#e9d5ff]/75 sm:text-sm">
                          {item.note}
                        </p>
                      </div>
                      <div className="shrink-0 pl-5 tabular-nums sm:pl-0 sm:text-right">
                        <p className="font-display text-lg font-bold text-[#f5f2ff]">
                          {item.amount.toLocaleString()} GEL
                        </p>
                        <p className="text-xs text-[#e9d5ff]/65">
                          {item.percent}% proposed
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <p className="mt-6 text-xs text-[#e9d5ff]/65">
                  All figures above represent proposed funding allocations and projected targets for investor and grant evaluation.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* H. About Section */}
        <section id="about" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="border-t border-[#B99AFF]/15 pt-16 text-center sm:pt-20">
            <p className="text-xs font-semibold tracking-wider text-[#B99AFF] uppercase">
              About DreamVault
            </p>
            <h2 className="font-display text-balance mx-auto mt-3 max-w-3xl text-2xl font-bold leading-snug text-[#f5f2ff] sm:text-4xl">
              &ldquo;Our mission is to preserve human imagination through technology and creativity.&rdquo;
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#e9d5ff]/80 sm:text-base">
              Built as a dream-preservation startup concept, DreamVault pairs calm design with an interactive seven-level story game so visitors, creators, and grant reviewers can experience our problem, product vision, market path, business model, and funding plan firsthand.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="dv-site-btn-ghost rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
              >
                Create Profile or Guest Mode
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('enter-dream-world')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#9EDFFF] transition-colors hover:text-[#F2B8E5] cursor-pointer"
              >
                Explore the Interactive Game
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* I. Game Introduction Section */}
        <section
          id="enter-dream-world"
          className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-24 pt-10 sm:px-6 lg:px-8"
        >
          <div className="relative overflow-hidden rounded-3xl border border-[#B99AFF]/30 shadow-[0_28px_90px_rgba(114,81,181,0.34)]">
            {/* Background world preview illustration */}
            <img
              src={worldPreviewImg}
              alt="Floating dream islands connected by luminous bridges leading to a violet portal"
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#1B1238]/95 via-[#1B1238]/84 to-[#1B1238]/70"
              aria-hidden="true"
            />

            <div className="relative grid grid-cols-1 items-center gap-8 p-7 sm:p-10 lg:grid-cols-12 lg:p-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold tracking-wider text-[#9EDFFF] uppercase">
                  Interactive Prototype · 7 Playable Levels
                </p>
                <h2 className="font-display text-balance mt-2.5 text-3xl font-bold text-[#f5f2ff] sm:text-4xl lg:text-5xl">
                  Enter the Dream World
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#e9d5ff]/90 sm:text-base">
                  Explore mysterious dream dimensions, collect lost memories and unlock the DreamVault.
                </p>
                <p className="mt-3 max-w-xl text-xs leading-relaxed text-[#e9d5ff]/75 sm:text-sm">
                  Guide Lumi across all seven connected levels—from The Forgotten Room to The DreamVault—with keyboard or mobile controls, sound effects, achievements, and automatic browser progress saving.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-[#F2B8E5] sm:text-sm">
                  <span>{LEVELS.length} Connected Levels</span>
                  <span className="text-[#B99AFF]/50" aria-hidden="true">·</span>
                  <span>
                    {completedCount > 0
                      ? `Saved Progress: ${completedCount}/7 Cleared`
                      : 'Guest access enabled'}
                  </span>
                  {savedProgress.totalHighScore > 0 && (
                    <>
                      <span className="text-[#B99AFF]/50" aria-hidden="true">·</span>
                      <span className="text-[#fde68a]">
                        High Score {savedProgress.totalHighScore.toLocaleString()}
                      </span>
                    </>
                  )}
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={onStartGame}
                    className="dv-site-cta inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-bold whitespace-nowrap cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    START GAME
                  </button>
                  <button
                    type="button"
                    onClick={onOpenHowToPlay}
                    className="dv-site-btn-ghost inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="h-4 w-4" />
                    HOW TO PLAY
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center lg:col-span-5">
                <div className="rounded-2xl border border-[#B99AFF]/25 bg-[#1B1238]/65 px-5 py-4 backdrop-blur-md">
                  <LumiPreview />
                  <p className="mt-3 text-center text-xs text-[#e9d5ff]/80">
                    Lumi · Dream Keeper
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-[#B99AFF]/15 bg-[#150d2c]/85">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-10 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div>
            <DreamVaultLogo />
            <p className="mt-2 text-xs text-[#e9d5ff]/65">
              Never Lose a Dream Again.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#e9d5ff]/75 sm:text-sm">
            <button
              type="button"
              onClick={() => scrollToSection('home')}
              className="hover:text-[#9EDFFF] cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-[#9EDFFF] cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-[#9EDFFF] cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('grant')}
              className="hover:text-[#9EDFFF] cursor-pointer"
            >
              Grant Request
            </button>
            <button
              type="button"
              onClick={onStartGame}
              className="font-semibold text-[#F2B8E5] hover:text-[#9EDFFF] cursor-pointer"
            >
              Start Game
            </button>
          </div>
        </div>
        <div className="mx-auto max-w-6xl border-t border-[#B99AFF]/10 px-4 py-4 text-center text-xs text-[#e9d5ff]/50 sm:flex sm:justify-between sm:px-6 sm:text-left lg:px-8">
          <span>© 2026 DreamVault. Startup concept &amp; playable prototype.</span>
          <span>Browser-local demo session and game progress.</span>
        </div>
      </footer>
    </div>
  );
}
