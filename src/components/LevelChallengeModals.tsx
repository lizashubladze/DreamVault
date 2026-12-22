import { useEffect, useRef, useState } from 'react';
import { Check, Minus, Plus, Sparkles, X } from 'lucide-react';
import { GrantAllocation, StationKind } from '../game/types';

export const GRANT_TOTAL_GEL = 30000;
export const GRANT_STEP_GEL = 500;
export const GRANT_TARGETS: GrantAllocation = {
  aiDevelopment: 15000,
  marketing: 9000,
  testing: 6000,
};

export function rebalanceGrantAllocation(
  current: GrantAllocation,
  changedKey: keyof GrantAllocation,
  rawValue: number
): GrantAllocation {
  const snapped = Math.round(rawValue / GRANT_STEP_GEL) * GRANT_STEP_GEL;
  const clamped = Math.max(0, Math.min(GRANT_TOTAL_GEL, snapped));
  const next: GrantAllocation = { ...current, [changedKey]: clamped };

  const otherKeys = (
    ['aiDevelopment', 'marketing', 'testing'] as Array<keyof GrantAllocation>
  ).filter((k) => k !== changedKey);

  let diff = GRANT_TOTAL_GEL - (next.aiDevelopment + next.marketing + next.testing);

  // Distribute remaining difference cleanly across the other two categories in GRANT_STEP_GEL units
  let safety = 0;
  while (diff !== 0 && safety < 200) {
    safety++;
    const step = diff > 0 ? GRANT_STEP_GEL : -GRANT_STEP_GEL;
    // Sort so we subtract from the largest remaining pool or add to the smallest pool
    otherKeys.sort((a, b) => (diff > 0 ? next[a] - next[b] : next[b] - next[a]));
    let adjusted = false;
    for (const k of otherKeys) {
      const candidate = next[k] + step;
      if (candidate >= 0 && candidate <= GRANT_TOTAL_GEL) {
        next[k] = candidate;
        diff -= step;
        adjusted = true;
        break;
      }
    }
    if (!adjusted) break;
  }

  return next;
}

interface LevelChallengeModalsProps {
  activeChallenge: StationKind;
  onClose: () => void;
  onCompleteScanner: () => void;
  onCompleteRevenue: (selectedCount: number) => void;
  onCompleteGrant: (allocation: GrantAllocation) => void;
}

export function LevelChallengeModals({
  activeChallenge,
  onClose,
  onCompleteScanner,
  onCompleteRevenue,
  onCompleteGrant,
}: LevelChallengeModalsProps) {
  if (activeChallenge === 'scanner') {
    return (
      <DreamScannerModal onClose={onClose} onComplete={onCompleteScanner} />
    );
  }
  if (activeChallenge === 'revenue') {
    return (
      <TreasuryRevenueModal onClose={onClose} onComplete={onCompleteRevenue} />
    );
  }
  return <GrantAllocationModal onClose={onClose} onComplete={onCompleteGrant} />;
}

