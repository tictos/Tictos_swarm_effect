/**
 * Swarm Rebuild - Version autonome intégrable par CDN
 * Reproduit l'effet de reconstruction par nuée de curseurs + synthèse Web Audio API
 */
(function () {
  if (window.__SWARM_REBUILD_LOADED__) return;
  window.__SWARM_REBUILD_LOADED__ = true;

  const CONFIG = {
    cursorCount: 6,
    speed: 1,
    autoStart: false, // Mettre à true pour lancer automatiquement au chargement
    colors: ['#FF3B30', '#007AFF', '#34C759', '#FF9500', '#AF52DE', '#5856D6'],
    names: ['Agent-01', 'UI-Bot', 'Layout', 'Typo', 'Assets', 'Grid']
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
      osc.frequency.setValueAtTime(isSpace ? 110 : 280 + Math.random() * 90, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.035);

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      panner.pan.value = this.getPan(x);

      osc.connect(gain);
      gain.connect(panner);
      panner.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.04);
    }

    playPianoNote(x, area) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (now - this.lastNoteTime < 0.09) return;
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
      gain.gain.linearRampToValueAtTime(0.06, now + 0.015);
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
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          gain.gain.setValueAtTime(0.05, now);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 1.25);
        }, i * 70);
      });
    }
  }

  class SwarmRebuild {
    constructor() {
      this.audio = new SwarmAudio();
      this.isRunning = false;
      this.speed = CONFIG.speed;
      this.tasks = [];
      this.cursors = [];
      this.host = null;
      this.shadow = null;
      this.createFloatingTrigger();
    }

    createFloatingTrigger() {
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

    takeSnapshot() {
      const tasks = [];
      const elements = document.body.querySelectorAll('*');

      elements.forEach((el) => {
        if (el.id === 'swarm-trigger-btn' || el.closest('#swarm-rebuild-host')) return;
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return;

        const rect = el.getBoundingClientRect();
        if (rect.width < 4 || rect.height < 4) return;
        if (rect.top > window.innerHeight * 1.5 || rect.bottom < -200) return;

        const absRect = {
          x: rect.left,
          y: rect.top,
          w: rect.width,
          h: rect.height
        };

        const hasBg = style.backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent';
        const hasBorder = parseFloat(style.borderTopWidth) > 0 || parseFloat(style.borderBottomWidth) > 0 || parseFloat(style.borderLeftWidth) > 0;
        const hasShadow = style.boxShadow && style.boxShadow !== 'none';

        if (hasBg || hasBorder || hasShadow) {
          tasks.push({
            type: 'rect',
            rect: absRect,
            styles: {
              backgroundColor: style.backgroundColor,
              backgroundImage: style.backgroundImage,
              borderRadius: style.borderRadius,
              border: style.border,
              boxShadow: style.boxShadow
            }
          });
        }

        if (['IMG', 'SVG', 'VIDEO', 'CANVAS'].includes(el.tagName)) {
          tasks.push({
            type: 'media',
            rect: absRect,
            clone: el.cloneNode(true),
            borderRadius: style.borderRadius
          });
        }

        const directText = Array.from(el.childNodes)
          .filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0)
          .map((n) => n.textContent.trim())
          .join(' ');

        if (directText) {
          tasks.push({
            type: 'text',
            rect: absRect,
            text: directText,
            styles: {
              color: style.color,
              fontFamily: style.fontFamily,
              fontSize: style.fontSize,
              fontWeight: style.fontWeight,
              lineHeight: style.lineHeight,
              letterSpacing: style.letterSpacing,
              textAlign: style.textAlign,
              padding: style.padding
            }
          });
        }
      });

      tasks.sort((a, b) => (Math.abs(a.rect.y - b.rect.y) < 15 ? a.rect.x - b.rect.x : a.rect.y - b.rect.y));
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
      const bgColor = window.getComputedStyle(document.body).backgroundColor || '#ffffff';
      const safeBg = bgColor === 'rgba(0, 0, 0, 0)' ? '#ffffff' : bgColor;

      const styleEl = document.createElement('style');
      styleEl.textContent = `
        * { box-sizing: border-box; }
        .stage {
          position: fixed; inset: 0;
          background: ${safeBg};
          overflow: hidden;
          font-family: system-ui, -apple-system, sans-serif;
        }
        .hud {
          position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
          display: flex; gap: 8px; align-items: center;
          background: rgba(17, 24, 39, 0.92); color: #fff;
          padding: 8px 14px; border-radius: 999px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.35);
          z-index: 999999; backdrop-filter: blur(8px);
        }
        .hud button {
          background: rgba(255,255,255,0.12); border: none; color: #fff;
          padding: 5px 10px; border-radius: 999px; cursor: pointer;
          font-size: 12px; font-weight: 600;
        }
        .hud button:hover, .hud button.active { background: #3B82F6; }
        .hud button.golive { background: #10B981; }
        .cursor {
          position: fixed; top: 0; left: 0; pointer-events: none;
          z-index: 999998; transition: transform 0.08s linear;
        }
        .cursor-tag {
          position: absolute; top: 16px; left: 10px;
          padding: 2px 7px; border-radius: 4px; color: #fff;
          font-size: 10px; font-weight: 700; white-space: nowrap;
          box-shadow: 0 2px 6px rgba(0,0,0,0.2);
        }
        .dim-badge {
          position: fixed; background: #007AFF; color: #fff;
          font-size: 10px; font-family: monospace; padding: 2px 5px;
          border-radius: 3px; pointer-events: none; z-index: 999997;
        }
        .guide-v {
          position: fixed; background: rgba(255, 59, 48, 0.55);
          pointer-events: none; z-index: 999990;
          width: 1px; top: 0; bottom: 0;
        }
        .caret {
          display: inline-block; width: 2px; height: 1em;
          background: #007AFF; vertical-align: middle; margin-left: 1px;
        }
      `;

      this.stage = document.createElement('div');
      this.stage.className = 'stage';

      const hud = document.createElement('div');
      hud.className = 'hud';

      [1, 2, 3].forEach((spd) => {
        const b = document.createElement('button');
        b.textContent = spd + '×';
        if (spd === this.speed) b.classList.add('active');
        b.onclick = () => {
          hud.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          this.speed = spd;
        };
        hud.appendChild(b);
      });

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
      liveBtn.textContent = 'Go live ✕';
      liveBtn.onclick = () => this.stop();

      hud.append(muteBtn, replayBtn, liveBtn);
      this.shadow.append(styleEl, this.stage, hud);
      document.body.appendChild(this.host);
    }

    spawnCursors() {
      this.cursors = [];
      for (let i = 0; i < CONFIG.cursorCount; i++) {
        const color = CONFIG.colors[i % CONFIG.colors.length];
        const el = document.createElement('div');
        el.className = 'cursor';

        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('width', '18');
        svg.setAttribute('height', '18');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('fill', color);
        svg.setAttribute('stroke', '#fff');
        svg.setAttribute('stroke-width', '1.5');

        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', 'M4 2L20 10L12 13L9 21L4 2Z');
        svg.appendChild(path);

        const tag = document.createElement('div');
        tag.className = 'cursor-tag';
        tag.style.background = color;
        tag.textContent = CONFIG.names[i % CONFIG.names.length];

        el.append(svg, tag);

        const startX = window.innerWidth / 2 + (Math.random() - 0.5) * 300;
        const startY = window.innerHeight / 2 + (Math.random() - 0.5) * 300;
        el.style.transform = `translate(${startX}px, ${startY}px)`;
        this.stage.appendChild(el);
        this.cursors.push({ el, color, x: startX, y: startY });
      }
    }

    sleep(ms) {
      return new Promise((r) => setTimeout(r, ms / this.speed));
    }

    async moveCursor(cursor, targetX, targetY, duration = 180) {
      const steps = Math.max(4, Math.floor(duration / 16));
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

    async executeTask(cursor, task) {
      if (!this.isRunning) return;
      const { x, y, w, h } = task.rect;

      const guideV = document.createElement('div');
      guideV.className = 'guide-v';
      guideV.style.left = `${x}px`;
      this.stage.appendChild(guideV);

      await this.moveCursor(cursor, x, y, 160);
      this.audio.playClick(x);

      if (task.type === 'rect' || task.type === 'media') {
        const box = document.createElement('div');
        Object.assign(box.style, {
          position: 'fixed',
          left: `${x}px`,
          top: `${y}px`,
          width: '0px',
          height: '0px',
          backgroundColor: 'rgba(156, 163, 175, 0.25)',
          border: `1px dashed ${cursor.color}`,
          borderRadius: task.styles?.borderRadius || task.borderRadius || '0px',
          overflow: 'hidden'
        });
        this.stage.appendChild(box);

        const badge = document.createElement('div');
        badge.className = 'dim-badge';
        this.stage.appendChild(badge);

        const dragSteps = 10;
        for (let i = 1; i <= dragSteps; i++) {
          if (!this.isRunning) break;
          const curW = Math.round((w * i) / dragSteps);
          const curH = Math.round((h * i) / dragSteps);
          box.style.width = `${curW}px`;
          box.style.height = `${curH}px`;
          cursor.x = x + curW;
          cursor.y = y + curH;
          cursor.el.style.transform = `translate(${cursor.x}px, ${cursor.y}px)`;
          badge.style.left = `${cursor.x + 12}px`;
          badge.style.top = `${cursor.y + 12}px`;
          badge.textContent = `${curW} × ${curH}`;
          await this.sleep(18);
        }

        badge.remove();
        this.audio.playPianoNote(x, w * h);

        if (task.type === 'rect') {
          Object.assign(box.style, {
            border: task.styles.border || 'none',
            backgroundColor: task.styles.backgroundColor,
            backgroundImage: task.styles.backgroundImage,
            boxShadow: task.styles.boxShadow,
            transition: 'background-color 0.25s ease'
          });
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
          lineHeight: task.styles.lineHeight,
          letterSpacing: task.styles.letterSpacing,
          textAlign: task.styles.textAlign,
          padding: task.styles.padding,
          wordBreak: 'break-word'
        });

        const span = document.createElement('span');
        const caret = document.createElement('span');
        caret.className = 'caret';
        textBox.appendChild(span);
        textBox.appendChild(caret);
        this.stage.appendChild(textBox);

        const chars = task.text.split('');
        const stepSize = chars.length > 80 ? 3 : 1;
        for (let i = 0; i < chars.length; i += stepSize) {
          if (!this.isRunning) break;
          const chunk = chars.slice(i, i + stepSize).join('');
          span.textContent += chunk;
          if (i % 2 === 0) this.audio.playClick(x, chunk.includes(' '));
          await this.sleep(16);
        }
        caret.remove();
      }

      guideV.remove();
    }

    async runWorker(cursor) {
      while (this.isRunning && this.tasks.length > 0) {
        const task = this.tasks.shift();
        if (task) await this.executeTask(cursor, task);
      }
    }

    async start() {
      this.stop();
      this.audio.init();
      this.tasks = this.takeSnapshot();
      this.createCanvasLayer();
      this.spawnCursors();
      this.isRunning = true;

      await Promise.all(this.cursors.map((c) => this.runWorker(c)));

      if (this.isRunning) {
        this.audio.playChord();
      }
    }

    stop() {
      this.isRunning = false;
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
