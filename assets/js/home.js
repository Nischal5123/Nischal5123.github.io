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
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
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
    // Keep swipes over the news available for page scrolling; only this control scrolls the list.
    const newsBrowser = newsScroll.closest('.news-browser');
    const newsSlider = newsBrowser.querySelector('.news-slider');
    let dragOffset = null;
    let thumbHeight = 44;
    const maxNewsScroll = () => Math.max(0, newsScroll.scrollHeight - newsScroll.clientHeight);

    function syncNewsSlider() {
      const maximum = maxNewsScroll();
      const progress = maximum ? newsScroll.scrollTop / maximum : 0;
      thumbHeight = Math.min(newsSlider.clientHeight, Math.max(44, newsSlider.clientHeight * newsScroll.clientHeight / newsScroll.scrollHeight));
      newsSlider.style.setProperty('--thumb-height', thumbHeight + 'px');
      newsSlider.style.setProperty('--thumb-top', progress * (newsSlider.clientHeight - thumbHeight) + 'px');
      newsSlider.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
      newsSlider.setAttribute('aria-valuetext', Math.round(progress * 100) + '% through recent news');
    }

    function sizeNews() {
      const visibleCount = Number(newsScroll.dataset.visibleCount) || 5;
      const lastVisibleUpdate = newsList.children[Math.min(visibleCount - 1, newsList.children.length - 1)];
      if (lastVisibleUpdate) {
        const hasOlderNews = newsList.children.length > visibleCount;
        newsBrowser.classList.toggle('is-active', hasOlderNews);
        newsSlider.hidden = !hasOlderNews;
        const height = lastVisibleUpdate.getBoundingClientRect().bottom - newsList.getBoundingClientRect().top;
        newsScroll.style.maxHeight = hasOlderNews ? Math.ceil(height) + 'px' : '';
        syncNewsSlider();
      }
    }

    function dragNews(event) {
      const track = newsSlider.getBoundingClientRect();
      const travel = track.height - thumbHeight;
      const progress = travel > 0 ? (event.clientY - track.top - dragOffset) / travel : 0;
      newsScroll.scrollTop = Math.max(0, Math.min(1, progress)) * maxNewsScroll();
      syncNewsSlider();
    }

    newsSlider.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      const thumb = newsSlider.querySelector('.news-slider-thumb').getBoundingClientRect();
      dragOffset = event.clientY >= thumb.top && event.clientY <= thumb.bottom ? event.clientY - thumb.top : thumbHeight / 2;
      newsSlider.focus({ preventScroll: true });
      newsSlider.setPointerCapture(event.pointerId);
      dragNews(event);
    });
    newsSlider.addEventListener('pointermove', event => {
      if (dragOffset !== null) dragNews(event);
    });
    newsSlider.addEventListener('lostpointercapture', () => { dragOffset = null; });
    newsSlider.addEventListener('keydown', event => {
      const steps = { ArrowDown: 48, ArrowUp: -48, PageDown: newsScroll.clientHeight, PageUp: -newsScroll.clientHeight };
      if (event.key === 'Home') newsScroll.scrollTop = 0;
      else if (event.key === 'End') newsScroll.scrollTop = maxNewsScroll();
      else if (event.key in steps) newsScroll.scrollTop += steps[event.key];
      else return;
      event.preventDefault();
      syncNewsSlider();
    });
    newsSlider.addEventListener('wheel', event => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? newsScroll.clientHeight : 1;
      newsScroll.scrollTop += event.deltaY * unit;
      syncNewsSlider();
    }, { passive: false });
    newsScroll.addEventListener('scroll', syncNewsSlider, { passive: true });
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
