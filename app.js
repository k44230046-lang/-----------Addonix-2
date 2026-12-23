/* =====================================================================
   ADDONIX — Interactive SPA + Theme Wipe + Slider + Parallax + 6 Complex FX
   ===================================================================== */
(() => {
  'use strict';

  const DATA = window.ADDONIX_DATA;
  const STORAGE_THEME = 'addonix_theme_v1';
  const STORAGE_VIEW = 'addonix_view_mode_v1';
  const STORAGE_COMMENTS = 'addonix_comments_v1';
  const STORAGE_CHAT = 'addonix_chat_v1';

  const state = {
    theme: localStorage.getItem(STORAGE_THEME) || 'dark',
    viewMode: localStorage.getItem(STORAGE_VIEW) || 'desktop',
    sliders: {
      hero: 0,
      popular: 1, // Echoes of the abandoned first (matching Figma)
      latest: 2   // Project_Sommium.jar first (matching Figma)
    },
    searchQuery: '',
    chatSearch: '',
    catalogOpen: false,
    commentsByMod: loadJSON(STORAGE_COMMENTS, {}),
    chatMessages: loadJSON(STORAGE_CHAT, {}),
    openReplyId: null,
    newBadgeDismissed: false
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getAddon(slug) {
    return DATA.addons.find(a => a.slug === slug) || DATA.addons[0];
  }

  function getModComments(slug) {
    if (!state.commentsByMod[slug]) {
      const addon = getAddon(slug);
      state.commentsByMod[slug] = addon.comments.map(c => ({
        ...c,
        replies: [...(c.replies || [])]
      }));
    }
    return state.commentsByMod[slug];
  }

  function getRoomMessages(roomId) {
    if (!state.chatMessages[roomId]) {
      const room = DATA.chats.find(c => c.id === roomId) || DATA.chats[0];
      state.chatMessages[roomId] = room.messages.map(m => ({ ...m }));
    }
    return state.chatMessages[roomId];
  }

  function arrowSrc(dir) {
    const isLight = state.theme === 'light';
    if (dir === 'left') {
      return isLight ? 'assets/arrow-left-light.svg' : 'assets/arrow-left-dark.svg';
    }
    return isLight ? 'assets/arrow-right-light.svg' : 'assets/arrow-right-dark.svg';
  }
  function burgerSrc() {
    return state.theme === 'light' ? 'assets/burger-light.svg' : 'assets/burger-dark.svg';
  }
  function backArrowSrc() {
    return state.theme === 'light' ? 'assets/back-arrow-light.svg' : 'assets/back-arrow-dark.svg';
  }

  /* ===================================================================
     Toast Helper
     =================================================================== */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ===================================================================
     ANIMATION #3: Circular Theme-Wipe Transition (Dark / Light)
     =================================================================== */
  function applyTheme(nextTheme, originX, originY) {
    if (nextTheme === state.theme) return;
    const x = typeof originX === 'number' ? originX : window.innerWidth - 180;
    const y = typeof originY === 'number' ? originY : 54;

    const commitTheme = () => {
      state.theme = nextTheme;
      document.documentElement.setAttribute('data-theme', nextTheme);
      localStorage.setItem(STORAGE_THEME, nextTheme);
      updateThemeDependentImages();
    };

    if (document.startViewTransition) {
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      const transition = document.startViewTransition(commitTheme);
      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`
            ]
          },
          {
            duration: 620,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)'
          }
        );
      }).catch(() => {});
    } else {
      const overlay = document.getElementById('theme-wipe-overlay');
      overlay.style.background = nextTheme === 'light' ? '#fdfdfd' : '#000000';
      overlay.style.setProperty('--wipe-x', `${x}px`);
      overlay.style.setProperty('--wipe-y', `${y}px`);
      overlay.classList.remove('active');
      void overlay.offsetWidth;
      overlay.classList.add('active');
      setTimeout(() => {
        commitTheme();
        overlay.classList.remove('active');
      }, 280);
    }
    showToast(nextTheme === 'dark' ? 'Dark theme enabled' : 'Light theme enabled');
  }

  function toggleTheme(event) {
    const next = state.theme === 'dark' ? 'light' : 'dark';
    const cx = event && event.clientX ? event.clientX : window.innerWidth - 180;
    const cy = event && event.clientY ? event.clientY : 54;
    applyTheme(next, cx, cy);
  }

  function updateThemeDependentImages() {
    document.querySelectorAll('[data-theme-img]').forEach(img => {
      const type = img.getAttribute('data-theme-img');
      if (type === 'arrow-left') img.src = arrowSrc('left');
      if (type === 'arrow-right') img.src = arrowSrc('right');
      if (type === 'burger') img.src = burgerSrc();
      if (type === 'back-arrow') img.src = backArrowSrc();
    });
  }

  /* ===================================================================
     ANIMATION #1: Chromatic RGB Glitch Burst Engine
     =================================================================== */
  function triggerGlitchBurst() {
    document.body.classList.remove('fx-pulse-glitch');
    void document.body.offsetWidth;
    document.body.classList.add('fx-pulse-glitch');

    const targets = document.querySelectorAll('.glitch-text');
    targets.forEach(el => {
      el.classList.add('is-glitching');
      setTimeout(() => el.classList.remove('is-glitching'), 820);
    });
    setTimeout(() => document.body.classList.remove('fx-pulse-glitch'), 460);
  }

  // Subtle ambient periodic glitch on headings (authentic ARG horror feel)
  setInterval(() => {
    const headings = document.querySelectorAll('.glitch-text');
    if (!headings.length) return;
    const target = headings[Math.floor(Math.random() * headings.length)];
    target.classList.add('is-glitching');
    setTimeout(() => target.classList.remove('is-glitching'), 340);
  }, 5600);

  /* ===================================================================
     ANIMATION #2: 3D Perspective Card Tilt + Specular Glare
     =================================================================== */
  function bindTiltCards(scope = document) {
    scope.querySelectorAll('.tilt-card').forEach(card => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';

      card.addEventListener('pointermove', e => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rotY = (px - 0.5) * 12;
        const rotX = (0.5 - py) * 9;
        card.style.transform = `perspective(1200px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`;
        card.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
        card.style.setProperty('--glare-o', '1');
      });

      card.addEventListener('pointerleave', () => {
        card.style.transform = 'perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
        card.style.setProperty('--glare-o', '0');
      });
    });
  }

  /* ===================================================================
     ANIMATION #5: Magnetic Buttons + Micro-Particle Glitch Burst
     =================================================================== */
  function spawnParticleBurst(x, y) {
    const layer = document.getElementById('burst-layer');
    if (!layer) return;

    const ring = document.createElement('div');
    ring.className = 'burst-ring';
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    layer.appendChild(ring);
    setTimeout(() => ring.remove(), 600);

    const colors = ['#00f0ff', '#d946ef', '#a855f7', '#ffffff', '#4ade80'];
    const count = 14;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'burst-particle';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 42 + Math.random() * 64;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      p.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      p.style.setProperty('--p-color', colors[i % colors.length]);
      layer.appendChild(p);
      setTimeout(() => p.remove(), 700);
    }
  }

  function bindMagnetic(scope = document) {
    scope.querySelectorAll('.magnetic').forEach(el => {
      if (el.dataset.magBound) return;
      el.dataset.magBound = '1';

      el.addEventListener('pointermove', e => {
        const rect = el.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
      });
      el.addEventListener('click', e => {
        if (e.clientX && e.clientY) {
          spawnParticleBurst(e.clientX, e.clientY);
        }
      });
    });
  }

  /* ===================================================================
     ANIMATION #4: Scroll Parallax + Mask Reveal + Figma Scrollbar
     =================================================================== */
  let currentScroll = 0;
  let revealObserver = null;

  function initRevealObserver() {
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    document.querySelectorAll('.reveal-mask').forEach(el => revealObserver.observe(el));
  }

  function updateParallaxLoop() {
    const target = window.scrollY || 0;
    currentScroll += (target - currentScroll) * 0.11;

    // Background depth planes
    document.querySelectorAll('[data-depth]').forEach(plane => {
      const depth = parseFloat(plane.getAttribute('data-depth')) || 0.2;
      plane.style.transform = `translate3d(0, ${(-currentScroll * depth).toFixed(1)}px, 0)`;
    });

    // Hero title parallax
    const heroWrap = document.querySelector('.hero-title-wrap');
    if (heroWrap) {
      const y = Math.min(currentScroll * 0.18, 90);
      heroWrap.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    }

    // Mod Detail banner scroll parallax
    const bannerImg = document.querySelector('.mod-banner-img');
    if (bannerImg) {
      const y = Math.max(-24, Math.min(18, -12 + currentScroll * 0.045));
      bannerImg.style.transform = `translateY(${y.toFixed(2)}%) scale(1.06)`;
    }

    // Update custom Figma floating scrollbar indicator
    const track = document.getElementById('figma-scrollbar');
    const thumb = document.getElementById('figma-scroll-thumb');
    if (track && thumb) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const trackH = track.clientHeight - 6;
      const thumbH = Math.max(38, Math.min(92, (window.innerHeight / Math.max(1, document.documentElement.scrollHeight)) * trackH));
      thumb.style.height = `${thumbH}px`;
      const maxY = Math.max(0, trackH - thumbH);
      thumb.style.transform = `translateY(${(ratio * maxY).toFixed(1)}px)`;
    }

    requestAnimationFrame(updateParallaxLoop);
  }

  /* ===================================================================
     ANIMATION #6: Interactive Void Dust Canvas Engine
     =================================================================== */
  function initVoidCanvas() {
    const canvas = document.getElementById('void-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -999, y: -999, active: false };

    const particles = Array.from({ length: 54 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 2 + Math.floor(Math.random() * 4),
      speedX: (Math.random() - 0.5) * 0.00025,
      speedY: -0.00012 - Math.random() * 0.00035,
      alpha: 0.14 + Math.random() * 0.35,
      hue: Math.random() > 0.65 ? '182, 166, 210' : Math.random() > 0.5 ? '0, 240, 255' : '255, 255, 255'
    }));

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', e => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    });
    window.addEventListener('pointerleave', () => {
      mouse.active = false;
    });

    resize();

    function frame() {
      ctx.clearRect(0, 0, width, height);
      const isLight = state.theme === 'light';

      for (const p of particles) {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.y < -0.02) {
          p.y = 1.02;
          p.x = Math.random();
        }
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;

        let px = p.x * width;
        let py = p.y * height;

        // Magnetic repulsion/swirl around cursor
        if (mouse.active) {
          const dx = px - mouse.x;
          const dy = py - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 0.1) {
            const force = ((140 - dist) / 140) * 18;
            px += (dx / dist) * force;
            py += (dy / dist) * force;
          }
        }

        ctx.fillStyle = isLight
          ? `rgba(40, 25, 70, ${(p.alpha * 0.45).toFixed(2)})`
          : `rgba(${p.hue}, ${p.alpha.toFixed(2)})`;
        ctx.fillRect(px, py, p.size, p.size);
      }

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ===================================================================
     HTML Builders for All 5 Figma Views
     =================================================================== */
  function buildAddonCard(addon, isFeatured = true) {
    return `
      <article class="addon-card tilt-card" data-open-mod="${addon.slug}">
        <div class="addon-card-media">
          <img src="${addon.cardImg}" alt="${escapeHTML(addon.title)}" />
        </div>
        <div class="addon-card-body">
          <div>
            <h3 class="addon-card-title glitch-text" data-text="${escapeHTML(addon.title)}">${escapeHTML(addon.title)}</h3>
            <p class="addon-card-desc">${escapeHTML(addon.shortDesc)}</p>
            <p class="addon-card-author">${escapeHTML(addon.author)}</p>
          </div>
          <button
            type="button"
            class="download-btn magnetic"
            data-download-mod="${addon.slug}"
          >Download</button>
        </div>
      </article>
    `;
  }

  function buildSliderSection(key, activeIndex) {
    const slides = DATA.addons;
    return `
      <div class="slider-shell" data-slider="${key}">
        <button type="button" class="slider-arrow magnetic" data-slider-prev="${key}" aria-label="Previous slide">
          <img src="${arrowSrc('left')}" data-theme-img="arrow-left" alt="Previous" />
        </button>

        <div class="slider-viewport">
          <div class="slider-track">
            ${slides
              .map((addon, idx) => {
                const isActive = idx === activeIndex;
                return `
                  <div class="slide-item ${isActive ? 'is-active' : ''}" data-slide-idx="${idx}">
                    ${buildAddonCard(addon)}
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <button type="button" class="slider-arrow magnetic" data-slider-next="${key}" aria-label="Next slide">
          <img src="${arrowSrc('right')}" data-theme-img="arrow-right" alt="Next" />
        </button>
      </div>
      <div class="slider-dots" data-dots="${key}">
        ${slides
          .map(
            (addon, idx) =>
              `<button type="button" class="slider-dot ${idx === activeIndex ? 'is-active' : ''}" data-slider-goto="${key}:${idx}" aria-label="Go to ${escapeHTML(addon.title)}"></button>`
          )
          .join('')}
      </div>
    `;
  }

  function renderHome() {
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = q
      ? DATA.addons.filter(
          a =>
            a.title.toLowerCase().includes(q) ||
            a.author.toLowerCase().includes(q) ||
            a.shortDesc.toLowerCase().includes(q) ||
            a.tags.some(t => t.toLowerCase().includes(q))
        )
      : [];

    return `
      <div class="home-container view-enter">
        <!-- Search & Burger Row -->
        <div class="search-row">
          <button type="button" class="burger-btn magnetic" data-open-drawer aria-label="Open menu">
            <img src="${burgerSrc()}" data-theme-img="burger" alt="Menu" class="burger-icon" />
          </button>
          <div class="search-box">
            <input
              id="home-search-input"
              type="text"
              class="search-input"
              placeholder="Screach..."
              value="${escapeHTML(state.searchQuery)}"
              aria-label="Search addons"
            />
            <button type="button" class="search-submit" id="home-search-btn" aria-label="Search">
              <img src="assets/search-icon.svg" alt="Search" class="search-icon" />
            </button>
          </div>
        </div>

        <!-- Live Search Results -->
        <div id="search-results-wrap" class="search-results-wrap ${q ? 'active' : ''}">
          <div class="search-results-head">
            <span>Found ${filtered.length} addon(s) for "${escapeHTML(state.searchQuery)}"</span>
            <button type="button" class="search-clear-btn" id="search-clear-btn">Clear</button>
          </div>
          <div class="search-grid">
            ${
              filtered.length
                ? filtered
                    .map(
                      a => `
                        <div class="mini-card" data-open-mod="${a.slug}">
                          <img src="${a.cardImg}" alt="${escapeHTML(a.title)}" />
                          <div class="mini-card-body">
                            <h4>${escapeHTML(a.title)}</h4>
                            <p>${escapeHTML(a.shortDesc)}</p>
                            <small>${escapeHTML(a.author)}</small>
                          </div>
                        </div>
                      `
                    )
                    .join('')
                : `<p style="color:var(--fg-muted)">No addons match your search yet. Try "Null", "Echoes" or "Sommium".</p>`
            }
          </div>
        </div>

        <!-- Hero Title -->
        <div class="hero-title-wrap">
          <h1 class="hero-title glitch-text" data-text="Minecraft Bedrock Addons">Minecraft Bedrock Addons</h1>
        </div>

        <!-- Hero Featured Slider -->
        <section class="reveal-mask revealed">
          ${buildSliderSection('hero', state.sliders.hero)}
        </section>

        <!-- Popular Addons -->
        <section class="section-block reveal-mask" id="popular-section">
          <div class="section-header">
            <h2 class="section-title glitch-text" data-text="Popular Addons">Popular Addons</h2>
            <button type="button" class="view-all-btn magnetic" data-toggle-catalog>View all</button>
          </div>
          ${buildSliderSection('popular', state.sliders.popular)}
        </section>

        <!-- Latest Addons -->
        <section class="section-block reveal-mask" id="latest-section">
          <div class="section-header">
            <h2 class="section-title glitch-text" data-text="Latest Addons">Latest Addons</h2>
            <button type="button" class="view-all-btn magnetic" data-toggle-catalog>View all</button>
          </div>
          ${buildSliderSection('latest', state.sliders.latest)}
        </section>

        <!-- Expandable All Addons Catalog -->
        <section id="catalog-panel" class="catalog-panel ${state.catalogOpen ? 'open' : ''}">
          <div class="section-header" style="margin-bottom:8px;">
            <h3 class="section-title" style="font-size:2.8rem;">All Addons (${DATA.addons.length})</h3>
            <button type="button" class="view-all-btn" style="height:40px;font-size:1.45rem;min-width:110px;" data-toggle-catalog>Close</button>
          </div>
          <div class="catalog-grid">
            ${DATA.addons
              .map(
                a => `
                  <div class="mini-card" data-open-mod="${a.slug}">
                    <img src="${a.cardImg}" alt="${escapeHTML(a.title)}" />
                    <div class="mini-card-body">
                      <h4>${escapeHTML(a.title)}</h4>
                      <p>${escapeHTML(a.shortDesc)}</p>
                      <small style="font-weight:700;">by ${escapeHTML(a.author)}</small>
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderModDetail(slug) {
    const addon = getAddon(slug);
    const comments = getModComments(addon.slug);
    const extraCount = Math.max(0, comments.length - addon.comments.length);
    const displayCount = addon.initialCommentCount + extraCount;

    return `
      <div class="mod-page view-enter">
        <div class="page-topbar">
          <button type="button" class="back-btn magnetic" data-nav="home">
            <img src="${backArrowSrc()}" data-theme-img="back-arrow" alt="Back" />
            <span>Back to Addons</span>
          </button>
          <button type="button" class="burger-btn magnetic" style="width:52px;height:52px;" data-open-drawer aria-label="Menu">
            <img src="${burgerSrc()}" data-theme-img="burger" alt="Menu" style="width:42px;height:42px;" />
          </button>
        </div>

        <h1 class="mod-title glitch-text" data-text="${escapeHTML(addon.detailTitle)}">${escapeHTML(addon.detailTitle)}</h1>

        <div class="mod-banner-wrap reveal-mask revealed">
          <img src="${addon.bannerImg}" alt="${escapeHTML(addon.title)}" class="mod-banner-img" />
          <div class="mod-banner-scan"></div>
        </div>

        <p class="mod-tagline reveal-mask">${escapeHTML(addon.tagline)}</p>

        <div class="mod-meta-bar reveal-mask">
          <div class="mod-tags">
            ${addon.tags.map(t => `<span class="mod-tag">${escapeHTML(t)}</span>`).join('')}
          </div>
          <button type="button" class="download-btn magnetic" data-download-mod="${addon.slug}">
            Download
          </button>
        </div>

        <article class="mod-lore reveal-mask">
          ${addon.loreSections
            .map(s => {
              if (s.type === 'h3') return `<h3>${escapeHTML(s.text)}</h3>`;
              if (s.type === 'strong') return `<p><strong>${escapeHTML(s.text)}</strong></p>`;
              return `<p>${escapeHTML(s.text)}</p>`;
            })
            .join('')}
        </article>

        <!-- Comments Section (matching Figma 83:77 & 83:83) -->
        <section class="comments-section reveal-mask">
          <h2 class="comments-heading">Comments (${displayCount})</h2>

          <form class="comment-composer" id="comment-form" data-slug="${addon.slug}">
            <img src="assets/comment-user.png" alt="You" class="comment-avatar" />
            <div class="comment-input-wrap">
              <input type="text" class="comment-input" id="comment-input" placeholder="Add a comment..." required />
            </div>
            <button type="submit" class="comment-send-btn magnetic" aria-label="Post comment">
              <img src="assets/upload-arrow.svg" alt="Send" />
            </button>
          </form>

          <div class="comment-list">
            ${comments
              .map(
                c => `
                  <div class="comment-card">
                    <img src="${c.avatar}" alt="${escapeHTML(c.author)}" class="comment-avatar" />
                    <div class="comment-body">
                      <p class="comment-author">
                        ${escapeHTML(c.author)}
                        ${c.isAuthor ? '<span class="author-badge">[ author ]</span>' : ''}
                      </p>
                      <p class="comment-time">${escapeHTML(c.time)}</p>
                      <p class="comment-text">${escapeHTML(c.text)}</p>
                      <button type="button" class="answer-btn" data-reply-toggle="${c.id}">
                        <img src="assets/answer-icon.svg" alt="Reply" />
                        <span>Answer</span>
                      </button>

                      ${
                        state.openReplyId === c.id
                          ? `
                            <form class="reply-form" data-reply-form="${addon.slug}:${c.id}">
                              <input type="text" placeholder="Write a reply..." required />
                              <button type="submit">Send</button>
                            </form>
                          `
                          : ''
                      }

                      ${
                        c.replies && c.replies.length
                          ? `
                            <div class="replies-list">
                              ${c.replies
                                .map(
                                  r =>
                                    `<div><strong>${escapeHTML(r.author)}:</strong> ${escapeHTML(r.text)}</div>`
                                )
                                .join('')}
                            </div>
                          `
                          : ''
                      }
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>
        </section>
      </div>
    `;
  }

  let downloadInterval = null;
  function renderDownload(slug) {
    const addon = getAddon(slug);
    return `
      <div class="download-page view-enter">
        <div class="download-center">
          <h1 class="download-logo glitch-text" data-text="ADDONIX">ADDONIX</h1>
          <p class="download-status">File download has started...</p>

          <div class="download-ring-wrap">
            <svg class="download-ring-svg" viewBox="0 0 100 100">
              <circle class="download-ring-bg" cx="50" cy="50" r="45"></circle>
              <circle class="download-ring-fg" id="dl-ring-fg" cx="50" cy="50" r="45"></circle>
            </svg>
            <div class="download-pct" id="dl-pct">0%</div>
          </div>

          <p class="download-sub">(if the download does not begin, refresh the page)</p>
          <p style="color:var(--fg-muted);font-family:var(--font-pixel);font-size:1.45rem;margin:0;">
            ${escapeHTML(addon.fileName)}
          </p>

          <div class="download-actions">
            <button type="button" class="back-btn magnetic" id="retry-dl-btn" data-file="${escapeHTML(addon.fileName)}" data-title="${escapeHTML(addon.title)}">
              Trigger Download Again
            </button>
            <button type="button" class="back-btn magnetic" data-open-mod="${addon.slug}">
              Back to ${escapeHTML(addon.title)}
            </button>
            <button type="button" class="back-btn magnetic" data-nav="home">
              Home
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function startDownloadProgress(slug) {
    clearInterval(downloadInterval);
    let pct = 0;
    const fg = document.getElementById('dl-ring-fg');
    const txt = document.getElementById('dl-pct');
    const addon = getAddon(slug);
    const circumference = 283;

    downloadInterval = setInterval(() => {
      pct = Math.min(100, pct + Math.floor(Math.random() * 14) + 8);
      if (fg) fg.style.strokeDashoffset = String(circumference - (circumference * pct) / 100);
      if (txt) txt.textContent = `${pct}%`;
      if (pct >= 100) {
        clearInterval(downloadInterval);
        showToast(`${addon.fileName} ready!`);
      }
    }, 180);
  }

  function triggerBlobDownload(fileName, title) {
    const content = `ADDONIX — Minecraft Bedrock Addon\nAddon: ${title}\nPackage: ${fileName}\n(Placeholder demo package generated locally from the Figma prototype.)\n`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderChatList() {
    const q = state.chatSearch.trim().toLowerCase();
    const list = q
      ? DATA.chats.filter(
          c => c.name.toLowerCase().includes(q) || c.preview.toLowerCase().includes(q)
        )
      : DATA.chats;

    return `
      <div class="chat-list-page view-enter">
        <div class="chat-list-header">
          <div class="chat-list-avatar-wrap">
            <img src="assets/user-avatar.png" alt="You" class="main" />
            <img src="assets/online-dot.png" alt="Online" class="dot" />
          </div>

          <div class="search-box">
            <input
              id="chat-search-input"
              type="text"
              class="search-input"
              placeholder="Screach..."
              value="${escapeHTML(state.chatSearch)}"
              aria-label="Search chats"
            />
            <button type="button" class="search-submit" aria-label="Search">
              <img src="assets/search-icon.svg" alt="Search" class="search-icon" />
            </button>
          </div>

          <button type="button" class="chat-menu-lines magnetic" data-open-drawer aria-label="Menu">
            <img src="assets/menu-lines.svg" alt="Menu" />
          </button>
        </div>

        <div class="chat-rows">
          ${list
            .map(
              c => `
                <article class="chat-row reveal-mask revealed" data-open-room="${c.id}">
                  <div class="chat-row-avatar">
                    <img src="${c.avatar}" alt="${escapeHTML(c.name)}" class="main" />
                    ${!c.isGroup ? '<img src="assets/online-dot.png" alt="Online" class="dot" />' : ''}
                  </div>
                  <div class="chat-row-meta">
                    <div class="chat-row-title-line">
                      <span class="chat-row-name">${escapeHTML(c.name)}</span>
                      ${
                        c.isGroup
                          ? `<span class="chat-row-online-dot"></span><span class="chat-row-online-text">(Online ${c.onlineCount})</span>`
                          : ''
                      }
                    </div>
                    <p class="chat-row-preview">${escapeHTML(c.preview)}</p>
                  </div>
                </article>
              `
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderChatRoom(roomId) {
    const room = DATA.chats.find(c => c.id === roomId) || DATA.chats[0];
    const msgs = getRoomMessages(room.id);

    return `
      <div class="room-page view-enter">
        <div class="room-head">
          <button type="button" class="room-back-btn magnetic" data-nav="chat" aria-label="Back to chats">
            <img src="${backArrowSrc()}" data-theme-img="back-arrow" alt="Back" />
          </button>
          <div class="room-title-wrap">
            <h1 class="room-title glitch-text" data-text="${escapeHTML(room.name)}">${escapeHTML(room.name)}</h1>
            <p class="room-online">(Online ${room.onlineCount} )</p>
          </div>
          <div></div>
        </div>

        <div class="room-card">
          ${
            room.isGroup
              ? `
                <button type="button" class="new-messages-pill magnetic ${state.newBadgeDismissed ? 'dismissed' : ''}" id="new-msg-pill">
                  <img src="assets/down-arrow.png" alt="" />
                  <span>New messages (+67)</span>
                </button>
              `
              : ''
          }

          <div class="room-messages" id="room-messages">
            ${msgs
              .map(
                m => `
                  <div class="msg-item">
                    <img src="${m.avatar}" alt="${escapeHTML(m.author)}" class="msg-avatar" />
                    <div class="msg-content">
                      <p class="msg-author">${escapeHTML(m.author)}</p>
                      ${m.replyQuote ? `<p class="msg-reply-quote">${escapeHTML(m.replyQuote)}</p>` : ''}
                      <p class="msg-text">${escapeHTML(m.text)}</p>
                      ${
                        m.media
                          ? `
                            <div class="msg-media-wrap">
                              <img src="${m.media}" alt="Attachment" class="msg-media-img" />
                              <button type="button" class="msg-heart-btn ${m.liked ? 'liked' : ''}" data-like-msg="${room.id}:${m.id}">
                                <img src="assets/heart-icon.svg" alt="Like" />
                                <span>${m.likes || 0}</span>
                              </button>
                            </div>
                          `
                          : ''
                      }
                    </div>
                  </div>
                `
              )
              .join('')}
          </div>

          <form class="room-composer" id="room-composer" data-room="${room.id}">
            <button type="button" class="composer-icon-btn" title="Settings" data-toast="Chat settings coming soon">
              <img src="assets/setting.png" alt="Settings" />
            </button>
            <input type="text" class="room-input" id="room-input" placeholder="Write a message..." required />
            <button type="button" class="composer-icon-btn" title="Voice" data-toast="Voice messages coming soon">
              <img src="assets/mic.png" alt="Mic" />
            </button>
            <button type="button" class="composer-icon-btn" title="Image" data-toast="Image upload coming soon">
              <img src="assets/picture.png" alt="Picture" />
            </button>
            <button type="submit" class="room-send-btn magnetic">Send</button>
          </form>
        </div>
      </div>
    `;
  }

  /* ===================================================================
     Router & Event Delegation
     =================================================================== */
  function parseRoute() {
    const raw = (location.hash || '#home').replace(/^#/, '');
    if (!raw || raw === 'home') return { view: 'home' };
    if (raw.startsWith('mod/')) return { view: 'mod', slug: raw.slice(4) };
    if (raw.startsWith('download/')) return { view: 'download', slug: raw.slice(9) };
    if (raw === 'chat') return { view: 'chat' };
    if (raw.startsWith('chat/')) return { view: 'room', room: raw.slice(5) };
    return { view: 'home' };
  }

  function render() {
    clearInterval(downloadInterval);
    const root = document.getElementById('app-root');
    const route = parseRoute();

    if (route.view === 'home') root.innerHTML = renderHome();
    else if (route.view === 'mod') root.innerHTML = renderModDetail(route.slug);
    else if (route.view === 'download') {
      root.innerHTML = renderDownload(route.slug);
      startDownloadProgress(route.slug);
    } else if (route.view === 'chat') root.innerHTML = renderChatList();
    else if (route.view === 'room') root.innerHTML = renderChatRoom(route.room);

    window.scrollTo({ top: 0, behavior: 'instant' });
    bindDynamicEvents(root);
    bindTiltCards(root);
    bindMagnetic(root);
    initRevealObserver();
  }

  function navigate(hash) {
    if (location.hash === hash) {
      render();
    } else {
      location.hash = hash;
    }
  }

  function updateSliderDOM(key) {
    const shell = document.querySelector(`[data-slider="${key}"]`);
    if (!shell) return;
    const active = state.sliders[key];
    shell.querySelectorAll('.slide-item').forEach((item, idx) => {
      item.classList.remove('is-active', 'is-prev');
      if (idx === active) item.classList.add('is-active');
      else if (idx < active) item.classList.add('is-prev');
    });
    const dots = document.querySelector(`[data-dots="${key}"]`);
    if (dots) {
      dots.querySelectorAll('.slider-dot').forEach((dot, idx) => {
        dot.classList.toggle('is-active', idx === active);
      });
    }
  }

  function bindDynamicEvents(root) {
    // Home live search
    const homeInput = root.querySelector('#home-search-input');
    if (homeInput) {
      homeInput.addEventListener('input', e => {
        state.searchQuery = e.target.value;
        render();
        const fresh = document.getElementById('home-search-input');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }
    const clearBtn = root.querySelector('#search-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.searchQuery = '';
        render();
      });
    }

    // Chat list search
    const chatSearch = root.querySelector('#chat-search-input');
    if (chatSearch) {
      chatSearch.addEventListener('input', e => {
        state.chatSearch = e.target.value;
        render();
        const fresh = document.getElementById('chat-search-input');
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      });
    }

    // Comment form
    const commentForm = root.querySelector('#comment-form');
    if (commentForm) {
      commentForm.addEventListener('submit', e => {
        e.preventDefault();
        const slug = commentForm.dataset.slug;
        const input = root.querySelector('#comment-input');
        const text = input.value.trim();
        if (!text) return;
        const list = getModComments(slug);
        list.unshift({
          id: 'u-' + Date.now(),
          author: 'You',
          isAuthor: false,
          avatar: 'assets/comment-user.png',
          time: 'Just now',
          text,
          replies: []
        });
        saveJSON(STORAGE_COMMENTS, state.commentsByMod);
        render();
        showToast('Comment posted!');
      });
    }

    // Reply form
    root.querySelectorAll('[data-reply-form]').forEach(form => {
      form.addEventListener('submit', e => {
        e.preventDefault();
        const [slug, cid] = form.dataset.replyForm.split(':');
        const input = form.querySelector('input');
        const text = input.value.trim();
        if (!text) return;
        const list = getModComments(slug);
        const target = list.find(c => c.id === cid);
        if (target) {
          target.replies = target.replies || [];
          target.replies.push({ author: 'You', text });
          saveJSON(STORAGE_COMMENTS, state.commentsByMod);
        }
        state.openReplyId = null;
        render();
        showToast('Reply added!');
      });
    });

    // Retry download button
    const retryBtn = root.querySelector('#retry-dl-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        triggerBlobDownload(retryBtn.dataset.file, retryBtn.dataset.title);
        showToast('Download triggered!');
      });
    }

    // Community chat composer
    const roomComposer = root.querySelector('#room-composer');
    if (roomComposer) {
      roomComposer.addEventListener('submit', e => {
        e.preventDefault();
        const roomId = roomComposer.dataset.room;
        const input = root.querySelector('#room-input');
        const text = input.value.trim();
        if (!text) return;
        const msgs = getRoomMessages(roomId);
        msgs.push({
          id: 'msg-' + Date.now(),
          author: 'You',
          avatar: 'assets/user-avatar.png',
          text
        });
        saveJSON(STORAGE_CHAT, state.chatMessages);
        render();
        const box = document.getElementById('room-messages');
        if (box) box.scrollTop = box.scrollHeight;
      });
    }

    // New messages pill
    const pill = root.querySelector('#new-msg-pill');
    if (pill) {
      pill.addEventListener('click', () => {
        state.newBadgeDismissed = true;
        pill.classList.add('dismissed');
        const box = document.getElementById('room-messages');
        if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
        showToast('Jumped to latest messages');
      });
    }

    // Touch / drag swipe on sliders
    root.querySelectorAll('.slider-shell').forEach(shell => {
      const key = shell.dataset.slider;
      let startX = 0;
      let down = false;
      shell.addEventListener('pointerdown', e => {
        if (e.target.closest('button')) return;
        startX = e.clientX;
        down = true;
      });
      shell.addEventListener('pointerup', e => {
        if (!down) return;
        down = false;
        const dx = e.clientX - startX;
        if (Math.abs(dx) > 55) {
          const total = DATA.addons.length;
          state.sliders[key] = dx < 0
            ? (state.sliders[key] + 1) % total
            : (state.sliders[key] - 1 + total) % total;
          updateSliderDOM(key);
        }
      });
    });
  }

  /* ===================================================================
     Global Click Delegation
     =================================================================== */
  function openDrawer(id) {
    document.getElementById(id)?.classList.add('open');
  }
  function closeDrawer(id) {
    document.getElementById(id)?.classList.remove('open');
  }

  document.addEventListener('click', e => {
    const dlBtn = e.target.closest('[data-download-mod]');
    if (dlBtn) {
      e.stopPropagation();
      const slug = dlBtn.dataset.downloadMod;
      const addon = getAddon(slug);
      triggerBlobDownload(addon.fileName, addon.title);
      navigate(`#download/${slug}`);
      return;
    }

    const openMod = e.target.closest('[data-open-mod]');
    if (openMod) {
      navigate(`#mod/${openMod.dataset.openMod}`);
      return;
    }

    const openRoom = e.target.closest('[data-open-room]');
    if (openRoom) {
      navigate(`#chat/${openRoom.dataset.openRoom}`);
      return;
    }

    const nav = e.target.closest('[data-nav]');
    if (nav) {
      const target = nav.dataset.nav;
      if (target === 'home') { e.preventDefault(); navigate('#home'); }
      else if (target === 'chat') { e.preventDefault(); navigate('#chat'); }
      else if (target === 'chat-room') { e.preventDefault(); navigate('#chat/null-glitch'); }
      else if (target === 'download') { e.preventDefault(); navigate('#download/null-glitch'); }
      closeDrawer('nav-drawer');
      return;
    }

    const prev = e.target.closest('[data-slider-prev]');
    if (prev) {
      const key = prev.dataset.sliderPrev;
      const total = DATA.addons.length;
      state.sliders[key] = (state.sliders[key] - 1 + total) % total;
      updateSliderDOM(key);
      return;
    }

    const next = e.target.closest('[data-slider-next]');
    if (next) {
      const key = next.dataset.sliderNext;
      const total = DATA.addons.length;
      state.sliders[key] = (state.sliders[key] + 1) % total;
      updateSliderDOM(key);
      return;
    }

    const goto = e.target.closest('[data-slider-goto]');
    if (goto) {
      const [key, idx] = goto.dataset.sliderGoto.split(':');
      state.sliders[key] = Number(idx);
      updateSliderDOM(key);
      return;
    }

    if (e.target.closest('[data-toggle-catalog]')) {
      state.catalogOpen = !state.catalogOpen;
      const panel = document.getElementById('catalog-panel');
      if (panel) {
        panel.classList.toggle('open', state.catalogOpen);
        if (state.catalogOpen) panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    const replyToggle = e.target.closest('[data-reply-toggle]');
    if (replyToggle) {
      const id = replyToggle.dataset.replyToggle;
      state.openReplyId = state.openReplyId === id ? null : id;
      render();
      return;
    }

    const likeBtn = e.target.closest('[data-like-msg]');
    if (likeBtn) {
      const [roomId, msgId] = likeBtn.dataset.likeMsg.split(':');
      const msgs = getRoomMessages(roomId);
      const target = msgs.find(m => m.id === msgId);
      if (target) {
        target.liked = !target.liked;
        target.likes = (target.likes || 0) + (target.liked ? 1 : -1);
        saveJSON(STORAGE_CHAT, state.chatMessages);
        likeBtn.classList.toggle('liked', target.liked);
        likeBtn.querySelector('span').textContent = String(target.likes);
        const r = likeBtn.getBoundingClientRect();
        spawnParticleBurst(r.left + r.width / 2, r.top + r.height / 2);
      }
      return;
    }

    if (e.target.closest('[data-open-drawer]') || e.target.closest('#profile-btn')) {
      openDrawer('nav-drawer');
      return;
    }
    if (e.target.closest('[data-close-drawer]')) {
      closeDrawer('nav-drawer');
      return;
    }
    if (e.target.closest('#fx-toggle')) {
      openDrawer('fx-drawer');
      return;
    }
    if (e.target.closest('[data-close-fx]')) {
      closeDrawer('fx-drawer');
      return;
    }

    const toastEl = e.target.closest('[data-toast]');
    if (toastEl) {
      showToast(toastEl.dataset.toast);
      return;
    }

    // FX 6 Inspector triggers
    const fxBtn = e.target.closest('[data-fx]');
    if (fxBtn) {
      const fx = fxBtn.dataset.fx;
      closeDrawer('fx-drawer');
      if (fx === 'glitch') {
        triggerGlitchBurst();
        showToast('01: Chromatic RGB Glitch triggered!');
      } else if (fx === 'tilt') {
        const card = document.querySelector('.addon-card');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          card.style.transform = 'perspective(1200px) rotateX(6deg) rotateY(-10deg) scale3d(1.03,1.03,1.03)';
          card.style.setProperty('--glare-o', '1');
          setTimeout(() => {
            card.style.transform = '';
            card.style.setProperty('--glare-o', '0');
          }, 900);
        }
        showToast('02: 3D Perspective Tilt demo!');
      } else if (fx === 'theme') {
        toggleTheme(e);
      } else if (fx === 'parallax') {
        window.scrollTo({ top: Math.min(620, document.body.scrollHeight / 2), behavior: 'smooth' });
        showToast('04: Watch Parallax & Curtain Reveal!');
      } else if (fx === 'magnetic') {
        spawnParticleBurst(window.innerWidth / 2, window.innerHeight / 2);
        showToast('05: Magnetic Particle Burst fired!');
      } else if (fx === 'void') {
        triggerGlitchBurst();
        showToast('06: Void Pixel Canvas & VHS Scanlines active!');
      }
    }
  });

  // Keyboard navigation for Hero slider
  document.addEventListener('keydown', e => {
    if (e.target.matches('input, textarea')) return;
    if (parseRoute().view === 'home') {
      const total = DATA.addons.length;
      if (e.key === 'ArrowRight') {
        state.sliders.hero = (state.sliders.hero + 1) % total;
        updateSliderDOM('hero');
      } else if (e.key === 'ArrowLeft') {
        state.sliders.hero = (state.sliders.hero - 1 + total) % total;
        updateSliderDOM('hero');
      }
    }
    if (e.key === 'Escape') {
      closeDrawer('nav-drawer');
      closeDrawer('fx-drawer');
    }
  });

  /* ===================================================================
     Desktop / Mobile Version Switcher (Figma-faithful proportions)
     =================================================================== */
  function applyViewMode(nextMode, silent = false) {
    state.viewMode = nextMode === 'mobile' ? 'mobile' : 'desktop';
    document.documentElement.setAttribute('data-view', state.viewMode);
    localStorage.setItem(STORAGE_VIEW, state.viewMode);
    const bar = document.getElementById('floating-view-bar');
    if (bar) bar.setAttribute('aria-hidden', state.viewMode === 'mobile' ? 'false' : 'true');
    const drawerBtn = document.getElementById('drawer-view-btn');
    if (drawerBtn) {
      drawerBtn.textContent =
        state.viewMode === 'mobile' ? 'Перемкнути на ПК версію' : 'Перемкнути на мобільну версію';
    }
    if (!silent) {
      triggerGlitchBurst();
      showToast(
        state.viewMode === 'mobile'
          ? 'Мобільна версія у стилі Figma (460px)'
          : 'Версія для ПК увімкнена'
      );
    }
  }

  function toggleViewMode(event) {
    const next = state.viewMode === 'mobile' ? 'desktop' : 'mobile';
    if (event && event.clientX && event.clientY) {
      spawnParticleBurst(event.clientX, event.clientY);
    }
    applyViewMode(next, false);
  }

  // Static Header Bindings
  document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
  document.getElementById('view-mode-toggle')?.addEventListener('click', toggleViewMode);
  document.getElementById('exit-mobile-btn')?.addEventListener('click', toggleViewMode);
  document.getElementById('drawer-view-btn')?.addEventListener('click', e => {
    closeDrawer('nav-drawer');
    toggleViewMode(e);
  });
  document.getElementById('drawer-theme-btn')?.addEventListener('click', e => {
    closeDrawer('nav-drawer');
    toggleTheme(e);
  });

  // Initialize
  document.documentElement.setAttribute('data-theme', state.theme);
  applyViewMode(state.viewMode, true);
  window.addEventListener('hashchange', render);
  initVoidCanvas();
  bindMagnetic(document);
  render();
  requestAnimationFrame(updateParallaxLoop);
})();
