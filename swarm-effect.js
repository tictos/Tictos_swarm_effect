(function () {
  let isRunning = false;

  function runSwarmEffect() {
    if (isRunning) return;
    isRunning = true;

    // 1. Sélectionner les éléments visibles de la page
    const allElements = Array.from(document.body.querySelectorAll('h1, h2, h3, h4, p, span, a, button, img, li, input, div, section'))
      .filter(el => {
        if (el.id === 'swarm-layer' || el.id === 'swarm-replay-btn') return false;
        const rect = el.getBoundingClientRect();
        const isVisible = rect.width > 15 && rect.height > 15 && getComputedStyle(el).visibility !== 'hidden';
        const isLeafText = el.children.length === 0 && el.textContent.trim().length > 0;
        const isMediaOrBox = el.tagName === 'IMG' || el.tagName === 'BUTTON' || el.tagName === 'INPUT';
        return isVisible && (isLeafText || isMediaOrBox);
      });

    if (allElements.length === 0) {
      isRunning = false;
      return;
    }

    // Sauvegarder l'état initial et masquer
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

    // 2. Créer le calque des curseurs
    const layer = document.createElement('div');
    layer.id = 'swarm-layer';
    Object.assign(layer.style, {
      position: 'fixed', top: '0', left: '0', width: '100vw', height: '100vh',
      pointerEvents: 'none', zIndex: '999998', overflow: 'hidden'
    });
    document.body.appendChild(layer);

    // 3. Créer les 4 curseurs collaboratifs
    const bots = [
      { name: 'Alex', color: '#FF3B30', x: 80, y: 80 },
      { name: 'Sarah', color: '#007AFF', x: window.innerWidth - 100, y: 120 },
      { name: 'Léo', color: '#34C759', x: 120, y: window.innerHeight - 100 },
      { name: 'Maya', color: '#AF52DE', x: window.innerWidth - 120, y: window.innerHeight - 120 }
    ];

    const cursors = bots.map(bot => {
      const el = document.createElement('div');
      Object.assign(el.style, {
        position: 'absolute', left: bot.x + 'px', top: bot.y + 'px',
        transition: 'all 0.22s cubic-bezier(0.22, 1, 0.36, 1)', display: 'flex', alignItems: 'center'
      });
      el.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="${bot.color}" stroke="white" stroke-width="2">
          <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/>
        </svg>
        <span style="background:${bot.color};color:#fff;font-family:sans-serif;font-size:11px;font-weight:bold;padding:2px 7px;border-radius:10px;margin-left:4px;box-shadow:0 2px 5px rgba(0,0,0,0.2);">
          ${bot.name}
        </span>`;
      layer.appendChild(el);
      return el;
    });

    // Fonction d'effet machine à écrire
    function typeWriter(el, text) {
      let i = 0;
      const speed = Math.max(10, Math.min(35, 600 / text.length)); // Adapte la vitesse à la longueur du texte
      const timer = setInterval(() => {
        el.textContent += text.charAt(i);
        i++;
        if (i >= text.length) clearInterval(timer);
      }, speed);
    }

    // 4. Animer la reconstruction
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
          showReplayButton();
        }, 700);
        return;
      }

      const target = allElements[index];
      const rect = target.getBoundingClientRect();
      const bot = bots[index % bots.length];
      const cursor = cursors[index % cursors.length];

      // Déplacer le curseur vers la cible
      cursor.style.left = Math.max(10, Math.min(window.innerWidth - 90, rect.left + rect.width / 2)) + 'px';
      cursor.style.top = Math.max(10, Math.min(window.innerHeight - 40, rect.top + rect.height / 2)) + 'px';

      // Tracer un cadre pointillé et révéler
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

  // 5. Bouton flottant pour rejouer l'animation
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

  // Lancer automatiquement au chargement du DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runSwarmEffect);
  } else {
    runSwarmEffect();
  }
})();
