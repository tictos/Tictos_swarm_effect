/**
 * Swarm Rebuild V2 - Haute Fidélité (CDN Standalone)
 * Reproduit fidèlement l'essaim de 28+ curseurs, l'orbite d'intro,
 * le clonage visuel pixel-perfect (inputs, selects, textes, boîtes, gradients, hr),
 * la barre HUD officielle avec chronomètre et la synthèse sonore Web Audio API.
 */
(function () {
  if (window.__SWARM_REBUILD_V2__) return;
  window.__SWARM_REBUILD_V2__ = true;

  const CONFIG = {
    cursorCount: 28,
    speed: 1,
    autoStart: false,
    colors: [
      '#FF3B30', '#007AFF', '#34C759', '#FF9500', '#AF52DE',
      '#5856D6', '#FF2D55', '#5AC8FA', '#FFCC00', '#30B0C7',
      '#A2845E', '#32ADE6', '#BF5AF2', '#FF6482', '#64D2FF'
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
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    getPan(x) {
      return Math.max(-1, Math.min(1, (x / window.innerWidth) * 2 - 1));
    }

    playClick(x, isSpace = false) {
      if (this.muted || !this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const panner = this.ctx.createStereoPanner();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isSpace ? 105 : 290 + Math.random() * 110, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.03);

        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

        panner.pan.value = this.getPan(x);

        osc.connect(gain);
        gain.connect(panner);
        panner.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.035);
      } catch (e) {}
    }

    playPianoNote(x, area) {
      if (this.muted || !this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        if (now - this.lastNoteTime < 0.075) return;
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
        gain.gain.linearRampToValueAtTime(0.045, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

        panner.pan.value = this.getPan(x);

        osc.connect(gain);
        gain.connect(panner);
        panner.connect(this.ctx.destination);

        osc.start(now);
        osc.stop(now + 0.65);
      } catch (e) {}
    }

    playSwell() {
      if (this.muted || !this.ctx) return;
      try {
        [329.63, 415.30, 493.88, 659.25].forEach((freq, i) => {
          setTimeout(() => {
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.04, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 1.15);
          }, i * 55);
        });
      } catch (e) {}
    }
  }

  class SwarmRebuildV2 {
    constructor() {
      this.audio = new SwarmAudio();
      this.isRunning = false;
      this.speed = CONFIG.speed;
      this.tasks = [];
      this.totalTasks = 0;
      this.completedTasks = 0;
      this.cursors = [];
      this.host = null;
      this.shadow = null;
      this.startTime = 0;
      this.timerInterval = null;
      this.createFloatingTrigger();
    }

    createFloatingTrigger() {
      if (!document.body) return;
      if (document.getElementById('swarm-trigger-btn')) return;

      const btn = document.createElement('button');
      btn.id = 'swarm-trigger-btn';
      btn.textContent = '✦ Swarm Rebuild';
      Object.assign(btn.style, {
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        zIndex: '2147483646',
        padding: '10px 18px',
        borderRadius: '999px',
        border: '1px solid rgba(255,255,255,0.18)',
        background: '#111827',
        color: '#fff',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '13px',
        fontWeight: '600',
        cursor: 'pointer',
        boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
        transition: 'transform 0.2s ease'
      });
      btn.onmouseenter = () => (btn.style.transform = 'scale(1.05)');
      btn.onmouseleave = () => (btn.style.transform = 'scale(1)');
      btn.onclick = () => this.start();
      document.body.appendChild(btn);
    }

    cloneWithComputedStyles(sourceEl) {
      const clone = sourceEl.cloneNode(false);
      const computed = window.getComputedStyle(sourceEl);
      let cssText = '';
      for (let i = 0; i < computed.length; i++) {
        const prop = computed[i];
        cssText += `${prop}:${computed.getPropertyValue(prop)};`;
      }
      clone.style.cssText = cssText;
      clone.style.margin = '0';
      clone.style.position = 'static';
      clone.style.width = '100%';
      clone.style.height = '100%';
      clone.style.boxSizing = 'border-box';

      if (sourceEl.tagName === 'SELECT') {
        Array.from(sourceEl.options).forEach((opt) => {
          const optClone = opt.cloneNode(true);
          optClone.selected = opt.selected;
          clone.appendChild(optClone);
        });
      } else if (sourceEl.tagName === 'TEXTAREA') {
        clone.value = sourceEl.value;
        clone.textContent = sourceEl.value;
      } else if (sourceEl.tagName === 'INPUT') {
        clone.value = sourceEl.value;
        if (sourceEl.checked) clone.checked = true;
      }

      return clone;
    }

    takeSnapshot() {
      const tasks = [];
      const all = document.body.querySelectorAll('*');
      const formTags = ['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON'];
      const mediaTags = ['IMG', 'SVG', 'VIDEO', 'CANVAS', 'IFRAME'];

      all.forEach((el) => {
        if (el.id === 'swarm-trigger-btn' || el.closest('#swarm-rebuild-host')) return;
        const tag = el.tagName;
        if (['SCRIPT', 'STYLE', 'NOSCRIPT', 'BR', 'OPTION'].includes(tag)) return;

        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return;

        const rect = el.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 1) return;
        if (rect.top > window.innerHeight * 1.4 || rect.bottom < -150) return;

        const box = { x: rect.left, y: rect.top, w: rect.width, h: rect.height };

        // 1. Lignes <hr> ou bordures simples
        if (tag === 'HR') {
          tasks.push({
            type: 'line',
            rect: box,
            color: style.borderTopColor || '#9ca3af',
            depth: 1
          });
          return;
        }

        // 2. Contrôles de formulaire natifs (<input>, <select>, <textarea>, <button>)
        if (formTags.includes(tag)) {
          if (tag === 'INPUT' && el.type === 'hidden') return;
          tasks.push({
            type: 'control',
            rect: box,
            clone: this.cloneWithComputedStyles(el),
            borderRadius: style.borderRadius || '4px',
            depth: 3
          });
          return;
        }

        // 3. Médias
        if (mediaTags.includes(tag)) {
          tasks.push({
            type: 'media',
            rect: box,
            clone: el.cloneNode(true),
            borderRadius: style.borderRadius || '0px',
            depth: 3
          });
          return;
        }

        // 4. Conteneurs avec fond, dégradé, bordure ou ombre
        const hasBg = style.backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent';
        const hasGrad = style.backgroundImage && style.backgroundImage !== 'none';
        const hasBorder = parseFloat(style.borderTopWidth) > 0 || parseFloat(style.borderBottomWidth) > 0 ||
                          parseFloat(style.borderLeftWidth) > 0 || parseFloat(style.borderRightWidth) > 0;
        const hasShadow = style.boxShadow && style.boxShadow !== 'none';

        if (hasBg || hasGrad || hasBorder || hasShadow) {
          tasks.push({
            type: 'rect',
            rect: box,
            styles: {
              backgroundColor: style.backgroundColor,
              backgroundImage: style.backgroundImage,
              borderRadius: style.borderRadius,
              borderTop: style.borderTop,
              borderRight: style.borderRight,
              borderBottom: style.borderBottom,
              borderLeft: style.borderLeft,
              boxShadow: style.boxShadow,
              backdropFilter: style.backdropFilter
            },
            depth: 0
          });
        }

        // 5. Texte direct de l'élément
        const directText = Array.from(el.childNodes)
          .filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0)
          .map((n) => n.textContent.replace(/\s+/g, ' ').trim())
          .join(' ');

        if (directText) {
          // Mesurer la boîte englobante exacte des noeuds texte via Range
          const range = document.createRange();
          range.selectNodeContents(el);
          const textRect = range.getBoundingClientRect();
          const finalRect = (textRect.width > 1 && textRect.height > 1)
            ? { x: textRect.left, y: textRect.top, w: textRect.width + 4, h: textRect.height }
            : box;

          tasks.push({
            type: 'text',
            rect: finalRect,
            text: directText,
            styles: {
              color: style.color,
              fontFamily: style.fontFamily,
              fontSize: style.fontSize,
              fontWeight: style.fontWeight,
              fontStyle: style.fontStyle,
              lineHeight: style.lineHeight,
              letterSpacing: style.letterSpacing,
              textAlign: style.textAlign,
              textDecoration: style.textDecoration
            },
            depth: 2
          });
        }
      });

      // Trier d'abord par profondeur (fonds -> lignes -> textes -> contrôles), puis de haut en bas
      tasks.sort((a, b) => {
        if (a.depth !== b.depth) return a.depth - b.depth;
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
      let bg = bodyStyle.backgroundColor;
      if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') {
        bg = htmlStyle.backgroundColor;
      }
      if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') {
        bg = '#ffffff';
      }

      const styleEl = document.createElement('style');
      styleEl.textContent = `
        * { box-sizing: border-box; }
        .stage {
          position: fixed;
          inset: 0;
          background: ${bg};
          background-image: ${bodyStyle.backgroundImage !== 'none' ? bodyStyle.backgroundImage : 'none'};
          overflow: hidden;
          font-family: system-ui, -apple-system, sans-serif;
        }
        .hud {
          position: fixed;
          bottom: 18px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          gap: 10px;
          align-items: center;
          background: rgba(18, 20, 26, 0.92);
          color: #e5e7eb;
          padding: 7px 14px;
          border-radius: 10px;
          border: 1px solid rgba(255,255,255,0.1);
          box-shadow: 0 12px 32px rgba(0,0,0,0.4);
          z-index: 999999;
          backdrop-filter: blur(10px);
          font-size: 12px;
        }
        .hud-status {
          font-variant-numeric: tabular-nums;
          color: #d1d5db;
          white-space: nowrap;
        }
        .progress-track {
          width: 90px;
          height: 5px;
          background: rgba(255,255,255,0.15);
          border-radius: 999px;
          overflow: hidden;
        }
        .progress-fill {
          width: 0%;
          height: 100%;
          background: #3B82F6;
          transition: width 0.1s linear;
        }
        .hud button {
          background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.12);
          color: #f3f4f6;
          padding: 4px 10px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 12px;
          font-weight: 500;
          transition: background 0.15s;
        }
        .hud button:hover {
          background: rgba(255,255,255,0.18);
        }
        .hud button.golive {
          background: #2563EB;
          border-color: #3B82F6;
          color: #fff;
          font-weight: 600;
        }
        .hud button.golive:hover {
          background: #1D4ED8;
        }
        .cursor {
          position: fixed;
          top: 0;
          left: 0;
          pointer-events: none;
          z-index: 999998;
          will-change: transform;
        }
        .dim-badge {
          position: fixed;
          background: #007AFF;
          color: #fff;
          font-size: 10px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          padding: 1px 5px;
          border-radius: 3px;
          pointer-events: none;
          z-index: 999997;
          box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        }
        .guide-v {
          position: fixed;
          background: rgba(255, 59, 48, 0.45);
          pointer-events: none;
          z-index: 999990;
          width: 1px;
          top: 0;
          bottom: 0;
        }
        .caret {
          display: inline-block;
          width: 1.5px;
          height: 1em;
          background: #007AFF;
          vertical-align: text-bottom;
          margin-left: 1px;
        }
      `;

      this.stage = document.createElement('div');
      this.stage.className = 'stage';

      const hud = document.createElement('div');
      hud.className = 'hud';

      this.statusEl = document.createElement('span');
      this.statusEl.className = 'hud-status';
      this.statusEl.textContent = `Rebuilding with ${CONFIG.cursorCount} agents... 0.0s`;

      const track = document.createElement('div');
      track.className = 'progress-track';
      this.progressFill = document.createElement('div');
      this.progressFill.className = 'progress-fill';
      track.appendChild(this.progressFill);

      const muteBtn = document.createElement('button');
      muteBtn.textContent = this.audio.muted ? '🔇' : '🔊';
      muteBtn.title = 'Couper / Activer le son';
      muteBtn.onclick = () => {
        this.audio.muted = !this.audio.muted;
        muteBtn.textContent = this.audio.muted ? '🔇' : '🔊';
      };

      const liveBtn = document.createElement('button');
      liveBtn.className = 'golive';
      liveBtn.textContent = 'Go live';
      liveBtn.onclick = () => this.stop();

      const replayBtn = document.createElement('button');
      replayBtn.textContent = 'Replay';
      replayBtn.onclick = () => this.start();

      const closeBtn = document.createElement('button');
      closeBtn.textContent = '✕';
      closeBtn.onclick = () => this.stop();

      hud.append(this.statusEl, track, muteBtn, liveBtn, replayBtn, closeBtn);
      this.shadow.append(styleEl, this.stage, hud);
      document.body.appendChild(this.host);
    }

    spawnCursors() {
      this.cursors = [];
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;

      for (let i = 0; i < CONFIG.cursorCount; i++) {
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

        const angle = (i / CONFIG.cursorCount) * Math.PI * 2;
        const radius = 80 + (i % 4) * 35;
        const startX = cx + Math.cos(angle) * radius;
        const startY = cy + Math.sin(angle) * radius;

        el.style.transform = `translate3d(${startX}px, ${startY}px, 0)`;
        this.stage.appendChild(el);
        this.cursors.push({ el, color, x: startX, y: startY, angle, radius });
      }
    }

    sleep(ms) {
      return new Promise((r) => setTimeout(r, ms / this.speed));
    }

    async playIntroSwarm() {
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      const frames = 18;
      for (let f = 0; f < frames; f++) {
        if (!this.isRunning) return;
        this.cursors.forEach((c) => {
          c.angle += 0.16;
          c.radius += 6;
          c.x = cx + Math.cos(c.angle) * c.radius;
          c.y = cy + Math.sin(c.angle) * c.radius;
          c.el.style.transform = `translate3d(${c.x}px, ${c.y}px, 0)`;
        });
        await this.sleep(16);
      }
    }

    async moveCursor(cursor, targetX, targetY, duration = 110) {
      const steps = Math.max(3, Math.floor(duration / 16));
      const startX = cursor.x;
      const startY = cursor.y;
      for (let i = 1; i <= steps; i++) {
        if (!this.isRunning) return;
        const t = i / steps;
        const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        cursor.x = startX + (targetX - startX) * ease;
        cursor.y = startY + (targetY - startY) * ease;
        cursor.el.style.transform = `translate3d(${cursor.x}px, ${cursor.y}px, 0)`;
        await this.sleep(16);
      }
    }

    async executeTask(cursor, task) {
      if (!this.isRunning) return;
      const { x, y, w, h } = task.rect;

      const showGuide = Math.random() < 0.35;
      let guideV = null;
      if (showGuide) {
        guideV = document.createElement('div');
        guideV.className = 'guide-v';
        guideV.style.left = `${x}px`;
        this.stage.appendChild(guideV);
      }

      await this.moveCursor(cursor, x, y, 100);
      this.audio.playClick(x);

      if (task.type === 'line') {
        const line = document.createElement('div');
        Object.assign(line.style, {
          position: 'fixed',
          left: `${x}px`,
          top: `${y}px`,
          width: '0px',
          height: '1px',
          backgroundColor: task.color
        });
        this.stage.appendChild(line);

        const steps = 6;
        for (let i = 1; i <= steps; i++) {
          if (!this.isRunning) break;
          const curW = Math.round((w * i) / steps);
          line.style.width = `${curW}px`;
          cursor.x = x + curW;
          cursor.el.style.transform = `translate3d(${cursor.x}px, ${cursor.y}px, 0)`;
          await this.sleep(14);
        }
      } else if (task.type === 'rect' || task.type === 'control' || task.type === 'media') {
        const box = document.createElement('div');
        Object.assign(box.style, {
          position: 'fixed',
          left: `${x}px`,
          top: `${y}px`,
          width: '0px',
          height: '0px',
          backgroundColor: 'rgba(156, 163, 175, 0.2)',
          border: `1px dashed ${cursor.color}`,
          borderRadius: task.styles?.borderRadius || task.borderRadius || '0px',
          overflow: 'hidden'
        });
        this.stage.appendChild(box);

        const showBadge = w > 40 && h > 16;
        let badge = null;
        if (showBadge) {
          badge = document.createElement('div');
          badge.className = 'dim-badge';
          this.stage.appendChild(badge);
        }

        const dragSteps = 7;
        for (let i = 1; i <= dragSteps; i++) {
          if (!this.isRunning) break;
          const curW = Math.round((w * i) / dragSteps);
          const curH = Math.round((h * i) / dragSteps);
          box.style.width = `${curW}px`;
          box.style.height = `${curH}px`;
          cursor.x = x + curW;
          cursor.y = y + curH;
          cursor.el.style.transform = `translate3d(${cursor.x}px, ${cursor.y}px, 0)`;
          if (badge) {
            badge.style.left = `${cursor.x + 10}px`;
            badge.style.top = `${cursor.y + 10}px`;
            badge.textContent = `${curW} × ${curH}`;
          }
          await this.sleep(14);
        }

        if (badge) badge.remove();
        this.audio.playPianoNote(x, w * h);

        if (task.type === 'rect') {
          Object.assign(box.style, {
            border: 'none',
            borderTop: task.styles.borderTop,
            borderRight: task.styles.borderRight,
            borderBottom: task.styles.borderBottom,
            borderLeft: task.styles.borderLeft,
            backgroundColor: task.styles.backgroundColor,
            backgroundImage: task.styles.backgroundImage,
            boxShadow: task.styles.boxShadow,
            backdropFilter: task.styles.backdropFilter
          });
        } else if (task.type === 'control') {
          box.style.border = 'none';
          box.style.backgroundColor = 'transparent';
          box.appendChild(task.clone);
        } else if (task.type === 'media') {
          box.style.border = 'none';
          box.style.backgroundColor = 'transparent';
          task.clone.style.width = '100%';
          task.clone.style.height = '100%';
          task.clone.style.objectFit = 'cover';
          box.appendChild(task.clone);
        }
      } else if (task.type === 'text') {
        const textBox = document.createElement('div');
        Object.assign(textBox.style, {
          position: 'fixed',
          left: `${x}px`,
          top: `${y}px`,
          width: `${w}px`,
          minHeight: `${h}px`,
          color: task.styles.color,
          fontFamily: task.styles.fontFamily,
          fontSize: task.styles.fontSize,
          fontWeight: task.styles.fontWeight,
          fontStyle: task.styles.fontStyle,
          lineHeight: task.styles.lineHeight,
          letterSpacing: task.styles.letterSpacing,
          textAlign: task.styles.textAlign,
          textDecoration: task.styles.textDecoration,
          whiteSpace: 'normal',
          wordBreak: 'break-word'
        });

        const span = document.createElement('span');
        const caret = document.createElement('span');
        caret.className = 'caret';
        textBox.append(span, caret);
        this.stage.appendChild(textBox);

        const chars = task.text.split('');
        const stepSize = chars.length > 40 ? 3 : 1;
        for (let i = 0; i < chars.length; i += stepSize) {
          if (!this.isRunning) break;
          const chunk = chars.slice(i, i + stepSize).join('');
          span.textContent += chunk;
          if (i % 3 === 0) this.audio.playClick(x, chunk.includes(' '));
          await this.sleep(14);
        }
        caret.remove();
      }

      if (guideV) guideV.remove();

      this.completedTasks++;
      if (this.progressFill && this.totalTasks > 0) {
        const pct = Math.min(100, Math.round((this.completedTasks / this.totalTasks) * 100));
        this.progressFill.style.width = `${pct}%`;
      }
    }

    async runWorker(cursor) {
      while (this.isRunning && this.tasks.length > 0) {
        const task = this.tasks.shift();
        if (task) await this.executeTask(cursor, task);
      }
    }

    async parkCursorsAtBottom() {
      const targetY = window.innerHeight - 65;
      const centerX = window.innerWidth / 2;
      await Promise.all(
        this.cursors.map((c, idx) => {
          const offsetX = ((idx / (this.cursors.length - 1)) - 0.5) * 260;
          return this.moveCursor(c, centerX + offsetX, targetY, 220);
        })
      );
    }

    async start() {
      this.stop();
      this.audio.init();
      this.audio.playSwell();

      this.tasks = this.takeSnapshot();
      this.totalTasks = this.tasks.length;
      this.completedTasks = 0;

      this.createCanvasLayer();
      this.spawnCursors();
      this.isRunning = true;
      this.startTime = performance.now();

      this.timerInterval = setInterval(() => {
        if (!this.isRunning) return;
        const elapsed = ((performance.now() - this.startTime) / 1000).toFixed(1);
        this.statusEl.textContent = `Rebuilding with ${CONFIG.cursorCount} agents... ${elapsed}s`;
      }, 100);

      await this.playIntroSwarm();
      await Promise.all(this.cursors.map((c) => this.runWorker(c)));

      if (this.isRunning) {
        clearInterval(this.timerInterval);
        const totalSec = ((performance.now() - this.startTime) / 1000).toFixed(1);
        this.statusEl.textContent = `Rebuilt by ${CONFIG.cursorCount} agents in ${totalSec}s`;
        this.progressFill.style.width = '100%';
        this.audio.playSwell();
        await this.parkCursorsAtBottom();
      }
    }

    stop() {
      this.isRunning = false;
      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }
      if (this.host) {
        this.host.remove();
        this.host = null;
      }
    }
  }

  function bootstrap() {
    window.SwarmRebuildInstance = new SwarmRebuildV2();
    if (CONFIG.autoStart) {
      window.SwarmRebuildInstance.start();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }

  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && e.code === 'KeyS') {
      window.SwarmRebuildInstance?.start();
    } else if (e.key === 'Escape') {
      window.SwarmRebuildInstance?.stop();
    }
  });
})();
