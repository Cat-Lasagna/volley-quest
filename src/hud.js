import * as THREE from 'three';

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

const FONT = '-apple-system, "SF Pro Display", "Helvetica Neue", Helvetica, Arial, sans-serif';

function canvasTex(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { c, ctx: c.getContext('2d'), tex };
}

function panelBg(ctx, w, h, r = 36) {
  rr(ctx, 0, 0, w, h, r);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(10, 20, 38, 0.95)');
  g.addColorStop(1, 'rgba(6, 12, 24, 0.95)');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(127, 220, 255, 0.55)';
  ctx.stroke();
}

export class Hud {
  constructor(scene) {
    this.scene = scene;
    this.stats = null;

    // ── scoreboard above the opponents' end ────────────────────────────────
    const sb = canvasTex(1024, 320);
    this.sb = sb;
    this.board = new THREE.Mesh(
      new THREE.PlaneGeometry(6.6, 2.0625),
      new THREE.MeshBasicMaterial({ map: sb.tex, transparent: true, toneMapped: false, depthWrite: false })
    );
    this.board.position.set(0, 3.78, -8.4);
    this.board.renderOrder = 8;
    scene.add(this.board);

    // ── floating result card ────────────────────────────────────────────────
    const rc = canvasTex(1024, 560);
    this.rc = rc;
    this.card = new THREE.Mesh(
      new THREE.PlaneGeometry(2.25, 1.23),
      new THREE.MeshBasicMaterial({ map: rc.tex, transparent: true, toneMapped: false, depthWrite: false, depthTest: false })
    );
    this.card.visible = false;
    this.card.renderOrder = 40;
    scene.add(this.card);
    this.cardTarget = new THREE.Vector3();
    this.cardYaw = 0;
    this.cardPop = 0;

    this.drawScoreboard();
  }

  setStats(s) {
    this.stats = s;
    this.drawScoreboard();
  }

  drawScoreboard() {
    const { ctx, c } = this.sb;
    const w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    panelBg(ctx, w, h, 34);
    const s = this.stats || {};

    // top strapline
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = `800 30px ${FONT}`;
    ctx.fillStyle = '#7fdcff';
    ctx.fillText('READ & REACT', 36, 42);
    ctx.font = `600 23px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('ANTICIPATION TRAINER', 274, 43);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(`${(s.levelLabel || 'CLUB').toUpperCase()}  ·  ${s.netLabel || "MEN'S NET 2.43 m"}`, w - 36, 43);

    // divider
    ctx.strokeStyle = 'rgba(127,220,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(36, 74); ctx.lineTo(w - 36, 74); ctx.stroke();

    // drill + rep
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText((s.drillLabel || 'SPIKE DEFENSE').toUpperCase(), 36, 124);
    ctx.font = `700 31px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText(`REP ${s.rep ?? 1}`, 38, 176);

    // score block
    ctx.textAlign = 'right';
    ctx.font = `800 84px ${FONT}`;
    ctx.fillStyle = '#ffd166';
    ctx.fillText(String(s.score ?? 0), w - 170, 128);
    ctx.font = `700 26px ${FONT}`;
    ctx.fillStyle = 'rgba(255,209,102,0.85)';
    ctx.fillText('SCORE', w - 36, 106);
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('STREAK', w - 36, 152);
    ctx.font = `800 48px ${FONT}`;
    ctx.fillStyle = s.streak > 0 ? '#6ee7a8' : 'rgba(255,255,255,0.3)';
    ctx.fillText(String(s.streak ?? 0), w - 36, 190);

    // status line
    rr(ctx, 32, 222, w - 64, 70, 18);
    ctx.fillStyle = 'rgba(127,220,255,0.10)';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.font = `700 36px ${FONT}`;
    ctx.fillStyle = s.statusColor || '#dff6ff';
    ctx.fillText(s.status || 'Get set…', 58, 259);

    this.sb.tex.needsUpdate = true;
  }

  /**
   * data: { title, color, sub, big, lines: [], meta: [], footer, footerColor }
   */
  showResult(d) {
    const { ctx, c } = this.rc;
    const w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    panelBg(ctx, w, h, 38);
    // accent bar
    rr(ctx, 0, 0, w, 14, 7);
    ctx.fillStyle = d.color;
    ctx.fill();
    ctx.textBaseline = 'middle';

    // big rating
    ctx.textAlign = 'left';
    ctx.font = `900 86px ${FONT}`;
    ctx.fillStyle = d.color;
    ctx.fillText(d.title, 46, 92);
    ctx.font = `600 27px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillText(d.sub, 48, 156);

    // right side: error / points
    ctx.textAlign = 'right';
    ctx.font = `800 64px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(d.big, w - 46, 92);
    ctx.font = `600 23px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText(d.bigLabel, w - 46, 142);

    // divider
    ctx.strokeStyle = 'rgba(127,220,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(46, 186); ctx.lineTo(w - 46, 186); ctx.stroke();

    // body lines
    ctx.textAlign = 'left';
    let y = 226;
    ctx.font = `600 29px ${FONT}`;
    for (const line of d.lines) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText(line, 48, y);
      y += 42;
    }
    // coaching line (wrapped, smaller, cyan)
    if (d.coach) {
      ctx.font = `italic 600 28px ${FONT}`;
      ctx.fillStyle = '#9fe8ff';
      const words = d.coach.split(' ');
      let line = '';
      const maxW = w - 96;
      let yy = 388;
      for (const word of words) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, 48, yy);
          yy += 36;
          line = word;
        } else line = test;
      }
      ctx.fillText(line, 48, yy);
    }

    // footer
    ctx.font = `700 25px ${FONT}`;
    ctx.fillStyle = d.footerColor || 'rgba(255,255,255,0.55)';
    ctx.fillText(d.footer || 'Trigger ▶ next rep', 48, h - 44);
    // tiny brand
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(127,220,255,0.5)';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText('READ & REACT', w - 48, h - 44);

    this.rc.tex.needsUpdate = true;
    this.card.visible = true;
    this.cardPop = 0;
  }

  hideResult() {
    this.card.visible = false;
  }

  /** Gently keep the card 2 m in front of the player's eyes. */
  update(dt, t, headPos, headYaw) {
    if (this.card.visible) {
      const fx = -Math.sin(headYaw), fz = -Math.cos(headYaw);
      this.cardTarget.set(headPos.x + fx * 2.05, Math.min(1.95, Math.max(1.15, headPos.y - 0.12)), headPos.z + fz * 2.05);
      if (this.cardPop === 0) this.card.position.copy(this.cardTarget);
      else this.card.position.lerp(this.cardTarget, 1 - Math.exp(-7 * dt));
      this.cardYaw = headYaw;
      this.cardPop = Math.min(1, this.cardPop + dt * 5);
      const sc = 0.9 + 0.1 * (1 - Math.pow(1 - this.cardPop, 3));
      this.card.scale.set(sc, sc, 1);
      this.card.rotation.set(0, this.cardYaw, 0);
    }
  }
}
