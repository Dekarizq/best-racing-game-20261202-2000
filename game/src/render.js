// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. The road
// is a classic pseudo-3D projection: each slice of the circuit is projected from world space to
// the screen, drawn back to front, and clipped by the hills in front of it.
import { CAMERA_HEIGHT, DRAW_DISTANCE, FIELD, FONT, FOV, LANES, PALETTE, RACERS, ROAD_WIDTH, SEGMENT_LENGTH, TOTAL_LAPS } from './config.js';
import { SPRITE_GANTRY, SPRITE_GRANDSTAND, SPRITE_ROCK, SPRITE_SIGN, SPRITE_TREE } from './track.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const cameraDepth = 1 / Math.tan(((FOV / 2) * Math.PI) / 180);
const playerZ = CAMERA_HEIGHT * cameraDepth;

function formatTime(seconds) {
  if (!seconds || seconds <= 0) return '--:--.--';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest < 10 ? '0' : ''}${rest.toFixed(2)}`;
}

function ordinal(place) {
  if (place === 1) return '1st';
  if (place === 2) return '2nd';
  if (place === 3) return '3rd';
  return `${place}th`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.cameraX = p.worldX - cameraX;
  p.cameraY = p.worldY - cameraY;
  p.cameraZ = p.worldZ - cameraZ;
  p.scale = cameraDepth / p.cameraZ;
  p.screenX = Math.round(width / 2 + p.scale * p.cameraX * (width / 2));
  p.screenY = Math.round(height / 2 - p.scale * p.cameraY * (height / 2));
  p.screenW = Math.round(p.scale * ROAD_WIDTH * (width / 2));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const width = FIELD.width;
  const height = FIELD.height;
  let skyOffset = 0;

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawSky() {
    const gradient = ctx.createLinearGradient(0, 0, 0, height * 0.55);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height * 0.55);
    // Low sun, drifting slowly with the road's bends.
    const sunX = width * 0.68 + skyOffset * 40;
    const sunY = height * 0.34;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
    glow.addColorStop(0, PALETTE.sunGlow);
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
    ctx.fill();
    // Two mountain ridges, parallaxed against the sky.
    drawRidge(0.5, PALETTE.mountainFar, 0.42, 60);
    drawRidge(1, PALETTE.mountainNear, 0.47, 34);
  }

  function drawRidge(parallax, color, baseY, amplitude) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height);
    const offset = skyOffset * 120 * parallax;
    for (let x = -40; x <= width + 40; x += 40) {
      const peak = Math.sin((x + offset) * 0.008 + parallax * 7) * amplitude + Math.sin((x + offset) * 0.021) * amplitude * 0.45;
      ctx.lineTo(x, height * baseY - Math.abs(peak) - 10);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }

  function drawCar(x, y, w, color, opts) {
    // Rear view of a race car, drawn from flat shapes. `opts` adds the player's extra detail.
    const h = w * 0.52;
    const dark = opts && opts.dark ? opts.dark : '#22242c';
    ctx.save();
    ctx.translate(x, y);
    if (opts && opts.tilt) ctx.rotate(opts.tilt);
    if (opts && opts.bounce) ctx.translate(0, opts.bounce);
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, w * 0.52, h * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wheels.
    ctx.fillStyle = '#101014';
    ctx.fillRect(-w * 0.52, -h * 0.28, w * 0.1, h * 0.34);
    ctx.fillRect(w * 0.42, -h * 0.28, w * 0.1, h * 0.34);
    // Body.
    ctx.fillStyle = color;
    roundRect(ctx, -w * 0.5, -h * 0.62, w, h * 0.66, w * 0.07);
    ctx.fill();
    // Cabin + rear window.
    ctx.fillStyle = dark;
    roundRect(ctx, -w * 0.32, -h * 1.02, w * 0.64, h * 0.46, w * 0.05);
    ctx.fill();
    ctx.fillStyle = '#9fd8ff';
    roundRect(ctx, -w * 0.26, -h * 0.98, w * 0.52, h * 0.3, w * 0.04);
    ctx.fill();
    // Spoiler.
    ctx.fillStyle = dark;
    ctx.fillRect(-w * 0.54, -h * 0.98, w * 1.08, h * 0.09);
    ctx.fillRect(-w * 0.48, -h * 0.9, w * 0.05, h * 0.3);
    ctx.fillRect(w * 0.43, -h * 0.9, w * 0.05, h * 0.3);
    // Taillights.
    ctx.fillStyle = '#ff2e2e';
    ctx.fillRect(-w * 0.42, -h * 0.5, w * 0.2, h * 0.09);
    ctx.fillRect(w * 0.22, -h * 0.5, w * 0.2, h * 0.09);
    // Plate / exhaust.
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(-w * 0.08, -h * 0.32, w * 0.16, h * 0.1);
    if (opts && opts.nitro) {
      ctx.fillStyle = '#7ee7ff';
      ctx.beginPath();
      ctx.moveTo(-w * 0.14, -h * 0.05);
      ctx.lineTo(0, h * 0.34);
      ctx.lineTo(w * 0.14, -h * 0.05);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSprite(kind, x, y, scale, color) {
    // Roadside props, drawn from flat shapes at the projected scale.
    const s = scale;
    ctx.save();
    ctx.translate(x, y);
    if (kind === SPRITE_TREE) {
      ctx.fillStyle = '#4a2c14';
      ctx.fillRect(-3 * s, -34 * s, 6 * s, 34 * s);
      ctx.fillStyle = '#2e6b2e';
      ctx.beginPath();
      ctx.moveTo(0, -96 * s);
      ctx.lineTo(26 * s, -34 * s);
      ctx.lineTo(-26 * s, -34 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a7d33';
      ctx.beginPath();
      ctx.moveTo(0, -78 * s);
      ctx.lineTo(20 * s, -28 * s);
      ctx.lineTo(-20 * s, -28 * s);
      ctx.closePath();
      ctx.fill();
    } else if (kind === SPRITE_ROCK) {
      ctx.fillStyle = '#8a7f74';
      ctx.beginPath();
      ctx.moveTo(-22 * s, 0);
      ctx.lineTo(-12 * s, -20 * s);
      ctx.lineTo(8 * s, -24 * s);
      ctx.lineTo(22 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a89a8c';
      ctx.beginPath();
      ctx.moveTo(-12 * s, -20 * s);
      ctx.lineTo(8 * s, -24 * s);
      ctx.lineTo(2 * s, -8 * s);
      ctx.closePath();
      ctx.fill();
    } else if (kind === SPRITE_SIGN) {
      ctx.fillStyle = '#5a5f6a';
      ctx.fillRect(-2 * s, -52 * s, 4 * s, 52 * s);
      ctx.fillStyle = '#f4f4f4';
      roundRect(ctx, -34 * s, -92 * s, 68 * s, 42 * s, 5 * s);
      ctx.fill();
      ctx.fillStyle = '#c33b3b';
      ctx.font = `bold ${Math.max(10, 22 * s)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CURVE', 0, -71 * s);
    } else if (kind === SPRITE_GANTRY) {
      ctx.fillStyle = '#2c2f38';
      ctx.fillRect(-260 * s, -120 * s, 14 * s, 120 * s);
      ctx.fillRect(246 * s, -120 * s, 14 * s, 120 * s);
      ctx.fillStyle = '#22242c';
      ctx.fillRect(-260 * s, -132 * s, 520 * s, 18 * s);
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold ${Math.max(10, 16 * s)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SUNSET RIDGE GP', 0, -122 * s);
    } else if (kind === SPRITE_GRANDSTAND) {
      ctx.fillStyle = '#3d3a55';
      ctx.beginPath();
      ctx.moveTo(-70 * s, 0);
      ctx.lineTo(-70 * s, -70 * s);
      ctx.lineTo(70 * s, -70 * s);
      ctx.lineTo(70 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd76a';
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 8; col += 1) {
          ctx.fillRect((-60 + col * 16) * s, (-62 + row * 20) * s, 7 * s, 7 * s);
        }
      }
      ctx.fillStyle = '#ff7e5f';
      ctx.fillRect(-70 * s, -78 * s, 140 * s, 8 * s);
    }
    ctx.restore();
  }

  function drawRoadSegment(segment, x1, y1, w1, x2, y2, w2, fogAlpha, near) {
    // Far slices are a pixel tall: alternating grass there turns into moire, so only near slices
    // alternate and distant ones settle on the dark green.
    const grass = segment.index % 2 === 0 && near ? PALETTE.grassLight : PALETTE.grassDark;
    ctx.fillStyle = grass;
    ctx.fillRect(0, y2, width, y1 - y2);
    const rumbleW1 = (w1 / 5) * 1.18;
    const rumbleW2 = (w2 / 5) * 1.18;
    polygon(ctx, x1 - w1 - rumbleW1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - rumbleW2, y2, segment.index % 2 === 0 && near ? PALETTE.rumbleLight : PALETTE.rumbleDark);
    polygon(ctx, x1 + w1 + rumbleW1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + rumbleW2, y2, segment.index % 2 === 0 && near ? PALETTE.rumbleLight : PALETTE.rumbleDark);
    polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, segment.index % 2 === 0 && near ? PALETTE.roadLight : PALETTE.roadDark);
    // Finish line: checkers across the road on the start slice.
    if (segment.index === 0) {
      const checks = 10;
      for (let c = 0; c < checks; c += 1) {
        const t0 = c / checks;
        const t1 = (c + 1) / checks;
        const cx1 = x1 - w1 + (2 * w1) * t0;
        const cx2 = x1 - w1 + (2 * w1) * t1;
        const cy1 = x2 - w2 + (2 * w2) * t0;
        const cy2 = x2 - w2 + (2 * w2) * t1;
        polygon(ctx, cx1, y1, cx2, y1, cy2, y2, cy1, y2, c % 2 === 0 ? PALETTE.finishLight : PALETTE.finishDark);
      }
    }
    // Lane lines and nitro pads.
    if (near && segment.index % 2 === 0) {
      for (let lane = 1; lane < LANES; lane += 1) {
        const laneX1 = x1 - w1 + (2 * w1 * lane) / LANES;
        const laneX2 = x2 - w2 + (2 * w2 * lane) / LANES;
        const lw1 = Math.max(1, w1 * 0.01);
        const lw2 = Math.max(1, w2 * 0.01);
        polygon(ctx, laneX1 - lw1, y1, laneX1 + lw1, y1, laneX2 + lw2, y2, laneX2 - lw2, y2, PALETTE.lane);
      }
    }
    if (segment.nitro >= 0) {
      const padX1 = x1 + w1 * segment.nitro * 1.6;
      const padX2 = x2 + w2 * segment.nitro * 1.6;
      const pw1 = w1 * 0.22;
      const pw2 = w2 * 0.22;
      polygon(ctx, padX1 - pw1, y1, padX1 + pw1, y1, padX2 + pw2, y2, padX2 - pw2, y2, PALETTE.nitro);
    }
    if (fogAlpha > 0) {
      ctx.fillStyle = `rgba(232, 144, 122, ${fogAlpha})`;
      ctx.fillRect(0, y2, width, y1 - y2);
    }
  }

  function drawHud(state, best) {
    const player = state.player;
    const speedKmh = Math.round((player.speed / 12000) * 320);
    // Top-left: lap and times.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, 16, 14, 250, 96, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 30, 50);
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`TIME ${formatTime(state.raceTime)}`, 30, 78);
    ctx.fillText(`BEST ${formatTime(state.bestLap || best)}`, 30, 100);
    // Top-centre: position.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, width / 2 - 90, 14, 180, 64, 10);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(ordinal(state.position), width / 2, 50);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText(`of ${RACERS}`, width / 2, 70);
    // Top-right: speed.
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, width - 236, 14, 220, 112, 10);
    ctx.fill();
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 44px ${FONT}`;
    ctx.fillText(`${speedKmh}`, width - 76, 58);
    ctx.font = `18px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('km/h', width - 30, 58);
    const speedRatio = Math.min(1, player.speed / 12000);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, width - 222, 76, 192, 8, 4);
    ctx.fill();
    ctx.fillStyle = player.nitroTime > 0 ? PALETTE.nitro : PALETTE.accent;
    roundRect(ctx, width - 222, 76, 192 * speedRatio, 8, 4);
    ctx.fill();
    // Nitro meter.
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, width - 222, 92, 192, 8, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.nitro;
    roundRect(ctx, width - 222, 92, 192 * player.nitro, 8, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('NITRO — hold SHIFT', width - 30, 112);
    // Race progress strip with every car as a dot.
    const stripY = height - 26;
    ctx.fillStyle = 'rgba(16, 10, 32, 0.55)';
    roundRect(ctx, 16, stripY - 12, width - 32, 24, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, stripY);
    ctx.lineTo(width - 28, stripY);
    ctx.stroke();
    const dot = (progress, color, radius) => {
      const x = 28 + progress * (width - 56);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, stripY, radius, 0, Math.PI * 2);
      ctx.fill();
    };
    for (const car of state.opponents) {
      dot(((car.totalLaps - 1) * state.track.length + car.z) / (TOTAL_LAPS * state.track.length), car.color, 5);
    }
    dot(((player.lap - 1) * state.track.length + player.z) / (TOTAL_LAPS * state.track.length), PALETTE.playerCar, 7);
    // Transient message.
    if (state.messageTime > 0 && state.message) {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 30px ${FONT}`;
      ctx.fillText(state.message, width / 2, 150);
    }
  }

  function drawCountdown(state) {
    if (state.phase !== 1) return;
    const shown = Math.ceil(state.countdown);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 120px ${FONT}`;
    ctx.fillText(shown > 0 ? String(shown) : 'GO!', width / 2, height / 2 - 40);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillText('GET READY', width / 2, height / 2 + 10);
  }

  function panel(title, lines, footnote) {
    ctx.fillStyle = 'rgba(10, 6, 24, 0.55)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, width / 2 - 330, 120, 660, 420, 16);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillText(title, width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `24px ${FONT}`;
    let y = 240;
    for (const line of lines) {
      ctx.fillText(line, width / 2, y);
      y += 36;
    }
    if (footnote) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `20px ${FONT}`;
      ctx.fillText(footnote, width / 2, 500);
    }
  }

  function draw(state, screen, best) {
    const track = state.track;
    const player = state.player;
    const segments = track.segments;
    const count = segments.length;

    // The camera sits just behind and above the player's car.
    const baseSegment = segments[Math.floor(((player.z % track.length) + track.length) / SEGMENT_LENGTH) % count];
    const basePercent = (((player.z % SEGMENT_LENGTH) + SEGMENT_LENGTH) % SEGMENT_LENGTH) / SEGMENT_LENGTH;
    const playerSegment = segments[(baseSegment.index + 1) % count];
    const playerX = player.x * ROAD_WIDTH;
    const cameraY = playerSegment.y + CAMERA_HEIGHT;
    const cameraZ = player.z - playerZ;
    let x = 0;
    let dx = -(baseSegment.curve * basePercent);
    skyOffset += dx * 0.00002;
    skyOffset = Math.max(-2, Math.min(2, skyOffset));

    drawSky();

    // Project every visible slice, near to far: a slice is drawn only while its far edge still
    // peeks above everything already drawn, so hills hide the road behind them.
    const projected = [];
    let maxY = height;
    for (let n = 0; n < DRAW_DISTANCE; n += 1) {
      const segment = segments[(baseSegment.index + n) % count];
      const looped = segment.index < baseSegment.index;
      const z1 = segment.index * SEGMENT_LENGTH + (looped ? track.length : 0);
      const z2 = z1 + SEGMENT_LENGTH;
      // A slice runs from its own height to the next slice's height: using one height for both
      // ends turns every slope into steps with gaps between them.
      const nextY = segments[(baseSegment.index + n + 1) % count].y;
      const p1 = { worldX: segment.x, worldY: segment.y, worldZ: z1 };
      const p2 = { worldX: segment.x, worldY: nextY, worldZ: z2 };
      project(p1, playerX - x, cameraY, cameraZ, width, height);
      project(p2, playerX - x - dx, cameraY, cameraZ, width, height);
      x += dx;
      dx += segment.curve;
      if (p1.cameraZ <= cameraDepth || p2.screenY >= p1.screenY || p2.screenY >= maxY) {
        projected.push(null);
        continue;
      }
      maxY = p1.screenY;
      projected.push({ segment, p1, p2, fog: Math.pow(n / DRAW_DISTANCE, 2) * 0.55 });
    }

    // Cars grouped by the slice they sit on.
    const carsBySegment = new Map();
    for (const car of state.opponents) {
      if (car.finished) continue;
      const index = Math.floor((((car.z % track.length) + track.length) % track.length) / SEGMENT_LENGTH) % count;
      if (!carsBySegment.has(index)) carsBySegment.set(index, []);
      carsBySegment.get(index).push(car);
    }

    for (let n = DRAW_DISTANCE - 1; n >= 0; n -= 1) {
      const item = projected[n];
      if (!item) continue;
      const { segment, p1, p2 } = item;
      drawRoadSegment(segment, p1.screenX, p1.screenY, p1.screenW, p2.screenX, p2.screenY, p2.screenW, item.fog, n < 60);
      // Sprites on this slice, scaled by the near edge.
      const spriteScale = p1.scale * (width / 2) * 0.0016;
      for (const sprite of segment.sprites) {
        const spriteX = p1.screenX + p1.screenW * sprite.offset * 1.9;
        drawSprite(sprite.kind, spriteX, p1.screenY, Math.max(0.15, spriteScale * sprite.scale), sprite.kind);
      }
      // Rival cars on this slice.
      const cars = carsBySegment.get(segment.index);
      if (cars) {
        for (const car of cars) {
          const carX = p1.screenX + p1.screenW * car.x * 1.9;
          drawCar(carX, p1.screenY, Math.max(18, p1.screenW * 0.62), car.color, {});
        }
      }
    }

    // The player's own car, at the bottom of the screen.
    if (screen === SCREEN_PLAY || screen === SCREEN_OVER) {
      const bounce = player.speed > 0 ? Math.sin(state.elapsed * 30) * 1.5 * (player.speed / 12000) : 0;
      const shake = player.offRoad ? (Math.random() - 0.5) * 6 : 0;
      const tilt = Math.max(-0.06, Math.min(0.06, (player.x - 0) * 0.02));
      drawCar(width / 2 + shake, height - 92 + bounce, 300, PALETTE.playerCar, { dark: '#3a2c05', tilt, nitro: player.nitroTime > 0, bounce: 0 });
    }

    if (screen === SCREEN_PLAY) {
      drawHud(state, best);
      drawCountdown(state);
      if (state.phase === 0) {
        // Waiting on the grid: show the controls over the live circuit.
        ctx.fillStyle = 'rgba(10, 6, 24, 0.45)';
        ctx.fillRect(0, 0, width, height);
        ctx.textAlign = 'center';
        ctx.fillStyle = PALETTE.accent;
        ctx.font = `bold 64px ${FONT}`;
        ctx.fillText('SUNSET RIDGE GP', width / 2, 200);
        ctx.fillStyle = PALETTE.text;
        ctx.font = `26px ${FONT}`;
        ctx.fillText('3 laps around the ridge at sunset — beat 7 rivals to the line.', width / 2, 250);
        ctx.font = `22px ${FONT}`;
        ctx.fillStyle = PALETTE.muted;
        ctx.fillText('← → or A / D steer      ↑ or W accelerate      ↓ or S brake', width / 2, 320);
        ctx.fillText('SHIFT nitro      P pause      drive over the glowing pads to recharge nitro', width / 2, 352);
        ctx.fillStyle = PALETTE.accent;
        ctx.font = `bold 30px ${FONT}`;
        ctx.fillText('Press SPACE to race', width / 2, 430);
        if (best > 0) {
          ctx.fillStyle = PALETTE.muted;
          ctx.font = `20px ${FONT}`;
          ctx.fillText(`Best lap ${formatTime(best)}`, width / 2, 470);
        }
      }
    } else if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(10, 6, 24, 0.35)';
      ctx.fillRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 72px ${FONT}`;
      ctx.fillText('SUNSET RIDGE GP', width / 2, 210);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `28px ${FONT}`;
      ctx.fillText('A 3-lap sunset showdown against 7 rivals.', width / 2, 260);
      ctx.font = `22px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Steer with ← → or A / D, accelerate with ↑ or W, brake with ↓ or S.', width / 2, 330);
      ctx.fillText('Hold SHIFT for nitro. Glowing pads on the road recharge it.', width / 2, 362);
      ctx.fillStyle = PALETTE.accent;
      ctx.font = `bold 32px ${FONT}`;
      ctx.fillText('Press SPACE to race', width / 2, 440);
      if (best > 0) {
        ctx.fillStyle = PALETTE.muted;
        ctx.font = `20px ${FONT}`;
        ctx.fillText(`Best lap ${formatTime(best)}`, width / 2, 480);
      }
    } else if (screen === SCREEN_PAUSED) {
      panel('PAUSED', ['Take a breath. The ridge will wait.'], 'Press P or SPACE to keep racing');
    } else if (screen === SCREEN_OVER) {
      const lines = [
        `You finished ${ordinal(state.position)} of ${RACERS}`,
        `Total time ${formatTime(state.finishTime)}`,
        `Best lap ${formatTime(state.bestLap)}`,
        ...state.lapTimes.map((lap, index) => `Lap ${index + 1} — ${formatTime(lap)}`),
      ];
      panel(state.position === 1 ? 'YOU WIN!' : 'FINISH!', lines, 'Press SPACE to race again');
    }
  }

  return { draw, formatTime };
}
