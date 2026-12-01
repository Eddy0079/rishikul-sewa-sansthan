/* Rishikul Sewa Sansthan — interactions (all client-side) */
(function () {
  'use strict';

  /* ---------- Hero slider ---------- */
  var heroSlider = document.getElementById('heroSlider');
  if (heroSlider) {
    var heroSlides = heroSlider.querySelectorAll('.hero-slide');
    var heroDotsWrap = document.getElementById('heroDots');
    var heroPrev = document.getElementById('heroPrev');
    var heroNext = document.getElementById('heroNext');
    var heroIdx = 0, heroTimer = null;
    var heroCounter = null;
    if (heroSlides.length > 12) {
      heroCounter = document.createElement('span');
      heroCounter.className = 'hero-counter';
      heroDotsWrap.appendChild(heroCounter);
    } else {
      heroSlides.forEach(function (_, i) {
        var d = document.createElement('button');
        d.className = 'hero-dot' + (i === 0 ? ' active' : '');
        d.setAttribute('aria-label', 'Show photo ' + (i + 1) + ' of ' + heroSlides.length);
        d.addEventListener('click', function () { heroGo(i); heroRestart(); });
        heroDotsWrap.appendChild(d);
      });
    }
    var heroDots = heroDotsWrap.querySelectorAll('.hero-dot');
    function heroGo(i) {
      heroIdx = (i + heroSlides.length) % heroSlides.length;
      heroSlides.forEach(function (s, j) { s.classList.toggle('active', j === heroIdx); });
      heroDots.forEach(function (d, j) { d.classList.toggle('active', j === heroIdx); });
      if (heroCounter) heroCounter.textContent = (heroIdx + 1) + ' / ' + heroSlides.length;
    }
    if (heroCounter) heroCounter.textContent = '1 / ' + heroSlides.length;
    function heroRestart() {
      clearInterval(heroTimer);
      heroTimer = setInterval(function () { heroGo(heroIdx + 1); }, 5000);
    }
    if (heroPrev) heroPrev.addEventListener('click', function () { heroGo(heroIdx - 1); heroRestart(); });
    if (heroNext) heroNext.addEventListener('click', function () { heroGo(heroIdx + 1); heroRestart(); });
    heroSlider.addEventListener('mouseenter', function () { clearInterval(heroTimer); });
    heroSlider.addEventListener('mouseleave', heroRestart);
    heroRestart();
  }

  /* ---------- Animated stat counters ---------- */
  var statNums = document.querySelectorAll('.stat-num');
  if (statNums.length) {
    if ('IntersectionObserver' in window) {
      var sio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target;
          sio.unobserve(el);
          var target = parseInt(el.getAttribute('data-count'), 10) || 0;
          var start = null;
          el.textContent = '0';
          function step(ts) {
            if (!start) start = ts;
            var p = Math.min(1, (ts - start) / 900);
            el.textContent = Math.round(target * p);
            if (p < 1) requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        });
      }, { threshold: 0.4 });
      statNums.forEach(function (el) { sio.observe(el); });
    }
    // no-JS / no-IntersectionObserver: numbers already in the HTML stay as-is
  }

  /* ---------- Mobile nav ---------- */
  var navToggle = document.getElementById('navToggle');
  var mainNav = document.getElementById('mainNav');
  if (navToggle && mainNav) {
    navToggle.addEventListener('click', function () {
      var open = mainNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.textContent = open ? '✕' : '☰';
    });
    mainNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        mainNav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.textContent = '☰';
      });
    });
  }

  /* ---------- Accordions (therapies + FAQ) ---------- */
  document.querySelectorAll('.accordion').forEach(function (acc) {
    acc.querySelectorAll('.acc-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.acc-item');
        var wasOpen = item.classList.contains('open');
        // close siblings in the same accordion, then toggle this one
        acc.querySelectorAll('.acc-item.open').forEach(function (i) {
          i.classList.remove('open');
          i.querySelector('.acc-btn').setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          item.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  });

  /* ---------- Gallery filters ---------- */
  var filterBtns = document.querySelectorAll('.filter-btn');
  var items = Array.prototype.slice.call(document.querySelectorAll('.g-item'));
  var statusEl = document.getElementById('filterStatus');
  var labels = { all: 'all', grounds: 'Grounds', yoga: 'Yoga & Meditation', activities: 'Activities', spiritual: 'Spiritual', care: 'Care' };

  function applyFilter(filter) {
    var shown = 0;
    items.forEach(function (it) {
      var show = filter === 'all' || it.getAttribute('data-cat') === filter;
      it.classList.toggle('hidden', !show);
      if (show) shown++;
    });
    filterBtns.forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-filter') === filter);
    });
    if (statusEl) {
      statusEl.textContent = filter === 'all'
        ? 'Showing all ' + items.length + ' photos'
        : 'Showing ' + shown + ' photo' + (shown === 1 ? '' : 's') + ' — ' + labels[filter];
    }
  }
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { applyFilter(btn.getAttribute('data-filter')); });
  });

  /* ---------- Lightbox (gallery + every other photo on the page) ---------- */
  var lightbox = document.getElementById('lightbox');
  var lbImg = document.getElementById('lbImg');
  var lbCaption = document.getElementById('lbCaption');
  var lbCounter = document.getElementById('lbCounter');
  var lbClose = document.getElementById('lbClose');
  var lbPrev = document.getElementById('lbPrev');
  var lbNext = document.getElementById('lbNext');
  // Standalone clickable photos: any element carrying [data-lb]
  var standaloneEls = Array.prototype.slice.call(document.querySelectorAll('[data-lb]'));
  var activeSlides = []; // [{src, alt, caption}] for the list currently open
  var currentIndex = 0;

  function slideFromGalleryItem(item) {
    var img = item.querySelector('img');
    var btn = item.querySelector('.g-btn');
    return { src: img.getAttribute('src'), alt: img.getAttribute('alt') || '', caption: btn ? (btn.getAttribute('data-caption') || '') : '' };
  }
  function slideFromStandalone(el) {
    var img = el.tagName === 'IMG' ? el : el.querySelector('img');
    return {
      src: el.getAttribute('data-full') || (img ? img.getAttribute('src') : ''),
      alt: (img && img.getAttribute('alt')) || '',
      caption: el.getAttribute('data-caption') || ''
    };
  }
  function gallerySlides() {
    return items.filter(function (it) { return !it.classList.contains('hidden'); }).map(slideFromGalleryItem);
  }
  function standaloneSlides() {
    return standaloneEls.map(slideFromStandalone);
  }
  function openLightbox(slides, idx) {
    activeSlides = slides;
    currentIndex = idx;
    showCurrent();
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus();
  }
  function showCurrent() {
    if (!activeSlides.length) return;
    currentIndex = (currentIndex + activeSlides.length) % activeSlides.length;
    var s = activeSlides[currentIndex];
    lbImg.src = s.src;
    lbImg.alt = s.alt || '';
    lbCaption.textContent = s.caption || '';
    lbCounter.textContent = (currentIndex + 1) + ' / ' + activeSlides.length;
  }
  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = '';
  }
  // Gallery photos: prev/next moves through the currently visible (filtered) photos
  items.forEach(function (item) {
    var btn = item.querySelector('.g-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var slides = gallerySlides();
      var me = slideFromGalleryItem(item);
      var idx = 0;
      slides.forEach(function (s, i) { if (s.src === me.src && s.caption === me.caption) idx = i; });
      openLightbox(slides, idx);
    });
  });
  // Every other photo on the page: prev/next moves through those photos
  standaloneEls.forEach(function (el) {
    el.addEventListener('click', function () {
      openLightbox(standaloneSlides(), standaloneEls.indexOf(el));
    });
  });
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', function () { currentIndex--; showCurrent(); });
  if (lbNext) lbNext.addEventListener('click', function () { currentIndex++; showCurrent(); });
  if (lightbox) {
    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox(); });
  }
  document.addEventListener('keydown', function (e) {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') { currentIndex--; showCurrent(); }
    else if (e.key === 'ArrowRight') { currentIndex++; showCurrent(); }
  });

  /* ---------- WhatsApp enquiry form ---------- */
  var waForm = document.getElementById('waForm');
  var waName = document.getElementById('waName');
  var waMsg = document.getElementById('waMsg');
  var waPreview = document.getElementById('waPreview');
  var WA_NUMBER = '918126882008';

  function buildWaLink() {
    var name = waName.value.trim();
    var msg = waMsg.value.trim();
    if (!name && !msg) return '';
    var text = 'Namaste, I am ' + (name || '—') + '. ' + (msg || 'I would like to know more about Rishikul Sewa Sansthan.');
    return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
  }
  function updatePreview() {
    var link = buildWaLink();
    waPreview.textContent = link ? 'Will open WhatsApp with: "' + decodeURIComponent(link.split('text=')[1]).slice(0, 120) + '…"' : '';
  }
  if (waForm) {
    waName.addEventListener('input', updatePreview);
    waMsg.addEventListener('input', updatePreview);
    waForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var link = buildWaLink();
      if (!link) return;
      window.open(link, '_blank', 'noopener');
    });
  }

  /* ---------- Today's hours highlight ---------- */
  var hoursRows = document.querySelectorAll('.hours tr');
  var todayNote = document.getElementById('todayNote');
  var dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var today = new Date().getDay();
  if (hoursRows[today]) hoursRows[today].classList.add('today');
  if (todayNote) {
    var closing = today === 6 ? '10:00 PM' : (today >= 3 && today <= 5 ? '9:00 PM' : '8:00 PM');
    todayNote.textContent = 'Today is ' + dayNames[today] + ' — open 8:00 AM to ' + closing + '.';
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('visible'); });
  }
})();
