(() => {
  'use strict';

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  const navEntry = performance.getEntriesByType?.('navigation')?.[0];
  const isReload = navEntry?.type === 'reload';
  const resetScrollTop = () => {
    if (isReload && location.hash) {
      history.replaceState(null, '', location.pathname + location.search);
    }
    if (!location.hash || isReload) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  };
  resetScrollTop();
  window.addEventListener('load', resetScrollTop, { once: true });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted || isReload || !location.hash) resetScrollTop();
  });
  window.addEventListener('beforeunload', () => {
    window.scrollTo(0, 0);
  });

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Toast ---------- */
  const toastEl = $('#toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl || !message) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2600);
  }

  /* ---------- Hero Split Text & Role Decode ---------- */
  const heroTitle = $('#hero-title');
  const splitTargets = $$('[data-split]');
  let charIndex = 0;
  splitTargets.forEach((el) => {
    const chars = Array.from(el.textContent || '');
    el.textContent = '';
    const frag = document.createDocumentFragment();
    chars.forEach((ch) => {
      const span = document.createElement('span');
      span.className = 'char';
      span.style.setProperty('--i', String(charIndex++));
      const inner = document.createElement('span');
      inner.className = 'char__inner';
      inner.textContent = ch === ' ' ? '\u00A0' : ch;
      span.appendChild(inner);
      frag.appendChild(span);
    });
    el.appendChild(frag);
  });

  function scrambleRole() {
    const roleEl = $('#role-text');
    if (!roleEl || reducedMotion) return;
    const finalText = roleEl.dataset.text || roleEl.textContent || '';
    const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_';
    let frame = 0;
    const totalFrames = 22;

    const tick = () => {
      frame += 1;
      const progress = frame / totalFrames;
      const locked = Math.floor(progress * finalText.length);
      let out = '';
      for (let i = 0; i < finalText.length; i++) {
        if (i < locked || finalText[i] === ' ') {
          out += finalText[i];
        } else {
          out += glyphs[Math.floor(Math.random() * glyphs.length)];
        }
      }
      roleEl.textContent = out;
      if (frame < totalFrames) {
        requestAnimationFrame(tick);
      } else {
        roleEl.textContent = finalText;
      }
    };

    requestAnimationFrame(tick);
  }

  /* ---------- Loader ---------- */
  const loader = $('#loader');
  const loaderCount = $('#loader-count');
  const loaderBar = $('#loader-bar');
  let loaded = false;

  function finishLoading() {
    if (loaded) return;
    loaded = true;
    document.body.classList.add('is-loaded');
    if (loader) loader.classList.add('is-done');
    scrambleRole();
    if (heroTitle) {
      if (reducedMotion) {
        heroTitle.classList.add('is-hero-ready');
      } else {
        setTimeout(() => {
          heroTitle.classList.add('is-hero-ready');
        }, 1200);
      }
    }
  }

  if (reducedMotion || !loader) {
    finishLoading();
  } else {
    const duration = 480;
    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(eased * 100);
      if (loaderCount) loaderCount.textContent = String(val).padStart(3, '0');
      if (loaderBar) loaderBar.style.width = `${val}%`;
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        setTimeout(finishLoading, 90);
      }
    };
    requestAnimationFrame(step);
    setTimeout(finishLoading, 900);
  }

  /* ---------- Hero Background: Grid Cells, Spotlight & Canvas ---------- */
  const hero = $('#home');
  const gridCells = $('#grid-cells');
  const gridLit = $('#grid-lit');

  if (gridCells && !reducedMotion) {
    const cols = Math.max(12, Math.ceil(window.innerWidth / 48));
    const rows = Math.max(10, Math.ceil(window.innerHeight / 48));
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 16; i++) {
      const cell = document.createElement('span');
      cell.className = 'grid-cell';
      cell.style.left = `${Math.floor(Math.random() * cols) * 48}px`;
      cell.style.top = `${Math.floor(Math.random() * rows) * 48}px`;
      cell.style.animationDelay = `${(Math.random() * 6).toFixed(2)}s`;
      cell.style.animationDuration = `${(5.5 + Math.random() * 4).toFixed(2)}s`;
      frag.appendChild(cell);
    }
    gridCells.appendChild(frag);
  }

  if (hero && gridLit && finePointer) {
    hero.addEventListener('pointermove', (e) => {
      const rect = hero.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      gridLit.style.setProperty('--mx', `${x.toFixed(2)}%`);
      gridLit.style.setProperty('--my', `${y.toFixed(2)}%`);
    }, { passive: true });
  }

  /* Hero Canvas Particle Network */
  const canvas = $('#hero-canvas');
  if (canvas && !reducedMotion) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes = [];
    let rafId = null;
    let canvasActive = true;
    const pointer = { x: -9999, y: -9999 };

    const initNodes = () => {
      const count = Math.min(46, Math.max(18, Math.floor((width * height) / 28000)));
      nodes = Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: idx % 5 === 0 ? 2.1 : 1.3,
        accent: idx % 5 === 0
      }));
    };

    const resizeCanvas = () => {
      if (!hero) return;
      const rect = hero.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initNodes();
    };

    const drawCanvas = () => {
      if (!canvasActive) {
        rafId = null;
        return;
      }
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < 0 || n.x > width) n.vx *= -1;
        if (n.y < 0 || n.y > height) n.vy *= -1;

        const dxp = n.x - pointer.x;
        const dyp = n.y - pointer.y;
        const distP = Math.hypot(dxp, dyp);
        if (distP > 0 && distP < 120) {
          const force = (120 - distP) / 120;
          n.x += (dxp / distP) * force * 0.9;
          n.y += (dyp / distP) * force * 0.9;
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dist = Math.hypot(n.x - m.x, n.y - m.y);
          if (dist < 135) {
            const alpha = (1 - dist / 135) * 0.14;
            ctx.strokeStyle = (n.accent || m.accent)
              ? `rgba(34, 227, 126, ${alpha * 1.45})`
              : `rgba(236, 239, 244, ${alpha})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }

        ctx.fillStyle = n.accent ? 'rgba(34, 227, 126, 0.72)' : 'rgba(236, 239, 244, 0.36)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(drawCanvas);
    };

    if (hero && finePointer) {
      hero.addEventListener('pointermove', (e) => {
        const rect = hero.getBoundingClientRect();
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
      }, { passive: true });
      hero.addEventListener('pointerleave', () => {
        pointer.x = -9999;
        pointer.y = -9999;
      });
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    if ('IntersectionObserver' in window && hero) {
      const heroObserver = new IntersectionObserver((entries) => {
        canvasActive = entries[0].isIntersecting;
        if (canvasActive && !rafId) {
          rafId = requestAnimationFrame(drawCanvas);
        }
      }, { threshold: 0.05 });
      heroObserver.observe(hero);
    } else {
      rafId = requestAnimationFrame(drawCanvas);
    }
  }

  /* HUD Clock */
  const hudClock = $('#hud-clock');
  if (hudClock) {
    const updateClock = () => {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      hudClock.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    };
    updateClock();
    setInterval(updateClock, 1000);
  }

  /* ---------- Custom Cursor ---------- */
  const cursor = $('#cursor');
  const cursorLabel = $('#cursor-label');
  const cursorDot = $('#cursor-dot');

  if (finePointer && !reducedMotion && cursor && cursorDot) {
    document.body.classList.add('has-cursor');
    let cx = window.innerWidth / 2;
    let cy = window.innerHeight / 2;
    let tx = cx;
    let ty = cy;
    let visible = false;

    const loopCursor = () => {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loopCursor);
    };
    requestAnimationFrame(loopCursor);

    document.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      cursorDot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      if (!visible) {
        visible = true;
        cursor.classList.remove('is-hidden');
      }

      const labelTarget = e.target.closest('[data-cursor]');
      if (labelTarget) {
        cursor.classList.add('is-label');
        cursor.classList.remove('is-link');
        if (cursorLabel) cursorLabel.textContent = labelTarget.getAttribute('data-cursor') || 'Aç';
        return;
      }

      cursor.classList.remove('is-label');
      const linkTarget = e.target.closest('a, button, input, textarea, [role="button"]');
      cursor.classList.toggle('is-link', Boolean(linkTarget));
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      visible = false;
      cursor.classList.add('is-hidden');
    });
  }

  /* ---------- Magnetic Buttons ---------- */
  if (finePointer && !reducedMotion) {
    $$('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
        const y = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transform = '';
      });
    });
  }

  /* ---------- Scroll Progress, Header State & Active Nav Indicator ---------- */
  const progressBar = $('#scroll-progress');
  const header = $('#site-header');
  const navLinks = $$('.main-nav__link[data-nav]');
  const navIndicator = $('#nav-indicator');
  const trackedSections = navLinks
    .map((link) => ({ id: link.dataset.nav, link, section: $(`#${link.dataset.nav}`) }))
    .filter((item) => item.section);

  let activeNavId = null;

  function moveNavIndicator(link) {
    if (!navIndicator) return;
    if (!link) {
      navIndicator.classList.remove('is-visible');
      return;
    }
    navIndicator.style.width = `${link.offsetWidth}px`;
    navIndicator.style.transform = `translateX(${link.offsetLeft}px)`;
    navIndicator.classList.add('is-visible');
  }

  function updateScrollState() {
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;

    if (progressBar) {
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 24);
    }

    const probe = scrollY + window.innerHeight * 0.34;
    let current = null;
    for (const item of trackedSections) {
      if (item.section.offsetTop <= probe) {
        current = item;
      }
    }

    const nextId = current ? current.id : null;
    if (nextId !== activeNavId) {
      activeNavId = nextId;
      navLinks.forEach((l) => l.classList.toggle('is-active', l.dataset.nav === activeNavId));
      moveNavIndicator(current ? current.link : null);
    }
  }

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(() => {
        updateScrollState();
        scrollTicking = false;
      });
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    const activeLink = navLinks.find((l) => l.dataset.nav === activeNavId);
    if (activeLink) moveNavIndicator(activeLink);
  }, { passive: true });

  updateScrollState();

  /* ---------- Mobile Menu ---------- */
  const menuToggle = $('#menu-toggle');
  const mobileMenu = $('#mobile-menu');
  const desktopNavMq = window.matchMedia('(min-width: 992px)');

  function setMenuOpen(open, restoreFocus = true) {
    if (!menuToggle || !mobileMenu) return;
    mobileMenu.hidden = !open;
    menuToggle.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('is-menu-open', open);
    if (open) {
      const firstLink = $('a', mobileMenu);
      if (firstLink) firstLink.focus({ preventScroll: true });
    } else if (restoreFocus) {
      menuToggle.focus({ preventScroll: true });
    }
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      setMenuOpen(mobileMenu.hidden);
    });

    $$('a', mobileMenu).forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false, false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileMenu.hidden) {
        setMenuOpen(false);
      }
    });

    desktopNavMq.addEventListener?.('change', (e) => {
      if (e.matches && !mobileMenu.hidden) {
        setMenuOpen(false, false);
      }
    });
  }

  /* ---------- Scroll Reveals ---------- */
  const revealEls = $$('.reveal, .reveal-stagger');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------- Skill Card Spotlight ---------- */
  if (finePointer) {
    $$('[data-spotlight]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--sx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--sy', `${(e.clientY - rect.top).toFixed(1)}px`);
      }, { passive: true });
    });
  }

  /* ---------- Tech-Tag Cross-Highlighting ---------- */
  const tagLabels = {
    c: 'C',
    javascript: 'JavaScript',
    sql: 'SQL',
    html: 'HTML',
    css: 'CSS',
    bootstrap: 'Bootstrap',
    sqlite: 'SQLite',
    relational: 'İlişkisel Veritabanı Tasarımı',
    github: 'GitHub',
    render: 'Render',
    nodejs: 'Node.js',
    express: 'Express',
    rest: "REST API'leri",
    auth: 'Kimlik Doğrulama',
    rbac: 'Rol Tabanlı Erişim'
  };

  const techButtons = $$('.tech-tag[data-tag]');
  const filterTargets = $$('article.project[data-tags], .tech-host[data-tags]');
  const focusBar = $('#focus-bar');
  const focusName = $('#focus-name');
  const focusCount = $('#focus-count');
  const focusClear = $('#focus-clear');
  const projectsSection = $('#projects');
  let activeTag = null;

  function applyTagFilter(tag, scrollToProjects = false) {
    activeTag = activeTag === tag ? null : tag;

    techButtons.forEach((btn) => {
      const match = Boolean(activeTag && btn.dataset.tag === activeTag);
      btn.classList.toggle('is-active', match);
      btn.setAttribute('aria-pressed', String(match));
    });

    if (!activeTag) {
      filterTargets.forEach((el) => {
        el.classList.remove('is-match', 'is-dim');
      });
      if (focusBar) focusBar.hidden = true;
      return;
    }

    let matchCount = 0;
    filterTargets.forEach((el) => {
      const tags = (el.dataset.tags || '').split(/\s+/).filter(Boolean);
      const isMatch = tags.includes(activeTag);
      el.classList.toggle('is-match', isMatch);
      el.classList.toggle('is-dim', !isMatch);
      if (isMatch) matchCount += 1;
    });

    if (focusBar) {
      if (focusName) focusName.textContent = tagLabels[activeTag] || activeTag;
      if (focusCount) {
        focusCount.textContent = `· ${matchCount} kayıt`;
      }
      focusBar.hidden = false;
    }

    if (scrollToProjects && projectsSection) {
      projectsSection.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }

  techButtons.forEach((btn) => {
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', () => {
      const inSkills = Boolean(btn.closest('#skills'));
      applyTagFilter(btn.dataset.tag, inSkills);
    });
  });

  if (focusClear) {
    focusClear.addEventListener('click', () => applyTagFilter(activeTag, false));
  }

  /* ---------- Case Study Dialog ---------- */
  const caseDialog = $('#case-dialog');
  const caseClose = $('#case-close');
  const caseNum = $('#case-num');
  const caseStatus = $('#case-status');
  const caseTitle = $('#case-title');
  const caseSubtitle = $('#case-subtitle');
  const caseContent = $('#case-content');
  const caseStack = $('#case-stack');
  const caseActions = $('#case-actions');
  let lastTrigger = null;

  function openCaseDialog(projectId, triggerEl) {
    if (!caseDialog) return;
    const projectEl = $(`article[data-project="${projectId}"]`);
    if (!projectEl) return;

    lastTrigger = triggerEl || document.activeElement;

    const numEl = $('.project__num', projectEl);
    const statusEl = $('.status', projectEl);
    const titleEl = $('.project__title', projectEl);
    const subEl = titleEl ? $('small', titleEl) : null;
    const tpl = $('template.case-template', projectEl);
    const stackEl = $('.stack-list', projectEl);
    const actionsEl = $('.project__actions', projectEl);

    if (caseNum) caseNum.textContent = numEl ? numEl.textContent : '';
    if (caseStatus) {
      caseStatus.innerHTML = '';
      if (statusEl) caseStatus.appendChild(statusEl.cloneNode(true));
    }
    if (caseTitle && titleEl) {
      const cloneTitle = titleEl.cloneNode(true);
      const cloneSub = $('small', cloneTitle);
      if (cloneSub) cloneSub.remove();
      caseTitle.textContent = cloneTitle.textContent.trim();
    }
    if (caseSubtitle) {
      caseSubtitle.textContent = subEl ? subEl.textContent.trim() : '';
      caseSubtitle.hidden = !subEl;
    }
    if (caseContent) {
      caseContent.innerHTML = '';
      if (tpl) caseContent.appendChild(tpl.content.cloneNode(true));
    }
    if (caseStack) {
      caseStack.innerHTML = '';
      if (stackEl) {
        const clonedStack = stackEl.cloneNode(true);
        $$('button.tech-tag', clonedStack).forEach((btn) => {
          btn.addEventListener('click', () => {
            caseDialog.close();
            applyTagFilter(btn.dataset.tag, true);
          });
        });
        caseStack.appendChild(clonedStack);
      }
    }
    if (caseActions) {
      caseActions.innerHTML = '';
      if (actionsEl) {
        Array.from(actionsEl.children).forEach((child) => {
          if (!child.hasAttribute('data-open-case')) {
            caseActions.appendChild(child.cloneNode(true));
          }
        });
      }
    }

    document.body.classList.add('is-modal-open');
    if (typeof caseDialog.showModal === 'function') {
      caseDialog.showModal();
    } else {
      caseDialog.setAttribute('open', '');
    }
  }

  $$('[data-open-case]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openCaseDialog(btn.getAttribute('data-open-case'), btn);
    });
  });

  const mobileProjectMq = window.matchMedia('(max-width: 991.98px)');

  $$('article.project[data-project]').forEach((projectEl) => {
    const bodyEl = $('.project__body', projectEl);
    const projectId = projectEl.getAttribute('data-project');
    if (!bodyEl || !projectId) return;

    bodyEl.addEventListener('click', (e) => {
      if (!mobileProjectMq.matches) return;
      if (e.target.closest('a, button, input, textarea, [data-open-case]')) return;
      if (window.getSelection && window.getSelection().toString()) return;
      const fallbackTrigger = $('.btn-text[data-open-case]', projectEl) || bodyEl;
      openCaseDialog(projectId, fallbackTrigger);
    });
  });

  if (caseDialog) {
    const onDialogClose = () => {
      document.body.classList.remove('is-modal-open');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    };

    if (caseClose) {
      caseClose.addEventListener('click', () => caseDialog.close());
    }

    caseDialog.addEventListener('click', (e) => {
      if (e.target === caseDialog) caseDialog.close();
    });

    caseDialog.addEventListener('close', onDialogClose);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeTag && (!caseDialog || !caseDialog.open)) {
      applyTagFilter(activeTag, false);
    }
  });

  /* ---------- Copy Email ---------- */
  const copyBtn = $('#copy-email');
  if (copyBtn) {
    const copyLabel = $('.copy-label', copyBtn);
    let copyTimer = null;

    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.dataset.email || 'hsynyesil09@gmail.com';
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
        } else {
          const ta = document.createElement('textarea');
          ta.value = email;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        copyBtn.classList.add('is-copied');
        if (copyLabel) copyLabel.textContent = 'Kopyalandı';
        showToast('E-posta panoya kopyalandı');
        clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          if (copyLabel) copyLabel.textContent = 'E-postayı kopyala';
        }, 2200);
      } catch {
        showToast(`E-posta: ${email}`);
      }
    });
  }

  /* ---------- Contact Form (FormSubmit) ---------- */
  const form = $('#contact-form');
  if (form) {
    const nameInput = $('#cf-name');
    const emailInput = $('#cf-email');
    const msgInput = $('#cf-message');
    const honeyInput = $('input[name="_honey"]', form);
    const nameErr = $('#cf-name-error');
    const emailErr = $('#cf-email-error');
    const msgErr = $('#cf-message-error');
    const statusEl = $('#cf-status');
    const submitBtn = $('button[type="submit"]', form);
    const submitLabel = submitBtn ? $('span', submitBtn) : null;

    const setError = (input, errEl, message) => {
      if (!input || !errEl) return;
      input.classList.toggle('is-invalid', Boolean(message));
      input.setAttribute('aria-invalid', String(Boolean(message)));
      errEl.textContent = message || '';
    };

    [
      [nameInput, nameErr],
      [emailInput, emailErr],
      [msgInput, msgErr]
    ].forEach(([input, errEl]) => {
      if (input) {
        input.addEventListener('input', () => setError(input, errEl, ''));
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (honeyInput && honeyInput.value.trim()) return;
      if (submitBtn?.disabled) return;

      if (statusEl) {
        statusEl.textContent = '';
        statusEl.classList.remove('is-error');
      }

      const name = (nameInput?.value || '').trim();
      const email = (emailInput?.value || '').trim();
      const message = (msgInput?.value || '').trim();
      let valid = true;

      if (!name) {
        setError(nameInput, nameErr, 'Lütfen adınızı girin.');
        valid = false;
      }
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError(emailInput, emailErr, 'Lütfen geçerli bir e-posta adresi girin.');
        valid = false;
      }
      if (message.length < 10) {
        setError(msgInput, msgErr, 'Lütfen en az 10 karakter yazın.');
        valid = false;
      }

      if (!valid) {
        const firstInvalid = $('.is-invalid', form);
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = 'Gönderiliyor...';
      if (statusEl) statusEl.textContent = 'Mesajınız gönderiliyor...';

      try {
        const res = await fetch('https://formsubmit.co/ajax/hsynyesil09@gmail.com', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            name,
            email,
            message,
            _subject: `Portfolyo iletişim mesajı — ${name}`,
            _replyto: email,
            _template: 'table',
            _captcha: 'false'
          })
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok && (data.success === true || data.success === 'true')) {
          form.reset();
          if (statusEl) {
            statusEl.textContent = 'Mesajınız iletildi. En kısa sürede dönüş yapacağım.';
          }
          showToast('Mesajınız gönderildi');
        } else {
          if (statusEl) {
            statusEl.classList.add('is-error');
            if (String(data.message || '').toLowerCase().includes('activat')) {
              statusEl.textContent = 'Form aktivasyonu gerekiyor — gelen kutunuzdaki FormSubmit onay bağlantısına tıklayın.';
            } else {
              statusEl.textContent = 'Mesaj gönderilemedi. Doğrudan hsynyesil09@gmail.com adresine yazabilirsiniz.';
            }
          }
          showToast('Gönderim başarısız oldu');
        }
      } catch {
        if (statusEl) {
          statusEl.classList.add('is-error');
          if (window.location.protocol === 'file:') {
            statusEl.textContent = 'Form yerel dosya (file://) üzerinden gönderilemez; site yayındayken veya yerel sunucuda çalışır.';
          } else {
            statusEl.textContent = 'Bağlantı hatası oluştu. Doğrudan hsynyesil09@gmail.com adresine yazabilirsiniz.';
          }
        }
        showToast('Bağlantı hatası');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitLabel) submitLabel.textContent = 'Mesaj gönder';
      }
    });
  }

  /* ---------- Footer Year ---------- */
  const yearEl = $('#year');
  if (yearEl) {
    yearEl.textContent = String(Math.max(2026, new Date().getFullYear()));
  }

  /* ---------- Desktop-Only Playful Hero Name Physics ---------- */
  function initHeroNamePhysics() {
    if (!heroTitle || !hero || reducedMotion) return;
    const desktopMq = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 992px)');
    const items = $$('.char', heroTitle).map((outer) => {
      const inner = $('.char__inner', outer);
      return inner
        ? {
            outer,
            inner,
            tx: 0,
            ty: 0,
            rot: 0,
            skew: 0,
            sx: 1,
            sy: 1,
            vtx: 0,
            vty: 0,
            vrot: 0,
            vskew: 0,
            vsx: 0,
            vsy: 0,
            hf: 0
          }
        : null;
    }).filter(Boolean);

    if (!items.length) return;

    const RADIUS = 165;
    const STIFFNESS = 0.16;
    const DAMPING = 0.72;
    let pointerActive = false;
    let mx = -9999;
    let my = -9999;
    let rafId = 0;

    function resetAll() {
      pointerActive = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      items.forEach((s) => {
        s.tx = 0;
        s.ty = 0;
        s.rot = 0;
        s.skew = 0;
        s.sx = 1;
        s.sy = 1;
        s.vtx = 0;
        s.vty = 0;
        s.vrot = 0;
        s.vskew = 0;
        s.vsx = 0;
        s.vsy = 0;
        s.hf = 0;
        s.inner.style.transform = '';
        s.inner.style.removeProperty('--hf');
      });
    }

    function tick() {
      rafId = 0;
      if (!desktopMq.matches) {
        resetAll();
        return;
      }

      let activeCount = 0;
      let settled = true;

      for (let i = 0; i < items.length; i++) {
        const s = items[i];
        let tTx = 0;
        let tTy = 0;
        let tRot = 0;
        let tSkew = 0;
        let tSx = 1;
        let tSy = 1;
        let tHf = 0;

        if (pointerActive) {
          const r = s.outer.getBoundingClientRect();
          const cx = r.left + r.width * 0.5;
          const cy = r.top + r.height * 0.5;
          const dx = cx - mx;
          const dy = cy - my;
          const d = Math.hypot(dx, dy);
          if (d < RADIUS) {
            activeCount += 1;
            const f = Math.pow(1 - d / RADIUS, 2);
            const nx = dx / (d || 1);
            const ny = dy / (d || 1);
            const clDx = Math.max(-1, Math.min(1, dx / RADIUS));
            tTx = nx * f * 18;
            tTy = ny * f * 14 - f * 9;
            tSkew = -clDx * f * 20;
            tRot = clDx * f * 14;
            tSx = 1 + f * 0.14;
            tSy = 1 - f * 0.1 + Math.max(0, -dy / RADIUS) * f * 0.16;
            tHf = f;
          }
        }

        s.vtx = (s.vtx + (tTx - s.tx) * STIFFNESS) * DAMPING;
        s.vty = (s.vty + (tTy - s.ty) * STIFFNESS) * DAMPING;
        s.vrot = (s.vrot + (tRot - s.rot) * STIFFNESS) * DAMPING;
        s.vskew = (s.vskew + (tSkew - s.skew) * STIFFNESS) * DAMPING;
        s.vsx = (s.vsx + (tSx - s.sx) * STIFFNESS) * DAMPING;
        s.vsy = (s.vsy + (tSy - s.sy) * STIFFNESS) * DAMPING;

        s.tx += s.vtx;
        s.ty += s.vty;
        s.rot += s.vrot;
        s.skew += s.vskew;
        s.sx += s.vsx;
        s.sy += s.vsy;
        s.hf += (tHf - s.hf) * 0.22;

        const moving =
          Math.abs(s.tx - tTx) > 0.04 ||
          Math.abs(s.ty - tTy) > 0.04 ||
          Math.abs(s.rot - tRot) > 0.04 ||
          Math.abs(s.skew - tSkew) > 0.04 ||
          Math.abs(s.sx - tSx) > 0.002 ||
          Math.abs(s.sy - tSy) > 0.002 ||
          Math.abs(s.vtx) > 0.04 ||
          Math.abs(s.vty) > 0.04 ||
          Math.abs(s.vrot) > 0.04 ||
          Math.abs(s.vskew) > 0.04;

        if (moving) {
          settled = false;
        }

        if (tHf === 0 && !moving && !pointerActive) {
          s.tx = 0;
          s.ty = 0;
          s.rot = 0;
          s.skew = 0;
          s.sx = 1;
          s.sy = 1;
          s.hf = 0;
          s.inner.style.transform = '';
          s.inner.style.removeProperty('--hf');
        } else if (
          Math.abs(s.tx) > 0.01 ||
          Math.abs(s.ty) > 0.01 ||
          Math.abs(s.rot) > 0.01 ||
          Math.abs(s.skew) > 0.01 ||
          Math.abs(s.sx - 1) > 0.001 ||
          Math.abs(s.sy - 1) > 0.001 ||
          s.hf > 0.002
        ) {
          s.inner.style.transform = `translate3d(${s.tx.toFixed(2)}px, ${s.ty.toFixed(2)}px, 0) rotate(${s.rot.toFixed(2)}deg) skewX(${s.skew.toFixed(2)}deg) scale(${s.sx.toFixed(3)}, ${s.sy.toFixed(3)})`;
          s.inner.style.setProperty('--hf', s.hf.toFixed(3));
        } else {
          s.inner.style.transform = '';
          s.inner.style.removeProperty('--hf');
        }
      }

      if (!settled || (pointerActive && activeCount > 0)) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function wake() {
      if (!rafId && desktopMq.matches) {
        rafId = requestAnimationFrame(tick);
      }
    }

    hero.addEventListener('pointermove', (e) => {
      if (!desktopMq.matches || !heroTitle.classList.contains('is-hero-ready')) return;
      mx = e.clientX;
      my = e.clientY;
      pointerActive = true;
      wake();
    }, { passive: true });

    hero.addEventListener('pointerleave', () => {
      if (!pointerActive) return;
      pointerActive = false;
      wake();
    });

    heroTitle.addEventListener('pointerdown', (e) => {
      if (!desktopMq.matches || !heroTitle.classList.contains('is-hero-ready')) return;
      const cx0 = e.clientX;
      const cy0 = e.clientY;
      items.forEach((s) => {
        const r = s.outer.getBoundingClientRect();
        const dx = r.left + r.width * 0.5 - cx0;
        const dy = r.top + r.height * 0.5 - cy0;
        const d = Math.hypot(dx, dy);
        if (d < RADIUS) {
          const f = Math.pow(1 - d / RADIUS, 1.5);
          s.vty -= 9 * f;
          s.vrot += (dx >= 0 ? 1 : -1) * 14 * f;
          s.vsx += 0.16 * f;
          s.vsy -= 0.14 * f;
        }
      });
      wake();
    });

    desktopMq.addEventListener?.('change', () => {
      if (!desktopMq.matches) resetAll();
    });
  }

  initHeroNamePhysics();
})();