// ---------- LEVEL 3: AI DREAM SCANNER RECONSTRUCTION ----------
function DreamScannerModal({
  onClose,
  onComplete,
}: {
  onClose: () => void;
  onComplete: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 3600;
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setProgress(p);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        drawReconstruction(ctx, canvas.width, canvas.height, p, now * 0.001);
      }

      if (p < 1) {
        raf = window.requestAnimationFrame(tick);
      }
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const done = progress >= 1;
  const phaseText =
    progress < 0.35
      ? 'Aligning 4 dream fragments...'
      : progress < 0.78
      ? 'AI reconstructing visual memory...'
      : 'Dream memory reconstructed!';

  return (
    <div className="dream-overlay-scrim fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="dream-glass relative w-full max-w-lg rounded-2xl p-6 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close scanner"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#e9d5ff]/75 hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-semibold tracking-wide text-[#7dd3fc]">
          Level 3 · Product
        </p>
        <h2 className="font-display mt-1 text-2xl font-bold text-[#f5f2ff]">
          AI Dream Scanner
        </h2>

        <div className="mt-4 overflow-hidden rounded-xl border border-[#7dd3fc]/35 bg-[#0f1733]">
          <canvas
            ref={canvasRef}
            width={440}
            height={220}
            className="block h-[200px] w-full sm:h-[220px]"
          />
        </div>

        <div className="mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#7dd3fc] via-[#c4b5fd] to-[#f9a8d4] transition-[width] duration-75"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-xs font-medium text-[#e0f2fe] tabular-nums">
            {phaseText} · {Math.round(progress * 100)}%
          </p>
        </div>

        <p className="mt-3 text-xs italic text-[#e9d5ff]/85">
          &ldquo;AI transforms dreams into visual memories.&rdquo;
        </p>

        <button
          type="button"
          disabled={!done}
          onClick={onComplete}
          className={`mt-5 w-full rounded-xl py-3 text-sm font-bold ${
            done
              ? 'dream-btn-primary cursor-pointer'
              : 'cursor-not-allowed bg-white/10 text-[#e9d5ff]/50'
          }`}
        >
          {done ? 'Unlock Exit Portal' : 'Scanning Dream...'}
        </button>
      </div>
    </div>
  );
}

function drawReconstruction(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: number,
  t: number
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#0f1738');
  sky.addColorStop(0.55, p > 0.35 ? '#3e2973' : '#1b2854');
  sky.addColorStop(1, p > 0.55 ? '#b375b8' : '#263a70');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Subtle holographic scan grid
  ctx.save();
  ctx.strokeStyle = `rgba(125, 211, 252, ${0.18 * (1 - p * 0.55)})`;
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();

  // Reconstructed dream landscape fades in cleanly as p advances
  const sceneAlpha = Math.max(0, Math.min(1, (p - 0.25) / 0.65));
  if (sceneAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = sceneAlpha;
    // Moon glow
    const moon = ctx.createRadialGradient(w * 0.5, h * 0.36, 8, w * 0.5, h * 0.36, 85);
    moon.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
    moon.addColorStop(0.45, 'rgba(249, 168, 212, 0.45)');
    moon.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.36, 85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fefce8';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.36, 26, 0, Math.PI * 2);
    ctx.fill();

    // Soft layered dream hills
    ctx.fillStyle = '#4f3585';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.quadraticCurveTo(w * 0.25, h * 0.52, w * 0.5, h * 0.72);
    ctx.quadraticCurveTo(w * 0.78, h * 0.48, w, h * 0.68);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Floating DreamVault arch
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.78, 28, 38, 0, Math.PI, 0);
    ctx.stroke();

    // Twinkling stars
    for (let i = 0; i < 16; i++) {
      const sx = ((i * 67 + 29) % (w - 40)) + 20;
      const sy = ((i * 41 + 17) % (h * 0.52)) + 14;
      const r = 1.5 + (i % 3) * 0.8;
      ctx.fillStyle = i % 2 === 0 ? '#fde68a' : '#e0f2fe';
      ctx.beginPath();
      ctx.arc(sx, sy, r * (0.7 + 0.3 * Math.sin(t * 5 + i)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4 dream fragments converging into the memory core
  const converge = Math.min(1, p / 0.6);
  const corners = [
    { x: 56, y: 46 },
    { x: w - 56, y: 46 },
    { x: 64, y: h - 42 },
    { x: w - 64, y: h - 42 },
  ];
  ctx.save();
  ctx.strokeStyle = `rgba(125, 211, 252, ${0.75 * (1 - p * 0.6)})`;
  ctx.lineWidth = 1.8;
  for (const pt of corners) {
    const fx = pt.x + (w * 0.5 - pt.x) * converge;
    const fy = pt.y + (h * 0.48 - pt.y) * converge;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(w * 0.5, h * 0.48);
    ctx.stroke();
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(fx, fy - 10);
    ctx.lineTo(fx + 8, fy);
    ctx.lineTo(fx, fy + 10);
    ctx.lineTo(fx - 8, fy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Horizontal scanning laser line while processing
  if (p < 0.96) {
    const scanY = (Math.sin(t * 4.2) * 0.5 + 0.5) * h;
    const beam = ctx.createLinearGradient(0, scanY - 12, 0, scanY + 12);
    beam.addColorStop(0, 'rgba(125, 211, 252, 0)');
    beam.addColorStop(0.5, 'rgba(125, 211, 252, 0.85)');
    beam.addColorStop(1, 'rgba(125, 211, 252, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, scanY - 12, w, 24);
  }
}

// ---------- LEVEL 6: DREAM TREASURY REVENUE MODEL ----------
const REVENUE_OPTIONS = [
  {
    id: 'subscriptions',
    title: 'Premium subscriptions',
    detail: 'Monthly recurring plans with unlimited DreamVault archives and timelines.',
  },
  {
    id: 'visualizations',
    title: 'Additional AI visualizations',
    detail: 'Optional expansion packs for extra dream renders and fantasy art styles.',
  },
  {
    id: 'upgrades',
    title: 'Free-to-premium upgrades',
    detail: 'Seamless upgrade path turning engaged free dreamers into loyal subscribers.',
  },
];

function TreasuryRevenueModal({
  onClose,
  onComplete,
}: {
  onClose: () => void;
  onComplete: (selectedCount: number) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const ready = selected.length === REVENUE_OPTIONS.length;

  return (
    <div className="dream-overlay-scrim fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="dream-glass relative w-full max-w-lg rounded-2xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close revenue console"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#e9d5ff]/75 hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="text-center">
          <p className="text-xs font-semibold tracking-wide text-[#fde68a]">
            Level 6 · Business Model
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#f5f2ff]">
            Choose Revenue Sources
          </h2>
          <p className="mt-1 text-xs text-[#e9d5ff]/85">
            Select all 3 sustainable revenue sources ({selected.length}/3 selected).
          </p>
        </div>

        <div className="mt-5 space-y-2.5">
          {REVENUE_OPTIONS.map((opt) => {
            const active = selected.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggle(opt.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#fde68a]/65 bg-[#fde68a]/12 text-[#f5f2ff]'
                    : 'border-white/15 bg-white/5 text-[#e9d5ff]/85 hover:bg-white/10'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    active
                      ? 'border-[#fde68a] bg-[#fde68a] text-[#1e1338]'
                      : 'border-[#c4b5fd]/45'
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                <div>
                  <p className="text-sm font-semibold">{opt.title}</p>
                  <p className="mt-0.5 text-xs text-[#e9d5ff]/75">{opt.detail}</p>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-center text-xs italic text-[#fde68a]/90">
          &ldquo;Premium subscriptions generate recurring revenue.&rdquo;
        </p>

        <button
          type="button"
          disabled={!ready}
          onClick={() => onComplete(selected.length)}
          className={`mt-5 w-full rounded-xl py-3 text-sm font-bold ${
            ready
              ? 'dream-btn-primary cursor-pointer'
              : 'cursor-not-allowed bg-white/10 text-[#e9d5ff]/50'
          }`}
        >
          {ready ? 'Activate Revenue Model' : `Select ${3 - selected.length} More Source${3 - selected.length === 1 ? '' : 's'}`}
        </button>
      </div>
    </div>
  );
}

// ---------- LEVEL 7: INTERACTIVE 30,000 GEL GRANT ALLOCATION ----------
const GRANT_ROWS: Array<{
  key: keyof GrantAllocation;
  label: string;
  target: number;
  barColor: string;
}> = [
  {
    key: 'aiDevelopment',
    label: 'AI and platform development',
    target: GRANT_TARGETS.aiDevelopment,
    barColor: '#7dd3fc',
  },
  {
    key: 'marketing',
    label: 'Marketing',
    target: GRANT_TARGETS.marketing,
    barColor: '#f9a8d4',
  },
  {
    key: 'testing',
    label: 'Testing and improvement',
    target: GRANT_TARGETS.testing,
    barColor: '#fde68a',
  },
];

function GrantAllocationModal({
  onClose,
  onComplete,
}: {
  onClose: () => void;
  onComplete: (allocation: GrantAllocation) => void;
}) {
  // Starts at a valid 30,000 GEL split so player actively tunes toward 15k / 9k / 6k
  const [allocation, setAllocation] = useState<GrantAllocation>({
    aiDevelopment: 12000,
    marketing: 12000,
    testing: 6000,
  });

  const total =
    allocation.aiDevelopment + allocation.marketing + allocation.testing;
  const allMatchTarget =
    allocation.aiDevelopment === GRANT_TARGETS.aiDevelopment &&
    allocation.marketing === GRANT_TARGETS.marketing &&
    allocation.testing === GRANT_TARGETS.testing;

  const updateKey = (key: keyof GrantAllocation, value: number) => {
    setAllocation((prev) => rebalanceGrantAllocation(prev, key, value));
  };

  return (
    <div className="dream-overlay-scrim fixed inset-0 z-40 flex items-center justify-center overflow-y-auto p-4">
      <div className="dream-glass relative my-auto w-full max-w-xl rounded-2xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close grant allocation"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg text-[#e9d5ff]/75 hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="text-center">
          <p className="text-xs font-semibold tracking-wide text-[#fde68a]">
            Level 7 · Grant Request
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#f5f2ff]">
            Allocate 30,000 GEL
          </h2>
          <p className="mt-1 text-xs text-[#e9d5ff]/85">
            Distribute the grant across three priorities. Total always stays locked at 30,000 GEL.
          </p>
        </div>

        {/* Live 3-segment proportional bar */}
        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-white/10">
          {GRANT_ROWS.map((row) => (
            <div
              key={row.key}
              className="h-full transition-all duration-150"
              style={{
                width: `${(allocation[row.key] / GRANT_TOTAL_GEL) * 100}%`,
                backgroundColor: row.barColor,
              }}
            />
          ))}
        </div>

        <div className="mt-2 flex items-center justify-between text-xs font-semibold tabular-nums">
          <span className="text-[#fde68a]">Total: {total.toLocaleString()} GEL</span>
          <button
            type="button"
            onClick={() => setAllocation({ ...GRANT_TARGETS })}
            className="text-[#c4b5fd] underline-offset-2 hover:text-[#fde68a] hover:underline cursor-pointer"
          >
            Set target split (15k / 9k / 6k)
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {GRANT_ROWS.map((row) => {
            const val = allocation[row.key];
            const matches = val === row.target;
            return (
              <div
                key={row.key}
                className="rounded-xl border border-white/12 bg-white/5 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: row.barColor }}
                    />
                    <span className="font-semibold text-[#f5f2ff]">{row.label}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-xs text-[#e9d5ff]/65">
                      Target {row.target.toLocaleString()}
                    </span>
                    <span
                      className={`font-bold ${
                        matches ? 'text-[#86efac]' : 'text-[#fde68a]'
                      }`}
                    >
                      {val.toLocaleString()} GEL
                    </span>
                    {matches && <Check className="h-4 w-4 text-[#86efac]" />}
                  </div>
                </div>

                <div className="mt-2.5 flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={`Decrease ${row.label}`}
                    onClick={() => updateKey(row.key, val - 1000)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-[#f5f2ff] hover:bg-white/15 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={GRANT_TOTAL_GEL}
                    step={GRANT_STEP_GEL}
                    value={val}
                    aria-label={row.label}
                    onChange={(e) => updateKey(row.key, Number(e.target.value))}
                    className="h-2 w-full cursor-pointer accent-[#c4b5fd]"
                  />
                  <button
                    type="button"
                    aria-label={`Increase ${row.label}`}
                    onClick={() => updateKey(row.key, val + 1000)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-[#f5f2ff] hover:bg-white/15 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs italic text-[#fde68a]/90">
          <Sparkles className="h-3.5 w-3.5" />
          &ldquo;30,000 GEL will bring our MVP to life.&rdquo;
        </p>

        <button
          type="button"
          onClick={() => onComplete(allocation)}
          className="dream-btn-primary mt-4 w-full rounded-xl py-3 text-sm font-bold cursor-pointer"
        >
          {allMatchTarget
            ? 'Approve Optimal Plan & Open Vault (+400)'
            : 'Approve 30,000 GEL Allocation & Open Vault'}
        </button>
      </div>
    </div>
  );
}
