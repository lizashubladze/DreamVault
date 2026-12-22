import { useEffect, useRef, useState } from 'react';
import { createFallbackSprites, loadLumiSprites } from '../game/spriteProcessor';
import { LumiSprites, SpritePose } from '../game/types';

const POSE_LABELS: { key: SpritePose; label: string }[] = [
  { key: 'idle', label: 'Idle' },
  { key: 'walk', label: 'Walk' },
  { key: 'jump', label: 'Jump' },
  { key: 'collect', label: 'Collect' },
];

interface LumiPreviewProps {
  compact?: boolean;
}

export function LumiPreview({ compact = false }: LumiPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sprites, setSprites] = useState<LumiSprites>(() => createFallbackSprites());
  const [pose, setPose] = useState<SpritePose>('idle');

  const width = compact ? 184 : 260;
  const height = compact ? 190 : 270;
  const maxDrawH = compact ? 150 : 216;
  const groundPad = compact ? 20 : 28;

  useEffect(() => {
    let active = true;
    void loadLumiSprites(240).then((loaded) => {
      if (active) {
        setSprites(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const started = performance.now();

    const draw = (now: number) => {
      const t = (now - started) / 1000;
      ctx.clearRect(0, 0, width, height);

      // Soft ground glow directly beneath Lumi
      const shadowR = compact ? 54 : 78;
      const shadowGrad = ctx.createRadialGradient(
        width / 2,
        height - (groundPad - 2),
        6,
        width / 2,
        height - (groundPad - 2),
        shadowR
      );
      shadowGrad.addColorStop(0, 'rgba(185, 154, 255, 0.45)');
      shadowGrad.addColorStop(0.55, 'rgba(242, 184, 229, 0.16)');
      shadowGrad.addColorStop(1, 'rgba(27, 18, 56, 0)');
      ctx.fillStyle = shadowGrad;
      ctx.beginPath();
      ctx.ellipse(width / 2, height - (groundPad - 2), shadowR, compact ? 13 : 18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle orbiting ambient dream motes around Lumi
      for (let i = 0; i < 6; i++) {
        const angle = t * 0.75 + (i * Math.PI * 2) / 6;
        const rx = (compact ? 60 : 86) + (i % 2) * (compact ? 8 : 14);
        const ry = (compact ? 14 : 22) + (i % 3) * (compact ? 6 : 10);
        const px = width / 2 + Math.cos(angle) * rx;
        const py = height * 0.46 + Math.sin(angle * 1.4 + i) * (compact ? 36 : 52) + Math.sin(angle) * ry * 0.3;
        const alpha = 0.35 + Math.sin(t * 2.4 + i) * 0.25;
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, alpha);
        ctx.fillStyle = i % 3 === 0 ? '#9EDFFF' : i % 3 === 1 ? '#F2B8E5' : '#B99AFF';
        ctx.beginPath();
        ctx.arc(px, py, i % 2 === 0 ? (compact ? 2.2 : 3) : compact ? 1.6 : 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const frame = sprites[pose];
      const bob =
        Math.sin(t * (pose === 'jump' ? 3.2 : 2.1)) *
        (pose === 'jump' ? (compact ? 7 : 10) : compact ? 3.5 : 5);
      const scale = maxDrawH / Math.max(1, frame.height);
      const drawW = frame.width * scale;
      const drawH = frame.height * scale;
      const drawX = width / 2 - frame.anchorX * scale;
      const drawY = height - groundPad - frame.anchorY * scale + bob;

      ctx.drawImage(frame.canvas, drawX, drawY, drawW, drawH);

      rafId = window.requestAnimationFrame(draw);
    };

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      draw(started);
    } else {
      rafId = window.requestAnimationFrame(draw);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [sprites, pose, width, height, maxDrawH, groundPad, compact]);

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative flex items-center justify-center"
        style={{ width: `${width}px`, height: `${height}px` }}
      >
        <div
          className="pointer-events-none absolute inset-4 rounded-full opacity-55 blur-2xl"
          style={{
            background:
              'radial-gradient(circle, rgba(185,154,255,0.48) 0%, rgba(242,184,229,0.22) 55%, transparent 78%)',
          }}
          aria-hidden="true"
        />
        <canvas
          ref={canvasRef}
          className="relative block"
          style={{ width: `${width}px`, height: `${height}px` }}
          aria-label="Lumi the Dream Keeper character preview"
        />
      </div>

      {/* Interactive Pose Selector */}
      <div
        className="mt-1.5 inline-flex items-center gap-0.5 rounded-xl border border-[#B99AFF]/25 bg-[#1B1238]/75 p-1"
        role="tablist"
        aria-label="Lumi character poses"
      >
        {POSE_LABELS.map((item) => {
          const active = pose === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setPose(item.key)}
              className={`rounded-lg font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                compact ? 'px-2 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
              } ${
                active
                  ? 'bg-[#7251B5]/65 text-[#f5f2ff]'
                  : 'text-[#e9d5ff]/70 hover:text-[#f5f2ff]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
