(function () {
  function runSwarmEffect() {
    // 1. Masquer temporairement le contenu
    const elements = Array.from(document.body.querySelectorAll('header, nav, section, article, div, h1, h2, h3, p, img, button, a'))
      .filter(el => el.offsetWidth > 20 && el.offsetHeight > 20 && el.children.length === 0 || el.tagName === 'IMG' || el.tagName === 'BUTTON');

    if (elements.length === 0) return;

    elements.forEach(el => {
      el.dataset.origOpacity = el.style.opacity || '';
      el.dataset.origOutline = el.style.outline || '';
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease-out';
    });

    // 2. Créer le calque de curseurs
    const layer = document.createElement('div');
    Object.assign(layer.style, {
      position: 'fixed', top: '0', left: '0', width: '100vw', height: '100vh',
      pointerEvents: 'none', zIndex: '999999', overflow: 'hidden'
    });
    document.body.appendChild(layer);

    // 3. Générer 4 curseurs collaboratifs
    const bots = [
      { name: 'Alex', color: '#FF3B30', x: 100, y: 100 },
      { name: 'Sarah', color: '#007AFF', x: window.innerWidth - 100, y: 150 },
      { name: 'Léo', color: '#34C759', x: 150, y: window.innerHeight - 100 },
      { name: 'Maya', color: '#AF52DE', x: window.innerWidth - 150, y: window.innerHeight - 150 }
    ];

    const cursors = bots.map(bot => {
      const el = document.createElement('div');
      Object.assign(el.style, {
        position: 'absolute', left: bot.x + 'px', top: bot.y + 'px',
        transition: 'all 0.25s cubic-bezier(0.22, 1, 0.36, 1)', display: 'flex', alignItems: 'center'
      });
      el.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="${bot.color}" stroke="white" stroke-width="2">
          <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/>
        </svg>
        <span style="background:${bot.color};color:#fff;font-family:sans-serif;font-size:11px;font-weight:bold;padding:2px 6px;border-radius:10px;margin-left:4px;box-shadow:0 2px 5px rgba(0,0,0,0.2);">
          ${bot.name}
        </span>`;
      layer.appendChild(el);
      return el;
    });

    // 4. Animer la reconstruction élément par élément
    let index = 0;
    const interval = setInterval(() => {
      if (index >= elements.length) {
        clearInterval(interval);
        setTimeout(() => {
          layer.remove();
          elements.forEach(el => {
            el.style.opacity = el.dataset.origOpacity;
            el.style.outline = el.dataset.origOutline;
          });
        }, 400);
        return;
      }

      const target = elements[index];
      const rect = target.getBoundingClientRect();
      const cursor = cursors[index % cursors.length];

      // Déplacer le curseur vers l'élément
      cursor.style.left = Math.max(10, Math.min(window.innerWidth - 80, rect.left + rect.width / 2)) + 'px';
      cursor.style.top = Math.max(10, Math.min(window.innerHeight - 40, rect.top + rect.height / 2)) + 'px';

      // Tracer un cadre temporaire puis révéler l'élément
      target.style.outline = `1px dashed ${bots[index % bots.length].color}`;
      target.style.opacity = '1';
      setTimeout(() => { target.style.outline = target.dataset.origOutline; }, 220);

      index++;
    }, 90); // Vitesse : 1 élément toutes les 90ms
  }

  // Attendre que le HTML soit prêt même si le script est dans <head>
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runSwarmEffect);
  } else {
    runSwarmEffect();
  }
})();
