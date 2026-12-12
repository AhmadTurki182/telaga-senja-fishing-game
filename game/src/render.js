// Telaga Senja: every pixel on the canvas. Sky, dusk light, lake, dock, angler,
// rod and line, the fish below the surface, and the HUD: clock, coins, catch
// count, tension meter, catch log, shop and the day's summary.
import { FIELD, WATER_TOP, DOCK_X, DOCK_Y, SPOTS, SHOP, DAY_LENGTH_SECONDS, DAY_TARGET_CATCHES, DAY_TARGET_COINS } from './config.js';
import { SCREEN_TITLE, SCREEN_OVER } from './world.js';

const HUD = { pad: 14 };

function skyColors(light) {
  if (light === 'night') return { top: '#0d1b33', mid: '#1d3355', low: '#3c4a6b', sun: '#e8e4d2', sunY: 120 };
  if (light === 'dusk') return { top: '#2c3a6e', mid: '#c96f4a', low: '#f2a65e', sun: '#ffcf7d', sunY: 210 };
  return { top: '#7ec3ee', mid: '#bfe3f5', low: '#ffe9b0', sun: '#fff3b0', sunY: 130 };
}

export function drawSky(ctx, world, time) {
  const sky = skyColors(world.light);
  const gradient = ctx.createLinearGradient(0, 0, 0, WATER_TOP);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(0.6, sky.mid);
  gradient.addColorStop(1, sky.low);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, WATER_TOP);
  // Low sun / moon.
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(1050, sky.sunY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(1050, sky.sunY, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 430 + time * 6) % (FIELD.width + 260)) - 130;
    const cy = 56 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 52, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far hills.
  ctx.fillStyle = world.light === 'day' ? '#5d7f5a' : '#2e3d4e';
  ctx.beginPath();
  ctx.moveTo(0, WATER_TOP);
  ctx.quadraticCurveTo(320, 190, 640, WATER_TOP);
  ctx.quadraticCurveTo(980, 220, FIELD.width, WATER_TOP);
  ctx.lineTo(FIELD.width, WATER_TOP);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, world, time) {
  const deep = world.light === 'night' ? '#0e2a44' : world.light === 'dusk' ? '#274b63' : '#2f6f8f';
  const shallow = world.light === 'night' ? '#1d4a68' : world.light === 'dusk' ? '#e08a4e' : '#7fc4d8';
  const gradient = ctx.createLinearGradient(0, WATER_TOP, 0, FIELD.height);
  gradient.addColorStop(0, shallow);
  gradient.addColorStop(0.25, deep);
  gradient.addColorStop(1, '#0a2036');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, WATER_TOP, FIELD.width, FIELD.height - WATER_TOP);
  // Sun glitter on the water.
  ctx.fillStyle = 'rgba(255,220,140,0.35)';
  for (let i = 0; i < 12; i += 1) {
    const y = WATER_TOP + 14 + i * 30;
    const w = 60 + Math.sin(time * 1.4 + i) * 22;
    ctx.fillRect(1020 - w / 2, y, w, 3);
  }
  // Wave lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row += 1) {
    const y = WATER_TOP + 26 + row * 52;
    ctx.beginPath();
    for (let x = 0; x <= FIELD.width; x += 32) {
      const yy = y + Math.sin(x * 0.02 + time * 1.2 + row * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Lily pads at the teratai spot.
  ctx.fillStyle = '#3f7a44';
  for (const [lx, ly, lr] of [[1080, 380, 26], [1150, 470, 20], [1010, 540, 22], [1210, 400, 18]]) {
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0.12, Math.PI * 2 - 0.12);
    ctx.lineTo(lx, ly);
    ctx.fill();
  }
}

