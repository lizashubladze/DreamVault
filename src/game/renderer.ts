import {
  BeamDef,
  CollectibleKind,
  HazardKind,
  LevelDefinition,
  LumiSprites,
  SpritePose,
} from './types';

export interface PlatformRuntime {
  id: string;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  kind: LevelDefinition['platforms'][number]['kind'];
  moveX: number;
  moveY: number;
  speed: number;
  phase: number;
  bounceVelocity: number;
  bounceAnim: number;
  gateId?: string;
  gateOpen: number; // 0 = closed, 1 = open
  crumbleState: 'intact' | 'shaking' | 'gone';
  crumbleTimer: number;
}

export interface CollectibleRuntime {
  id: string;
  x: number;
  y: number;
  kind: CollectibleKind;
  bonus: boolean;
  collected: boolean;
  bobPhase: number;
}

export interface HazardRuntime {
  id: string;
  kind: HazardKind;
  x: number;
  y: number;
  baseY: number;
  patrolLeft: number;
  patrolRight: number;
  speed: number;
  dir: 1 | -1;
  bobAmp: number;
  phase: number;
}

export interface CheckpointRuntime {
  id: string;
  x: number;
  y: number;
  active: boolean;
  bloom: number;
}

export interface SwitchRuntime {
  id: string;
  x: number;
  y: number;
  gateId: string;
  pressed: boolean;
  glow: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'dot' | 'star' | 'ring';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface AmbientMote {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  alpha: number;
  phase: number;
}

export interface PlayerRuntime {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsRemaining: number;
  invincibleTimer: number;
  collectPoseTimer: number;
  walkCycle: number;
  squashX: number;
  squashY: number;
}

export interface RenderState {
  level: LevelDefinition;
  player: PlayerRuntime;
  sprites: LumiSprites;
  platforms: PlatformRuntime[];
  collectibles: CollectibleRuntime[];
  hazards: HazardRuntime[];
  beams: BeamDef[];
  checkpoints: CheckpointRuntime[];
  switches: SwitchRuntime[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  motes: AmbientMote[];
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  collectedRequired: number;
  portalUnlocked: boolean;
  portalPulse: number;
  stationReady: boolean;
  stationCompleted: boolean;
  titleShowcase: boolean;
}

export function getBeamPhaseState(
  beam: BeamDef,
  time: number
): 'off' | 'warning' | 'active' {
  const t = ((time + beam.phase) % beam.period + beam.period) % beam.period;
  if (t < beam.activeDuration) return 'active';
  if (t > beam.period - beam.warningDuration) return 'warning';
  return 'off';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

export function renderDreamWorld(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  state: RenderState
): void {
  const { level, time } = state;
  const { palette } = level;

  // 1. Sky Gradient Backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(0.55, palette.skyMid);
  skyGrad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Soft celestial auroras
  drawAuroraBands(ctx, viewW, viewH, state);

  // Twinkling background stars
  drawStarfield(ctx, viewW, viewH, state.cameraX, time, level.index);

  // Realm-specific parallax landmarks
  drawRealmParallax(ctx, viewW, viewH, state);

  // Ambient drifting motes in screen space
  for (const m of state.motes) {
    const mx = ((m.x - state.cameraX * 0.35) % (viewW + 120) + (viewW + 120)) % (viewW + 120) - 60;
    const my = ((m.y + Math.sin(time * 0.8 + m.phase) * 18) % viewH + viewH) % viewH;
    ctx.save();
    ctx.globalAlpha = m.alpha * (0.6 + 0.4 * Math.sin(time * 2 + m.phase));
    ctx.fillStyle = palette.particle;
    ctx.beginPath();
    ctx.arc(mx, my, m.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Compute uniform scale so logical vertical space (~720) fills any viewport cleanly
  const scale = Math.max(viewH / 720, Math.min(viewW / 980, viewH / 640));
  const offsetX = viewW * 0.5;
  const offsetY = viewH * 0.5;

  ctx.save();
  ctx.translate(offsetX + state.shakeX, offsetY + state.shakeY);
  ctx.scale(scale, scale);
  ctx.translate(-state.cameraX, -state.cameraY);

  // 2. Wind Zones (behind platforms & Lumi)
  for (const wz of level.windZones) {
    drawWindZone(ctx, wz, time);
  }

  // 3. Beams (behind collectibles & player)
  for (const beam of state.beams) {
    drawBeam(ctx, beam, time);
  }

  // 4. Platforms
  for (const plat of state.platforms) {
    drawPlatform(ctx, plat, level, time);
  }

  // 5. Switches & Checkpoints
  for (const sw of state.switches) {
    drawSwitch(ctx, sw, time, palette.accent);
  }
  for (const cp of state.checkpoints) {
    drawCheckpoint(ctx, cp, time);
  }

  // 5b. Special Interactive Station (Levels 3, 6, 7)
  if (level.station) {
    drawStation(
      ctx,
      level.station,
      time,
      state.stationReady,
      state.stationCompleted,
      state.collectedRequired,
      level.requiredCount
    );
  }

  // 6. Dream Portal
  drawPortal(
    ctx,
    level.portal.x,
    level.portal.y,
    time,
    state.portalUnlocked,
    state.portalPulse,
    state.collectedRequired,
    level.requiredCount,
    palette.accent,
    Boolean(level.station && !state.stationCompleted)
  );

  // 7. Collectibles
  for (const c of state.collectibles) {
    if (!c.collected) {
      drawCollectible(ctx, c, time);
    }
  }

  // 8. Patrolling Hazards
  for (const h of state.hazards) {
    drawHazard(ctx, h, time);
  }

  // 9. Lumi
  drawLumi(ctx, state);

  // 10. Particles
  drawParticles(ctx, state.particles);

  // 11. Floating Texts
  drawFloatingTexts(ctx, state.floatingTexts);

  ctx.restore();

  // Gentle dreamcore vignette frame
  const vig = ctx.createRadialGradient(
    viewW * 0.5,
    viewH * 0.45,
    Math.min(viewW, viewH) * 0.3,
    viewW * 0.5,
    viewH * 0.5,
    Math.max(viewW, viewH) * 0.78
  );
  vig.addColorStop(0, 'rgba(18, 12, 34, 0)');
  vig.addColorStop(1, 'rgba(14, 9, 28, 0.36)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewW, viewH);
}

function drawAuroraBands(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: RenderState
): void {
  const { palette } = state.level;
  const t = state.time;

  ctx.save();
  for (let i = 0; i < 2; i++) {
    const grad = ctx.createLinearGradient(0, h * 0.08, w, h * 0.6);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.45, i === 0 ? palette.auroraA : palette.auroraB);
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    const baseY = h * (i === 0 ? 0.28 : 0.44);
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= w; x += 80) {
      const wave =
        Math.sin(x * 0.004 + t * (0.4 + i * 0.15) - state.cameraX * 0.0005) * 42;
      ctx.lineTo(x, baseY + wave);
    }
    ctx.lineTo(w, baseY + 180);
    ctx.lineTo(0, baseY + 180);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawStarfield(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cameraX: number,
  time: number,
  seed: number
): void {
  ctx.save();
  const count = 48;
  for (let i = 0; i < count; i++) {
    const hash = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
    const fx = hash - Math.floor(hash);
    const hash2 = Math.sin(i * 269.5 + seed * 183.3) * 43758.5453;
    const fy = hash2 - Math.floor(hash2);

    const sx = ((fx * w - cameraX * 0.08) % w + w) % w;
    const sy = fy * h * 0.68;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * (1.2 + (i % 4) * 0.45) + i));
    const r = i % 7 === 0 ? 2.1 : 1.25;

    ctx.globalAlpha = twinkle * 0.85;
    ctx.fillStyle = i % 5 === 0 ? '#fde68a' : '#f5f3ff';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRealmParallax(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: RenderState
): void {
  const { level, cameraX, time } = state;
  const { palette, theme } = level;

  ctx.save();
  // Soft celestial moon/sun orb common motif shifted per realm
  const orbX = w * (theme === 'vault' ? 0.5 : 0.72) - (cameraX * 0.03) % (w * 0.4);
  const orbY = h * (theme === 'vault' ? 0.34 : 0.22);
  const orbR = theme === 'vault' ? Math.min(w, h) * 0.22 : Math.min(w, h) * 0.085;
  const orbGrad = ctx.createRadialGradient(orbX, orbY, orbR * 0.1, orbX, orbY, orbR * 2.2);
  orbGrad.addColorStop(0, theme === 'cloud' ? 'rgba(255,248,220,0.85)' : 'rgba(243,232,255,0.75)');
  orbGrad.addColorStop(0.35, palette.ambientGlow);
  orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(orbX, orbY, orbR * 2.2, 0, Math.PI * 2);
  ctx.fill();

  if (theme === 'vault') {
    // Swirling cathedral vault rings
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.34)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 0.85, time * 0.2, time * 0.2 + Math.PI * 1.45);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(249, 168, 212, 0.38)';
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 0.62, -time * 0.3, -time * 0.3 + Math.PI * 1.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = theme === 'cloud' ? '#fff7ed' : '#f3e8ff';
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 0.56, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far parallax architecture per level
  const farOffset = -(cameraX * 0.14) % 420;
  ctx.fillStyle = palette.farSilhouette;
  for (let x = farOffset - 420; x < w + 420; x += 420) {
    if (theme === 'room') {
      // Tall arched windows casting subtle god-rays
      ctx.save();
      ctx.fillStyle = 'rgba(196, 181, 253, 0.08)';
      ctx.beginPath();
      ctx.moveTo(x + 90, h * 0.18);
      ctx.lineTo(x + 210, h * 0.18);
      ctx.lineTo(x + 310, h);
      ctx.lineTo(x + 120, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.18)';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 90, h * 0.14, 120, h * 0.42);
      ctx.beginPath();
      ctx.moveTo(x + 150, h * 0.14);
      ctx.lineTo(x + 150, h * 0.56);
      ctx.moveTo(x + 90, h * 0.34);
      ctx.lineTo(x + 210, h * 0.34);
      ctx.stroke();
      ctx.restore();
      // Distant bookcase silhouette
      ctx.fillRect(x + 270, h * 0.32, 95, h * 0.68);
    } else if (theme === 'cloud') {
      // Distant dreamy cloud banks & spires
      ctx.beginPath();
      ctx.arc(x + 90, h * 0.72, 95, Math.PI, 0);
      ctx.arc(x + 200, h * 0.68, 120, Math.PI, 0);
      ctx.arc(x + 330, h * 0.74, 90, Math.PI, 0);
      ctx.lineTo(x + 420, h);
      ctx.lineTo(x, h);
      ctx.closePath();
      ctx.fill();
      // Distant floating spire
      ctx.beginPath();
      ctx.moveTo(x + 190, h * 0.25);
      ctx.lineTo(x + 218, h * 0.52);
      ctx.lineTo(x + 162, h * 0.52);
      ctx.closePath();
      ctx.fill();
    } else if (theme === 'scanner') {
      // Astrolabe holographic rings
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + 210, h * 0.42, 120, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 210, h * 0.42, 82, time * 0.3, time * 0.3 + Math.PI * 1.4);
      ctx.stroke();
      ctx.fillStyle = palette.farSilhouette;
      ctx.fillRect(x + 202, h * 0.54, 16, h * 0.46);
      ctx.restore();
    } else if (theme === 'maze') {
      // Labyrinth arched monoliths
      ctx.fillRect(x + 30, h * 0.22, 62, h * 0.78);
      ctx.fillRect(x + 220, h * 0.16, 78, h * 0.84);
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.16)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x + 156, h * 0.46, 65, Math.PI, 0);
      ctx.stroke();
      ctx.restore();
    } else if (theme === 'village') {
      // Cozy cottages with glowing golden windows
      ctx.fillRect(x + 40, h * 0.56, 120, h * 0.44);
      ctx.beginPath();
      ctx.moveTo(x + 28, h * 0.56);
      ctx.lineTo(x + 100, h * 0.45);
      ctx.lineTo(x + 172, h * 0.56);
      ctx.closePath();
      ctx.fill();

      ctx.fillRect(x + 240, h * 0.5, 130, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + 226, h * 0.5);
      ctx.lineTo(x + 305, h * 0.37);
      ctx.lineTo(x + 384, h * 0.5);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.fillStyle = 'rgba(253, 230, 138, 0.55)';
      ctx.fillRect(x + 70, h * 0.62, 18, 22);
      ctx.fillRect(x + 112, h * 0.62, 18, 22);
      ctx.fillRect(x + 275, h * 0.56, 20, 24);
      ctx.fillRect(x + 318, h * 0.56, 20, 24);
      ctx.restore();
    } else if (theme === 'treasury') {
      // Grand colonnade arches & shimmering falling gold dust
      ctx.fillRect(x + 40, h * 0.2, 46, h * 0.8);
      ctx.fillRect(x + 240, h * 0.2, 46, h * 0.8);
      ctx.fillRect(x + 20, h * 0.16, 290, 32);
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.18)';
      ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const dy = ((time * 90 + k * 140) % h);
        ctx.beginPath();
        ctx.moveTo(x + 140 + k * 18, dy);
        ctx.lineTo(x + 140 + k * 18, dy + 42);
        ctx.stroke();
      }
      ctx.restore();
    } else if (theme === 'vault') {
      // Monumental DreamVault cathedral pillars
      ctx.fillRect(x + 20, h * 0.1, 44, h * 0.9);
      ctx.fillRect(x + 340, h * 0.1, 44, h * 0.9);
      ctx.save();
      ctx.strokeStyle = 'rgba(196, 181, 253, 0.26)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x + 202, h * 0.34, 155, Math.PI, 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Mid parallax soft hills / clouds
  const midOffset = -(cameraX * 0.28) % 360;
  ctx.fillStyle = palette.midSilhouette;
  ctx.globalAlpha = 0.48;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = midOffset - 360; x <= w + 360; x += 180) {
    ctx.quadraticCurveTo(x + 90, h * 0.72 + Math.sin(x * 0.01) * 18, x + 180, h * 0.84);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Village hanging lantern garlands
  if (theme === 'village') {
    ctx.globalAlpha = 0.75;
    const gOffset = -(cameraX * 0.24) % 360;
    for (let x = gOffset - 360; x < w + 360; x += 360) {
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, h * 0.16);
      ctx.quadraticCurveTo(x + 180, h * 0.28, x + 360, h * 0.16);
      ctx.stroke();
      for (let i = 1; i <= 5; i++) {
        const u = i / 6;
        const lx = x + u * 360;
        const ly = h * 0.16 + Math.sin(u * Math.PI) * (h * 0.06) + Math.sin(time * 2 + i) * 3;
        ctx.fillStyle = i % 2 === 0 ? '#fde68a' : '#f9a8d4';
        ctx.beginPath();
        ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Room floating silhouette books
  if (theme === 'room') {
    ctx.globalAlpha = 0.42;
    const bOffset = -(cameraX * 0.22) % 320;
    for (let x = bOffset - 320; x < w + 320; x += 320) {
      const by = h * 0.36 + Math.sin(time * 1.1 + x * 0.02) * 14;
      ctx.save();
      ctx.translate(x + 160, by);
      ctx.rotate(Math.sin(time * 0.7 + x) * 0.12);
      ctx.fillStyle = '#c4b5fd';
      ctx.fillRect(-18, -12, 36, 24);
      ctx.fillStyle = '#3b2863';
      ctx.fillRect(-15, -9, 30, 18);
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawWindZone(
  ctx: CanvasRenderingContext2D,
  wz: LevelDefinition['windZones'][number],
  time: number
): void {
  ctx.save();
  ctx.fillStyle = 'rgba(224, 242, 254, 0.05)';
  drawRoundedRect(ctx, wz.x, wz.y, wz.w, wz.h, 18);
  ctx.fill();

  const dir = wz.forceX >= 0 ? 1 : -1;
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const progress = ((time * 0.9 + i * 0.19) % 1);
    const rx = wz.x + (dir > 0 ? progress * wz.w : (1 - progress) * wz.w);
    const ry = wz.y + 30 + ((i * 39) % Math.max(40, wz.h - 60));
    const len = 36 + (i % 3) * 14;
    ctx.globalAlpha = Math.sin(progress * Math.PI) * 0.65;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + dir * len * 0.5, ry - 8, rx + dir * len, ry);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBeam(
  ctx: CanvasRenderingContext2D,
  beam: BeamDef,
  time: number
): void {
  const mode = getBeamPhaseState(beam, time);
  ctx.save();

  // Top crystal emitter
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(beam.x + beam.w * 0.5, beam.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.arc(beam.x + beam.w * 0.5, beam.y, 6, 0, Math.PI * 2);
  ctx.fill();

  if (mode === 'warning') {
    const pulse = 0.4 + 0.45 * Math.sin(time * 28);
    ctx.strokeStyle = `rgba(251, 113, 133, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(beam.x + beam.w * 0.5, beam.y + 8);
    ctx.lineTo(beam.x + beam.w * 0.5, beam.y + beam.h);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (mode === 'active') {
    const glow = ctx.createLinearGradient(beam.x - 10, 0, beam.x + beam.w + 10, 0);
    glow.addColorStop(0, 'rgba(244, 63, 94, 0)');
    glow.addColorStop(0.5, 'rgba(251, 113, 133, 0.92)');
    glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(beam.x - 10, beam.y + 4, beam.w + 20, beam.h);

    ctx.fillStyle = '#fff1f2';
    ctx.fillRect(beam.x + beam.w * 0.3, beam.y + 4, beam.w * 0.4, beam.h);
  }

  ctx.restore();
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  plat: PlatformRuntime,
  level: LevelDefinition,
  time: number
): void {
  if (plat.crumbleState === 'gone') return;
  const { palette } = level;

  ctx.save();

  if (plat.kind === 'gate') {
    if (plat.gateOpen >= 0.98) {
      ctx.restore();
      return;
    }
    const drawH = plat.h * (1 - plat.gateOpen);
    const gateGrad = ctx.createLinearGradient(plat.x, plat.y, plat.x + plat.w, plat.y);
    gateGrad.addColorStop(0, '#92400e');
    gateGrad.addColorStop(0.5, '#fde68a');
    gateGrad.addColorStop(1, '#92400e');
    ctx.fillStyle = gateGrad;
    ctx.shadowColor = 'rgba(251, 191, 36, 0.55)';
    ctx.shadowBlur = 16;
    drawRoundedRect(ctx, plat.x, plat.y, plat.w, drawH, 8);
    ctx.fill();
    // Lock sigil
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(plat.x + plat.w * 0.5, plat.y + drawH * 0.5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  let shakeOffsetX = 0;
  if (plat.crumbleState === 'shaking') {
    shakeOffsetX = Math.sin(time * 65) * 3;
    ctx.globalAlpha = Math.max(0.35, 1 - (0.65 - plat.crumbleTimer) * 0.9);
  }

  const px = plat.x + shakeOffsetX;
  const py = plat.y + (plat.kind === 'bouncy' ? Math.sin(plat.bounceAnim * Math.PI) * 8 : 0);

  if (plat.kind === 'bouncy') {
    // Fluffy pastel bouncy cloud
    ctx.shadowColor = 'rgba(147, 197, 253, 0.55)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#f5f3ff';
    const r = plat.h * 0.68;
    const count = Math.max(3, Math.round(plat.w / 32));
    for (let i = 0; i < count; i++) {
      const cx = px + 18 + (i / (count - 1)) * (plat.w - 36);
      const cy = py + plat.h * 0.45 + (i % 2 === 0 ? -3 : 1);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#c4b5fd';
    drawRoundedRect(ctx, px + 8, py + plat.h * 0.5, plat.w - 16, plat.h * 0.5, 12);
    ctx.fill();
    // Upward chevron affordance
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#6d28d9';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px + plat.w * 0.5 - 8, py + 11);
    ctx.lineTo(px + plat.w * 0.5, py + 4);
    ctx.lineTo(px + plat.w * 0.5 + 8, py + 11);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Body fill
  const bodyGrad = ctx.createLinearGradient(px, py, px, py + Math.min(plat.h, 140));
  if (plat.kind === 'crumbling') {
    bodyGrad.addColorStop(0, '#a78bfa');
    bodyGrad.addColorStop(1, '#4c1d95');
  } else if (plat.kind === 'moving') {
    bodyGrad.addColorStop(0, '#818cf8');
    bodyGrad.addColorStop(1, '#312e81');
  } else {
    bodyGrad.addColorStop(0, palette.platformBody);
    bodyGrad.addColorStop(1, '#19112e');
  }

  ctx.fillStyle = bodyGrad;
  drawRoundedRect(ctx, px, py, plat.w, plat.h, plat.kind === 'solid' ? 14 : 10);
  ctx.fill();

  // Top luminous rim
  ctx.shadowColor = palette.platformGlow;
  ctx.shadowBlur = 12;
  ctx.fillStyle =
    plat.kind === 'crumbling'
      ? '#f9a8d4'
      : plat.kind === 'moving'
      ? '#a5f3fc'
      : palette.platformTop;
  drawRoundedRect(ctx, px, py, plat.w, Math.min(10, plat.h * 0.45), 6);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Delicate decorative trim lines for solid terrain
  if (plat.kind === 'solid' && plat.h > 60) {
    ctx.strokeStyle = 'rgba(233, 213, 255, 0.12)';
    ctx.lineWidth = 1.5;
    for (let lx = px + 36; lx < px + plat.w - 30; lx += 56) {
      ctx.beginPath();
      ctx.moveTo(lx, py + 22);
      ctx.lineTo(lx, py + Math.min(plat.h - 20, 62));
      ctx.stroke();
    }
  }

  // Subtle crack dashes on crumbling platforms so players recognize them immediately
  if (plat.kind === 'crumbling') {
    ctx.strokeStyle = 'rgba(24, 18, 43, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + plat.w * 0.35, py + 4);
    ctx.lineTo(px + plat.w * 0.42, py + 15);
    ctx.lineTo(px + plat.w * 0.38, py + 22);
    ctx.moveTo(px + plat.w * 0.68, py + 4);
    ctx.lineTo(px + plat.w * 0.62, py + 16);
    ctx.stroke();
  }

  // Subtle floating arrows on moving platforms
  if (plat.kind === 'moving') {
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
    ctx.lineWidth = 2;
    const cx = px + plat.w * 0.5;
    const cy = py + plat.h * 0.62;
    ctx.beginPath();
    if (Math.abs(plat.moveX) > Math.abs(plat.moveY)) {
      ctx.moveTo(cx - 10, cy);
      ctx.lineTo(cx + 10, cy);
    } else {
      ctx.moveTo(cx, cy - 5);
      ctx.lineTo(cx, cy + 5);
    }
    ctx.stroke();
  }

  ctx.restore();
}

function drawSwitch(
  ctx: CanvasRenderingContext2D,
  sw: SwitchRuntime,
  time: number,
  accent: string
): void {
  ctx.save();
  // Base pedestal
  ctx.fillStyle = '#312e81';
  drawRoundedRect(ctx, sw.x - 24, sw.y - 10, 48, 10, 4);
  ctx.fill();
  // Pressure gem
  const h = sw.pressed ? 5 : 13;
  ctx.shadowColor = sw.pressed ? '#fde68a' : accent;
  ctx.shadowBlur = sw.pressed ? 18 : 10;
  ctx.fillStyle = sw.pressed ? '#fde68a' : '#f472b6';
  drawRoundedRect(ctx, sw.x - 16, sw.y - 10 - h, 32, h, 4);
  ctx.fill();

  if (!sw.pressed) {
    // Floating key sigil above switch
    ctx.shadowBlur = 0;
    const bob = Math.sin(time * 4) * 3;
    ctx.fillStyle = '#fde68a';
    drawStarShape(ctx, sw.x, sw.y - 36 + bob, 4, 8, 3);
    ctx.fill();
  }
  ctx.restore();
}

function drawCheckpoint(
  ctx: CanvasRenderingContext2D,
  cp: CheckpointRuntime,
  time: number
): void {
  ctx.save();
  // Post
  ctx.strokeStyle = cp.active ? '#fde68a' : '#c4b5fd';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cp.x, cp.y);
  ctx.lineTo(cp.x, cp.y - 68);
  ctx.lineTo(cp.x + 14, cp.y - 68);
  ctx.stroke();

  // Lantern globe
  const ly = cp.y - 54 + Math.sin(time * 2.6 + cp.x * 0.01) * 2;
  if (cp.active) {
    const glow = ctx.createRadialGradient(cp.x + 14, ly, 4, cp.x + 14, ly, 36);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    glow.addColorStop(0.5, 'rgba(249, 168, 212, 0.35)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cp.x + 14, ly, 36, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = cp.active ? '#fef08a' : '#a78bfa';
  ctx.beginPath();
  ctx.arc(cp.x + 14, ly, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = cp.active ? '#fffbeb' : '#ede9fe';
  ctx.beginPath();
  ctx.arc(cp.x + 14, ly - 1, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStation(
  ctx: CanvasRenderingContext2D,
  station: NonNullable<LevelDefinition['station']>,
  time: number,
  ready: boolean,
  completed: boolean,
  collected: number,
  required: number
): void {
  const { x, y, kind } = station;
  ctx.save();

  const auraR = completed ? 75 : ready ? 92 + Math.sin(time * 4) * 10 : 54;
  const glow = ctx.createRadialGradient(x, y - 54, 6, x, y - 54, auraR);
  if (completed) {
    glow.addColorStop(0, 'rgba(134, 239, 172, 0.5)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
  } else if (ready) {
    glow.addColorStop(0, 'rgba(253, 230, 138, 0.85)');
    glow.addColorStop(0.55, 'rgba(196, 181, 253, 0.32)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    glow.addColorStop(0, 'rgba(147, 197, 253, 0.25)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 54, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Ornate pedestal base
  ctx.fillStyle = '#312e81';
  drawRoundedRect(ctx, x - 34, y - 18, 68, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#4c1d95';
  drawRoundedRect(ctx, x - 20, y - 62, 40, 46, 6);
  ctx.fill();
  ctx.strokeStyle = completed ? '#86efac' : ready ? '#fde68a' : '#a78bfa';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const bob = Math.sin(time * 3) * 4;
  if (kind === 'scanner') {
    // AI Hologram Lens Dome
    ctx.strokeStyle = completed ? '#86efac' : ready ? '#7dd3fc' : '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 84 + bob, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, y - 84 + bob, 26, 9, time * 1.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = completed ? '#a7f3d0' : ready ? '#e0f2fe' : '#c4b5fd';
    ctx.beginPath();
    ctx.arc(x, y - 84 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'revenue') {
    // Golden Treasury Coin Halo
    ctx.fillStyle = completed ? '#86efac' : '#fde68a';
    ctx.beginPath();
    ctx.arc(x, y - 84 + bob, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', x, y - 83 + bob);
    ctx.textBaseline = 'alphabetic';
  } else {
    // DreamVault Grant Prism (30,000 GEL)
    ctx.save();
    ctx.translate(x, y - 88 + bob);
    ctx.rotate(Math.sin(time * 1.5) * 0.1);
    ctx.fillStyle = completed ? '#86efac' : '#fde68a';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(18, 0);
    ctx.lineTo(0, 24);
    ctx.lineTo(-18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Status caption floating above station
  ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  if (completed) {
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText('DONE', x, y - 124 + bob);
  } else if (ready) {
    ctx.fillStyle = '#fef08a';
    const actionLabel =
      kind === 'scanner'
        ? 'SCAN DREAM'
        : kind === 'revenue'
        ? 'REVENUE MODEL'
        : 'ALLOCATE 30K';
    ctx.fillText(actionLabel, x, y - 124 + bob);
  } else {
    ctx.fillStyle = '#e9d5ff';
    ctx.fillText(`${collected}/${required}`, x, y - 124 + bob);
  }

  ctx.restore();
}

function drawPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  unlocked: boolean,
  pulse: number,
  collected: number,
  required: number,
  accent: string,
  awaitingStation = false
): void {
  ctx.save();
  const radiusX = 44;
  const radiusY = 66;

  // 1. Subtle animated vertical light shaft (gentle upward beacon for instant landmark readability)
  const beamW = unlocked ? 128 : 96;
  const beamGrad = ctx.createLinearGradient(x, y + radiusY + 12, x, y - 220);
  beamGrad.addColorStop(0, unlocked ? 'rgba(196, 181, 253, 0.34)' : 'rgba(167, 139, 250, 0.22)');
  beamGrad.addColorStop(0.45, unlocked ? 'rgba(249, 168, 212, 0.16)' : 'rgba(139, 92, 246, 0.09)');
  beamGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(x - beamW * 0.42, y + radiusY + 12);
  ctx.lineTo(x + beamW * 0.42, y + radiusY + 12);
  ctx.lineTo(x + beamW * 0.68, y - 220);
  ctx.lineTo(x - beamW * 0.68, y - 220);
  ctx.closePath();
  ctx.fill();

  // 2. Soft purple outer glow (enhanced radiance when unlocked)
  const breathe = Math.sin(time * 2.8) * 10;
  const haloR = (unlocked ? 152 : 122) + breathe + pulse * 32;
  const purpleHalo = ctx.createRadialGradient(x, y, 16, x, y, haloR);
  if (unlocked) {
    purpleHalo.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
    purpleHalo.addColorStop(0.32, 'rgba(216, 180, 254, 0.65)');
    purpleHalo.addColorStop(0.62, 'rgba(139, 92, 246, 0.34)');
    purpleHalo.addColorStop(1, 'rgba(139, 92, 246, 0)');
  } else {
    purpleHalo.addColorStop(0, 'rgba(216, 180, 254, 0.62)');
    purpleHalo.addColorStop(0.42, 'rgba(139, 92, 246, 0.36)');
    purpleHalo.addColorStop(0.75, 'rgba(109, 40, 217, 0.14)');
    purpleHalo.addColorStop(1, 'rgba(109, 40, 217, 0)');
  }
  ctx.fillStyle = purpleHalo;
  ctx.beginPath();
  ctx.arc(x, y, haloR, 0, Math.PI * 2);
  ctx.fill();

  // 3. Subtle expanding animated light ripple ring
  const rippleCycle = (time * (unlocked ? 0.62 : 0.42)) % 1;
  const rippleScale = 1 + rippleCycle * (unlocked ? 0.68 : 0.48);
  const rippleAlpha = (1 - rippleCycle) * (unlocked ? 0.58 : 0.36);
  ctx.save();
  ctx.strokeStyle = unlocked
    ? `rgba(253, 230, 138, ${rippleAlpha})`
    : `rgba(216, 180, 254, ${rippleAlpha})`;
  ctx.lineWidth = unlocked ? 3 : 2.2;
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX * rippleScale, radiusY * rippleScale, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 4. High-contrast dark-violet backing silhouette rim so portal pops on light & dark skies
  ctx.strokeStyle = 'rgba(18, 10, 38, 0.85)';
  ctx.lineWidth = unlocked ? 15 : 13;
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX + 2, radiusY + 2, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 5. Inner vortex with luminous depth & animated shimmer sweep
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.ellipse(0, 0, radiusX - 5, radiusY - 5, 0, 0, Math.PI * 2);
  ctx.clip();

  const innerGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, radiusY);
  if (unlocked) {
    innerGrad.addColorStop(0, '#fffbeb');
    innerGrad.addColorStop(0.32, '#f9a8d4');
    innerGrad.addColorStop(0.66, '#7c3aed');
    innerGrad.addColorStop(1, '#22124d');
  } else {
    innerGrad.addColorStop(0, '#a78bfa');
    innerGrad.addColorStop(0.38, '#5b21b6');
    innerGrad.addColorStop(1, '#180d33');
  }
  ctx.fillStyle = innerGrad;
  ctx.fillRect(-radiusX, -radiusY, radiusX * 2, radiusY * 2);

  // Subtle rotating light sweep across the portal mirror
  const sweepY = Math.sin(time * 1.9) * radiusY;
  const sweepGrad = ctx.createLinearGradient(-radiusX, sweepY - 24, radiusX, sweepY + 24);
  sweepGrad.addColorStop(0, 'rgba(255,255,255,0)');
  sweepGrad.addColorStop(0.5, unlocked ? 'rgba(254, 249, 195, 0.42)' : 'rgba(233, 213, 255, 0.28)');
  sweepGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sweepGrad;
  ctx.fillRect(-radiusX, -radiusY, radiusX * 2, radiusY * 2);

  // Swirling energy arcs
  ctx.strokeStyle = unlocked ? 'rgba(254, 249, 195, 0.85)' : 'rgba(233, 213, 255, 0.48)';
  ctx.lineWidth = unlocked ? 3.2 : 2.4;
  for (let i = 1; i <= 3; i++) {
    const rot = time * (unlocked ? 2.5 : 1.0) * (i % 2 === 0 ? 1 : -1) + i;
    ctx.beginPath();
    ctx.ellipse(0, 0, radiusX * (i * 0.25), radiusY * (i * 0.25), 0, rot, rot + Math.PI * 1.38);
    ctx.stroke();
  }
  ctx.restore();

  // 6. Luminous ornate arch ring + bright inner rim for crisp contrast
  ctx.strokeStyle = unlocked ? '#fde68a' : '#d8b4fe';
  ctx.lineWidth = unlocked ? 7.5 : 6;
  ctx.shadowColor = unlocked ? '#f9a8d4' : '#a855f7';
  ctx.shadowBlur = unlocked ? 28 : 20;
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = unlocked ? '#fffbeb' : '#f5f3ff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(x, y, radiusX - 3, radiusY - 3, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 7. Ground anchor light pool directly beneath portal
  const baseGlow = ctx.createRadialGradient(
    x,
    y + radiusY + 6,
    4,
    x,
    y + radiusY + 6,
    unlocked ? 74 : 58
  );
  baseGlow.addColorStop(0, unlocked ? 'rgba(254, 240, 138, 0.6)' : 'rgba(196, 181, 253, 0.42)');
  baseGlow.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = baseGlow;
  ctx.beginPath();
  ctx.ellipse(x, y + radiusY + 6, unlocked ? 74 : 58, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // 8. Floating glowing particles orbiting & rising around the portal
  const particleCount = unlocked ? 12 : 9;
  for (let i = 0; i < particleCount; i++) {
    const orbit = (time * (unlocked ? 1.15 : 0.72) + (i * Math.PI * 2) / particleCount);
    const rise = ((time * 0.32 + i * 0.17) % 1);
    const px = x + Math.cos(orbit) * (radiusX + 18 + (i % 3) * 10);
    const py = y + radiusY * 0.65 - rise * (radiusY * 2.15) + Math.sin(orbit * 1.5) * 6;
    const pAlpha = Math.sin(rise * Math.PI) * (unlocked ? 0.95 : 0.72);
    const pSize = (unlocked ? 5.2 : 4.2) + (i % 2) * 1.5;

    ctx.save();
    ctx.globalAlpha = pAlpha;
    ctx.fillStyle = i % 3 === 0 ? '#fde68a' : i % 3 === 1 ? '#f9a8d4' : '#e9d5ff';
    ctx.shadowColor = accent;
    ctx.shadowBlur = 10;
    drawStarShape(ctx, px, py, 4, pSize, pSize * 0.38);
    ctx.fill();
    ctx.restore();
  }

  // 9. High-contrast floating status badge directly above portal
  const bob = Math.sin(time * 3) * 3;
  const label = unlocked
    ? 'ENTER'
    : awaitingStation && collected >= required
    ? 'LOCKED'
    : `${collected}/${required}`;
  ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const textW = ctx.measureText(label).width;
  const badgeW = Math.max(60, textW + 20);
  const badgeY = y - radiusY - 34 + bob;
  ctx.fillStyle = 'rgba(20, 12, 42, 0.82)';
  ctx.strokeStyle = unlocked ? 'rgba(253, 230, 138, 0.8)' : 'rgba(216, 180, 254, 0.55)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, x - badgeW * 0.5, badgeY, badgeW, 24, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = unlocked ? '#fef08a' : '#f5f3ff';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, badgeY + 12.5);
  ctx.textBaseline = 'alphabetic';

  ctx.restore();
}

function drawCollectible(
  ctx: CanvasRenderingContext2D,
  c: CollectibleRuntime,
  time: number
): void {
  const cy = c.y + Math.sin(time * 3.2 + c.bobPhase) * 6;
  ctx.save();
  ctx.translate(c.x, cy);

  // Soft radial glow
  const glowR = c.bonus ? 30 : 28;
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
  if (c.bonus) {
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    glow.addColorStop(0.5, 'rgba(253, 224, 71, 0.3)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    glow.addColorStop(0, 'rgba(249, 168, 212, 0.85)');
    glow.addColorStop(0.5, 'rgba(196, 181, 253, 0.34)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
  }
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  switch (c.kind) {
    case 'page': {
      ctx.rotate(Math.sin(time * 2 + c.bobPhase) * 0.14);
      ctx.fillStyle = '#fef3c7';
      drawRoundedRect(ctx, -11, -14, 22, 28, 3);
      ctx.fill();
      ctx.strokeStyle = '#c4b5fd';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(6, -6);
      ctx.moveTo(-6, 0);
      ctx.lineTo(6, 0);
      ctx.moveTo(-6, 6);
      ctx.lineTo(3, 6);
      ctx.stroke();
      break;
    }
    case 'spark': {
      ctx.rotate(time * 1.1);
      ctx.fillStyle = '#fef08a';
      drawStarShape(ctx, 0, 0, 4, 15, 5.5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'clue': {
      // Glowing rolled scroll with ribbon (Dream Clue)
      ctx.rotate(Math.sin(time * 2 + c.bobPhase) * 0.14);
      ctx.fillStyle = '#fef3c7';
      drawRoundedRect(ctx, -13, -10, 26, 20, 6);
      ctx.fill();
      ctx.fillStyle = '#93c5fd';
      drawRoundedRect(ctx, -3, -12, 6, 24, 3);
      ctx.fill();
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-12, -9, 24, 18);
      break;
    }
    case 'fragment': {
      // Radiant geometric prism shard (Dream Fragment for AI Scanner)
      ctx.rotate(Math.sin(time * 2.4 + c.bobPhase) * 0.18);
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.lineTo(13, -4);
      ctx.lineTo(5, 16);
      ctx.lineTo(-11, 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ecfeff';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(7, -3);
      ctx.lineTo(1, 9);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'token': {
      // Shielded crown emblem (Competitive Advantage Token)
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(14, -7);
      ctx.lineTo(11, 8);
      ctx.lineTo(0, 16);
      ctx.lineTo(-11, 8);
      ctx.lineTo(-14, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      drawStarShape(ctx, 0, 0, 4, 6.5, 2.8);
      ctx.fill();
      break;
    }
    case 'user': {
      // Friendly glowing community silhouette (10 potential users)
      ctx.fillStyle = '#f9a8d4';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -7, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 12, 11, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fffbeb';
      ctx.font = '700 10px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+10', 0, -19);
      break;
    }
    case 'coin': {
      // Shimmering gold treasury coin with rotating sheen
      const scaleX = 0.65 + 0.35 * Math.abs(Math.cos(time * 2.6 + c.bobPhase));
      ctx.scale(scaleX, 1);
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400e';
      ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', 0, 1);
      ctx.textBaseline = 'alphabetic';
      break;
    }
    case 'crystal': {
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(11, -2);
      ctx.lineTo(7, 14);
      ctx.lineTo(-7, 14);
      ctx.lineTo(-11, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(5, -2);
      ctx.lineTo(0, 10);
      ctx.lineTo(-5, -2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'key': {
      ctx.rotate(-0.4 + Math.sin(time * 2.5 + c.bobPhase) * 0.15);
      ctx.strokeStyle = '#fde68a';
      ctx.fillStyle = '#f472b6';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(-6, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(14, 0);
      ctx.lineTo(14, 6);
      ctx.moveTo(9, 0);
      ctx.lineTo(9, 5);
      ctx.stroke();
      break;
    }
    case 'lantern': {
      ctx.fillStyle = '#fde68a';
      drawRoundedRect(ctx, -10, -10, 20, 22, 8);
      ctx.fill();
      ctx.fillStyle = '#f9a8d4';
      drawRoundedRect(ctx, -10, -12, 20, 5, 2);
      ctx.fill();
      drawRoundedRect(ctx, -9, 9, 18, 4, 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 1, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'gem': {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-8, -11);
      ctx.lineTo(8, -11);
      ctx.lineTo(14, -2);
      ctx.lineTo(0, 14);
      ctx.lineTo(-14, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.moveTo(-5, -8);
      ctx.lineTo(5, -8);
      ctx.lineTo(7, -2);
      ctx.lineTo(0, 6);
      ctx.lineTo(-7, -2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'relic': {
      ctx.fillStyle = '#c4b5fd';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 6.5, time * 1.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-3, -3, 3.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'bonus':
    default: {
      ctx.rotate(time * 1.8);
      ctx.fillStyle = '#fde047';
      drawStarShape(ctx, 0, 0, 5, 13, 6);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

function drawHazard(
  ctx: CanvasRenderingContext2D,
  h: HazardRuntime,
  time: number
): void {
  ctx.save();
  ctx.translate(h.x, h.y);
  if (h.dir < 0) ctx.scale(-1, 1);

  const pulse = 0.85 + 0.15 * Math.sin(time * 6 + h.phase);
  // Menacing rose-violet aura
  const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 34 * pulse);
  aura.addColorStop(0, 'rgba(244, 63, 94, 0.45)');
  aura.addColorStop(0.55, 'rgba(76, 29, 149, 0.3)');
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 34 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Dark silhouette body
  ctx.fillStyle =
    h.kind === 'guardian' ? '#1e1033' : h.kind === 'sentinel' ? '#2e1065' : '#1e1538';
  ctx.strokeStyle = h.kind === 'guardian' ? '#fb7185' : '#f472b6';
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(0, -4, 18, Math.PI, 0);
  // Wavy shadow cloak bottom
  const w1 = Math.sin(time * 9 + h.phase) * 3;
  ctx.lineTo(18, 14 + w1);
  ctx.lineTo(9, 8 - w1);
  ctx.lineTo(0, 16 + w1);
  ctx.lineTo(-9, 8 - w1);
  ctx.lineTo(-18, 14 + w1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Tiny horns for clear danger silhouette on tougher realms
  if (h.kind === 'sentinel' || h.kind === 'guardian') {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.lineTo(-18, -28);
    ctx.lineTo(-4, -20);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(12, -16);
    ctx.lineTo(18, -28);
    ctx.lineTo(4, -20);
    ctx.closePath();
    ctx.fill();
  }

  // Expressive glowing eyes
  ctx.fillStyle = '#fda4af';
  ctx.beginPath();
  ctx.ellipse(5, -5, 4, 2.8, 0.25, 0, Math.PI * 2);
  ctx.ellipse(-5, -5, 4, 2.8, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLumi(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { player, sprites, time, titleShowcase } = state;

  // Invincibility blink feedback after taking damage
  if (player.invincibleTimer > 0 && Math.floor(time * 16) % 2 === 0) {
    return;
  }

  const footX = player.x + player.w * 0.5;
  const footY = player.y + player.h;

  // Soft ground shadow directly beneath Lumi
  if (player.grounded || titleShowcase) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 12, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(footX, footY + 1, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Determine animation pose
  let pose: SpritePose = 'idle';
  if (player.collectPoseTimer > 0) {
    pose = 'collect';
  } else if (!player.grounded && !titleShowcase) {
    pose = 'jump';
  } else if (Math.abs(player.vx) > 22) {
    pose = Math.sin(player.walkCycle * 11) > -0.15 ? 'walk' : 'idle';
  }

  const frame = sprites[pose];
  const breathe = pose === 'idle' ? Math.sin(time * 3.4) * 0.024 : 0;
  const walkBob =
    pose === 'walk' || (Math.abs(player.vx) > 22 && player.grounded)
      ? Math.abs(Math.sin(player.walkCycle * 11)) * 4
      : 0;
  const tilt =
    pose === 'jump'
      ? Math.max(-0.14, Math.min(0.14, player.vx * 0.00038))
      : Math.abs(player.vx) > 22
      ? player.facing * 0.045
      : 0;

  // Soft magical aura behind Lumi
  ctx.save();
  const aura = ctx.createRadialGradient(
    footX,
    footY - 46,
    6,
    footX,
    footY - 46,
    56
  );
  aura.addColorStop(0, 'rgba(216, 180, 254, 0.28)');
  aura.addColorStop(1, 'rgba(216, 180, 254, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(footX, footY - 46, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(footX, footY - walkBob);
  ctx.rotate(tilt);
  // Sprite sheet naturally faces slightly right — mirror when moving left
  ctx.scale(
    player.facing * player.squashX * (1 - breathe * 0.5),
    player.squashY * (1 + breathe)
  );
  ctx.drawImage(
    frame.canvas,
    -frame.anchorX,
    -frame.anchorY,
    frame.width,
    frame.height
  );
  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.kind === 'ring') {
      const expand = 1 + (1 - alpha) * 2.4;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, 3.5 * alpha);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * expand * 1.4, p.size * expand * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'star') {
      ctx.fillStyle = p.color;
      drawStarShape(ctx, p.x, p.y, 4, p.size * (0.5 + 0.5 * alpha), p.size * 0.28);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawFloatingTexts(
  ctx: CanvasRenderingContext2D,
  texts: FloatingText[]
): void {
  ctx.save();
  ctx.textAlign = 'center';
  for (const ft of texts) {
    const alpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.5));
    ctx.globalAlpha = alpha;
    ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(20, 12, 38, 0.72)';
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}
