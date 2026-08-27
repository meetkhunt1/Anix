/* Anix Industries — site behaviour.
   Vanilla, no dependencies. Every component is opt-in via a data attribute,
   so pages only pay for what they use. */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------- nav --- */
  function initNav() {
    var burger = $('.burger');
    var nav = $('#primary-nav');
    if (!burger || !nav) return;

    var backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    /* The backdrop has to live INSIDE the masthead. The masthead is a sticky
       element with a z-index, so it forms its own stacking context and the
       drawer can never out-rank a backdrop that sits on <body>. Putting the
       backdrop in the same context means it dims the header too, instead of
       leaving the logo and contact strip lit up above the overlay. */
    (nav.closest('.masthead') || document.body).appendChild(backdrop);

    function setOpen(open) {
      burger.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      backdrop.classList.toggle('is-open', open);
      document.body.classList.toggle('nav-open', open);
    }

    burger.addEventListener('click', function () {
      setOpen(burger.getAttribute('aria-expanded') !== 'true');
    });
    backdrop.addEventListener('click', function () { setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        burger.focus();
      }
    });

    // Submenu toggles — only meaningful on the mobile drawer.
    $$('.nav__toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        var sub = btn.parentNode.querySelector('.subnav');
        btn.setAttribute('aria-expanded', String(!open));
        if (sub) sub.classList.toggle('is-open', !open);
      });
    });

    // Close the drawer when a real link is followed.
    $$('.nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        if (window.innerWidth <= 980) setOpen(false);
      });
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 980) setOpen(false);
    });
  }

  /* ------------------------------------------------------ sticky header --- */
  function initSticky() {
    var head = $('[data-sticky]');
    if (!head) return;
    /* Latch exactly when the bar reaches the top edge, so the inner pages —
       where the header floats over the banner — don't jump as it pins. */
    var threshold = 8;
    var measure = function () {
      if (head.classList.contains('is-stuck')) return;
      threshold = Math.max(head.getBoundingClientRect().top + window.scrollY, 8);
    };
    var onScroll = function () { head.classList.toggle('is-stuck', window.scrollY >= threshold); };
    measure();
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { measure(); onScroll(); });
  }

  /* ------------------------------------------------- lazy backgrounds --- */
  /* An inline background-image is fetched the moment the element is parsed —
     including carousel frames that are stacked out of sight and panels far
     below the fold. Holding the URL in data-bg and applying it later keeps
     roughly 700KB off the critical path on the home page alone. */
  function applyBg(el) {
    if (!el) return;
    var url = el.getAttribute('data-bg');
    if (!url) return;
    el.style.backgroundImage = 'url(' + url + ')';
    el.removeAttribute('data-bg');
  }

  function initLazyBg() {
    var lazy = $$('[data-bg]');
    if (!lazy.length) return;

    var roots = [], loose = [];
    lazy.forEach(function (el) {
      var root = el.closest('[data-slider], [data-appslider]');
      if (!root) { loose.push(el); return; }
      if (roots.indexOf(root) === -1) roots.push(root);
    });

    // Ordinary panels: start fetching a little before they scroll into view.
    onceInView(loose, applyBg, -250);

    // Slides sit on top of one another, so a per-slide viewport test tells us
    // nothing. Watch the carousel instead: paint the active frame immediately,
    // then fill the rest once the browser is idle.
    onceInView(roots, function (root) {
      var slides = $$('[data-bg]', root);
      slides.filter(function (s) { return s.classList.contains('is-active'); }).forEach(applyBg);
      var rest = slides.filter(function (s) { return !s.classList.contains('is-active'); });
      var fill = function () { rest.forEach(applyBg); };
      if (window.requestIdleCallback) window.requestIdleCallback(fill, { timeout: 3000 });
      else setTimeout(fill, 600);
    }, -250);
  }

  /* ------------------------------------------------------- hero slider --- */
  function initSlider(root) {
    var slides = $$('[data-slide]', root);
    if (slides.length < 2) return;

    var dotsWrap = $('[data-dots]', root);
    var delay = parseInt(root.getAttribute('data-autoplay'), 10) || 0;
    var index = slides.findIndex(function (s) { return s.classList.contains('is-active'); });
    if (index < 0) index = 0;
    var timer = null;
    var dots = [];

    if (dotsWrap) {
      slides.forEach(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Go to slide ' + (i + 1));
        b.addEventListener('click', function () { go(i); restart(); });
        dotsWrap.appendChild(b);
        dots.push(b);
      });
    }

    function go(next) {
      index = (next + slides.length) % slides.length;
      applyBg(slides[index]);
      slides.forEach(function (s, i) {
        s.classList.toggle('is-active', i === index);
        s.setAttribute('aria-hidden', String(i !== index));
      });
      dots.forEach(function (d, i) { d.setAttribute('aria-current', String(i === index)); });
    }

    function restart() {
      if (timer) clearInterval(timer);
      if (delay) timer = setInterval(function () { go(index + 1); }, delay);
    }

    var prev = $('[data-prev]', root);
    var next = $('[data-next]', root);
    if (prev) prev.addEventListener('click', function () { go(index - 1); restart(); });
    if (next) next.addEventListener('click', function () { go(index + 1); restart(); });

    // Touch swipe.
    var x0 = null;
    root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 45) { go(index + (dx < 0 ? 1 : -1)); restart(); }
      x0 = null;
    });

    go(index);
    restart();
  }

  /* ---------------------------------------- application slider (tabbed) --- */
  function initAppSlider(root) {
    var slides = $$('[data-app-slide]', root);
    var tabs = $$('[data-app-tab]', root);
    /* The client marks below the banner belong to the application showing above
       them, so one index drives both tracks. */
    var clients = $$('[data-app-clients]', root);
    if (!slides.length) return;
    var i = 0;
    var timer = null;
    var delay = parseInt(root.getAttribute('data-autoplay'), 10) || 0;

    function go(n) {
      i = (n + slides.length) % slides.length;
      applyBg(slides[i]);
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
      tabs.forEach(function (t, k) { t.setAttribute('aria-selected', String(k === i)); });
      clients.forEach(function (c, k) { c.classList.toggle('is-active', k === i); });
    }
    function restart() {
      if (timer) clearInterval(timer);
      if (delay) timer = setInterval(function () { go(i + 1); }, delay);
    }
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { go(k); restart(); });
    });
    go(0);
    restart();
  }

  /* ---------------------------------------------------------- carousel --- */
  function initCarousel(root) {
    var view = $('[data-carousel-viewport]', root);
    var prev = $('[data-carousel-prev]', root);
    var next = $('[data-carousel-next]', root);
    if (!view) return;

    function step() {
      var first = view.firstElementChild;
      if (!first) return view.clientWidth;
      var gap = parseFloat(getComputedStyle(view).columnGap || '24') || 24;
      return first.getBoundingClientRect().width + gap;
    }
    function sync() {
      if (!prev || !next) return;
      var max = view.scrollWidth - view.clientWidth - 2;
      prev.disabled = view.scrollLeft <= 2;
      next.disabled = view.scrollLeft >= max;
    }
    if (prev) prev.addEventListener('click', function () { view.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { view.scrollBy({ left: step(), behavior: 'smooth' }); });
    view.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }

  /* -------------------------------------------------------------- tabs --- */
  function initTabs(root) {
    var buttons = $$('[role="tab"]', root);
    if (!buttons.length) return;

    function select(btn) {
      buttons.forEach(function (b) {
        var on = b === btn;
        b.setAttribute('aria-selected', String(on));
        b.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(b.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () { select(btn); });
      btn.addEventListener('keydown', function (e) {
        var i = buttons.indexOf(btn);
        var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
        if (n < 0 && e.key !== 'Home' && e.key !== 'End') return;
        if (e.key === 'Home') n = 0;
        if (e.key === 'End') n = buttons.length - 1;
        e.preventDefault();
        var target = buttons[(n + buttons.length) % buttons.length];
        select(target);
        target.focus();
      });
    });

    select(buttons.find(function (b) { return b.getAttribute('aria-selected') === 'true'; }) || buttons[0]);
  }

  /**
   * Run `fire(el)` once per element, as soon as it has scrolled into view.
   *
   * Deliberately a scroll sweep rather than IntersectionObserver: IO can miss
   * elements during very fast or programmatic scrolling, which would leave
   * revealed content stuck at opacity 0. A geometry check on every frame we
   * actually scroll is cheap here (a handful of elements) and cannot miss —
   * anything already above the fold is caught by the initial sweep.
   */
  function onceInView(els, fire, offset) {
    if (!els.length) return;
    var pending = els.slice();
    var pad = offset == null ? 40 : offset;

    function sweep() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      pending = pending.filter(function (el) {
        if (el.getBoundingClientRect().top >= vh - pad) return true;
        fire(el);
        return false;
      });
      if (!pending.length) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', sweep);
      }
    }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; sweep(); });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', sweep);
    sweep();
  }

  /* ---------------------------------------------------------- counters --- */
  function initCounters() {
    var nums = $$('[data-count]');
    if (!nums.length) return;
    if (reduceMotion) {
      nums.forEach(function (n) { n.textContent = n.getAttribute('data-count'); });
      return;
    }
    nums.forEach(function (n) { n.textContent = '0'; });
    onceInView(nums, function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var dur = 1500;
      var t0 = performance.now();
      (function tick(now) {
        var p = Math.min((now - t0) / dur, 1);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    }, 80);
  }

  /* ------------------------------------------------------------ reveal --- */
  function initReveal() {
    var els = $$('[data-reveal]');
    if (!els.length) return;
    if (reduceMotion) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    onceInView(els, function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------------------------------ sheet feed --- */
  /* Both website forms post here. The Apps Script in /google-sheet appends a
     row to the tab named by `form` ("contact" or "brochure").

     Paste your Web App /exec URL below after deploying. Until it is set the
     contact form falls back to the mailto handoff and the brochure still
     downloads — nothing breaks, the rows just are not recorded. */
  var SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbxbQDR0De3V1UljWcBPfxM-P8odK-wMspjoMcW2ckbyIBEfzOHjMQ6S9WIrJOCdJA1alQ/exec';
  var SHEET_TOKEN = ''; // only if you set TOKEN in Code.gs

  /* Sent as text/plain so the browser treats it as a "simple" request and
     skips the CORS preflight — Apps Script has no way to answer OPTIONS.
     The script parses the body as JSON regardless of this content type. */
  function sendToSheet(payload) {
    if (!SHEET_ENDPOINT) return Promise.reject(new Error('no endpoint configured'));
    if (SHEET_TOKEN) payload.token = SHEET_TOKEN;
    return fetch(SHEET_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      keepalive: true
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok) throw new Error((d && d.error) || 'rejected by the sheet');
      return d;
    });
  }

  function setStatus(el, state, text) {
    if (!el) return;
    el.hidden = false;
    el.setAttribute('data-state', state);
    el.textContent = text;
  }

  /* -------------------------------------------------------------- form --- */
  function initForm() {
    var form = $('[data-contact-form]');
    if (!form) return;
    var status = $('[data-form-status]', form);
    var submit = $('button[type="submit"]', form);

    // Last resort when the sheet is unreachable: hand the enquiry to the
    // visitor's mail client so it is never silently lost.
    function mailto(data) {
      var lines = [];
      data.forEach(function (v, k) {
        if (v && k !== 'consent') lines.push(k.replace(/_/g, ' ') + ': ' + v);
      });
      var subject = 'Website enquiry — ' + (data.get('subject') || 'General');
      window.location.href = 'mailto:info@anixindustries.com?subject=' +
        encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
    }

    form.addEventListener('submit', function (e) {
      if (!form.checkValidity()) return; // let the browser report it
      e.preventDefault();

      var data = new FormData(form);
      if (!SHEET_ENDPOINT) {
        mailto(data);
        setStatus(status, 'ok', 'Opening your email app with the enquiry ready to send. ' +
          'If nothing happens, email us directly at info@anixindustries.com.');
        return;
      }

      var payload = { form: 'contact', page: window.location.href };
      data.forEach(function (v, k) { payload[k] = v; });
      payload.consent = data.get('consent') ? 'Yes' : 'No';

      if (submit) submit.disabled = true;
      setStatus(status, 'ok', 'Sending your enquiry…');

      sendToSheet(payload).then(function () {
        form.reset();
        setStatus(status, 'ok', 'Thank you — your enquiry has been received. ' +
          'Our team will get back to you shortly.');
      })['catch'](function () {
        setStatus(status, 'err', 'We could not submit that automatically. ' +
          'Opening your email app instead — or write to info@anixindustries.com.');
        mailto(data);
      })['then'](function () {
        if (submit) submit.disabled = false;
      });
    });
  }

  /* --------------------------------------------------- brochure gate --- */
  /* The brochure PDF is gated behind a short lead form. The dialog is built
     here rather than repeated in all 14 footers, and it degrades cleanly: if
     <dialog> is unavailable (or JS never runs) the link keeps its native
     `download` and the visitor still gets the file.

     The captured name/email/phone go to the "Brochure Downloads" tab via
     sendToSheet(). The download itself never waits on that request. */
  function initBrochure() {
    var links = $$('[data-brochure]');
    if (!links.length) return;

    var dlg = document.createElement('dialog');
    if (typeof dlg.showModal !== 'function') return; // no native modal: leave the plain download

    dlg.className = 'modal';
    dlg.setAttribute('aria-labelledby', 'brochure-title');
    dlg.innerHTML = [
      '<div class="modal__inner">',
      '  <div class="modal__head">',
      '    <h2 id="brochure-title">Download Brochure</h2>',
      '    <p>Tell us where to reach you and the PDF will start downloading right away.</p>',
      '    <button class="modal__close" type="button" data-close aria-label="Close">',
      '      <svg viewBox="0 0 320 512" aria-hidden="true"><path d="M310.6 361.4a24 24 0 0 1-33.9 33.9L160 278.6 43.3 395.3a24 24 0 0 1-33.9-33.9L126.1 244 9.4 127.3a24 24 0 0 1 33.9-33.9L160 210.1 276.7 93.4a24 24 0 0 1 33.9 33.9L193.9 244z"/></svg>',
      '    </button>',
      '  </div>',
      '  <form class="form" data-brochure-form>',
      '    <div class="field">',
      '      <label for="bd-name">Name <span class="req">*</span></label>',
      '      <input id="bd-name" name="name" type="text" autocomplete="name" required autofocus>',
      '    </div>',
      '    <div class="field">',
      '      <label for="bd-email">Email <span class="req">*</span></label>',
      '      <input id="bd-email" name="email" type="email" autocomplete="email" required>',
      '    </div>',
      '    <div class="field">',
      '      <label for="bd-phone">Phone Number <span class="req">*</span></label>',
      '      <input id="bd-phone" name="phone" type="tel" autocomplete="tel" required',
      // `pattern` compiles with the regex `v` flag, which reserves ( ) and -
      // inside a character class — hence the escapes.
      '             pattern="[0-9+\\u0028\\u0029\\u002d\\s]{7,20}" title="Enter a phone number, 7-20 characters.">',
      '    </div>',
      '    <p class="form__status" data-form-status role="status" hidden></p>',
      '    <div class="form__actions"><button class="btn btn--primary" type="submit">Download Brochure</button></div>',
      '    <p class="modal__note">We use your details only to follow up on this enquiry.</p>',
      '  </form>',
      '</div>'
    ].join('');
    document.body.appendChild(dlg);

    var form = $('[data-brochure-form]', dlg);
    var status = $('[data-form-status]', dlg);
    var submit = $('button[type="submit"]', form);
    var pending = null; // { href, name } of the link that opened the dialog

    function open(link) {
      pending = { href: link.getAttribute('href'), name: link.getAttribute('download') || '' };
      status.hidden = true;
      status.removeAttribute('data-state');
      submit.disabled = false;
      dlg.showModal();
    }

    function download() {
      if (!pending) return;
      var a = document.createElement('a');
      a.href = pending.href;
      // The markup uses a bare `download`, so fall back to the file's own name.
      a.setAttribute('download', pending.name);
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }

    links.forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        open(link);
      });
    });

    $('[data-close]', dlg).addEventListener('click', function () { dlg.close(); });
    // Native dialogs ignore backdrop clicks — the click lands on the dialog
    // itself only when it falls outside the padded box.
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) return; // let the browser report it

      var data = new FormData(form);
      var lead = {
        form: 'brochure',
        name: String(data.get('name') || '').trim(),
        email: String(data.get('email') || '').trim(),
        phone: String(data.get('phone') || '').trim(),
        file: (pending.href || '').split('/').pop(),
        page: window.location.href
      };

      submit.disabled = true;
      setStatus(status, 'ok', 'Thanks, ' + lead.name.split(' ')[0] + ' — your download is starting.');

      /* Fire and forget: the visitor must get the PDF whether or not the sheet
         is reachable, so nothing here is allowed to block or throw.
         keepalive lets the request finish after the dialog closes. */
      sendToSheet(lead)['catch'](function () {});

      download();
      setTimeout(function () { dlg.close(); }, 1600);
    });
  }

  /* -------------------------------------------------------------- boot --- */
  function boot() {
    initNav();
    initSticky();
    initCounters();
    initReveal();
    initLazyBg();
    initForm();
    initBrochure();
    $$('[data-slider]').forEach(initSlider);
    $$('[data-appslider]').forEach(initAppSlider);
    $$('[data-carousel]').forEach(initCarousel);
    $$('[data-tabs]').forEach(initTabs);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
