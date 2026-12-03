(() => {
  // Supabase configuration (SpaceboxMods project)
  const SUPABASE_URL = 'https://itczeydsawcoilmuocua.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_BZ83Oh_sM1waP2MxlCxAbg_kJBvOiw8';

async function fetchDownloadCount(modId) {
    try {
      const response = await fetch(
        `${SUPABASE_URL}/rest/v1/mod_downloads?select=download_count&mod_id=eq.${encodeURIComponent(modId)}`,
        {
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`, // Required for table reads under RLS
          },
        }
      );
      if (!response.ok) return 0;
      const data = await response.json();
      return data.length > 0 ? data[0].download_count : 0;
    } catch (error) {
      console.error('Failed to fetch download count:', error);
      return 0;
    }
  }

  async function incrementDownloadCount(modId) {
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/increment_download`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ target_mod_id: modId }),
      });

      if (!response.ok) {
        console.error('Failed to increment download count');
        return null;
      }

      return await fetchDownloadCount(modId);
    } catch (error) {
      console.error('Failed to increment download count:', error);
      return null;
    }
  }

  const initThemeToggle = () => {
    const STORAGE_KEY = 'theme';
    const DARK_THEME = 'dark';
    const LIGHT_THEME = 'light';

    const root = document.documentElement;
    const toggleButton = document.getElementById('theme-toggle');

    if (!toggleButton) {
      return;
    }

    const getStoredTheme = () => {
      try {
        return localStorage.getItem(STORAGE_KEY);
      } catch (error) {
        return null;
      }
    };

    const saveTheme = (theme) => {
      try {
        localStorage.setItem(STORAGE_KEY, theme);
      } catch (error) {
        // Ignore storage errors when localStorage is unavailable.
      }
    };

    const applyTheme = (theme) => {
      const isDark = theme === DARK_THEME;

      if (isDark) {
        root.setAttribute('data-theme', DARK_THEME);
      } else {
        root.removeAttribute('data-theme');
      }

      const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';
      toggleButton.setAttribute('aria-pressed', String(isDark));
      toggleButton.setAttribute('aria-label', label);
      toggleButton.setAttribute('title', label);
    };

    const initialTheme =
      getStoredTheme() === LIGHT_THEME ? LIGHT_THEME : DARK_THEME;
    applyTheme(initialTheme);

    toggleButton.addEventListener('click', () => {
      const isCurrentlyDark = root.getAttribute('data-theme') === DARK_THEME;
      const nextTheme = isCurrentlyDark ? LIGHT_THEME : DARK_THEME;
      applyTheme(nextTheme);
      saveTheme(nextTheme);
    });
  };

  const initModModal = () => {
    const modal = document.getElementById('mod-modal');
    const modalImage = document.getElementById('mod-modal-image');
    const modalTitle = document.getElementById('mod-modal-title');
    const modalDescription = document.getElementById('mod-modal-description');
    const closeButton = modal ? modal.querySelector('.mod-modal-close') : null;
    const downloadButton = modal ? modal.querySelector('.mod-modal-download') : null;
    const downloadsCountEl = modal ? modal.querySelector('#mod-downloads-count') : null;
    const modsGrid = document.querySelector('.mods-grid');

    if (
      !modal ||
      !modalImage ||
      !modalTitle ||
      !modalDescription ||
      !closeButton ||
      !downloadButton ||
      !downloadsCountEl ||
      !modsGrid
    ) {
      return;
    }

    let lastFocusedElement = null;
    let currentModId = null;

    const enhanceCards = () => {
      modsGrid.querySelectorAll('.mod-card').forEach((card) => {
        if (!card.hasAttribute('tabindex')) {
          card.setAttribute('tabindex', '0');
        }
        if (!card.hasAttribute('role')) {
          card.setAttribute('role', 'button');
        }
        if (!card.hasAttribute('aria-haspopup')) {
          card.setAttribute('aria-haspopup', 'dialog');
        }
      });
    };

    const openModalForCard = (card) => {
      const cardImage = card.querySelector('.mod-card-image');
      const cardTitle = card.querySelector('.mod-card-title');
      const cardDescription = card.querySelector('.mod-card-description');

      if (cardImage) {
        modalImage.src = cardImage.getAttribute('src') || '';
        modalImage.alt = cardImage.getAttribute('alt') || '';
      } else {
        modalImage.removeAttribute('src');
        modalImage.alt = '';
      }

      modalTitle.textContent = cardTitle ? cardTitle.textContent.trim() : '';
      modalDescription.textContent = cardDescription
        ? cardDescription.textContent.trim()
        : '';

      const cardDownloadUrl = card.getAttribute('data-download-url') || '';
      downloadButton.setAttribute('data-download-url', cardDownloadUrl);
      if (cardDownloadUrl) {
        downloadButton.removeAttribute('disabled');
        downloadButton.textContent = 'Download';
      } else {
        downloadButton.setAttribute('disabled', '');
        downloadButton.textContent = 'Download (coming soon)';
      }

      const cardModId = card.getAttribute('data-mod-id');
      currentModId = cardModId || null;
      if (cardModId && downloadsCountEl) {
        downloadsCountEl.textContent = '…';
        fetchDownloadCount(cardModId).then((count) => {
          downloadsCountEl.textContent = count;
        });
      } else {
        downloadsCountEl.textContent = '0';
      }

      lastFocusedElement = document.activeElement;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
      closeButton.focus();
    };

    const closeModal = () => {
      if (!modal.classList.contains('is-open')) {
        return;
      }

      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');

      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }
      lastFocusedElement = null;
    };

    const getFocusableElements = () =>
      Array.from(
        modal.querySelectorAll(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
        )
      );

    enhanceCards();

    modsGrid.addEventListener('click', (event) => {
      const card = event.target.closest('.mod-card');
      if (card) {
        openModalForCard(card);
      }
    });

    modsGrid.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') {
        return;
      }

      const card = event.target.closest('.mod-card');
      if (card) {
        event.preventDefault();
        openModalForCard(card);
      }
    });

    modal.addEventListener('click', (event) => {
      if (event.target.closest('[data-close-modal]')) {
        closeModal();
      }
    });

    downloadButton.addEventListener('click', async (event) => {
      event.preventDefault();
      const url = downloadButton.getAttribute('data-download-url');
      if (!url) {
        return;
      }

      const a = document.createElement('a');
      a.href = url;
      a.download = '';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      if (currentModId && downloadsCountEl) {
        const newCount = await incrementDownloadCount(currentModId);
        if (newCount !== null) {
          downloadsCountEl.textContent = newCount;
        }
      }
    });

    document.addEventListener('keydown', (event) => {
      if (!modal.classList.contains('is-open')) {
        return;
      }

      if (event.key === 'Escape') {
        closeModal();
        return;
      }

      if (event.key === 'Tab') {
        const focusable = getFocusableElements();
        if (focusable.length === 0) {
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  };

  const initNavHighlight = () => {
    const navLinks = Array.from(document.querySelectorAll('.main-nav .nav-link'));

    if (navLinks.length === 0) {
      return;
    }

    const setActiveLink = (sectionId) => {
      navLinks.forEach((link) => {
        const isActive = link.getAttribute('href') === `#${sectionId}`;
        link.classList.toggle('active', isActive);

        if (isActive) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    const sectionIdFromHash = (hash) => {
      const sectionId = (hash || '').replace(/^#/, '');
      return document.getElementById(sectionId) ? sectionId : null;
    };

    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        const sectionId = sectionIdFromHash(link.getAttribute('href'));
        if (sectionId) {
          setActiveLink(sectionId);
        }
      });
    });

    window.addEventListener('hashchange', () => {
      const sectionId = sectionIdFromHash(window.location.hash);
      if (sectionId) {
        setActiveLink(sectionId);
      }
    });

    const initialSection = sectionIdFromHash(window.location.hash);
    if (initialSection) {
      setActiveLink(initialSection);
    }
  };

  initThemeToggle();
  initModModal();
  initNavHighlight();
})();