import { LumiSprites, ProcessedSpriteFrame, SpritePose } from './types';

export const LUMI_SPRITE_URL =
  '/assets/aistudio/Gemini_Generated_Image_90b9599dcc595c3b_b8a098a2.png';

function isBackgroundCandidate(r: number, g: number, b: number, a: number): boolean {
  if (a < 24) return true;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const spread = max - min;
  // Pure/near-white background pixels with low saturation
  return (r >= 240 && g >= 240 && b >= 240) || (min >= 224 && spread <= 16);
}

function removeOuterWhiteBackground(imageData: ImageData): void {
  const { width, height, data } = imageData;
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryPush = (idx: number) => {
    if (idx < 0 || idx >= total || visited[idx]) return;
    const o = idx * 4;
    if (isBackgroundCandidate(data[o], data[o + 1], data[o + 2], data[o + 3])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed flood fill from all four outer borders
  for (let x = 0; x < width; x++) {
    tryPush(x);
    tryPush((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    tryPush(y * width);
    tryPush(y * width + (width - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;

    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) tryPush(idx - 1);
    if (x < width - 1) tryPush(idx + 1);
    if (y > 0) tryPush(idx - width);
    if (y < height - 1) tryPush(idx + width);
  }

  // Also clear faint detached purple oval shadow near bottom under jumping pose
  // and very faint bottom label glyphs below 87% height.
  const labelCutY = Math.floor(height * 0.875);
  for (let y = labelCutY; y < height; y++) {
    for (let x = 0; x < width; x++) {
      data[(y * width + x) * 4 + 3] = 0;
    }
  }

  // Soft 1px edge defringe for crisp anti-aliased silhouettes against dark backgrounds
  for (let y = 1; y < labelCutY - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const o = idx * 4;
      const a = data[o + 3];
      if (a === 0) continue;

      const touchesTransparent =
        data[(idx - 1) * 4 + 3] === 0 ||
        data[(idx + 1) * 4 + 3] === 0 ||
        data[(idx - width) * 4 + 3] === 0 ||
        data[(idx + width) * 4 + 3] === 0;

      if (!touchesTransparent) continue;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const lum = (r + g + b) / 3;
      const spread = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 205 && spread < 28) {
        data[o + 3] = Math.floor(a * Math.max(0, (245 - lum) / 45));
      }
    }
  }
}

interface HorizontalSpan {
  x0: number;
  x1: number;
  density: number;
}

function findFourCharacterSpans(imageData: ImageData): HorizontalSpan[] {
  const { width, height, data } = imageData;
  const maxScanY = Math.floor(height * 0.87);
  const colCounts = new Int32Array(width);

  for (let x = 0; x < width; x++) {
    let count = 0;
    for (let y = 0; y < maxScanY; y++) {
      if (data[(y * width + x) * 4 + 3] > 50) count++;
    }
    colCounts[x] = count;
  }

  // Smooth tiny gaps (like between staff and cloak) with a bridge threshold
  const rawSpans: HorizontalSpan[] = [];
  let inSpan = false;
  let start = 0;
  let emptyRun = 0;
  let totalDensity = 0;
  const minColPixels = 6;
  const maxGapBridge = Math.max(6, Math.floor(width * 0.015));

  for (let x = 0; x < width; x++) {
    const active = colCounts[x] >= minColPixels;
    if (active) {
      if (!inSpan) {
        inSpan = true;
        start = x;
        totalDensity = 0;
      }
      emptyRun = 0;
      totalDensity += colCounts[x];
    } else if (inSpan) {
      emptyRun++;
      if (emptyRun > maxGapBridge) {
        const end = x - emptyRun;
        if (end - start > 8) {
          rawSpans.push({ x0: start, x1: end, density: totalDensity });
        }
        inSpan = false;
        emptyRun = 0;
      }
    }
  }
  if (inSpan) {
    const end = width - 1 - emptyRun;
    if (end - start > 8) {
      rawSpans.push({ x0: start, x1: end, density: totalDensity });
    }
  }

  // Merge secondary narrow spans (e.g., detached staff or sparkles) into their nearest main pose
  while (rawSpans.length > 4) {
    let minIdx = 0;
    for (let i = 1; i < rawSpans.length; i++) {
      if (rawSpans[i].density < rawSpans[minIdx].density) minIdx = i;
    }
    const target = rawSpans[minIdx];
    const leftDist =
      minIdx > 0 ? target.x0 - rawSpans[minIdx - 1].x1 : Number.POSITIVE_INFINITY;
    const rightDist =
      minIdx < rawSpans.length - 1
        ? rawSpans[minIdx + 1].x0 - target.x1
        : Number.POSITIVE_INFINITY;
    const neighborIdx = leftDist <= rightDist ? minIdx - 1 : minIdx + 1;
    const neighbor = rawSpans[neighborIdx];
    neighbor.x0 = Math.min(neighbor.x0, target.x0);
    neighbor.x1 = Math.max(neighbor.x1, target.x1);
    neighbor.density += target.density;
    rawSpans.splice(minIdx, 1);
  }

  if (rawSpans.length === 4) return rawSpans;

  // Fallback to calibrated proportional quarters matching the uploaded sheet
  return [
    { x0: 0, x1: Math.floor(width * 0.245), density: 1 },
    { x0: Math.floor(width * 0.24), x1: Math.floor(width * 0.49), density: 1 },
    { x0: Math.floor(width * 0.47), x1: Math.floor(width * 0.745), density: 1 },
    { x0: Math.floor(width * 0.72), x1: width - 1, density: 1 },
  ];
}

function extractTightFrame(
  sourceCanvas: HTMLCanvasElement,
  sourceData: ImageData,
  span: HorizontalSpan,
  targetCharacterHeight: number,
  isJumpPose: boolean
): ProcessedSpriteFrame {
  const { width: srcW, height: srcH, data } = sourceData;
  const maxY = Math.floor(srcH * 0.875);
  const xStart = Math.max(0, span.x0 - 6);
  const xEnd = Math.min(srcW - 1, span.x1 + 6);

  let minX = xEnd;
  let maxX = xStart;
  let minY = maxY;
  let bottomY = 0;

  // Track weighted horizontal center for natural anchor alignment
  let weightedX = 0;
  let weightedCount = 0;

  for (let y = 0; y < maxY; y++) {
    for (let x = xStart; x <= xEnd; x++) {
      const o = (y * srcW + x) * 4;
      const a = data[o + 3];
      if (a < 45) continue;

      // Skip faint ground shadow ellipse under the jumping pose
      if (isJumpPose && y > srcH * 0.8) {
        const lum = (data[o] + data[o + 1] + data[o + 2]) / 3;
        if (lum > 180 || a < 140) continue;
      }

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > bottomY) bottomY = y;

      // Bias anchor toward lower-center torso/boots
      if (y > srcH * 0.35 && y < srcH * 0.78) {
        weightedX += x;
        weightedCount++;
      }
    }
  }

  if (maxX <= minX || bottomY <= minY) {
    const empty = document.createElement('canvas');
    empty.width = 64;
    empty.height = 88;
    return { canvas: empty, width: 64, height: 88, anchorX: 32, anchorY: 88 };
  }

  const pad = 4;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(srcW - 1, maxX + pad);
  bottomY = Math.min(maxY - 1, bottomY + pad);

  const cropW = maxX - minX + 1;
  const cropH = bottomY - minY + 1;

  // Keep consistent character scale across poses (jumping pose is taller due to raised staff)
  const scale = isJumpPose
    ? (targetCharacterHeight * 1.14) / cropH
    : targetCharacterHeight / cropH;

  const outW = Math.max(1, Math.round(cropW * scale));
  const outH = Math.max(1, Math.round(cropH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sourceCanvas, minX, minY, cropW, cropH, 0, 0, outW, outH);

    // Gently erase faint bottom shadow ellipse inside jump pose output
    if (isJumpPose) {
      const jumpImg = ctx.getImageData(0, 0, outW, outH);
      const jd = jumpImg.data;
      const cutStart = Math.floor(outH * 0.9);
      for (let y = cutStart; y < outH; y++) {
        for (let x = 0; x < outW; x++) {
          const idx = (y * outW + x) * 4;
          const lum = (jd[idx] + jd[idx + 1] + jd[idx + 2]) / 3;
          if (lum > 180 && jd[idx + 3] < 210) {
            jd[idx + 3] = 0;
          }
        }
      }
      ctx.putImageData(jumpImg, 0, 0);
    }
  }

  const centerLocalX =
    weightedCount > 0 ? (weightedX / weightedCount - minX) * scale : outW * 0.5;

  return {
    canvas,
    width: outW,
    height: outH,
    anchorX: centerLocalX,
    anchorY: outH - (isJumpPose ? 2 : 1),
  };
}

function buildFallbackFrame(pose: SpritePose): ProcessedSpriteFrame {
  const width = 68;
  const height = 88;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(width / 2, height - 6);
    // Cloak
    ctx.fillStyle = '#5b4479';
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(16, -24);
    ctx.lineTo(22, -4);
    ctx.lineTo(-22, -4);
    ctx.closePath();
    ctx.fill();
    // Boots
    ctx.fillStyle = '#5d3e2f';
    ctx.fillRect(-10, -10, 8, 10);
    ctx.fillRect(2, -10, 8, 10);
    // Head
    ctx.fillStyle = '#ffe5d9';
    ctx.beginPath();
    ctx.arc(0, -48, 15, 0, Math.PI * 2);
    ctx.fill();
    // Hair
    ctx.fillStyle = '#a78bfa';
    ctx.beginPath();
    ctx.arc(0, -52, 16, Math.PI * 0.85, Math.PI * 2.15);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#4c1d95';
    ctx.beginPath();
    ctx.arc(-5, -47, 2.6, 0, Math.PI * 2);
    ctx.arc(5, -47, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Staff
    ctx.strokeStyle = '#926342';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, -4);
    ctx.lineTo(22, pose === 'jump' ? -72 : -58);
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(22, pose === 'jump' ? -76 : -62, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  return { canvas, width, height, anchorX: width / 2, anchorY: height - 4 };
}

export function createFallbackSprites(): LumiSprites {
  return {
    idle: buildFallbackFrame('idle'),
    walk: buildFallbackFrame('walk'),
    jump: buildFallbackFrame('jump'),
    collect: buildFallbackFrame('collect'),
  };
}

export async function loadLumiSprites(targetHeight = 92): Promise<LumiSprites> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load Lumi sprite sheet'));
      el.src = LUMI_SPRITE_URL;
    });

    const sheet = document.createElement('canvas');
    sheet.width = img.naturalWidth || img.width;
    sheet.height = img.naturalHeight || img.height;
    const ctx = sheet.getContext('2d', { willReadFrequently: true });
    if (!ctx) return createFallbackSprites();

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, sheet.width, sheet.height);
    removeOuterWhiteBackground(imageData);
    ctx.putImageData(imageData, 0, 0);

    const spans = findFourCharacterSpans(imageData);

    return {
      idle: extractTightFrame(sheet, imageData, spans[0], targetHeight, false),
      walk: extractTightFrame(sheet, imageData, spans[1], targetHeight, false),
      jump: extractTightFrame(sheet, imageData, spans[2], targetHeight, true),
      collect: extractTightFrame(sheet, imageData, spans[3], targetHeight, false),
    };
  } catch {
    return createFallbackSprites();
  }
}
