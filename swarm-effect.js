/**
 * Swarm Rebuild - Version autonome intégrable par CDN
 * Reproduit l'effet de reconstruction par nuée de curseurs + synthèse Web Audio API
 */
(function () {
  if (window.__SWARM_REBUILD_LOADED__) return;
  window.__SWARM_REBUILD_LOADED__ = true;

  // --- CONFIGURATION ---
  const CONFIG = {
    cursorCount: 6,
    speed: 1,
    autoStart: false, // Mettre à true pour lancer au chargement de la page
    colors: ['#FF3B30', '#007AFF', '#34C759', '#FF9500', '#AF52DE', '#5856D6'],
    names: ['Agent-01', 'UI-Bot', 'Layout', 'Typo', 'Assets', 'Grid']
  };

  // --- MOTEUR AUDIO (Web Audio API - Pentatonique Mi Majeur) ---
  class SwarmAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      // Gamme pentatonique de Mi majeur (E major pentatonic) sur plusieurs octaves
      this.notes = [
        164.81, 185.00, 207.65, 246.94, 277.18, // E3 - C#4
        329.63, 369.99, 415.30, 493.88, 554.37, // E4 - C#5
        659.25, 739.99, 830.61, 987.77, 1108.73 // E5 - C#6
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
      if (now - this.lastNoteTime < 0.09) return; // Grille rythmique
      this.lastNoteTime = now;

      // Plus l'élément est grand, plus la note est grave ; plus il est à droite, plus elle monte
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

  // --- MOTEUR PRINCIPAL SWARM REBUILD ---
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
      btn.innerHTML = '✦ Swarm Rebuild';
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

    // 1. SNAPSHOT : Analyse du DOM vivant et création du plan (Blueprint)
    takeSnapshot() {
      const tasks = [];
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      const elements = document.body.querySelectorAll('*');

      elements.forEach((el) => {
        if (el.id === 'swarm-trigger-btn' || el.closest('#swarm-rebuild-host')) return;
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return;

        const rect = el.getBoundingClientRect();
        if (rect.width < 4 || rect.height < 4) return;
        // Limiter aux éléments visibles ou proches du viewport pour la fluidité
        if (rect.top > window.innerHeight * 1.5 || rect.bottom < -200) return;

        const absRect = {
          x: rect.left,
          y: rect.top,
          w: rect.width,
          h: rect.height
        };

        // Détection des boîtes (fonds, bordures, ombres)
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

        // Détection des médias (img, svg, video, canvas)
        if (['IMG', 'SVG', 'VIDEO', 'CANVAS'].includes(el.tagName)) {
          tasks.push({
            type: 'media',
            rect: absRect,
            clone: el.cloneNode(true),
            borderRadius: style.borderRadius
          });
        }

        // Détection des blocs de texte directs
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

      // Tri de haut en bas, puis de gauche à droite
      tasks.sort((a, b) => (Math.abs(a.rect.y - b.rect.y) < 15 ? a.rect.x - b.rect.x : a.rect.y - b.rect.y));
      return tasks;
    }

    // 2. BLANK : Création de la couche isolée en Shadow DOM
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

      this.shadow.innerHTML = `
        <style>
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
