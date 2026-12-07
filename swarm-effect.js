/**
 * Swarm Rebuild v3 - Version Haute Fidélité
 * - Vitesse calibrée (progression naturelle ~6-10s selon la complexité de la page)
 * - Physique finale : anneau orbital autour de la souris + répulsion élastique à l'approche du curseur
 * - Reconstruction pixel-perfect (formulaires, dégradés, textes, lignes, médias) + Web Audio API
 */
(function () {
  if (window.__SWARM_REBUILD_LOADED__) return;
  window.__SWARM_REBUILD_LOADED__ = true;

  const CONFIG = {
    agentCount: 28,
    baseSpeed: 0.55, // Vitesse naturelle plus posée et réaliste
    autoStart: false,
    orbitRadius: 95,
    repelRadius: 75,
    repelStrength: 65,
    colors: [
      '#FF3B30', '#007AFF', '#34C759', '#FF9500', '#AF52DE',
      '#5856D6', '#FF2D55', '#00C7BE', '#32ADE6', '#FFCC00'
    ]
  };

  class SwarmAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.notes = [
        164.81, 185.00, 207.65, 246.94, 277.18,
        329.63, 369.99, 415.30, 493.88, 554.37,
        659.25, 739.99, 830.61, 987.77, 1108.73
      ];
      this.lastNoteTime = 0;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    getPan(x) {
      return Math.max(-1, Math.min(1, (x / window.innerWidth) * 2 - 1));
    }

    playClick(x, isSpace = false) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const panner = this.ctx.createStereoPanner();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isSpace ? 115 : 300 + Math.random() * 100, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.032);

      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

      panner.pan.value = this.getPan(x);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.038);
    }

    playPianoNote(x, area) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastNoteTime < 0.085) return;
      this.lastNoteTime = now;

      const sizeRatio = Math.max(0, Math.min(1, 1 - area / 350000));
      const xRatio = Math.max(0, Math.min(1, x / window.innerWidth));
      const index = Math.floor((sizeRatio * 0.65 + xRatio * 0.35) * (this.notes.length - 1));
      const freq = this.notes[index];

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const panner = this.ctx.createStereoPanner();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

      panner.pan.value = this.getPan(x);
      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.7);
    }

    playChord() {
      if (this.muted || !this.ctx) return;
      [329.63, 415.30, 493.88, 659.25].forEach((freq, i) => {
        setTimeout(() => {
          if (!this.ctx) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.05, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 1.35);
        }, i * 75);
      });
    }
  }

  class SwarmRebuild {
    constructor() {
      this.audio = new SwarmAudio();
      this.isRunning = false;
      this.isOrbitingFinale = false;
      this.speed = CONFIG.baseSpeed;
      this.tasks = [];
      this.totalTasks = 0;
      this.completedTasks = 0;
      this.cursors = [];
      this.host = null;
      this.shadow = null;
      this.startTime = 0;
      this.timerRaf = null;
      this.finaleRaf = null;
      this.mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

      this.createFloatingTrigger();
    }

    createFloatingTrigger() {
      if (document.getElementById('swarm-trigger-btn')) return;
      const btn = document.createElement('button');
      btn.id = 'swarm-trigger-btn';
      btn.textContent = '✦ Swarm Rebuild';
      Object.assign(btn.style, {
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: '2147483646',
        padding: '10px 16px',
        borderRadius: '999px',
        border: '1px solid rgba(255,255,255,0.2)',
        background: '#111827',
        color: '#fff',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '13px',
        fontWeight: '600',
        cursor: 'pointer',
        boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
        transition: 'transform 0.2s'
      });
      btn.onmouseenter = () => (btn.style.transform = 'scale(1.05)');
      btn.onmouseleave = () => (btn.style.transform = 'scale(1)');
      btn.onclick = () => this.start();
      document.body.appendChild(btn);
    }

    copyComputedStyles(source, target) {
      const computed = window.getComputedStyle(source);
      const props = [
        'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight',
        'letterSpacing', 'textAlign', 'textTransform', 'color',
        'backgroundColor', 'backgroundImage', 'backgroundSize', 'backgroundPosition',
        'borderTop', 'borderRight', 'borderBottom', 'borderLeft', 'borderRadius',
        'boxShadow', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
        'display', 'alignItems', 'justifyContent', 'boxSizing', 'appearance',
        'webkitAppearance', 'opacity'
      ];
      props.forEach((p) => {
        try { target.style[p] = computed[p]; } catch (e) {}
      });
    }

    takeSnapshot() {
      const tasks = [];
      const formControls = new Set(['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON']);
      const mediaTags = new Set(['IMG', 'SVG', 'VIDEO', 'CANVAS']);
      const elements = document.body.querySelectorAll('*');

      elements.forEach((el) => {
        if (el.id === 'swarm-trigger-btn' || el.closest('#swarm-rebuild-host')) return;
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return;

        const rect = el.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) return;
        if (rect.top > window.innerHeight * 1.4 || rect.bottom < -150) return;

        const absRect = { x: rect.left, y: rect.top, w: rect.width, h: rect.height };
        const tag = el.tagName;

        // 1. Lignes horizontales (<hr>)
        if (tag === 'HR') {
          tasks.push({ type: 'line', rect: absRect, el });
          return;
        }

        // 2. Champs de formulaire natifs (<input>, <select>, <textarea>, <button>)
        if (formControls.has(tag)) {
          const clone = el.cloneNode(true);
          this.copyComputedStyles(el, clone);
          tasks.push({ type: 'control', rect: absRect, clone, el });
          return;
        }

        // 3. Médias
        if (mediaTags.has(tag)) {
          const clone = el.cloneNode(true);
          this.copyComputedStyles(el, clone);
          tasks.push({ type: 'media', rect: absRect, clone, el });
          return;
        }

        // 4. Conteneurs avec fond, bordure ou ombre
        const hasBg = style.backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent';
        const hasBgImg = style.backgroundImage && style.backgroundImage !== 'none';
        const hasBorder = parseFloat(style.borderTopWidth) > 0 || parseFloat(style.borderBottomWidth) > 0 || parseFloat(style.borderLeftWidth) > 0 || parseFloat(style.borderRightWidth) > 0;
        const hasShadow = style.boxShadow && style.boxShadow !== 'none';

        if (hasBg || hasBgImg || hasBorder || hasShadow) {
          const boxClone = document.createElement('div');
          this.copyComputedStyles(el, boxClone);
          tasks.push({ type: 'rect', rect: absRect, clone: boxClone, el });
        }

        // 5. Textes directs
        const directText = Array.from(el.childNodes)
          .filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0)
          .map((n) => n.textContent.trim())
          .join(' ');

        if (directText) {
          tasks.push({
            type: 'text',
            rect: absRect,
            text: directText,
            el
          });
        }
      });

      // Tri du haut vers le bas (les grands conteneurs passent avant leurs enfants)
      tasks.sort((a, b) => {
        if (Math.abs(a.rect.y - b.rect.y) < 12) return a.rect.x - b.rect.x;
        return a.rect.y - b.rect.y;
      });

      return tasks;
    }

    createCanvasLayer() {
      if (this.host) this.host.remove();
      this.host = document.createElement('div');
      this.host.id = 'swarm-rebuild-host';
      Object.assign(this.host.style, {
        position: 'fixed',
        inset: '0',
        zIndex: '2147483647',
        pointerEvents: 'auto'
      });

      this.shadow = this.host.attachShadow({ mode: 'open' });
      const bodyStyle = window.getComputedStyle(document.body);
      const htmlStyle = window.getComputedStyle(document.documentElement);
      const bg = bodyStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' ? bodyStyle.backgroundColor :
                 (htmlStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' ? htmlStyle.backgroundColor : '#ffffff');

      const styleEl = document.createElement('style');
      styleEl.textContent = `
        * { box-sizing: border-box; }
        .stage {
          position: fixed; inset: 0;
          background: ${bg};
          background-image: ${bodyStyle.backgroundImage !== 'none' ? bodyStyle.backgroundImage : 'none'};
          overflow: hidden;
          font-family: system-ui, -apple-system, sans-serif;
        }
        .hud {
          position: fixed; bottom: 18px; left: 50%; transform: translateX(-50%);
          display: flex; gap: 10px; align-items: center;
          background: rgba(18, 18, 22, 0.92); color: #f3f4f6;
          padding: 7px 14px; border-radius: 999px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.4);
          z-index: 999999; backdrop-filter: blur(10px);
          font-size: 12px; white-space: nowrap;
        }
        .hud-status { color: #d1d5db; font-variant-numeric: tabular-nums; padding: 0 4px; }
        .hud-progress {
          width: 90px; height: 4px; background: rgba(255,255,255,0.15);
          border-radius: 999px; overflow: hidden;
        }
        .hud-progress-bar {
          width: 0%; height: 100%; background: #3B82F6;
          transition: width 0.12s ease-out;
        }
        .hud button {
          background: rgba(255,255,255,0.1); border: none; color: #fff;
          padding: 4px 10px; border-radius: 999px; cursor: pointer;
          font-size: 11px; font-weight: 600; transition: background 0.15s;
        }
        .hud button:hover { background: rgba(255,255,255,0.22); }
        .hud button.golive { background: #10B981; color: #fff; }
        .hud button.golive:hover { background: #059669; }
        .cursor {
          position: fixed; top: 0; left: 0; pointer-events: none;
          z-index: 999998; will-change: transform;
        }
        .dim-badge {
          position: fixed; background: #007AFF; color: #fff;
          font-size: 10px; font-family: ui-monospace, monospace; padding: 1px 5px;
          border-radius: 3px; pointer-events: none; z-index: 999997;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }
        .guide-v {
          position: fixed; background: rgba(255, 59, 48, 0.45);
          pointer-events: none; z-index: 999990;
          width: 1px; top: 0; bottom: 0;
        }
        .caret {
          display: inline-block; width: 1.5px; height: 1em;
          background: #007AFF; vertical-align: middle; margin-left: 1px;
        }
      `;

      this.stage = document.createElement('div');
      this.stage.className = 'stage';

      // Suivi permanent de la souris de l'utilisateur
      this.stage.addEventListener('mousemove', (e) => {
        this.mouse.x = e.clientX;
        this.mouse.y = e.clientY;
      });

      const hud = document.createElement('div');
      hud.className = 'hud';

      this.statusEl = document.createElement('span');
      this.statusEl.className = 'hud-status';
      this.statusEl.textContent = `Rebuilding with ${CONFIG.agentCount} agents...`;

      const progWrap = document.createElement('div');
      progWrap.className = 'hud-progress';
      this.progBar = document.createElement('div');
      this.progBar.className = 'hud-progress-bar';
      progWrap.appendChild(this.progBar);

      const speedBtn = document.createElement('button');
      speedBtn.textContent = '1×';
      speedBtn.title = 'Changer la vitesse';
      let speedMode = 1;
      speedBtn.onclick = () => {
        speedMode = speedMode === 1 ? 2 : (speedMode === 2 ? 0.5 : 1);
        this.speed = CONFIG.baseSpeed * speedMode;
        speedBtn.textContent = speedMode + '×';
      };

      const muteBtn = document.createElement('button');
      muteBtn.textContent = this.audio.muted ? '🔇' : '🔊';
      muteBtn.onclick = () => {
        this.audio.muted = !this.audio.muted;
        muteBtn.textContent = this.audio.muted ? '🔇' : '🔊';
      };

      const replayBtn = document.createElement('button');
      replayBtn.textContent = '↻ Replay';
      replayBtn.onclick = () => this.start();

      const liveBtn = document.createElement('button');
      liveBtn.className = 'golive';
      liveBtn.textContent = 'Go live';
      liveBtn.onclick = () => this.stop();

      hud.append(this.statusEl, progWrap, speedBtn, muteBtn, replayBtn, liveBtn);
      this.shadow.append(styleEl, this.stage, hud);
      document.body.appendChild(this.host);
    }

    spawnCursors() {
      this.cursors = [];
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;

      for (let i = 0; i < CONFIG.agentCount; i++) {
        const color = CONFIG.colors[i % CONFIG.colors.length];
        const el = document.createElement('div');
        el.className = 'cursor';

        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('width', '16');
        svg.setAttribute('height', '16');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', color);
        svg.setAttribute('stroke', '#ffffff');
        svg.setAttribute('stroke-width', '1.8');

        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', 'M4 2L20 10L12 13L9 21L4 2Z');
        svg.appendChild(path);
        el.appendChild(svg);

        const angle = (i / CONFIG.agentCount) * Math.PI * 2;
        const startX = cx + Math.cos(angle) * 90;
        const startY = cy + Math.sin(angle) * 90;
        el.style.transform = `translate(${startX}px, ${startY}px)`;
        this.stage.appendChild(el);

        this.cursors.push({
          el,
          color,
          x: startX,
          y: startY,
          vx: 0,
          vy: 0,
          angleOffset: angle,
          radialOffset: 0
        });
      }
    }

    sleep(ms) {
      return new Promise((r) => setTimeout(r, ms / this.speed));
    }

    async moveCursor(cursor, targetX, targetY, duration = 260) {
      const steps = Math.max(6, Math.floor(duration / 16));
      const startX = cursor.x;
      const startY = cursor.y;
      for (let i = 1; i <= steps; i++) {
        if (!this.isRunning) return;
        const t = i / steps;
        const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        cursor.x = startX + (targetX - startX) * ease;
        cursor.y = startY + (targetY - startY) * ease;
        cursor.el.style.transform = `translate(${cursor.x}px, ${cursor.y}px)`;
        await this.sleep(16);
      }
    }

    updateProgress() {
      this.completedTasks++;
      const pct = Math.min(100, Math.round((this.completedTasks / Math.max(1, this.totalTasks)) * 100));
      if (this.progBar) this.progBar.style.width = `${pct}%`;
    }

    async executeTask(cursor, task) {
      if (!this.isRunning) return;
      const { x, y, w, h } = task.rect;

      const guideV = document.createElement('div');
      guideV.className = 'guide-v';
      guideV.style.left = `${x}px`;
      this.stage.appendChild(guideV);

      await this.moveCursor(cursor, x, y, 240);
      this.audio.playClick(x);

      if (task.type === 'line') {
        const line = document.createElement('div');
        Object.assign(line.style, {
          position: 'fixed',
          left: `${x}px`,
          top: `${y}px`,
          width: '0px',
          height: '1px',
          backgroundColor: '#9ca3af'
        });
        this.stage.appendChild(line);

        const steps = 10;
        for (let i = 1; i <= steps; i++) {
          if (!this.isRunning) break;
          const curW = Math.round((w * i) / steps);
          line.style.width = `${curW}px`;
          cursor.x = x + curW;
          cursor.y = y;
          cursor.el.style.transform = `translate(${cursor.x}px, ${cursor.y}px)`;
          await this.sleep(18);
        }
        this.audio.playClick(x + w);
      } else if (task.type === 'rect' || task.type === 'control' || task.type === 'media') {
        const wireframe = document.createElement('div');
        Object.assign(wireframe.style, {
          position: 'fixed',
          left: `${x}px`,
          top: `${y}px`,
          width: '0px',
          height: '0px',
          backgroundColor: 'rgba(156, 163, 175, 0.2)',
          border: `1px dashed ${cursor.color}`,
          borderRadius: '3px',
          pointerEvents: 'none'
        });
        this.stage.appendChild(wireframe);

        const badge = document.createElement('div');
        badge.className = 'dim-badge';
        this.stage.appendChild(badge);

        const dragSteps = 12;
        for (let i = 1; i <= dragSteps; i++) {
          if (!this.isRunning) break;
          const curW = Math.round((w * i) / dragSteps);
          const curH = Math.round((h * i) / dragSteps);
          wireframe.style.width = `${curW}px`;
          wireframe.style.height = `${curH}px`;
          cursor.x = x + curW;
          cursor.y = y + curH;
          cursor.el.style.transform = `translate(${cursor.x}px, ${cursor.y}px)`;
          badge.style.left = `${cursor.x + 10}px`;
          badge.style.top = `${cursor.y + 10}px`;
          badge.textContent = `${curW} × ${curH}`;
          await this.sleep(18);
        }

        badge.remove();
        wireframe.remove();
        this.audio.playPianoNote(x, w * h);

        // Placement de l'élément exact cloné avec tous ses styles natifs
        const finalEl = task.clone;
        Object.assign(finalEl.style, {
          position: 'fixed',
          left: `${x}px`,
          top: `${y}px`,
          width: `${w}px`,
          height: `${h}px`,
          margin: '0',
          pointerEvents: 'none'
        });
        this.stage.appendChild(finalEl);
      } else if (task.type === 'text') {
        const textBox = document.createElement('div');
        this.copyComputedStyles(task.el, textBox);
        Object.assign(textBox.style, {
          position: 'fixed',
          left: `${x}px`,
          top: `${y}px`,
          width: `${w + 6}px`,
          minHeight: `${h}px`,
          margin: '0',
          backgroundColor: 'transparent',
          backgroundImage: 'none',
          border: 'none',
          boxShadow: 'none',
          pointerEvents: 'none'
        });

        const span = document.createElement('span');
        const caret = document.createElement('span');
        caret.className = 'caret';
        textBox.append(span, caret);
        this.stage.appendChild(textBox);

        const chars = task.text.split('');
        const stepSize = chars.length > 90 ? 2 : 1;
        for (let i = 0; i < chars.length; i += stepSize) {
          if (!this.isRunning) break;
          const chunk = chars.slice(i, i + stepSize).join('');
          span.textContent += chunk;
          if (i % 2 === 0) this.audio.playClick(x, chunk.includes(' '));
          await this.sleep(22);
        }
        caret.remove();
      }

      guideV.remove();
      this.updateProgress();
    }

    async runWorker(cursor, staggerDelay) {
      await this.sleep(staggerDelay);
      while (this.isRunning && this.tasks.length > 0) {
        const task = this.tasks.shift();
        if (task) await this.executeTask(cursor, task);
      }
    }

    // Animation finale : anneau orbital autour de la souris + répulsion élastique à l'approche du curseur
    startFinaleSwarm() {
      this.isOrbitingFinale = true;
      let baseRotation = 0;

      const tick = () => {
        if (!this.isRunning || !this.isOrbitingFinale) return;

        baseRotation += 0.018;
        const mx = this.mouse.x;
        const my = this.mouse.y;

        this.cursors.forEach((c, idx) => {
          const angle = baseRotation + (idx / this.cursors.length) * Math.PI * 2;
          // Position idéale sur le cercle autour de la souris
          const idealX = mx + Math.cos(angle) * (CONFIG.orbitRadius + c.radialOffset);
          const idealY = my + Math.sin(angle) * (CONFIG.orbitRadius + c.radialOffset);

          // Calcul de la distance entre la souris et ce curseur spécifique
          const dx = c.x - mx;
          const dy = c.y - my;
          const dist = Math.hypot(dx, dy) || 1;

          // Si la souris s'approche trop près d'un bord du cercle, répulsion vers l'extérieur
          if (dist < CONFIG.repelRadius) {
            const push = ((CONFIG.repelRadius - dist) / CONFIG.repelRadius) * CONFIG.repelStrength;
            c.radialOffset += (push - c.radialOffset) * 0.25;
          } else {
            // Retour élastique progressif vers l'anneau normal
            c.radialOffset *= 0.88;
          }

          // Mouvement fluide par ressort vers la position orbitale cible
          c.x += (idealX - c.x) * 0.14;
          c.y += (idealY - c.y) * 0.14;

          c.el.style.transform = `translate(${c.x}px, ${c.y}px)`;
        });

        this.finaleRaf = requestAnimationFrame(tick);
      };

      this.finaleRaf = requestAnimationFrame(tick);
    }

    async start() {
      this.stop();
      this.audio.init();
      this.tasks = this.takeSnapshot();
      this.totalTasks = this.tasks.length;
      this.completedTasks = 0;
      this.createCanvasLayer();
      this.spawnCursors();
      this.isRunning = true;
      this.startTime = performance.now();

      this.timerRaf = setInterval(() => {
        if (!this.isRunning) return;
        const elapsed = ((performance.now() - this.startTime) / 1000).toFixed(1);
        this.statusEl.textContent = `Rebuilding with ${CONFIG.agentCount} agents (${elapsed}s)`;
      }, 100);

      // Démarrage échelonné des 28 agents pour éviter qu'ils ne finissent tous en 0.5s
      await Promise.all(
        this.cursors.map((c, index) => this.runWorker(c, index * 45))
      );

      clearInterval(this.timerRaf);
      if (this.isRunning) {
        const finalSec = ((performance.now() - this.startTime) / 1000).toFixed(1);
        this.statusEl.textContent = `Rebuilt by ${CONFIG.agentCount} agents in ${finalSec}s`;
        this.progBar.style.width = '100%';
        this.audio.playChord();
        this.startFinaleSwarm();
      }
    }

    stop() {
      this.isRunning = false;
      this.isOrbitingFinale = false;
      clearInterval(this.timerRaf);
      cancelAnimationFrame(this.finaleRaf);
      if (this.host) {
        this.host.remove();
        this.host = null;
      }
    }
  }

  function initSwarm() {
    window.SwarmRebuildInstance = new SwarmRebuild();
    if (CONFIG.autoStart) window.SwarmRebuildInstance.start();
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initSwarm);
  } else {
    initSwarm();
  }

  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && e.code === 'KeyS') {
      window.SwarmRebuildInstance?.start();
    } else if (e.key === 'Escape') {
      window.SwarmRebuildInstance?.stop();
    }
  });
})();
