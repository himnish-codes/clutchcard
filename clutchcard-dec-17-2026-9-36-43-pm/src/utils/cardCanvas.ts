import { CardAspect } from '../types';

export interface CardRenderData {
  tournamentName: string;
  game: string;
  roundLabel: string;
  matchCode: string;
  statLabel: string;
  teamA: string;
  teamB: string;
  scoreA: number;
  scoreB: number;
  winnerSide: 'A' | 'B';
  mvpName: string;
  mvpStatValue: string;
  mvpTeamName: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

export async function renderMatchCardBlob(
  data: CardRenderData,
  aspect: CardAspect
): Promise<Blob> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const width = 1080;
  const height = aspect === 'story' ? 1920 : 1350;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // 1. Deep charcoal/black canvas background
  ctx.fillStyle = '#07080B';
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle atmospheric cyan glow top-right & bottom-left
  const topGlow = ctx.createRadialGradient(width * 0.85, height * 0.14, 20, width * 0.85, height * 0.14, 640);
  topGlow.addColorStop(0, 'rgba(0, 229, 255, 0.22)');
  topGlow.addColorStop(0.5, 'rgba(0, 229, 255, 0.05)');
  topGlow.addColorStop(1, 'rgba(0, 229, 255, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, width, height);

  const botGlow = ctx.createRadialGradient(width * 0.18, height * 0.82, 20, width * 0.18, height * 0.82, 580);
  botGlow.addColorStop(0, 'rgba(0, 229, 255, 0.14)');
  botGlow.addColorStop(1, 'rgba(0, 229, 255, 0)');
  ctx.fillStyle = botGlow;
  ctx.fillRect(0, 0, width, height);

  // 3. Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  const gridStep = 72;
  for (let gx = 0; gx < width; gx += gridStep) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 0; gy < height; gy += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  // 4. Outer framing border + corner brackets
  const pad = 56;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 28);
  ctx.stroke();

  // Electric cyan corner ticks
  const tickLen = 36;
  ctx.strokeStyle = '#00E5FF';
  ctx.lineWidth = 4;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(pad, pad + tickLen);
  ctx.lineTo(pad, pad);
  ctx.lineTo(pad + tickLen, pad);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(width - pad - tickLen, height - pad);
  ctx.lineTo(width - pad, height - pad);
  ctx.lineTo(width - pad, height - pad - tickLen);
  ctx.stroke();

  const innerX = pad + 56;
  const innerW = width - innerX * 2;
  const isStory = aspect === 'story';

  // 5. Header Section: Game · Round · Match Code + Tournament Title
  let cursorY = isStory ? 180 : 146;

  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillStyle = '#00E5FF';
  ctx.textBaseline = 'top';
  const metaLine = `${data.game.toUpperCase()}  ·  ${data.roundLabel.toUpperCase()}  ·  ${data.matchCode}`;
  ctx.fillText(fitText(ctx, metaLine, innerW), innerX, cursorY);

  cursorY += 48;
  ctx.font = '800 72px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(fitText(ctx, data.tournamentName, innerW), innerX, cursorY);

