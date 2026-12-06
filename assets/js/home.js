(() => {
  'use strict';

  const themeToggle = document.querySelector('.theme-toggle');
  if (themeToggle) {
    function setTheme(theme) {
      document.documentElement.dataset.theme = theme;
      const isDark = theme === 'dark';
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
      document.querySelector('meta[name="theme-color"]').content = isDark ? '#10151f' : '#ffffff';
    }
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
    themeToggle.hidden = false;
    themeToggle.addEventListener('click', () => {
      const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      setTheme(theme);
      try { localStorage.setItem('theme', theme); } catch (_) {}
    });
  }

  const navLinks = [...document.querySelectorAll('nav a[href^="#"]')];
  const sections = [...document.querySelectorAll('[data-section]')];
  const header = document.querySelector('.site-header');
  let scheduled = false;

  function updateNavigation() {
    const offset = header.getBoundingClientRect().height + 36;
    let current = sections[0];
    sections.forEach(section => {
      if (section.getBoundingClientRect().top <= offset) current = section;
    });
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8) {
      current = sections[sections.length - 1];
    }
    navLinks.forEach(link => {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scheduled = false;
  }

  function scheduleNavigation() {
    if (!scheduled) {
      scheduled = true;
      window.requestAnimationFrame(updateNavigation);
    }
  }
  window.addEventListener('scroll', scheduleNavigation, { passive: true });
  window.addEventListener('resize', scheduleNavigation);
  window.addEventListener('load', scheduleNavigation);
  updateNavigation();

  const newsScroll = document.querySelector('.news-scroll');
  if (newsScroll) {
    const newsList = newsScroll.querySelector('.news-list');
    function sizeNews() {
      const visibleCount = Number(newsScroll.dataset.visibleCount) || 5;
      const lastVisibleUpdate = newsList.children[Math.min(visibleCount - 1, newsList.children.length - 1)];
      if (lastVisibleUpdate) {
        const height = lastVisibleUpdate.getBoundingClientRect().bottom - newsList.getBoundingClientRect().top;
        newsScroll.style.maxHeight = Math.ceil(height) + 'px';
      }
    }
    sizeNews();
    window.addEventListener('resize', sizeNews);
    window.addEventListener('load', sizeNews);
    if ('ResizeObserver' in window) new ResizeObserver(sizeNews).observe(newsList);
  }

  document.querySelectorAll('.bibtex-toggle').forEach(link => {
    const citation = document.getElementById(link.getAttribute('aria-controls'));
    const initiallyOpen = window.location.hash === link.hash;
    citation.hidden = !initiallyOpen;
    citation.classList.toggle('is-open', initiallyOpen);
    link.setAttribute('aria-expanded', String(initiallyOpen));
    citation.querySelector('.copy-citation').hidden = false;

    link.addEventListener('click', event => {
      event.preventDefault();
      const open = link.getAttribute('aria-expanded') !== 'true';
      citation.hidden = !open;
      citation.classList.toggle('is-open', open);
      link.setAttribute('aria-expanded', String(open));
      if (!open && window.location.hash === link.hash) {
        window.history.replaceState(null, '', '#' + link.closest('.project').id);
      }
    });
  });

  // Support bookmarked citation links and the browser's back/forward navigation.
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(window.location.hash.slice(1));
    if (!target || !target.classList.contains('citation')) return;
    target.hidden = false;
    target.classList.add('is-open');
    document.querySelector('[aria-controls="' + target.id + '"]').setAttribute('aria-expanded', 'true');
    target.scrollIntoView();
  });

  document.querySelectorAll('.copy-citation').forEach(button => {
    button.addEventListener('click', async () => {
      const code = button.closest('.citation').querySelector('code');
      const status = document.getElementById('copy-status');
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = 'Copied';
        status.textContent = 'BibTeX copied to clipboard.';
        window.setTimeout(() => { button.textContent = 'Copy'; }, 1800);
      } catch (_) {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Citation selected. Use your device’s copy command to copy it.';
      }
    });
  });
})();