function drawFishShape(ctx, fish, time) {
  const len = fish.length;
  const h = len * 0.34;
  ctx.save();
  ctx.translate(fish.x, fish.y + Math.sin(fish.wiggle) * 2);
  ctx.scale(fish.direction, 1);
  ctx.globalAlpha = 0.92;
  // Tail.
  ctx.fillStyle = fish.species.color;
  ctx.beginPath();
  ctx.moveTo(-len / 2, 0);
  ctx.lineTo(-len / 2 - 12, -h * 0.7);
  ctx.lineTo(-len / 2 - 12, h * 0.7);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, h, 0, 0, Math.PI * 2);
  ctx.fill();
  // Belly.
  ctx.fillStyle = fish.species.belly;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(2, h * 0.32, len * 0.36, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.92;
  // Eye.
  ctx.fillStyle = '#101418';
  ctx.beginPath();
  ctx.arc(len * 0.3, -h * 0.18, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Whiskers for the catfish.
  if (fish.species.id === 'lele') {
    ctx.strokeStyle = fish.species.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(len * 0.48, 2);
    ctx.quadraticCurveTo(len * 0.62, 8, len * 0.66, 14);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDockAndAngler(ctx, world, time) {
  // Wooden dock.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(30, DOCK_Y, 170, 14);
  ctx.fillStyle = '#8d6138';
  ctx.fillRect(30, DOCK_Y, 170, 5);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(52, DOCK_Y + 14, 10, 60);
  ctx.fillRect(168, DOCK_Y + 14, 10, 60);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let x = 50; x < 200; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, DOCK_Y);
    ctx.lineTo(x, DOCK_Y + 14);
    ctx.stroke();
  }
  // Angler: hat, shirt, trousers, arms to the rod.
  const ax = DOCK_X;
  const ay = DOCK_Y;
  const bob = Math.sin(time * 2) * 1.5;
  ctx.fillStyle = '#3d2b1f';
  ctx.fillRect(ax - 14, ay - 78 + bob, 28, 10); // hat brim
  ctx.fillRect(ax - 9, ay - 90 + bob, 18, 13); // hat top
  ctx.fillStyle = '#c94f4f';
  ctx.fillRect(ax - 13, ay - 68 + bob, 26, 34); // shirt
  ctx.fillStyle = '#2e4053';
  ctx.fillRect(ax - 12, ay - 34, 10, 34); // left leg
  ctx.fillRect(ax + 2, ay - 34, 10, 34); // right leg
  // Arm + rod.
  const fighting = world.phase === 'fight';
  const rodAngle = fighting ? -0.5 + Math.sin(time * 6) * 0.06 : -0.42;
  const handX = ax + 16;
  const handY = ay - 52 + bob;
  const rodLen = 96;
  const tipX = handX + Math.cos(rodAngle) * rodLen;
  const tipY = handY + Math.sin(rodAngle) * rodLen;
  ctx.strokeStyle = '#5a3d24';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#e8c88a';
  ctx.beginPath();
  ctx.arc(handX, handY, 5, 0, Math.PI * 2);
  ctx.fill();
  return { tipX, tipY };
}

export function drawLineAndBobber(ctx, world, rodTip) {
  const line = world.linePoints();
  if (world.phase === 'casting') {
    // Line follows the flying bobber.
    ctx.strokeStyle = 'rgba(240,240,220,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rodTip.tipX, rodTip.tipY);
    ctx.lineTo(world.bobber.x, world.bobber.y);
    ctx.stroke();
  } else if (line) {
    const midX = (line.tipX + line.endX) / 2;
    const midY = Math.max(line.tipY, line.endY) + line.sag;
    const taut = world.phase === 'fight';
    ctx.strokeStyle = taut ? '#fff8d0' : 'rgba(240,240,220,0.85)';
    ctx.lineWidth = taut ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(line.tipX, line.tipY);
    ctx.quadraticCurveTo(midX, midY, line.endX, line.endY);
    ctx.stroke();
  }
  if (!world.bobber.visible) return;
  const b = world.bobber;
  // Ripples around the bobber.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  for (const ripple of world.ripples) {
    ctx.globalAlpha = Math.max(0, 0.6 - ripple.age * 0.28);
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 8 + ripple.age * 26, 4 + ripple.age * 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Bobber: red top, white bottom.
  ctx.fillStyle = '#e23b3b';
  ctx.beginPath();
  ctx.arc(b.x, b.y - 3, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f5f5f0';
  ctx.beginPath();
  ctx.arc(b.x, b.y - 3, 7, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.fillRect(b.x - 1, b.y - 14, 2, 8);
  if (world.phase === 'bite') {
    // The bite reads in the frame: bobber dips and a big "!".
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', b.x, b.y - 34);
    ctx.fillStyle = '#e23b3b';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText('!', b.x + 2, b.y - 32);
  }
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(10,24,38,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawHud(ctx, world) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Top bar.
  panel(ctx, HUD.pad, HUD.pad, 560, 54);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`🕓 ${world.clock}`, HUD.pad + 14, HUD.pad + 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`🪙 ${world.coins} koin`, HUD.pad + 150, HUD.pad + 30);
  ctx.fillText(`🎣 ${world.catches} ikan`, HUD.pad + 300, HUD.pad + 30);
  const dayFrac = 1 - world.dayLeft / DAY_LENGTH_SECONDS;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(HUD.pad + 430, HUD.pad + 18, 110, 10);
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(HUD.pad + 430, HUD.pad + 18, 110 * dayFrac, 10);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('hari', HUD.pad + 432, HUD.pad + 46);
  // Spot tabs.
  SPOTS.forEach((spot, i) => {
    const x = HUD.pad + i * 132;
    const y = 80;
    const active = world.spot.id === spot.id;
    ctx.fillStyle = active ? '#ffb347' : 'rgba(10,24,38,0.8)';
    ctx.beginPath();
    ctx.roundRect(x, y, 122, 30, 8);
    ctx.fill();
    ctx.fillStyle = active ? '#1c2733' : '#eaf4ff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(spot.label, x + 61, y + 20);
    ctx.textAlign = 'left';
  });
  // Shop button.
  ctx.fillStyle = '#2e7d4f';
  ctx.beginPath();
  ctx.roundRect(FIELD.width - 150, HUD.pad, 136, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🛒 Toko [B]', FIELD.width - 82, HUD.pad + 26);
  ctx.textAlign = 'left';
  // Catch log: what the day was worth, on the right.
  const logX = FIELD.width - 300;
  const logY = 128;
  panel(ctx, logX, logY, 286, 218);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('📋 Buku Harian', logX + 14, logY + 26);
  ctx.fillStyle = '#dcefff';
  ctx.font = '14px system-ui, sans-serif';
  const entries = world.log.slice(-7);
  entries.forEach((line, i) => {
    ctx.fillText(line.length > 38 ? line.slice(0, 38) + '…' : line, logX + 14, logY + 52 + i * 22);
  });
  if (entries.length === 0) {
    ctx.fillStyle = '#9fb8cc';
    ctx.fillText('Belum ada tangkapan.', logX + 14, logY + 52);
    ctx.fillText('Lempar kail dan tunggu gigitannya.', logX + 14, logY + 74);
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`Total hari ini: ${world.coins} koin`, logX + 14, logY + 200);
  // Toast.
  if (world.toastTime > 0 && world.toast) {
    ctx.font = '17px system-ui, sans-serif';
    const w = ctx.measureText(world.toast).width + 28;
    panel(ctx, (FIELD.width - w) / 2, FIELD.height - 52, w, 36, 0.85);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(world.toast, FIELD.width / 2, FIELD.height - 28);
    ctx.textAlign = 'left';
  }
}

export function drawFightMeter(ctx, world) {
  if (world.phase !== 'fight' || !world.hooked) return;
  const fish = world.hooked;
  const x = FIELD.width / 2 - 220;
  const y = 96;
  panel(ctx, x, y, 440, 96);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🎣 ${fish.species.name} ${fish.kg.toFixed(1)} kg — TAHAN!`, FIELD.width / 2, y + 26);
  // Tension bar with the green safe zone.
  const barX = x + 20;
  const barY = y + 42;
  const barW = 400;
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(barX, barY, barW, 16);
  ctx.fillStyle = '#37b24d';
  ctx.fillRect(barX + (barW * 10) / 100, barY, (barW * 60) / 100, 16);
  ctx.fillStyle = world.tension > world.snapAt - 15 ? '#e03131' : '#ffd43b';
  ctx.fillRect(barX, barY, (barW * Math.min(world.tension, 130)) / 130, 16);
  ctx.fillStyle = '#fff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Tegangan senar — hijau aman, merah putus', barX, barY + 34);
  ctx.textAlign = 'right';
  ctx.fillText(`Jarak ikan: ${Math.round(world.distance)} m`, barX + barW, barY + 34);
  ctx.textAlign = 'left';
  // Hooked fish drawn on the line, struggling near the surface.
  const line = world.linePoints();
  if (line) drawFishShape(ctx, { ...fish, x: line.endX, y: line.endY, direction: -1, wiggle: fish.wiggle, length: fish.length }, 0);
}

export function drawCatchCard(ctx, world) {
  if (world.phase !== 'caught' || !world.lastCatch) return;
  const fish = world.lastCatch;
  const x = FIELD.width / 2 - 210;
  const y = FIELD.height / 2 - 110;
  panel(ctx, x, y, 420, 150, 0.92);
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🎣 Dapat!', FIELD.width / 2, y + 40);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`${fish.species.name} — ${fish.kg.toFixed(1)} kg`, FIELD.width / 2, y + 76);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`+${fish.value} koin  •  Total ${world.catches} ikan, ${world.coins} koin`, FIELD.width / 2, y + 108);
  ctx.textAlign = 'left';
}

export function drawShop(ctx, world) {
  if (!world.shopOpen) return;
  ctx.fillStyle = 'rgba(4,12,20,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = FIELD.width / 2 - 300;
  const y = 120;
  panel(ctx, x, y, 600, 380, 0.96);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🛒 Toko Pancing — Danau Senja', FIELD.width / 2, y + 44);
  ctx.fillStyle = '#fff';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Koinmu: ${world.coins}`, FIELD.width / 2, y + 74);
  SHOP.forEach((item, i) => {
    const iy = y + 100 + i * 62;
    const owned = world.upgrades[item.apply];
    const afford = world.coins >= item.price;
    ctx.fillStyle = owned ? 'rgba(55,178,77,0.35)' : afford ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.roundRect(x + 24, iy, 552, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${item.name}`, x + 40, iy + 22);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText(item.desc, x + 40, iy + 42);
    ctx.textAlign = 'right';
    ctx.fillStyle = owned ? '#8ce99a' : afford ? '#ffd43b' : '#8a9aa8';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(owned ? 'DIBELI ✓' : `${item.price} koin`, x + 560, iy + 30);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#9fb8cc';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tekan 1–4 untuk membeli, B atau Esc untuk menutup.', FIELD.width / 2, y + 362);
  ctx.textAlign = 'left';
}

export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6,16,28,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('🎣 Telaga Senja', FIELD.width / 2, 220);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('Memancing di danau saat senja — satu hari, satu joran,', FIELD.width / 2, 268);
  ctx.fillText('dan ikan-ikan yang hanya keluar saat langit memerah.', FIELD.width / 2, 300);
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Klik air untuk melempar • Klik lagi saat "!" untuk mengait • Tahan untuk menggulung', FIELD.width / 2, 360);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('1/2/3 ganti tempat • B buka toko • Target hari: 8 ikan atau 150 koin', FIELD.width / 2, 396);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('▶  KLIK UNTUK MULAI MEMANCING', FIELD.width / 2, 470);
  ctx.textAlign = 'left';
}

export function drawDayOver(ctx, world) {
  ctx.fillStyle = 'rgba(6,16,28,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const x = FIELD.width / 2 - 330;
  const y = 90;
  panel(ctx, x, y, 660, 520, 0.96);
  ctx.textAlign = 'center';
  ctx.fillStyle = world.daySuccess ? '#8ce99a' : '#ffe9a8';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(world.daySuccess ? '🌅 Hari yang Sukses!' : '🌙 Hari Selesai', FIELD.width / 2, y + 52);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`Kamu menangkap ${world.catches} ikan senilai ${world.coins} koin.`, FIELD.width / 2, y + 92);
  ctx.fillText(
    world.daySuccess ? `Target tercapai: ${DAY_TARGET_CATCHES} ikan atau ${DAY_TARGET_COINS} koin. Hebat!` : `Target hari: ${DAY_TARGET_CATCHES} ikan atau ${DAY_TARGET_COINS} koin — coba lagi besok.`,
    FIELD.width / 2, y + 122,
  );
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('📋 Buku Harian — apa yang hari ini layak:', FIELD.width / 2, y + 168);
  ctx.fillStyle = '#dcefff';
  ctx.font = '17px system-ui, sans-serif';
  const entries = world.log.slice(-9);
  entries.forEach((line, i) => {
    ctx.fillText(line, FIELD.width / 2, y + 198 + i * 26);
  });
  ctx.fillStyle = '#9fb8cc';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Tekan R untuk memancing sehari lagi.', FIELD.width / 2, y + 478);
  ctx.textAlign = 'left';
}

/** Draw one whole frame. */
export function render(ctx, world, time) {
  drawSky(ctx, world, time);
  drawWater(ctx, world, time);
  for (const fish of world.fish) drawFishShape(ctx, fish, time);
  const rodTip = drawDockAndAngler(ctx, world, time);
  drawLineAndBobber(ctx, world, rodTip);
  if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
    return;
  }
  drawHud(ctx, world);
  drawFightMeter(ctx, world);
  drawCatchCard(ctx, world);
  drawShop(ctx, world);
  if (world.screen === SCREEN_OVER) drawDayOver(ctx, world);
}