  cursorY += 96;
  // Thin cyan divider bar
  ctx.fillStyle = '#00E5FF';
  ctx.fillRect(innerX, cursorY, 96, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(innerX + 108, cursorY + 2, innerW - 108, 1);

  // 6. Match Result Scoreboard Panel
  cursorY += isStory ? 96 : 56;
  const scoreBoxH = isStory ? 460 : 370;

  ctx.fillStyle = '#10141D';
  drawRoundedRect(ctx, innerX, cursorY, innerW, scoreBoxH, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Scoreboard Top Label
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('FINAL SCORE', innerX + 40, cursorY + 34);

  const winnerName = data.winnerSide === 'A' ? data.teamA : data.teamB;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#00E5FF';
  const winTag = `WINNER: ${winnerName.toUpperCase()}`;
  const winTagFitted = fitText(ctx, winTag, innerW - 280);
  const winTagW = ctx.measureText(winTagFitted).width;
  ctx.fillText(winTagFitted, innerX + innerW - 40 - winTagW, cursorY + 34);

  // Two team rows inside scoreboard
  const rowStartY = cursorY + (isStory ? 115 : 95);
  const rowH = isStory ? 140 : 114;
  const rowGap = isStory ? 26 : 18;

  const teams = [
    { name: data.teamA, score: data.scoreA, isWin: data.winnerSide === 'A' },
    { name: data.teamB, score: data.scoreB, isWin: data.winnerSide === 'B' },
  ];

  teams.forEach((team, idx) => {
    const ry = rowStartY + idx * (rowH + rowGap);
    ctx.fillStyle = team.isWin ? 'rgba(0, 229, 255, 0.11)' : 'rgba(255, 255, 255, 0.03)';
    drawRoundedRect(ctx, innerX + 32, ry, innerW - 64, rowH, 16);
    ctx.fill();

    if (team.isWin) {
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Team Name
    ctx.font = `${team.isWin ? '800' : '600'} ${isStory ? 54 : 46}px "Barlow Condensed", sans-serif`;
    ctx.fillStyle = team.isWin ? '#FFFFFF' : '#94A3B8';
    ctx.textBaseline = 'middle';
    const textMidY = ry + rowH / 2 + 2;
    ctx.fillText(fitText(ctx, team.name, innerW - 260), innerX + 64, textMidY);

    // Score Value
    ctx.font = `800 ${isStory ? 76 : 64}px "Barlow Condensed", sans-serif`;
    ctx.fillStyle = team.isWin ? '#00E5FF' : '#64748B';
    const scoreStr = String(team.score);
    const scoreW = ctx.measureText(scoreStr).width;
    ctx.fillText(scoreStr, innerX + innerW - 68 - scoreW, textMidY);
  });

  // 7. MVP Spotlight Panel
  cursorY += scoreBoxH + (isStory ? 64 : 44);
  const mvpBoxH = isStory ? 540 : 410;

  const mvpGrad = ctx.createLinearGradient(innerX, cursorY, innerX + innerW, cursorY + mvpBoxH);
  mvpGrad.addColorStop(0, '#0D1C24');
  mvpGrad.addColorStop(1, '#10141D');
  ctx.fillStyle = mvpGrad;
  drawRoundedRect(ctx, innerX, cursorY, innerW, mvpBoxH, 24);
  ctx.fill();

  ctx.strokeStyle = 'rgba(0, 229, 255, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // MVP Tag pill-free clean header
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#00E5FF';
  ctx.fillRect(innerX + 40, cursorY + 44, 16, 16);

  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillStyle = '#00E5FF';
  ctx.fillText('MATCH MVP', innerX + 72, cursorY + 38);

  if (data.mvpTeamName) {
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#94A3B8';
    const teamLabel = fitText(ctx, data.mvpTeamName, 360);
    const tw = ctx.measureText(teamLabel).width;
    ctx.fillText(teamLabel, innerX + innerW - 40 - tw, cursorY + 39);
  }

  // MVP Name
  const mvpDisplay = data.mvpName.trim() || winnerName;
  ctx.font = `800 ${isStory ? 116 : 94}px "Barlow Condensed", sans-serif`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(fitText(ctx, mvpDisplay.toUpperCase(), innerW - 80), innerX + 40, cursorY + (isStory ? 128 : 102));

  // Key Stat Callout Bar at bottom of MVP Box
  const statBarY = cursorY + mvpBoxH - (isStory ? 175 : 136);
  const statBarH = isStory ? 132 : 100;
  ctx.fillStyle = 'rgba(8, 9, 12, 0.72)';
  drawRoundedRect(ctx, innerX + 36, statBarY, innerW - 72, statBarH, 16);
  ctx.fill();

  const statVal = data.mvpStatValue.trim() || 'MVP';
  ctx.font = `800 ${isStory ? 84 : 66}px "Barlow Condensed", sans-serif`;
  ctx.fillStyle = '#00E5FF';
  ctx.textBaseline = 'middle';
  const statValFitted = fitText(ctx, statVal, (innerW - 140) * 0.5);
  ctx.fillText(statValFitted, innerX + 68, statBarY + statBarH / 2 + 2);

  const statValW = ctx.measureText(statValFitted).width;
  ctx.font = `700 ${isStory ? 34 : 28}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    fitText(ctx, data.statLabel.toUpperCase(), innerW - 160 - statValW),
    innerX + 96 + statValW,
    statBarY + statBarH / 2 + 2
  );

  // 8. Card Footer Branding
  ctx.textBaseline = 'bottom';
  const footerY = height - pad - 36;
  ctx.font = '800 32px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('CLUTCHCARD', innerX, footerY);

  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#64748B';
  const tagText = 'TOURNAMENT BRACKET & MVP';
  const tagTextW = ctx.measureText(tagText).width;
  ctx.fillText(tagText, innerX + innerW - tagTextW, footerY - 3);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG'));
    }, 'image/png');
  });
}
