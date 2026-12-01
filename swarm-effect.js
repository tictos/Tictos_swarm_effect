(function () {
  // === PERSONNALISATION FACILE ICI ===
  const BOTS = [
    { name: 'tictos', color: '#FF3B30', offsetX: 22, offsetY: 22, delay: 0.18 },
    { name: 'meliodas', color: '#007AFF', offsetX: -32, offsetY: 28, delay: 0.12 },
    { name: 'loki', color: '#34C759', offsetX: 28, offsetY: -28, delay: 0.08 },
    { name: 'garçon', color: '#AF52DE', offsetX: -28, offsetY: -22, delay: 0.05 }
  ];
  const ENABLE_ON_MOBILE = false; // Mettre true pour activer sur téléphone/tablette
  // ===================================

  let isRunning = false;
  const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

  function createCursorElement(bot, parent) {
    const el = document.createElement('div');
    Object.assign(el.style, {
      position: 'absolute',
      left: '0px',
      top: '0px',
      display: 'flex',
      alignItems: 'center',
      pointerEvents: 'none',
      willChange: 'transform'
    });
    el.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="${bot.color}" stroke="white" stroke-width="2">
        <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/>
      </svg>
      <span style="background:${bot.color};color:#fff;font-family:sans-serif;font-size:10px;font-weight:bold;padding:2px 6px;border-radius:10px;margin-left:3px;box-shadow:0 2px 4px rgba(0,0,0,0.2);white-space:nowrap;">
        ${bot.name}
      </span>`;
    parent.appendChild(el);
    return el;
  }

  // PARTIE 1 : Curseurs qui suivent la souris (désactivé sur mobile par défaut)
  function initMouseFollowers() {
    if (!ENABLE_ON_MOBILE && isTouchDevice) return;
    if (document.getElementById('swarm-mouse-layer')) return;

    const mouseLayer = document.createElement('div');
    mouseLayer.id = 'swarm-mouse-layer';
    Object.assign(mouseLayer.style, {
      position: 'fixed', top: '0', left: '0', width: '100vw', height: '100vh',
      pointerEvents: 'none', zIndex: '999997', overflow: 'hidden',
      opacity: '1', transition: 'opacity 0.3s ease'
    });
    document.body.appendChild(mouseLayer);

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let hideTimeout;

    const followers = BOTS.map(bot => ({
      bot,
      el: createCursorElement(bot, mouseLayer),
      x: mouseX,
      y: mouseY
    }));

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!isRunning) {
        mouseLayer.style.opacity = '1';
      }
      clearTimeout(hideTimeout);
      hideTimeout = setTimeout(() => {
        mouseLayer.style.opacity = '0';
      }, 4000);
    });

    function animateFollowers() {
      if (isRunning) {
        mouseLayer.style.opacity = '0';
      } else {
        followers.forEach(f => {
          const targetX = mouseX + f.bot.offsetX;
          const targetY = mouseY + f.bot.offsetY;
          f.x += (targetX - f.x) * f.bot.delay;
          f.y += (targetY - f.y) * f.bot.delay;
          f.el.style.transform = `translate3d(${f.x}px, ${f.y}px, 0)`;
        });
      }
      requestAnimationFrame(animateFollowers);
    }
    animateFollowers();
  }

  // PARTIE 2 : Reconstruction de la page
  function runSwarmEffect() {
    if (isRunning) return;
    isRunning = true;

    const allElements = Array.from(document.body.querySelectorAll('h1, h2, h3, h4, p, span, a, button, img, li, input, label, div, section'))
      .filter(el => {
        if (el.closest('#swarm-layer') || el.closest('#swarm-mouse-layer') || el.id === 'swarm-replay-btn') return false;
        const rect = el.getBoundingClientRect();
        const isVisible = rect.width > 5 && rect.height > 5 && getComputedStyle(el).visibility !== 'hidden';
        const isLeafText = el.children.length === 0 && el.textContent.trim().length > 0;
        const isMediaOrBox = el.tagName === 'IMG' || el.tagName === 'BUTTON' || el.tagName === 'INPUT';
        return isVisible && (isLeafText || isMediaOrBox);
      });

    if (allElements.length === 0) {
      isRunning = false;
      const ml = document.getElementById('swarm-mouse-layer');
      if (ml) ml.style.opacity = '1';
      return;
    }

    allElements.forEach(el => {
      el.dataset.origOpacity = el.style.opacity || '';
      el.dataset.origOutline = el.style.outline || '';
      if (el.children.length === 0 && el.textContent.trim().length > 0 && el.tagName !== 'INPUT') {
        el.dataset.origText = el.textContent;
        el.textContent = '';
      }
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s ease-out';
    });

    const layer = document.createElement('div');
    layer.id = 'swarm-layer';
    Object.assign(layer.style, {
      position: 'fixed', top: '0', left: '0', width: '100vw', height: '100vh',
      pointerEvents: 'none', zIndex: '999998', overflow: 'hidden'
    });
    document.body.appendChild(layer);

    const cursors = BOTS.map(bot => {
      const el = createCursorElement(bot, layer);
      el.style.transition = 'all 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.left = (window.innerWidth / 2) + 'px';
      el.style.top = (window.innerHeight / 2) + 'px';
      return el;
    });

    function typeWriter(el, text) {
      let i = 0;
      const speed = Math.max(10, Math.min(35, 600 / text.length));
      const timer = setInterval(() => {
        el.textContent += text.charAt(i);
        i++;
        if (i >= text.length) clearInterval(timer);
      }, speed);
    }

    let index = 0;
    const interval = setInterval(() => {
      if (index >= allElements.length) {
        clearInterval(interval);
        setTimeout(() => {
          layer.remove();
          allElements.forEach(el => {
            el.style.opacity = el.dataset.origOpacity;
            el.style.outline = el.dataset.origOutline;
            if (el.dataset.origText) el.textContent = el.dataset.origText;
          });
          isRunning = false;
          // Réafficher immédiatement les curseurs suiveurs
          const ml = document.getElementById('swarm-mouse-layer');
          if (ml) ml.style.opacity = '1';
          showReplayButton();
        }, 700);
        return;
      }

      const target = allElements[index];
      const rect = target.getBoundingClientRect();
      const bot = BOTS[index % BOTS.length];
      const cursor = cursors[index % cursors.length];

      cursor.style.left = Math.max(10, Math.min(window.innerWidth - 90, rect.left + rect.width / 2)) + 'px';
      cursor.style.top = Math.max(10, Math.min(window.innerHeight - 40, rect.top + rect.height / 2)) + 'px';

      target.style.outline = `1px dashed ${bot.color}`;
      target.style.opacity = '1';

      if (target.dataset.origText) {
        typeWriter(target, target.dataset.origText);
      }

      setTimeout(() => {
        target.style.outline = target.dataset.origOutline;
      }, 250);

      index++;
    }, 100);
  }

  // PARTIE 3 : Bouton Rejouer
  function showReplayButton() {
    if (document.getElementById('swarm-replay-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'swarm-replay-btn';
    btn.innerHTML = '↻ Rejouer Swarm';
    Object.assign(btn.style, {
      position: 'fixed', bottom: '20px', right: '20px', zIndex: '999999',
      background: '#111', color: '#fff', border: 'none', borderRadius: '20px',
      padding: '8px 14px', fontFamily: 'sans-serif', fontSize: '12px', fontWeight: 'bold',
      cursor: 'pointer', boxShadow: '0 4px 12px rgba(0,0,0,0.25)', opacity: '0.85',
      transition: 'opacity 0.2s'
    });
    btn.onmouseenter = () => btn.style.opacity = '1';
    btn.onmouseleave = () => btn.style.opacity = '0.85';
    btn.onclick = () => {
      btn.remove();
      runSwarmEffect();
    };
    document.body.appendChild(btn);
  }

  function initAll() {
    initMouseFollowers();
    runSwarmEffect();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();
