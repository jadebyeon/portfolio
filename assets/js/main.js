/*==================== PORTFOLIO TILE VIDEO: PLAY ON SCROLL ====================
  Portfolio tile hero videos (.tile-media) carry no autoplay attribute;
  playback is driven entirely from here so there's never a frozen frame
  visible on screen. An IntersectionObserver plays a tile's video the
  moment it enters the viewport (it loops forever from there) and pauses
  it the moment it leaves (harmless since it's off-screen). Under
  prefers-reduced-motion, videos are never played, so only the poster
  ever shows. If a video's mp4 source is missing, .play() simply fails
  silently and the poster keeps showing, no error surfaced. No-ops on
  pages without .tile-media or without IntersectionObserver. */
(function () {
  function init() {
    var videos = document.querySelectorAll('.tile-media, .hbom-tile-screen, .wearby-tile-screen');
    if (!videos.length) return;

    var reduceMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !('IntersectionObserver' in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var video = entry.target;
        if (entry.isIntersecting) {
          var playPromise = video.play();
          if (playPromise && playPromise.catch) playPromise.catch(function () {});
        } else {
          video.pause();
        }
      });
    }, { threshold: 0.25 });

    videos.forEach(function (v) { observer.observe(v); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== OCT HERO DEMO PLAYBACK ====================
  This targets only the full OCT case-study hero, not the homepage tile. */
(function () {
  function init() {
    var video = document.querySelector('[data-oct-hero-video]');
    var button = document.querySelector('[data-oct-hero-playback]');
    if (!video || !button) return;
    var progress = document.querySelector('[data-oct-hero-progress]');

    function updateButton() {
      var paused = video.paused || video.ended;
      button.classList.toggle('is-playing', !paused);
      button.setAttribute('aria-label', paused ? 'Play demo video' : 'Pause demo video');
    }

    function updateProgress() {
      if (!progress || !isFinite(video.duration) || video.duration <= 0) return;
      var percent = Math.max(0, Math.min(100, (video.currentTime / video.duration) * 100));
      progress.value = percent;
      progress.style.setProperty('--oct-progress', percent + '%');
      progress.setAttribute('aria-valuetext', Math.round(percent) + '% watched');
    }

    function seekVideo() {
      if (!progress || !isFinite(video.duration) || video.duration <= 0) return;
      video.currentTime = video.duration * (Number(progress.value) / 100);
      updateProgress();
    }

    button.addEventListener('click', function () {
      if (video.paused || video.ended) {
        if (video.ended) video.currentTime = 0;
        video.muted = true;
        var playPromise = video.play();
        if (playPromise && playPromise.catch) playPromise.catch(function () {});
      } else {
        video.pause();
      }
    });

    video.addEventListener('play', updateButton);
    video.addEventListener('pause', updateButton);
    video.addEventListener('ended', updateButton);
    video.addEventListener('loadedmetadata', updateProgress);
    video.addEventListener('durationchange', updateProgress);
    video.addEventListener('timeupdate', updateProgress);
    video.addEventListener('seeked', updateProgress);
    if (progress) progress.addEventListener('input', seekVideo);
    video.muted = true;
    var autoplayPromise = video.play();
    if (autoplayPromise && autoplayPromise.catch) autoplayPromise.catch(function () {});
    updateButton();
    updateProgress();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== HOMEPAGE HERO: MESSAGES ====================
  Plays once on load: typing dots, a text message pops in, typing again,
  then a video message pops in while the earlier bubble slides up. The
  stage reserves the finished conversation's height up front so nothing
  else on the page jumps, and movement is done with FLIP (measure, change
  the DOM, animate each older bubble from where it was). Reduced-motion
  visitors, or browsers without the Web Animations API, just get the
  finished conversation. No-ops on pages without [data-hero-chat]. */
(function () {
  var TYPING_MS = 1300;
  var FIRST_MS = 650; // the greeting arrives sooner than the later messages
  var GAP_MS = 650;

  function init() {
    var stage = document.querySelector('[data-hero-chat]');
    if (!stage) return;
    var messages = Array.prototype.slice.call(stage.querySelectorAll('[data-chat-message]'));
    var typing = stage.querySelector('[data-chat-typing]');
    var video = stage.querySelector('video');
    var delivered = stage.querySelector('.chat-delivered');
    if (!messages.length || !typing) return;

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function playVideo() {
      if (!video) return;
      var started = video.play();
      if (started && started.catch) started.catch(function () {});
    }

    if (reduce || !stage.animate) {
      messages.forEach(function (m) { m.classList.add('is-shown'); });
      if (delivered) delivered.classList.add('is-shown');
      playVideo();
      return;
    }

    // Reserve the height of the finished conversation, and size the Memoji so
    // the top of its hair meets the top of the last message (the video) and the
    // end of its elbow meets that message's bottom. With the avatar box H tall
    // (artwork 1.0526 H wide, bottom on the box's bottom), the hair top is
    // 0.0526 H below the box top and the elbow ends 0.1158 H above its bottom,
    // so H = message height / 0.8316 and the stage sits 0.1158 H above the
    // bottom. Measured with all messages showing.
    var memoji = document.querySelector('.hero-chat__avatar');
    var compact = window.matchMedia ? window.matchMedia('(max-width: 900px)') : null;
    function measure() {
      var wasShown = messages.map(function (m) { return m.classList.contains('is-shown'); });
      var typingWasShown = typing.classList.contains('is-shown');
      var deliveredWasShown = delivered && delivered.classList.contains('is-shown');
      typing.classList.remove('is-shown');
      messages.forEach(function (m) { m.classList.add('is-shown'); });
      if (delivered) delivered.classList.add('is-shown');
      stage.style.minHeight = '';
      stage.style.minHeight = stage.offsetHeight + 'px';
      if (memoji) {
        memoji.style.height = '';
        memoji.style.width = '';
        stage.parentNode.style.removeProperty('--hero-elbow');
        if (!(compact && compact.matches)) {
          var height = messages[messages.length - 1].getBoundingClientRect().height / 0.8316;
          if (height > 120) {
            memoji.style.width = Math.round(height) + 'px';
            memoji.style.height = Math.round(height) + 'px';
            stage.parentNode.style.setProperty('--hero-elbow', (height * 0.1158).toFixed(1) + 'px');
          }
        }
      }
      messages.forEach(function (m, i) { m.classList.toggle('is-shown', wasShown[i]); });
      if (typingWasShown) typing.classList.add('is-shown');
      if (delivered) delivered.classList.toggle('is-shown', Boolean(deliveredWasShown));
    }
    measure();
    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (stage.dataset.chatDone !== 'true') return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(measure, 120);
    });

    function shownBubbles() {
      return Array.prototype.slice.call(stage.children).filter(function (el) {
        return el.classList.contains('is-shown');
      });
    }

    // FLIP: remember where the visible bubbles are, change the DOM, then
    // animate every bubble that was already there from its old position.
    function flip(change) {
      var before = shownBubbles().map(function (el) { return { el: el, top: el.getBoundingClientRect().top }; });
      change();
      if (stage.dataset.freezeChatLayout === 'true') {
        delete stage.dataset.freezeChatLayout;
        return;
      }
      before.forEach(function (item) {
        if (!item.el.classList.contains('is-shown')) return;
        // Delivery status gets its own contained insert animation below the
        // latest reply; translating it across the whole stack looks unlike
        // iMessage and makes the question appear to jump.
        if (item.el.classList.contains('chat-delivered')) return;
        var dy = item.top - item.el.getBoundingClientRect().top;
        if (Math.abs(dy) < 1) return;
        item.el.animate(
          [{ transform: 'translateY(' + dy + 'px)' }, { transform: 'translateY(0)' }],
          { duration: 560, easing: 'cubic-bezier(0.25, 0.9, 0.3, 1.08)' }
        );
      });
    }

    function pop(el) {
      el.animate([
        { transform: 'scale(0.2)', opacity: 0 },
        { transform: 'scale(1.06)', opacity: 1, offset: 0.7 },
        { transform: 'scale(1)', opacity: 1 }
      ], { duration: 380, easing: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)' });
    }

    function showTyping(beforeEl) {
      flip(function () {
        stage.insertBefore(typing, beforeEl || null);
        typing.classList.add('is-shown');
      });
      pop(typing);
    }

    function showMessage(message) {
      flip(function () {
        typing.classList.remove('is-shown');
        message.classList.add('is-shown');
        if (!queue.length && delivered) {
          delivered.classList.add('is-shown');
          // Leave the delivery label's original footprint in the stack so
          // moving it below the final reply never shifts the typed question.
          if (!delivered.dataset.deliverySlot) {
            var deliverySlot = document.createElement('span');
            deliverySlot.className = 'chat-delivered-slot';
            deliverySlot.style.height = delivered.getBoundingClientRect().height + 'px';
            deliverySlot.style.margin = window.getComputedStyle(delivered).margin;
            delivered.parentNode.insertBefore(deliverySlot, delivered);
            delivered.dataset.deliverySlot = 'true';
          }
          stage.dataset.freezeChatLayout = 'true';
          stage.insertBefore(delivered, message.nextSibling);
          delivered.classList.remove('is-arriving');
          void delivered.offsetWidth;
          delivered.classList.add('is-arriving');
        }
      });
      pop(message);
      if (message.contains(video)) playVideo();
    }

    function showTypewriter(message, done) {
      var copy = message.getAttribute('data-chat-typewriter') || '';
      var output = message.querySelector('[data-chat-typewriter-output]');
      if (!output) { done(); return; }
      flip(function () { message.classList.add('is-shown'); });
      pop(message);
      output.textContent = '';
      var index = 0;
      var tick = function () {
        output.textContent = copy.slice(0, index);
        if (index >= copy.length) {
          message.classList.add('is-typed');
          window.setTimeout(done, GAP_MS);
          return;
        }
        index += 1;
        window.setTimeout(tick, 42);
      };
      tick();
    }

    // Messages already marked shown form the settled opening of the
    // conversation. The typing sequence continues from the first hidden one.
    var queue = messages.filter(function (message) { return !message.classList.contains('is-shown'); });
    var firstMessage = !messages.some(function (message) { return message.classList.contains('is-shown'); });
    if (video && video.closest('[data-chat-message]').classList.contains('is-shown')) playVideo();
    function next() {
      var message = queue.shift();
      if (!message) {
        stage.dataset.chatDone = 'true';
        return;
      }
      if (message.hasAttribute('data-chat-typewriter')) {
        showTypewriter(message, next);
        return;
      }
      var typingMs = firstMessage ? FIRST_MS : TYPING_MS;
      firstMessage = false;
      showTyping(message);
      setTimeout(function () {
        showMessage(message);
        setTimeout(next, GAP_MS);
      }, typingMs);
    }

    var start = function () { setTimeout(next, 500); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
    else start();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== ABOUT: MESSAGES + VOICE MEMO ====================
  The About page's hint is a short conversation to the right of the Memoji,
  played once like the homepage: typing dots, "Click on the Stickers!"
  pops in, typing again, then a voice memo pops in as the first slides up
  (FLIP), and "Delivered Quietly" follows. The voice memo's button plays or
  pauses its <audio> (when it has a source); while playing, the waveform
  moves like a voice: new amplitudes enter on the right with a speech-like
  rhythm (syllable swells, short pauses, jitter) and slide left, smoothed so
  it never flickers. Without an audio source the button just runs the
  waveform. Reduced-motion visitors get everything at once and a still
  waveform. No-ops without [data-about-chat]. */
(function () {
  var TYPING_MS = 1300;
  var GAP_MS = 650;
  var FIRST_MS = 900;

  function init() {
    var chat = document.querySelector('[data-about-chat]');
    if (!chat) return;
    var messages = Array.prototype.slice.call(chat.querySelectorAll('[data-chat-message]'));
    var typing = chat.querySelector('[data-chat-typing]');
    var delivered = chat.querySelector('.chat-delivered');
    if (!messages.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---- voice memo ---- */
    var voice = chat.querySelector('.chat-bubble--voice');
    if (voice) {
      var button = voice.querySelector('[data-voice-play]');
      var audio = voice.querySelector('[data-voice-audio]');
      var wave = voice.querySelector('[data-voice-wave]');
      var bars = Array.prototype.slice.call(wave.querySelectorAll('span'));
      var timeEl = voice.querySelector('[data-voice-time]');
      var rest = bars.map(function (bar) { return parseFloat(bar.style.getPropertyValue('--h')) || 0.5; });

      var hasAudio = function () { return !!(audio && (audio.getAttribute('src') || audio.querySelector('source'))); };
      var format = function (seconds) {
        seconds = Math.max(0, Math.round(seconds));
        return ('0' + Math.floor(seconds / 60)).slice(-2) + ':' + ('0' + (seconds % 60)).slice(-2);
      };

      /* Waveform motion: like a live voice meter. Each new bar is its own
         jagged reading (mostly low, often mid, now and then a tall spike,
         with short silences) and the row slides left, so the shape is spiky
         rather than a smooth curve. */
      var levels = rest.slice();
      var raf = null;
      var lastPush = 0;
      var pauseUntil = 0;
      var last = 0.4;
      function nextLevel(now) {
        if (now > pauseUntil && Math.random() < 0.03) pauseUntil = now + 200 + Math.random() * 320;
        var level;
        if (now < pauseUntil) {
          level = 0.12 + Math.random() * 0.1;
        } else {
          var r = Math.random();
          if (r < 0.2) level = 0.82 + Math.random() * 0.18;       // tall spike
          else if (r < 0.55) level = 0.42 + Math.random() * 0.34;  // mid
          else level = 0.16 + Math.random() * 0.24;                // low
        }
        // A touch of memory so it isn't pure static, but far less than before.
        last = last * 0.12 + level * 0.88;
        return Math.max(0.12, Math.min(1, last));
      }
      function frame(now) {
        raf = window.requestAnimationFrame(frame);
        if (now - lastPush < 58) return;
        lastPush = now;
        levels.shift();
        levels.push(nextLevel(now));
        for (var i = 0; i < bars.length; i++) bars[i].style.transform = 'scaleY(' + levels[i].toFixed(3) + ')';
      }
      function startWave() {
        if (reduce || raf) return;
        levels = rest.slice();
        raf = window.requestAnimationFrame(frame);
      }
      function stopWave() {
        if (raf) window.cancelAnimationFrame(raf);
        raf = null;
        for (var i = 0; i < bars.length; i++) bars[i].style.transform = '';
      }

      var setPlaying = function (on) {
        voice.classList.toggle('is-playing', on);
        button.setAttribute('aria-pressed', on ? 'true' : 'false');
        button.setAttribute('aria-label', on ? 'Pause voice memo' : 'Play voice memo');
        if (on) startWave(); else stopWave();
      };
      var showProgress = function () {
        if (!audio || !isFinite(audio.duration) || !audio.duration) return;
        var done = audio.currentTime / audio.duration;
        wave.classList.toggle('has-progress', done > 0);
        bars.forEach(function (bar, i) { bar.classList.toggle('is-played', i / bars.length < done); });
        if (timeEl) timeEl.textContent = format(audio.duration - audio.currentTime);
      };
      var resetProgress = function () {
        wave.classList.remove('has-progress');
        bars.forEach(function (bar) { bar.classList.remove('is-played'); });
        if (timeEl && audio && isFinite(audio.duration) && audio.duration) timeEl.textContent = format(audio.duration);
      };

      button.addEventListener('click', function () {
        var playing = voice.classList.contains('is-playing');
        if (!hasAudio()) { setPlaying(!playing); return; }
        if (playing) { audio.pause(); return; }
        // Keep the voice memo as the active audio session on mobile Safari.
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
        document.querySelectorAll('.about-avatar video').forEach(function (clip) { clip.pause(); });
        var started = audio.play();
        if (started && started.catch) started.catch(function () { setPlaying(false); });
      });
      if (audio) {
        audio.addEventListener('play', function () { setPlaying(true); });
        audio.addEventListener('pause', function () { setPlaying(false); });
        audio.addEventListener('ended', function () { setPlaying(false); audio.currentTime = 0; resetProgress(); });
        audio.addEventListener('timeupdate', showProgress);
        audio.addEventListener('loadedmetadata', resetProgress);
        if (hasAudio()) audio.preload = 'metadata';
      }
    }

    /* ---- the sequence ---- */
    if (reduce || !chat.animate || !typing) {
      messages.forEach(function (m) { m.classList.add('is-shown'); });
      if (delivered) delivered.classList.add('is-shown');
      return;
    }

    // Reserve the finished conversation's height, with the stack anchored at
    // the bottom, so each new message arrives in place and older ones move up.
    function measure() {
      var wasShown = Array.prototype.slice.call(chat.children).map(function (el) { return el.classList.contains('is-shown'); });
      Array.prototype.slice.call(chat.children).forEach(function (el) { el.classList.add('is-shown'); });
      typing.classList.remove('is-shown');
      chat.style.minHeight = '';
      chat.style.minHeight = chat.offsetHeight + 'px';
      Array.prototype.slice.call(chat.children).forEach(function (el, i) { el.classList.toggle('is-shown', wasShown[i]); });
    }
    measure();

    function visible() {
      return Array.prototype.slice.call(chat.children).filter(function (el) { return el.classList.contains('is-shown'); });
    }
    function flip(change) {
      var before = visible().map(function (el) { return { el: el, top: el.getBoundingClientRect().top }; });
      change();
      before.forEach(function (item) {
        if (!item.el.classList.contains('is-shown')) return;
        var dy = item.top - item.el.getBoundingClientRect().top;
        if (Math.abs(dy) < 1) return;
        item.el.animate(
          [{ transform: 'translateY(' + dy + 'px)' }, { transform: 'translateY(0)' }],
          { duration: 560, easing: 'cubic-bezier(0.25, 0.9, 0.3, 1.08)' }
        );
      });
    }
    function pop(el) {
      el.animate([
        { transform: 'scale(0.2)', opacity: 0 },
        { transform: 'scale(1.06)', opacity: 1, offset: 0.7 },
        { transform: 'scale(1)', opacity: 1 }
      ], { duration: 380, easing: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)' });
    }

    var queue = messages.slice();
    function next() {
      var message = queue.shift();
      if (!message) return;
      flip(function () {
        chat.insertBefore(typing, message);
        typing.classList.add('is-shown');
      });
      pop(typing);
      setTimeout(function () {
        flip(function () {
          typing.classList.remove('is-shown');
          message.classList.add('is-shown');
          if (delivered) delivered.classList.add('is-shown');
        });
        pop(message);
        setTimeout(next, GAP_MS);
      }, TYPING_MS);
    }
    var start = function () { setTimeout(next, FIRST_MS); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start);
    else start();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== BRAND LOGO: FLIP ONCE PER HOVER ====================
  Hovering (or keyboard-focusing) the header logo plays one full turn. The
  class stays until the animation ends, so leaving the logo never cuts the
  turn short, and re-entering mid-turn is ignored; a new hover is needed
  to flip again. */
(function () {
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.brand'), function (brand) {
      var logo = brand.querySelector('img');
      if (!logo) return;

      function flip() {
        if (logo.classList.contains('is-flipping')) return;
        logo.classList.add('is-flipping');
      }

      logo.addEventListener('animationend', function () {
        logo.classList.remove('is-flipping');
      });
      brand.addEventListener('pointerenter', flip);
      brand.addEventListener('focus', function () {
        if (brand.matches(':focus-visible')) flip();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== OCT + HBOM BEFORE/AFTER SLIDER ====================*/
(function () {
  function init() {
    document.querySelectorAll('[data-oct-before-after], [data-hbom-before-after]').forEach(function (comparison, index) {
      var range = comparison.querySelector('.oct-before-after__range, .hbom-before-after__range');
      if (!range) return;
      range.addEventListener('input', function () {
        comparison.style.setProperty('--position', range.value + '%');
      });
      var tip = document.createElement('span');
      tip.className = 'footer__tip comparison-tip';
      tip.id = 'comparisonTip-' + index;
      tip.setAttribute('role', 'tooltip');
      tip.textContent = comparison.hasAttribute('data-hbom-before-after')
        ? 'Drag to see what was delivered and future exploration!'
        : 'Drag to see before and after!';
      comparison.appendChild(tip);
      range.setAttribute('aria-describedby', tip.id);
      function dismissHint() {
        comparison.classList.add('has-interacted');
        range.removeAttribute('aria-describedby');
        tip.hidden = true;
      }
      range.addEventListener('input', dismissHint);
      range.addEventListener('pointerdown', dismissHint);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== ABOUT STICKER INTRO ====================
  One short Memoji intro, then a still smiling image and independently
  interactive sticker buttons floating in the side gutters. Clicking a
  sticker "peels" it from its resting spot to the center of the screen
  (a FLIP-technique transform from the sticker's own screen position),
  enlarges it, then flips it over to reveal its content on a card back
  shaped like that sticker's own silhouette. No-ops on pages without
  the About composition. */
(function () {
  var avatar = document.querySelector('[data-about-avatar]');
  if (!avatar) return;

  var intro = avatar.querySelector('[data-about-intro]');
  var introReverse = avatar.querySelector('[data-about-intro-reverse]');
  var smile = avatar.querySelector('[data-about-smile]');
  // Stickers float in the side gutters now, not on the face, so they're
  // no longer inside `avatar` -- scoped from the document instead.
  var stickers = Array.prototype.slice.call(document.querySelectorAll('[data-sticker], [data-sticker-decorative]'));
  // Keep the keyboard route aligned with the visual circuit, while preserving
  // Pokémon → Michigan as the wraparound step.
  var stickerNavigationOrder = ['uofm', 'duke', 'earth', 'film', 'child', 'birthday', 'pokemon'];
  var interactiveStickers = stickerNavigationOrder.map(function (name) {
    return stickers.find(function (button) {
      return button.getAttribute('data-sticker') === name;
    });
  }).filter(Boolean);
  var hint = document.querySelector('[data-about-hint]');

  var overlay = document.querySelector('[data-sticker-overlay]');
  var card = overlay && overlay.querySelector('[data-sticker-card]');
  var inner = overlay && overlay.querySelector('[data-sticker-card-inner]');
  var cardBack = overlay && overlay.querySelector('.about-sticker-card__face--back');
  var cardImg = overlay && overlay.querySelector('[data-sticker-card-img]');
  var cardBackImg = overlay && overlay.querySelector('[data-sticker-card-back-image]');
  var cardContent = overlay && overlay.querySelector('[data-sticker-card-content]');
  var cardTitle = overlay && overlay.querySelector('[data-sticker-card-title]');
  var cardCopy = overlay && overlay.querySelector('[data-sticker-card-copy]');
  var stickerHitMap = null;

  var activeButton = null;
  // True only once a card is fully committed to being open (set the
  // instant open/switch starts, cleared the instant close starts --
  // not waiting on animations). Click routing (open vs. switch vs.
  // close) reads this instead of just activeButton, because
  // activeButton itself isn't cleared until the close animation's
  // async finish, which lags behind a fast re-click.
  var isOpen = false;
  var pendingCloseButton = null;
  var pendingCloseTimer = null;
  var pendingCloseHandler = null;
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var avatarSequenceActive = false;

  var content = {
    birthday: {
      title: '💡 Product Design',
      body: 'Product designer with a background in statistics. I enjoy using evidence to work through ambiguous problems.\n\nFun Fact: My birthday is Christmas Eve! ❄️',
      bodyHtml: 'Product designer with a background in statistics. I enjoy using evidence to work through ambiguous problems.<br><br><strong>Fun Fact: My birthday is Christmas Eve! ❄️</strong>'
    },
    uofm: {
      title: '〽️ University of Michigan',
      body: 'Go Blue! Dual-degree graduate\nwith B.A. in Art & Design and\nB.S. in Statistics.\n\nSomehow survived.'
    },
    child: {
      title: '😎 Child Me',
      body: 'Rocking 🕶️ sunglasses and 👕 pajamas.'
    },
    duke: {
      title: 'Duke',
      body: 'Currently pursuing an MEng in\nDesign & Technology Innovation.\n\nAdding an engineering lens to design.',
      bodyHtml: 'Currently pursuing an MEng in<br><a href="https://masters.pratt.duke.edu/design-technology-innovation/" target="_blank" rel="noopener noreferrer">Design &amp; Technology Innovation</a>.<br><br>Adding an engineering lens to design.'
    },
    earth: {
      title: '🌍 Where I’ve Lived',
      body: 'Korea, China, Singapore, and the U.S.\nStill collecting places.'
    },
    film: {
      title: '🎬 Movie Lover',
      body: 'Favorite movies, open to recommendations!'
    },
    pokemon: {
      title: 'Pokémon',
      body: 'Nintendo kid, Nintendo adult.\nFavorites: Arceus and Serperior.'
    }
  };

  function voiceMemoPlaying() {
    var memo = document.querySelector('[data-voice-audio]');
    return memo && !memo.paused && !memo.ended;
  }

  var memo = document.querySelector('[data-voice-audio]');
  if (memo) memo.addEventListener('play', function () {
    avatarSequenceActive = false;
    intro.pause();
    if (introReverse) introReverse.pause();
    showSmile();
  });

  function showSmile() {
    if (introReverse) introReverse.hidden = true;
    smile.hidden = false;
    intro.hidden = true;
  }

  function playIntro() {
    if (reducedMotion || voiceMemoPlaying()) return;
    if (introReverse) introReverse.hidden = true;
    smile.hidden = true;
    intro.hidden = false;
    try {
      intro.currentTime = 0;
    } catch (error) {
      /* The first frame is still shown if the browser cannot seek yet. */
    }
    var replay = intro.play();
    if (replay && replay.catch) replay.catch(showSmile);
  }

  function playForwardAfterReverse() {
    if (!avatarSequenceActive) return;
    intro.pause();
    intro.hidden = false;
    intro.currentTime = 0;
    // Leave the final reverse frame visible until the forward clip has
    // rendered its first moving frame, avoiding a black/blank flash.
    intro.addEventListener('playing', function () {
      if (introReverse) introReverse.hidden = true;
      smile.hidden = true;
    }, { once: true });
    var forward = intro.play();
    if (forward && forward.catch) forward.catch(showSmile);
  }

  function startAvatarHoverLoop() {
    if (reducedMotion || voiceMemoPlaying() || avatarSequenceActive || !introReverse) return;
    avatarSequenceActive = true;
    intro.pause();
    introReverse.hidden = false;

    function playReverse() {
      try {
        introReverse.currentTime = 0;
      } catch (error) {
        /* The browser will start at the first decodable frame instead. */
      }
      // Keep the still visible until the reverse clip has an actual frame
      // in motion, rather than exposing an undecoded video surface.
      introReverse.addEventListener('playing', function () {
        smile.hidden = true;
        intro.hidden = true;
      }, { once: true });
      var reverse = introReverse.play();
      if (reverse && reverse.catch) reverse.catch(function () {
        avatarSequenceActive = false;
        showSmile();
      });
    }

    // An MP4 can still be loading on the first hover. Wait for a usable
    // frame rather than issuing play() against an unready video element.
    if (introReverse.readyState >= 2) {
      playReverse();
    } else {
      introReverse.addEventListener('canplay', playReverse, { once: true });
      introReverse.load();
    }
  }

  if (reducedMotion) {
    showSmile();
  } else {
    smile.hidden = true;
    intro.hidden = false;
    intro.addEventListener('ended', function () {
      avatarSequenceActive = false;
      showSmile();
    });
    intro.addEventListener('error', function () {
      avatarSequenceActive = false;
      showSmile();
    }, { once: true });
    if (introReverse) {
      introReverse.addEventListener('ended', playForwardAfterReverse);
      introReverse.addEventListener('error', function () {
        avatarSequenceActive = false;
        showSmile();
      }, { once: true });
      introReverse.load();
    }
    playIntro();
    avatar.addEventListener('mouseenter', startAvatarHoverLoop);
  }

  // Turn the resting sticker layout into a small rearrangeable canvas. Capture
  // every flow position before taking any sticker out of
  // flow, then keep its coordinates as percentages of the About hero so a
  // resized viewport preserves the arrangement. A short movement threshold
  // keeps a normal click available for opening the sticker card.
  (function enableStickerDragging() {
    var surface = document.querySelector('.about-hero');
    if (!surface || !window.PointerEvent) return;

    var drag = null;
    // Desktop resting composition. Each position is the sticker's top-left
    // corner measured from the Memoji, in units of the Memoji's width: dx from
    // the Memoji's horizontal center, dy down from its top. The Memoji, the
    // stickers and the messages all scale with the viewport width, so the same
    // numbers give the same composition on every screen from tablet up.
    var desktopInitialPositions = {
      birthday: { dx: -0.65, dy: -0.2207 },
      uofm: { dx: -0.7505, dy: 0.2501 },
      duke: { dx: -0.589, dy: 0.3475 },
      earth: { dx: 0.9128, dy: -0.0822 },
      film: { dx: 0.7055, dy: 0.3235 },
      pokemon: { dx: 0.9752, dy: 0.5503 },
      child: { dx: 0.5439, dy: 0.4785 }
    };
    var hintPosition = { dx: 0.2841, dy: 0.0544 };
    // Phone composition, in units of the screen width S: x from the left
    // edge; y down from the Memoji's top (anchor "top", so negative values sit
    // above it) or down from its bottom (anchor "bottom").
    var mobileInitialPositions = {
      birthday: { x: 0.06, y: -0.4, anchor: 'top' },
      uofm: { x: 0.3, y: -0.45, anchor: 'top' },
      duke: { x: 0.57, y: -0.27, anchor: 'top' },
      film: { x: 0.05, y: 0.04, anchor: 'bottom' },
      child: { x: 0.31, y: 0.09, anchor: 'bottom' },
      earth: { x: 0.64, y: 0.03, anchor: 'bottom' },
      pokemon: { x: 0.62, y: 0.27, anchor: 'bottom' }
    };
    var stageEl = document.querySelector('.about-avatar-stage');
    var hintEl = document.querySelector('[data-about-hint]');

    // When the screen is taller than the composition needs, spread the
    // stickers a little further apart vertically (around the Memoji's center)
    // so the space above and below the scene stays balanced.
    function verticalStretch(surfaceRect, stage) {
      var title = document.querySelector('.about-name');
      if (!title) return 1;
      var sceneH = stage.bottom - title.getBoundingClientRect().top;
      var spare = surfaceRect.height - sceneH - 90;
      var extra = spare / (0.75 * stage.width);
      return 1 + Math.max(0, Math.min(0.5, extra * 0.6));
    }

    // Top edge of an element of height h whose center sits at relative height
    // `rel` (in Memoji widths, from the Memoji's top), after the stretch.
    function stretchedTop(stage, surfaceRect, rel, h, stretch) {
      var u = stage.width;
      // Items above the Memoji's center stretch less, so nothing creeps up
      // toward the header on very tall screens.
      var k = rel < 0.375 ? 1 + (stretch - 1) * 0.35 : stretch;
      return stage.top - surfaceRect.top + (0.375 + (rel - 0.375) * k) * u - h / 2;
    }

    // The phone composition's unit (its width, CSS --about-m) and left edge,
    // recovered from the Memoji stage, which is 0.68 of it and starts 0.069 of
    // it left of the edge.
    function phoneUnit() { return stageEl.getBoundingClientRect().width / 0.68; }
    function phoneLeft() {
      return stageEl.getBoundingClientRect().left - surface.getBoundingClientRect().left + 0.069 * phoneUnit();
    }

    // The Memoji stage as laid out (before the big-screen scale-down), as a
    // rect-like box: a stage is 4:3, so its center sits 0.375 widths below its top.
    function stageGeometry() {
      var r = stageEl.getBoundingClientRect();
      var u = stageEl.offsetWidth;
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      return { left: cx - u / 2, width: u, top: cy - 0.375 * u, bottom: cy + 0.375 * u };
    }

    function presetXY(name, button, surfaceRect) {
      if (!stageEl) return null;
      if (!window.matchMedia('(min-width: 769px)').matches) {
        var phone = mobileInitialPositions[name];
        if (!phone) return null;
        var m = phoneUnit();
        var stageBox = stageEl.getBoundingClientRect();
        var base = phone.anchor === 'top' ? stageBox.top : stageBox.bottom;
        return {
          x: phoneLeft() + phone.x * m,
          y: base - surface.getBoundingClientRect().top + phone.y * m
        };
      }
      var preset = desktopInitialPositions[name];
      if (!preset) return null;
      var stage = stageGeometry();
      var h = button.offsetHeight;
      var rel = preset.dy + h / (2 * stage.width);
      // The presets were laid out with the Memoji shifted left by 0.221 of its
      // width; if the shift differs (big screens), compensate so the stickers
      // keep their places on the page.
      var heroCenter = surfaceRect.left + surfaceRect.width / 2;
      var shift = (heroCenter - (stage.left + stage.width / 2)) / stage.width;
      var dx = preset.dx + (shift - 0.221);
      var x = stage.left + stage.width / 2 - surfaceRect.left + dx * stage.width;
      // Translate the education pair together, aligning Michigan's rotated
      // outer edge with the header favicon without changing their spacing.
      if (name === 'uofm' || name === 'duke') {
        var michigan = surface.querySelector('[data-sticker="uofm"]');
        var favicon = document.querySelector('.brand img');
        if (michigan && favicon) {
          var angle = parseFloat(getComputedStyle(michigan).getPropertyValue('--sticker-rotate')) * Math.PI / 180 || 0;
          var w = michigan.offsetWidth, mh = michigan.offsetHeight;
          var rotatedWidth = Math.abs(w * Math.cos(angle)) + Math.abs(mh * Math.sin(angle));
          var originalLeft = stage.left + stage.width / 2 + (desktopInitialPositions.uofm.dx + shift - 0.221) * stage.width + (w - rotatedWidth) / 2;
          x += favicon.getBoundingClientRect().left - originalLeft;
        }
      }
      return {
        x: x,
        y: stretchedTop(stage, surfaceRect, rel, h, verticalStretch(surfaceRect, stage))
      };
    }

    function positionHint() {
      if (!hintEl || !stageEl) return;
      var surfaceRect = surface.getBoundingClientRect();
      var stage = stageEl.getBoundingClientRect();
      if (!window.matchMedia('(min-width: 769px)').matches) {
        // Upper right of the Memoji.
        hintEl.style.left = (phoneLeft() + phoneUnit() * 0.52) + 'px';
        hintEl.style.top = (stage.top - surfaceRect.top + phoneUnit() * 0.01) + 'px';
        return;
      }
      var box = stageGeometry();
      var h = hintEl.offsetHeight;
      var rel = hintPosition.dy + h / (2 * box.width);
      hintEl.style.left = (box.left + box.width / 2 - surfaceRect.left + hintPosition.dx * box.width) + 'px';
      hintEl.style.top = stretchedTop(box, surfaceRect, rel, h, verticalStretch(surfaceRect, box)) + 'px';
    }
    var mobileStickerOffsetY = {
      earth: -16,
      film: -16,
      pokemon: -16
    };
    var desktopLayoutActive = window.matchMedia('(min-width: 769px)').matches;

    function setPosition(button, x, y, surfaceRect) {
      var maxX = Math.max(0, surfaceRect.width - button.offsetWidth);
      var maxY = Math.max(0, surfaceRect.height - button.offsetHeight);
      var clampedX = Math.min(Math.max(0, x), maxX);
      var clampedY = Math.min(Math.max(0, y), maxY);
      button.style.left = (clampedX / surfaceRect.width * 100) + '%';
      button.style.top = (clampedY / surfaceRect.height * 100) + '%';
    }

    function activateCanvas() {
      var surfaceRect = surface.getBoundingClientRect();
      var useDesktopLayout = window.matchMedia('(min-width: 769px)').matches;
      var positions = stickers.map(function (button) {
        var rect = button.getBoundingClientRect();
        var stickerName = button.getAttribute('data-sticker') || button.getAttribute('data-sticker-decorative');
        var preset = presetXY(stickerName, button, surfaceRect);
        var mobileOffsetY = useDesktopLayout ? 0 : (mobileStickerOffsetY[stickerName] || 0);
        return {
          button: button,
          x: preset ? preset.x : rect.left - surfaceRect.left,
          y: preset ? preset.y : rect.top - surfaceRect.top + mobileOffsetY
        };
      });

      positions.forEach(function (entry) {
        entry.button.classList.add('is-draggable');
        entry.button.style.position = 'absolute';
        setPosition(entry.button, entry.x, entry.y, surfaceRect);
      });
    }

    function constrainCanvas() {
      var surfaceRect = surface.getBoundingClientRect();
      var desktop = window.matchMedia('(min-width: 769px)').matches;
      stickers.forEach(function (button) {
        if (!button.classList.contains('is-draggable')) return;
        // A sticker nobody has moved follows the Memoji as the window resizes;
        // one the visitor dragged keeps its place on the canvas.
        var name = button.getAttribute('data-sticker') || button.getAttribute('data-sticker-decorative');
        var preset = !button.dataset.userMoved ? presetXY(name, button, surfaceRect) : null;
        if (preset) {
          setPosition(button, preset.x, preset.y, surfaceRect);
          return;
        }
        var rect = button.getBoundingClientRect();
        setPosition(button, rect.left - surfaceRect.left, rect.top - surfaceRect.top, surfaceRect);
      });
      positionHint();
    }

    stickers.forEach(function (button) {
      // Keep the responsive preset positioning, but temporarily disable dragging.
      if (surface.dataset.stickerDrag === 'disabled') return;
      button.addEventListener('pointerdown', function (event) {
        if (isOpen || (event.pointerType === 'mouse' && event.button !== 0)) return;
        var rect = button.getBoundingClientRect();
        drag = {
          button: button,
          pointerId: event.pointerId,
          offsetX: event.clientX - rect.left,
          offsetY: event.clientY - rect.top,
          startX: event.clientX,
          startY: event.clientY,
          moved: false
        };
        button.setPointerCapture(event.pointerId);
      });

      button.addEventListener('pointermove', function (event) {
        if (!drag || drag.button !== button || drag.pointerId !== event.pointerId) return;
        var distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
        if (distance > 6) drag.moved = true;
        if (!drag.moved) return;
        button.dataset.userMoved = 'true';
        event.preventDefault();
        var surfaceRect = surface.getBoundingClientRect();
        setPosition(button, event.clientX - surfaceRect.left - drag.offsetX, event.clientY - surfaceRect.top - drag.offsetY, surfaceRect);
        button.classList.add('is-dragging');
      });

      function finishDrag(event) {
        if (!drag || drag.button !== button || drag.pointerId !== event.pointerId) return;
        if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
        if (drag.moved) {
          button.dataset.ignoreStickerClick = 'true';
          window.setTimeout(function () { delete button.dataset.ignoreStickerClick; }, 350);
        }
        button.classList.remove('is-dragging');
        drag = null;
      }

      button.addEventListener('pointerup', finishDrag);
      button.addEventListener('pointercancel', finishDrag);
    });

    function resetCanvasForBreakpoint() {
      /* A mobile layout records flow positions near the left edge. Those
         coordinates are not meaningful after switching to desktop (and vice
         versa), so clear them before capturing the new layout. */
      stickers.forEach(function (button) {
        button.classList.remove('is-draggable', 'is-dragging');
        button.style.position = '';
        button.style.left = '';
        button.style.top = '';
        delete button.dataset.userMoved;
      });
      window.requestAnimationFrame(function () { activateCanvas(); positionHint(); });
    }

    function handleCanvasResize() {
      var useDesktopLayout = window.matchMedia('(min-width: 769px)').matches;
      if (useDesktopLayout !== desktopLayoutActive) {
        desktopLayoutActive = useDesktopLayout;
        resetCanvasForBreakpoint();
        return;
      }
      constrainCanvas();
    }

    activateCanvas();
    positionHint();
    window.addEventListener('resize', handleCanvasResize);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { constrainCanvas(); });
    }
  })();

  if (!overlay || !card || !inner) return;

  function setCardContent(button) {
    var entry = content[button.getAttribute('data-sticker')];
    if (!entry) return;
    var img = button.querySelector('img');
    if (cardImg && img) cardImg.src = img.src;
    var cardBackSource = null;
    if (cardBackImg && img) {
      cardBackImg.src = img.src;
      cardBackSource = cardBackImg.src;
    }
    if (cardTitle) cardTitle.textContent = entry.title;
    if (cardCopy) {
      if (entry.bodyHtml) cardCopy.innerHTML = entry.bodyHtml;
      else cardCopy.textContent = entry.body;
    }
    // The sticker's aspect ratio drives the enlarged front/back card.
    if (img && img.naturalWidth && img.naturalHeight) {
      card.style.setProperty('--card-ratio', img.naturalWidth / img.naturalHeight);
    }
    card.setAttribute('data-sticker-back', button.getAttribute('data-sticker'));
    prepareStickerHitMap(cardBackSource);
  }

  // Card containers are rectangular, but the artwork inside them is not.
  // Keep a compact alpha map of the source sticker so backdrop clicks in a
  // transparent corner of that rectangle still close the lightbox.
  function prepareStickerHitMap(expectedSource) {
    stickerHitMap = null;
    if (!cardBackImg || !expectedSource) return;
    // Assigning a new src can leave the previous image's decoded pixels
    // briefly available. Wait for the current source before sampling alpha.
    if (!cardBackImg.complete || cardBackImg.currentSrc !== expectedSource || !cardBackImg.naturalWidth || !cardBackImg.naturalHeight) {
      cardBackImg.addEventListener('load', function () {
        prepareStickerHitMap(expectedSource);
      }, { once: true });
      return;
    }
    try {
      var longestSide = 512;
      var scale = Math.min(1, longestSide / Math.max(cardBackImg.naturalWidth, cardBackImg.naturalHeight));
      var width = Math.max(1, Math.round(cardBackImg.naturalWidth * scale));
      var height = Math.max(1, Math.round(cardBackImg.naturalHeight * scale));
      var canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      var context = canvas.getContext('2d', { willReadFrequently: true });
      context.drawImage(cardBackImg, 0, 0, width, height);
      stickerHitMap = { context: context, width: width, height: height, source: expectedSource };
    } catch (error) {
      // If a browser cannot sample the image, retain the conservative
      // rectangular card hit area instead of risking accidental closes.
      stickerHitMap = null;
    }
  }

  function isPointOnVisibleSticker(event) {
    if (!cardBackImg || !stickerHitMap || stickerHitMap.source !== cardBackImg.currentSrc) return true;
    var rect = cardBackImg.getBoundingClientRect();
    if (!rect.width || !rect.height) return true;
    var x = Math.floor((event.clientX - rect.left) / rect.width * stickerHitMap.width);
    var y = Math.floor((event.clientY - rect.top) / rect.height * stickerHitMap.height);
    if (x < 0 || y < 0 || x >= stickerHitMap.width || y >= stickerHitMap.height) return false;
    try {
      return stickerHitMap.context.getImageData(x, y, 1, 1).data[3] > 24;
    } catch (error) {
      return true;
    }
  }

  function isCardContentTarget(target) {
    return target.closest('[data-sticker-card-content], .about-sticker-card__uofm-graduate, .about-sticker-card__child-cool, .about-sticker-card__film-list, .about-sticker-card__world-map, .about-sticker-card__duke-image, .about-sticker-card__pokemon');
  }

  // FLIP technique: compute the transform that maps the card's resting
  // (centered) rect onto the clicked sticker's current resting-spot
  // rect, so the entrance/exit animation can run in reverse from that
  // offset. Reads the button's live rect, so it works the same whether
  // that resting spot is on the face or floating in a gutter.
  function entranceTransform(button) {
    var btnRect = button.getBoundingClientRect();
    var cardRect = card.getBoundingClientRect();
    var dx = (btnRect.left + btnRect.width / 2) - (cardRect.left + cardRect.width / 2);
    var dy = (btnRect.top + btnRect.height / 2) - (cardRect.top + cardRect.height / 2);
    var scale = Math.max(0.04, btnRect.width / cardRect.width);
    var rotate = parseFloat(getComputedStyle(button).getPropertyValue('--sticker-rotate')) || 0;
    return 'translate(' + dx + 'px, ' + dy + 'px) scale(' + scale + ') rotate(' + rotate + 'deg)';
  }

  function onKeydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      moveToAdjacentSticker(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      moveToAdjacentSticker(1);
    }
  }

  function moveToAdjacentSticker(direction) {
    if (!interactiveStickers.length || !activeButton) return;
    var currentIndex = interactiveStickers.indexOf(activeButton);
    var nextIndex = (currentIndex + direction + interactiveStickers.length) % interactiveStickers.length;
    switchSticker(interactiveStickers[nextIndex]);
  }

  // A prior close() may still be waiting on its transitionend/timeout
  // when a new open/switch starts (fast re-click). Left alone, that
  // stale finish would later fire, force-hide the overlay and reset
  // the card's inline styles out from under the new card -- so any
  // in-flight close gets abandoned before a new one begins. The
  // button that was mid-close still needs its own lifted/expanded
  // state cleared here (finishClose won't run for it anymore), so it
  // reappears on the face immediately instead of staying hidden.
  function cancelPendingClose() {
    if (pendingCloseTimer) {
      window.clearTimeout(pendingCloseTimer);
      pendingCloseTimer = null;
    }
    if (pendingCloseHandler) {
      card.removeEventListener('transitionend', pendingCloseHandler);
      pendingCloseHandler = null;
    }
    if (cardContent) cardContent.style.opacity = '';
    if (pendingCloseButton) {
      pendingCloseButton.classList.remove('is-lifted');
      pendingCloseButton.setAttribute('aria-expanded', 'false');
      pendingCloseButton = null;
    }
  }

  function openFresh(button) {
    cancelPendingClose();
    isOpen = true;
    activeButton = button;
    setCardContent(button);
    overlay.hidden = false;
    overlay.classList.remove('is-visible');
    card.classList.remove('is-open');
    inner.classList.remove('is-flipped');
    card.style.transition = 'none';
    card.style.transform = 'none';
    void overlay.offsetWidth;
    var entrance = entranceTransform(button);
    card.style.transform = entrance;
    void card.offsetWidth;
    card.style.transition = '';

    button.classList.add('is-lifted');
    button.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () {
      overlay.classList.add('is-visible');
      card.classList.add('is-open');
      card.style.transform = '';
      inner.classList.add('is-flipped');
    });

    document.addEventListener('keydown', onKeydown);
    if (cardBack) cardBack.focus({ preventScroll: true });
  }

  function switchSticker(button) {
    cancelPendingClose();
    isOpen = true;
    var prevButton = activeButton;
    prevButton.classList.remove('is-lifted');
    prevButton.setAttribute('aria-expanded', 'false');
    activeButton = button;
    button.classList.add('is-lifted');
    button.setAttribute('aria-expanded', 'true');

    // Update the whole card in one frame. Delaying only the text left the
    // previous sticker visible without its copy during keyboard navigation.
    setCardContent(button);
    if (cardBack) cardBack.focus({ preventScroll: true });
  }

  function finishClose(button) {
    if (pendingCloseButton !== button) return;
    pendingCloseButton = null;
    overlay.hidden = true;
    card.style.transition = '';
    card.style.transform = '';
    button.classList.remove('is-lifted');
    button.setAttribute('aria-expanded', 'false');
    // Return keyboard focus to the originating sticker without showing a
    // misleading focus ring after an Escape/backdrop dismissal.
    button.classList.add('is-returned-from-card');
    button.addEventListener('blur', function () {
      button.classList.remove('is-returned-from-card');
    }, { once: true });
    button.focus();
    if (activeButton === button) activeButton = null;
  }

  function close() {
    var button = activeButton;
    // Already mid-close for this exact button (e.g. a second Escape
    // press while it's animating out) -- let the in-flight one finish
    // rather than restarting it.
    if (!button || pendingCloseButton === button) return;
    isOpen = false;
    pendingCloseButton = button;
    document.removeEventListener('keydown', onKeydown);

    var entrance = entranceTransform(button);
    inner.classList.remove('is-flipped');
    card.classList.remove('is-open');
    overlay.classList.remove('is-visible');
    card.style.transform = entrance;

    function settle() {
      if (pendingCloseTimer) {
        window.clearTimeout(pendingCloseTimer);
        pendingCloseTimer = null;
      }
      if (pendingCloseHandler) {
        card.removeEventListener('transitionend', pendingCloseHandler);
        pendingCloseHandler = null;
      }
      finishClose(button);
    }
    function onEnd(event) {
      if (event.target !== card || event.propertyName !== 'transform') return;
      settle();
    }
    pendingCloseHandler = onEnd;
    card.addEventListener('transitionend', onEnd);
    pendingCloseTimer = window.setTimeout(settle, 500);
  }

  stickers.forEach(function (button) {
    button.addEventListener('click', function (event) {
      if (button.dataset.ignoreStickerClick === 'true') {
        delete button.dataset.ignoreStickerClick;
        return;
      }
      button.classList.remove('is-returned-from-card');
      // Do not let the same click that opens a card reach the document-level
      // backdrop handler below; it would immediately close the new card.
      event.stopPropagation();
      // An open card is modal: any click outside it returns to the default
      // About composition instead of jumping to a different sticker.
      if (isOpen) {
        close();
      } else {
        openFresh(button);
      }
    });
    button.addEventListener('keydown', function () {
      button.classList.remove('is-returned-from-card');
    });
  });

  // The active overlay receives backdrop clicks directly. Keep the document
  // listener too for the persistent header, which sits above the overlay.
  overlay.addEventListener('click', function (event) {
    if (!isOpen) return;
    if (isCardContentTarget(event.target) || (event.target.closest('[data-sticker-card]') && isPointOnVisibleSticker(event))) return;
    close();
  });

  document.addEventListener('click', function (event) {
    if (!isOpen) return;
    if (isCardContentTarget(event.target) || (event.target.closest('[data-sticker-card]') && isPointOnVisibleSticker(event))) return;
    close();
  });

})();

/*==================== HERO LOAD-IN ====================
  Load-triggered only (see styles.css @keyframes heroLoadIn). Toggles
  body.loaded to start the staggered entrance animation, then once
  every group has had time to finish, adds body.is-settled (which pins
  the resting opacity/transform in CSS, independent of the animation)
  and clears each element's inline animation so the persona tab-switch
  transitions underneath work normally again. */
(function () {
  var TARGETS = '.persona-tabs, #heroCopy [data-copy-title], #heroCopy [data-copy-line]';
  var SETTLE_MS = 1150; // latest group: 0.4s delay + 0.7s duration + buffer

  function revealHero() {
    document.body.classList.add('loaded');

    setTimeout(function () {
      document.body.classList.add('is-settled');
      document.querySelectorAll(TARGETS).forEach(function (el) {
        el.style.animation = 'none';
      });
    }, SETTLE_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', revealHero);
  } else {
    revealHero();
  }
})();

/*==================== NAV ====================*/
document.addEventListener("DOMContentLoaded", function () {
  const navLinks   = document.querySelectorAll(".site-menu .nav-link");
  const footer     = document.getElementById("footer");
  const contactLink = document.querySelector('.site-menu .nav-link[href="#footer"]');
  const workLink    = document.querySelector('.site-menu .nav-link[href="#portfolio"]');

  navLinks.forEach(link => {
    const href = link.getAttribute("href") || "";
    if (href.startsWith("#")) {
      link.addEventListener("click", () => {
        navLinks.forEach(l => l.classList.remove("active"));
        link.classList.add("active");
      });
    }
  });

  if (footer && contactLink && workLink && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            contactLink.classList.add("active");
            workLink.classList.remove("active");
          } else {
            contactLink.classList.remove("active");
            workLink.classList.add("active");
          }
        });
      },
      { threshold: 0.35 }
    );
    observer.observe(footer);
  }

  /* Shared phone menu ----------------------------------------------------
     The markup is repeated across static pages, so the control is added
     here once rather than creating a second menu or duplicating header HTML.
     The existing list is hidden while closed, which removes its links from
     keyboard navigation; it becomes the full overlay when opened. */
  const siteNav = document.querySelector('.site-nav');
  const siteMenu = document.querySelector('.site-menu');
  const header = document.querySelector('.header');
  const phoneMenuQuery = window.matchMedia('(max-width: 1024px)');

  if (siteNav && siteMenu && header) {
    const menuId = siteMenu.id || 'site-menu';
    siteMenu.id = menuId;

    const menuButton = document.createElement('button');
    menuButton.type = 'button';
    menuButton.className = 'site-menu-toggle';
    menuButton.setAttribute('aria-controls', menuId);
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open menu');
    menuButton.innerHTML = [
      '<span class="site-menu-toggle__icon" aria-hidden="true">',
      '<span class="site-menu-toggle__line"></span>',
      '<span class="site-menu-toggle__line"></span>',
      '<span class="site-menu-toggle__line"></span>',
      '</span>'
    ].join('');
    siteNav.insertBefore(menuButton, siteMenu);

    function setMenuState(open, restoreFocus) {
      const isPhone = phoneMenuQuery.matches;
      const shouldOpen = isPhone && open;

      siteMenu.hidden = isPhone && !shouldOpen;
      menuButton.hidden = !isPhone;
      menuButton.classList.toggle('is-open', shouldOpen);
      menuButton.setAttribute('aria-expanded', String(shouldOpen));
      menuButton.setAttribute('aria-label', shouldOpen ? 'Close menu' : 'Open menu');
      header.classList.toggle('is-menu-open', shouldOpen);
      document.documentElement.classList.toggle('site-menu-open', shouldOpen);
      document.body.classList.toggle('site-menu-open', shouldOpen);

      if (restoreFocus && isPhone) {
        menuButton.focus();
      }
    }

    menuButton.addEventListener('click', function () {
      setMenuState(menuButton.getAttribute('aria-expanded') !== 'true', false);
    });

    siteMenu.addEventListener('click', function (event) {
      if (phoneMenuQuery.matches && event.target.closest('.nav-link')) {
        setMenuState(false, true);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        event.preventDefault();
        setMenuState(false, true);
      }
    });

    const syncMenuForViewport = function () { setMenuState(false, false); };
    if (phoneMenuQuery.addEventListener) {
      phoneMenuQuery.addEventListener('change', syncMenuForViewport);
    } else {
      phoneMenuQuery.addListener(syncMenuForViewport);
    }
    syncMenuForViewport();
  }
});

/*==================== BACK TO TOP ====================*/
document.querySelectorAll('.footer__back').forEach(function (link) {
  link.addEventListener('click', function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

/*==================== OCT PROJECT: IMPACT NUMBER COUNT-UP ====================
  Counts each .impact-number up from 0 once it scrolls into view.
  Handles both plain integers ("30") and percentages ("93%"). No-ops
  on pages without .impact-number or without IntersectionObserver. */
(function () {
  function animateCount(el, target, suffix, reduceMotion) {
    if (reduceMotion) {
      el.textContent = target + suffix;
      return;
    }
    var duration = 1000;
    var start = null;
    function tick(ts) {
      if (start === null) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      el.textContent = Math.round(target * eased) + suffix;
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = target + suffix;
      }
    }
    requestAnimationFrame(tick);
  }

  function init() {
    var numbers = document.querySelectorAll('.impact-number');
    if (!numbers.length) return;

    var reduceMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    numbers.forEach(function (el) {
      var match = el.textContent.trim().match(/^(\d+)(%?)$/);
      if (!match) return;
      var target = parseInt(match[1], 10);
      var suffix = match[2];

      if (reduceMotion || !('IntersectionObserver' in window)) {
        el.textContent = target + suffix;
        return;
      }

      el.textContent = '0' + suffix;

      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCount(el, target, suffix, false);
          observer.unobserve(el);
        });
      }, { threshold: 0.4 });
      observer.observe(el);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== OCT PROJECT: SURVEY STAT COUNT-UP ====================
  Starts the caregiver-survey statistics at 1 when they enter the viewport,
  then counts to their displayed value once. */
(function () {
  function animateCount(el, target, suffix) {
    var duration = 1000;
    var startTime = null;
    el.textContent = '1' + suffix;

    function tick(timestamp) {
      if (startTime === null) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(1 + ((target - 1) * eased)) + suffix;
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = target + suffix;
      }
    }
    requestAnimationFrame(tick);
  }

  function init() {
    var numbers = document.querySelectorAll('.research-stat-card__value');
    if (!numbers.length) return;

    var reduceMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    numbers.forEach(function (el) {
      var match = el.textContent.trim().match(/^(\d+)(%?\+?)$/);
      if (!match) return;
      var target = parseInt(match[1], 10);
      var suffix = match[2];

      if (reduceMotion || !('IntersectionObserver' in window)) return;

      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCount(el, target, suffix);
          observer.unobserve(el);
        });
      }, { threshold: 0.4 });
      observer.observe(el);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== OCT PROJECT: CHARACTER OVERLAY ====================
  Click a character tile to reveal its name + description; click again
  (or another tile) to close. No-ops on pages without .character-tile. */
(function () {
  function init() {
    var tiles = document.querySelectorAll('.character-tile');
    if (!tiles.length) return;

    tiles.forEach(function (tile) {
      tile.addEventListener('click', function () {
        var wasOpen = tile.classList.contains('is-open');
        tiles.forEach(function (t) { t.classList.remove('is-open'); });
        if (!wasOpen) tile.classList.add('is-open');
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== OCT PROJECT: CHARACTER BOARD CURSOR + LIGHTBOX ====
  Hovering the character finalists board (mouse/trackpad only) hides the
  default cursor and shows a small mint "view why" pill. The pill is
  positioned with left/top set to the pointer's raw clientX/clientY on
  every pointermove: no offset, no easing, no snapping toward tile
  centers or any other element: it just sits exactly where the pointer
  is, pointer-events:none so it can never itself become the hit target.
  Shown only between pointerenter and pointerleave on the board itself.
  Clicking the board opens a lightbox with all four finalists shown
  large, reasoning always visible (no further hover/click needed
  inside it), except clicks on a tile itself, which still hand off to
  the existing click-to-toggle overlay above, so that behavior stays
  intact. Closes via the close button, backdrop click, or Esc; focus
  moves into the lightbox on open and returns to the board on close.
  No-ops on pages without #charFinalistsBoard. */
(function () {
  function init() {
    var board = document.getElementById('charFinalistsBoard');
    var pill = document.getElementById('charCursorPill');
    var lightbox = document.getElementById('charBoardLightbox');
    if (!board || !lightbox) return;

    var closeBtn = lightbox.querySelector('.lightbox-close');
    var closeTimer = null;
    var CLOSE_MS = 150;

    if (pill) {
      function movePill(e) {
        pill.style.left = e.clientX + 'px';
        pill.style.top = e.clientY + 'px';
      }
      board.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'touch') return;
        movePill(e);
        pill.classList.add('is-visible');
      });
      board.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        movePill(e);
      });
      board.addEventListener('pointerleave', function (e) {
        if (e.pointerType === 'touch') return;
        pill.classList.remove('is-visible');
      });
    }

    function onKeydown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      }
    }

    function openLightbox() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      lightbox.hidden = false;
      void lightbox.offsetWidth; // force layout so opacity transitions from 0 instead of jumping straight to 1
      lightbox.classList.add('is-open');
      document.addEventListener('keydown', onKeydown);
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      lightbox.classList.remove('is-open');
      document.removeEventListener('keydown', onKeydown);
      closeTimer = setTimeout(function () {
        lightbox.hidden = true;
      }, CLOSE_MS);
      board.focus();
    }

    board.setAttribute('tabindex', board.getAttribute('tabindex') || '-1');
    board.addEventListener('click', function (e) {
      if (e.target.closest('.character-tile')) return;
      openLightbox();
    });

    Array.prototype.slice.call(lightbox.querySelectorAll('[data-lightbox-close]')).forEach(function (el) {
      el.addEventListener('click', closeLightbox);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== LIGHTBOX: TRIM TRANSPARENT EDGES ====================
  Some exports (OCT pupil / face views) carry empty transparent bands that
  are fine inside their fixed-ratio page tiles but read as dead space in a
  lightbox. Images opted in with data-lightbox-trim are re-drawn to their
  opaque bounding box for the lightbox only; the page keeps the full file.
  Falls back to the original source if the canvas can't be read. */
(function () {
  var cache = {};
  window.lightboxTrimmedSrc = function (img) {
    if (!img || !img.hasAttribute('data-lightbox-trim')) return null;
    var key = img.currentSrc || img.src;
    if (Object.prototype.hasOwnProperty.call(cache, key)) return cache[key];
    var w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return null; // not decoded yet; try again next time
    var result = null;
    try {
      var full = document.createElement('canvas');
      full.width = w;
      full.height = h;
      var ctx = full.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      var data = ctx.getImageData(0, 0, w, h).data;
      var top = h, bottom = -1, left = w, right = -1;
      for (var y = 0; y < h; y++) {
        for (var x = 0; x < w; x++) {
          if (data[(y * w + x) * 4 + 3] > 8) {
            if (y < top) top = y;
            if (y > bottom) bottom = y;
            if (x < left) left = x;
            if (x > right) right = x;
          }
        }
      }
      if (right >= left && bottom >= top && (left > 0 || top > 0 || right < w - 1 || bottom < h - 1)) {
        var cw = right - left + 1, ch = bottom - top + 1;
        var out = document.createElement('canvas');
        out.width = cw;
        out.height = ch;
        out.getContext('2d').drawImage(full, left, top, cw, ch, 0, 0, cw, ch);
        result = out.toDataURL('image/png');
      }
    } catch (e) {
      result = null;
    }
    cache[key] = result;
    return result;
  };
})();

/*==================== OCT RESEARCH IMAGE LIGHTBOX ====================
  Opens related persona, journey-map, and character-direction visuals at a
  readable scale. Enter/Space opens a visual; Left/Right and the side
  controls move within its image group; dots jump directly to an image. */
(function () {
  function init() {
    var triggers = Array.prototype.slice.call(document.querySelectorAll('.oct-lightbox-trigger'));
    var lightbox = document.getElementById('octImageLightbox');
    if (!triggers.length || !lightbox) return;

    var image = lightbox.querySelector('[data-oct-image-lightbox-image]');
    var caption = lightbox.querySelector('[data-oct-image-lightbox-caption]');
    var closeButton = lightbox.querySelector('.lightbox-close');
    var previousButton = lightbox.querySelector('[data-oct-image-lightbox-previous]');
    var nextButton = lightbox.querySelector('[data-oct-image-lightbox-next]');
    var dots = lightbox.querySelector('[data-oct-image-lightbox-dots]');
    var closeTimer = null;
    var activeTrigger = null;
    var activeGroup = [];
    var activeIndex = 0;
    var CLOSE_MS = 150;

    function onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showImage(activeIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showImage(activeIndex + 1);
      }
    }

    function setArrowState() {
      var hasMultipleImages = activeGroup.length > 1;
      previousButton.disabled = !hasMultipleImages;
      nextButton.disabled = !hasMultipleImages;
      previousButton.setAttribute('aria-label', 'Previous image');
      nextButton.setAttribute('aria-label', 'Next image');
    }

    function renderDots() {
      dots.innerHTML = '';
      activeGroup.forEach(function (trigger, index) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'oct-image-lightbox__dot';
        dot.setAttribute('aria-label', 'View image ' + (index + 1) + ' of ' + activeGroup.length + ': ' + trigger.alt);
        dot.setAttribute('aria-current', index === activeIndex ? 'true' : 'false');
        dot.addEventListener('click', function () {
          showImage(index);
        });
        dots.appendChild(dot);
      });
    }

    function showImage(index) {
      if (!activeGroup.length) return;
      activeIndex = (index + activeGroup.length) % activeGroup.length;
      var trigger = activeGroup[activeIndex];
      image.src = window.lightboxTrimmedSrc(trigger) || trigger.currentSrc || trigger.src;
      image.alt = trigger.alt;
      caption.textContent = trigger.alt;
      renderDots();
      setArrowState();
    }

    function openLightbox(trigger) {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }

      activeTrigger = trigger;
      var groupName = trigger.getAttribute('data-oct-lightbox-group');
      activeGroup = triggers.filter(function (item) {
        return item.getAttribute('data-oct-lightbox-group') === groupName;
      });
      activeIndex = activeGroup.indexOf(trigger);
      showImage(activeIndex);
      lightbox.hidden = false;
      void lightbox.offsetWidth;
      lightbox.classList.add('is-open');
      document.addEventListener('keydown', onKeydown);
      if (closeButton) closeButton.focus();
    }

    function closeLightbox() {
      if (lightbox.hidden) return;
      lightbox.classList.remove('is-open');
      document.removeEventListener('keydown', onKeydown);
      closeTimer = setTimeout(function () {
        lightbox.hidden = true;
        image.removeAttribute('src');
        if (activeTrigger) activeTrigger.focus();
        activeTrigger = null;
        activeGroup = [];
        activeIndex = 0;
        dots.innerHTML = '';
      }, CLOSE_MS);
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        openLightbox(trigger);
      });
      trigger.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        openLightbox(trigger);
      });
    });

    lightbox.addEventListener('click', function (event) {
      if (event.target.closest('.oct-image-lightbox__image, .oct-image-lightbox__caption, .oct-image-lightbox__arrow, .oct-image-lightbox__dots')) return;
      closeLightbox();
    });
    previousButton.addEventListener('click', function () { showImage(activeIndex - 1); });
    nextButton.addEventListener('click', function () { showImage(activeIndex + 1); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== HBOM + WEARBY IMAGE LIGHTBOX ====================
  Uses the same interaction model as OCT: keyboard activation, grouped
  arrow-key navigation, side controls, dots, backdrop close, and Escape.
  Shared by the HBOM page (.hbom-lightbox-trigger) and the Wearby page
  (.ootd-lightbox-trigger images plus the .physical-thumb buttons, whose
  data-caption supplies the caption), so both open identical, equally
  large viewers. */
(function () {
  function init() {
    var triggers = Array.prototype.slice.call(document.querySelectorAll('.hbom-lightbox-trigger, .ootd-lightbox-trigger, .physical-thumb'));
    var lightbox = document.querySelector('.hbom-image-lightbox');
    if (!triggers.length || !lightbox) return;

    var image = lightbox.querySelector('[data-hbom-image-lightbox-image]');
    var caption = lightbox.querySelector('[data-hbom-image-lightbox-caption]');
    var dialog = lightbox.querySelector('.lightbox-content');
    var previousButton = lightbox.querySelector('[data-hbom-image-lightbox-previous]');
    var nextButton = lightbox.querySelector('[data-hbom-image-lightbox-next]');
    var dots = lightbox.querySelector('[data-hbom-image-lightbox-dots]');
    var closeTimer = null;
    var activeTrigger = null;
    var activeGroup = [];
    var activeIndex = 0;
    var CLOSE_MS = 150;

    // A trigger is either the image itself or a button wrapping one.
    function imageOf(trigger) {
      return trigger.matches('img') ? trigger : trigger.querySelector('img');
    }
    function labelOf(trigger) {
      return trigger.getAttribute('data-caption') || imageOf(trigger).alt;
    }
    function groupOf(trigger) {
      return trigger.getAttribute('data-hbom-lightbox-group') ||
        trigger.getAttribute('data-ootd-lightbox-group') || 'physical';
    }

    function onKeydown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showImage(activeIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        showImage(activeIndex + 1);
      }
    }

    function setArrowState() {
      var hasMultipleImages = activeGroup.length > 1;
      previousButton.disabled = !hasMultipleImages;
      nextButton.disabled = !hasMultipleImages;
    }

    function renderDots() {
      dots.innerHTML = '';
      activeGroup.forEach(function (trigger, index) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'oct-image-lightbox__dot';
        dot.setAttribute('aria-label', 'View image ' + (index + 1) + ' of ' + activeGroup.length + ': ' + labelOf(trigger));
        dot.setAttribute('aria-current', index === activeIndex ? 'true' : 'false');
        dot.addEventListener('click', function () { showImage(index); });
        dots.appendChild(dot);
      });
    }

    function showImage(index) {
      if (!activeGroup.length) return;
      activeIndex = (index + activeGroup.length) % activeGroup.length;
      var trigger = activeGroup[activeIndex];
      var source = imageOf(trigger);
      image.src = window.lightboxTrimmedSrc(source) || source.currentSrc || source.src;
      image.alt = labelOf(trigger);
      caption.textContent = labelOf(trigger);
      renderDots();
      setArrowState();
    }

    function openLightbox(trigger) {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      activeTrigger = trigger;
      var groupName = groupOf(trigger);
      activeGroup = triggers.filter(function (item) {
        return groupOf(item) === groupName;
      });
      activeIndex = activeGroup.indexOf(trigger);
      showImage(activeIndex);
      lightbox.hidden = false;
      void lightbox.offsetWidth;
      lightbox.classList.add('is-open');
      document.addEventListener('keydown', onKeydown);
      if (activeGroup.length > 1 && previousButton) {
        previousButton.focus();
      } else if (dialog) {
        dialog.focus();
      }
    }

    function closeLightbox() {
      if (lightbox.hidden) return;
      lightbox.classList.remove('is-open');
      document.removeEventListener('keydown', onKeydown);
      closeTimer = setTimeout(function () {
        lightbox.hidden = true;
        image.removeAttribute('src');
        if (activeTrigger) activeTrigger.focus();
        activeTrigger = null;
        activeGroup = [];
        activeIndex = 0;
        dots.innerHTML = '';
      }, CLOSE_MS);
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function () { openLightbox(trigger); });
      trigger.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        openLightbox(trigger);
      });
    });

    lightbox.addEventListener('click', function (event) {
      if (event.target.closest('.oct-image-lightbox__image, .oct-image-lightbox__caption, .oct-image-lightbox__arrow, .oct-image-lightbox__dots')) return;
      closeLightbox();
    });
    previousButton.addEventListener('click', function () { showImage(activeIndex - 1); });
    nextButton.addEventListener('click', function () { showImage(activeIndex + 1); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== PROJECT SECTION KEYBOARD NAVIGATION ====================
  On project pages, Shift + Up/Down moves to the previous/next section and
  places focus on its heading so the destination is announced. The shortcut
  is ignored while a form field or editable content is active. */
(function () {
  function init() {
    if (!document.body.classList.contains('project-page')) return;

    function isEditable(element) {
      return element && (element.matches('input, textarea, select, [contenteditable="true"]') || element.isContentEditable);
    }

    function currentSection(sections) {
      var focusedSection = document.activeElement && document.activeElement.closest('.project-section');
      if (focusedSection) return focusedSection;

      var targetY = window.innerHeight * 0.25;
      return sections.reduce(function (closest, section) {
        return Math.abs(section.getBoundingClientRect().top - targetY) < Math.abs(closest.getBoundingClientRect().top - targetY) ? section : closest;
      }, sections[0]);
    }

    document.addEventListener('keydown', function (event) {
      if (!event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || isEditable(document.activeElement)) return;

      var sections = Array.prototype.slice.call(document.querySelectorAll('.project-section'));
      if (!sections.length) return;
      var current = currentSection(sections);
      var currentIndex = sections.indexOf(current);
      var nextIndex = event.key === 'ArrowDown' ? currentIndex + 1 : currentIndex - 1;
      if (nextIndex < 0 || nextIndex >= sections.length) return;

      event.preventDefault();
      var destination = sections[nextIndex];
      var heading = destination.querySelector('h1, h2, h3');
      destination.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== PERSONA COPY ====================
  Single place to edit the hero copy per audience tab.

  title: use [[...]] to mark the highlighted phrase (exactly one pair).
  titleMode: how that phrase reveals:
    'reveal'    marker-stroke clip-path sweep (Tab 1)
    'scramble'  characters flicker then settle, left to right (Tab 2)
    'pipeline'  each comma-separated word fades in as its own step,
                underlining the previous word once the next appears (Tab 3)

  line1 / line1Mode: line1Mode 'text' = plain line; 'pipeline' = arrow-
  separated segments that light up left to right (Tab 3's process line).
  line2: plain static line, or null to hide it (Tab 2 replaces it with chips).
  chips: array of short strings shown as pill chips (Tab 2 only) or null.
  resume: optional { text, href } to show the résumé link. */
var PERSONA_COPY = {
  anyone: {
    titleMode: 'reveal',
    title: 'Jade is a product designer\nwith a [[statistics]] background.',
    line1Mode: 'text',
    line1: 'MEng Design & Technology Innovation @ Duke',
    line2: null,
    chips: null,
    resume: null
  },
  recruiters: {
    titleMode: 'scramble',
    title: 'I solve complex problems\nthrough design and data.',
    line1Mode: 'text',
    line1: 'Seeking UX & product design internships for Summer 2027.',
    line2: null,
    chips: null,
    resume: null
  },
  designers: {
    titleMode: 'text',
    title: 'Like problems where the cause\nisn’t obvious. Yes, even movies.',
    line1Mode: 'text',
    line1: null,
    line2: null,
    chips: null,
    resume: null
  }
};

/*==================== PERSONA SWITCHER ====================
  Click-triggered only, no hover-dependent behavior. Every tab's
  extra effect (scramble, pipeline words, chips, lit segments) starts
  once the headline has landed (~300ms) and finishes within ~1s total.
  Respects prefers-reduced-motion by swapping instantly. */
(function () {
  var STAGGER_MS = 60;
  var EXIT_MS = 150;
  var LAND_MS = 300; // when the headline's own fade+slide lands
  var SCRAMBLE_CHARS = '01#$%&*+=?/';

  function escapeHTML(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function splitTitle(title) {
    var parts = title.split(/\[\[|\]\]/);
    return { before: parts[0], mint: parts.length > 1 ? parts[1] : null, after: parts[2] || '' };
  }

  // "abc [[def]] ghi" -> "abc <span class="text-mint" data-mint>def</span> ghi",
  // or, for titleMode "pipeline", each comma-separated word gets its own span.
  // When copy.revealSrc is set, the mint phrase also becomes a
  // .reveal-trigger carrying a nested .hero-reveal-img, a pure-CSS
  // :hover/:focus-visible reveal, no JS involved in showing it (see
  // .hero-reveal-img in styles.css). For "pipeline" mode that means
  // wrapping the whole run of per-word spans in one outer trigger,
  // since there's no single mint span there.
  function renderTitleHTML(copy) {
    var t = splitTitle(copy.title);
    function formatTitleText(text) {
      return escapeHTML(text).replace(/\n/g, '<br>');
    }
    if (t.mint === null) return formatTitleText(copy.title);
    var revealImg = copy.revealSrc
      ? '<img class="hero-reveal-img" src="' + escapeHTML(copy.revealSrc) + '" alt="' + escapeHTML(copy.revealAlt || '') + '">'
      : '';
    if (copy.titleMode === 'pipeline') {
      var words = t.mint.split(', ');
      var wordsHTML = words.map(function (w, i) {
        return '<span class="text-mint-word" data-word="' + i + '">' + escapeHTML(w) + '</span>';
      }).join(', ');
      var pipelineTrigger = copy.revealSrc
        ? '<span class="reveal-trigger" tabindex="0">' + wordsHTML + revealImg + '</span>'
        : wordsHTML;
      return formatTitleText(t.before) + pipelineTrigger + formatTitleText(t.after);
    }
    var triggerAttrs = copy.revealSrc ? ' tabindex="0"' : '';
    // Mint text sits in its own inner span so scrambleReveal's
    // textContent rewrites (Tab 2) never wipe out the sibling reveal
    // image: only [data-mint] > .mint-text gets rewritten as text.
    return formatTitleText(t.before) +
      '<span class="text-mint reveal-trigger" data-mint data-mint-mode="' + copy.titleMode + '"' + triggerAttrs + '><span class="mint-text">' + escapeHTML(t.mint) + '</span>' + revealImg + '</span>' +
      formatTitleText(t.after);
  }

  // Plain text, or (titleMode-independent) arrow-separated segments
  // for line1Mode "pipeline".
  function renderLine1HTML(copy) {
    if (copy.line1Mode === 'pipeline') {
      return copy.line1.split(' → ').map(function (seg) {
        return '<span class="pipeline-segment" data-segment>' + escapeHTML(seg) + '</span>';
      }).join(' <span class="pipeline-arrow">→</span> ');
    }
    return escapeHTML(copy.line1);
  }

  function populate(container, copy) {
    container.querySelector('[data-copy-title]').innerHTML = renderTitleHTML(copy);

    var line1 = container.querySelector('[data-copy-line="1"]');
    if (copy.line1) {
      line1.innerHTML = renderLine1HTML(copy);
      line1.hidden = false;
    } else {
      line1.hidden = true;
    }

    var line2 = container.querySelector('[data-copy-line="2"]');
    if (copy.line2) {
      line2.textContent = copy.line2;
      line2.hidden = false;
    } else {
      line2.hidden = true;
    }

    var chipsEl = container.querySelector('[data-copy-chips]');
    chipsEl.innerHTML = '';
    if (copy.chips) {
      copy.chips.forEach(function (text) {
        var chip = document.createElement('span');
        chip.className = 'hero-chip';
        chip.textContent = text;
        chipsEl.appendChild(chip);
      });
      chipsEl.hidden = false;
    } else {
      chipsEl.hidden = true;
    }

    var link = container.querySelector('[data-copy-link]');
    if (copy.resume) {
      link.textContent = copy.resume.text;
      link.href = copy.resume.href;
      link.hidden = false;
    } else {
      link.hidden = true;
    }
  }

  // Flicker through random glyphs, settling into the final characters
  // left to right over `duration` ms. Whitespace is left untouched.
  function scrambleReveal(el, finalText, duration) {
    var chars = finalText.split('');
    var n = chars.length;
    var start = Date.now();
    var timer = setInterval(function () {
      var elapsed = Date.now() - start;
      var out = '';
      var done = true;
      for (var i = 0; i < n; i++) {
        var settleAt = (i / n) * duration;
        if (elapsed >= settleAt || /\s/.test(chars[i])) {
          out += chars[i];
        } else {
          done = false;
          out += SCRAMBLE_CHARS[(Math.random() * SCRAMBLE_CHARS.length) | 0];
        }
      }
      el.textContent = out;
      if (done) {
        clearInterval(timer);
        el.textContent = finalText;
      }
    }, 45);
    return function cancel() {
      clearInterval(timer);
      el.textContent = finalText;
    };
  }

  function initPersona() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.persona-tab'));
    var heroEl = document.getElementById('heroCopy');
    if (!tabs.length || !heroEl) return;

    var reduceMotion = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // setTimeout/interval-cancel functions for whatever the currently
    // active tab's extra effect scheduled, so a fast second click
    // doesn't leave a stale scramble/pipeline timer still running
    var pendingCancels = [];
    function clearPending() {
      pendingCancels.forEach(function (cancel) { cancel(); });
      pendingCancels = [];
    }
    function schedule(fn, delay) {
      var id = setTimeout(fn, delay);
      pendingCancels.push(function () { clearTimeout(id); });
    }

    function getLines() {
      var lines = [heroEl.querySelector('[data-copy-title]')];
      var line1 = heroEl.querySelector('[data-copy-line="1"]');
      if (!line1.hidden) lines.push(line1);
      var line2 = heroEl.querySelector('[data-copy-line="2"]');
      if (!line2.hidden) lines.push(line2);
      return lines;
    }

    // ---- Tab-specific extras, all timed off LAND_MS (headline landing) ----
    function revealMint(copy) {
      if (copy.titleMode === 'reveal') {
        var mint = heroEl.querySelector('[data-mint]');
        if (!mint) return;
        mint.classList.remove('is-revealed');
        void mint.offsetWidth;
        mint.classList.add('is-revealed'); // its own transition-delay does the waiting
      } else if (copy.titleMode === 'scramble') {
        var scrambleEl = heroEl.querySelector('[data-mint] .mint-text');
        if (!scrambleEl) return;
        var finalText = scrambleEl.textContent;
        schedule(function () {
          pendingCancels.push(scrambleReveal(scrambleEl, finalText, 350));
        }, LAND_MS);
      } else if (copy.titleMode === 'pipeline') {
        var words = heroEl.querySelectorAll('[data-word]');
        var leadIn = 100, stagger = 250;
        words.forEach(function (w, i) {
          schedule(function () {
            w.classList.add('is-in');
            if (i > 0) words[i - 1].classList.add('is-done');
            if (i === words.length - 1) {
              schedule(function () { w.classList.add('is-done'); }, 200);
            }
          }, leadIn + i * stagger);
        });
      }
    }

    function revealChips(copy) {
      if (!copy.chips) return;
      var chips = heroEl.querySelectorAll('[data-copy-chips] .hero-chip');
      chips.forEach(function (chip, i) {
        schedule(function () { chip.classList.add('is-in'); }, LAND_MS + i * 80);
      });
    }

    function revealResume(copy) {
      var link = heroEl.querySelector('[data-copy-link]');
      if (link.hidden) return;
      var delay = copy.chips ? LAND_MS + copy.chips.length * 80 : LAND_MS;
      schedule(function () {
        link.style.transitionDelay = '0ms';
        void link.offsetWidth;
        link.classList.remove('is-priming');
      }, delay);
    }

    function revealPipelineSegments(copy) {
      if (copy.line1Mode !== 'pipeline') return;
      var segs = heroEl.querySelectorAll('[data-segment]');
      segs.forEach(function (seg, i) {
        schedule(function () { seg.classList.add('is-lit'); }, LAND_MS + i * 200);
      });
    }

    function revealInReduced(copy) {
      getLines().forEach(function (el) { el.classList.remove('is-priming'); });
      var mint = heroEl.querySelector('[data-mint]');
      if (mint) mint.classList.add('is-revealed');
      heroEl.querySelectorAll('[data-word]').forEach(function (w) {
        w.classList.add('is-in', 'is-done');
      });
      heroEl.querySelectorAll('[data-copy-chips] .hero-chip').forEach(function (c) {
        c.classList.add('is-in');
      });
      heroEl.querySelectorAll('[data-segment]').forEach(function (s) {
        s.classList.add('is-lit');
      });
      var link = heroEl.querySelector('[data-copy-link]');
      link.classList.remove('is-priming');
    }

    function revealIn(copy) {
      if (reduceMotion) {
        revealInReduced(copy);
        return;
      }

      var lines = getLines();
      lines.forEach(function (el, i) {
        el.style.transitionDelay = (i * STAGGER_MS) + 'ms';
      });
      // force layout so the transitions below actually animate from
      // their "primed"/hidden state instead of jumping straight in
      void heroEl.offsetWidth;
      lines.forEach(function (el) { el.classList.remove('is-priming'); });

      revealMint(copy);
      revealChips(copy);
      revealResume(copy);
      revealPipelineSegments(copy);
    }

    function switchTo(persona, automatic) {
      var copy = PERSONA_COPY[persona];
      if (!copy) return;

      clearPending();
      heroEl.setAttribute('aria-live', automatic ? 'off' : 'polite');

      if (reduceMotion) {
        populate(heroEl, copy);
        revealIn(copy);
        return;
      }

      var outgoing = getLines();
      var chipsEl = heroEl.querySelector('[data-copy-chips]');
      var link = heroEl.querySelector('[data-copy-link]');
      if (!chipsEl.hidden) outgoing = outgoing.concat([].slice.call(chipsEl.querySelectorAll('.hero-chip')));
      if (!link.hidden) outgoing.push(link);

      outgoing.forEach(function (el) {
        el.style.transitionDelay = '0s';
        el.classList.add('is-exiting');
      });

      schedule(function () {
        populate(heroEl, copy);

        var incoming = getLines();
        var newLink = heroEl.querySelector('[data-copy-link]');
        if (!newLink.hidden) incoming.push(newLink);
        incoming.forEach(function (el) {
          el.classList.remove('is-exiting');
          el.classList.add('is-priming');
        });

        revealIn(copy);
      }, EXIT_MS);
    }

    function activateTab(tab, automatic) {
      var target = tab.getAttribute('data-persona');

      tabs.forEach(function (t) {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');

      switchTo(target, automatic);
    }

    var AUTO_CYCLE_MS = 7000;
    var autoCycleTimer = null;

    function cycleToNext() {
      if (document.hidden) return;
      var current = tabs.findIndex(function (tab) {
        return tab.getAttribute('aria-selected') === 'true';
      });
      activateTab(tabs[(current + 1) % tabs.length], true);
    }

    function startAutoCycle() {
      if (reduceMotion || autoCycleTimer) return;
      autoCycleTimer = setInterval(cycleToNext, AUTO_CYCLE_MS);
    }

    function stopAutoCycle() {
      if (!autoCycleTimer) return;
      clearInterval(autoCycleTimer);
      autoCycleTimer = null;
    }

    function stopAutoCycleAfterManualSelection() {
      stopAutoCycle();
    }

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        stopAutoCycleAfterManualSelection();
        activateTab(tab, false);
      });
    });

    // Populate the initially selected tab too: its supporting lines are
    // intentionally empty/hidden in the static markup until JavaScript runs.
    populate(heroEl, PERSONA_COPY.anyone);
    revealIn(PERSONA_COPY.anyone);

    // Give passive visitors a chance to discover each introduction. Once a
    // visitor selects a tab, keep their chosen introduction in place.
    if (!reduceMotion) {
      startAutoCycle();
    }

    // ---- Reserve hero height across all three tabs (no layout shift) ----
    function computeMinHeight() {
      heroEl.style.minHeight = '0';

      var clone = heroEl.cloneNode(true);
      clone.style.position = 'absolute';
      clone.style.visibility = 'hidden';
      clone.style.pointerEvents = 'none';
      clone.style.left = '-9999px';
      clone.style.top = '0';
      clone.style.width = heroEl.getBoundingClientRect().width + 'px';
      document.body.appendChild(clone);

      var max = 0;
      Object.keys(PERSONA_COPY).forEach(function (key) {
        populate(clone, PERSONA_COPY[key]);
        max = Math.max(max, clone.scrollHeight);
      });

      document.body.removeChild(clone);
      heroEl.style.minHeight = max + 'px';
    }

    computeMinHeight();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(computeMinHeight);
    }

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(computeMinHeight, 150);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPersona);
  } else {
    initPersona();
  }
})();

/*==================== MISC PAGE: RADIAL CLUSTER ====================
  Nodes are laid out on a tilted-ellipse orbit via plain JS trig (angle
  against a horizontal semi-axis read from the --cluster-radius custom
  property, squeezed vertically for the Saturn-ring look; see layout()
  below for the ellipse/depth math). Dragging the cluster
  (pointer or touch) rotates the whole ring by the angle the pointer
  swept; a small movement threshold distinguishes a drag from a tap so
  clicking a node still navigates normally. Auto-drift is a slow,
  constant rotation that pauses only while the pointer or focus is
  actually on a node (bound per node, not the cluster area, so passing
  near a circle doesn't stop it) and is skipped entirely under
  prefers-reduced-motion. A custom "View" cursor pill follows the
  pointer while it's over a node (mouse/trackpad only), replacing the
  default cursor there; scoped to misc nodes via .misc-cursor-pill in
  styles.css. Below ~760px the CSS collapses the cluster to a static
  list (see styles.css), so layout/drag are skipped there since
  position:static ignores the transform anyway.
  No-ops on pages without .misc-cluster. */
(function () {
  var DRAG_THRESHOLD = 6; // px of pointer travel before a press counts as a drag, not a tap
  var DRIFT_SPEED = 0.00025; // radians per ms; slow, roughly one turn every ~4 minutes
  var LIST_BREAKPOINT = '(max-width: 760px)';
  var ELLIPSE_RATIO = 0.53; // vertical/horizontal, matches a ~58deg tilt (cos 58deg)
  var SCALE_BACK = 0.72, SCALE_FRONT = 1.08; // depth-based node size (Misc page only)
  var OPACITY_BACK = 0.55, OPACITY_FRONT = 1;

  function init() {
    var cluster = document.getElementById('miscCluster');
    var list = document.getElementById('miscNodeList');
    if (!cluster || !list) return;

    var nodes = Array.prototype.slice.call(list.querySelectorAll('.misc-node'));
    if (!nodes.length) return;

    var radiusProbe = cluster.querySelector('.misc-cluster-radius-probe');

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var listMode = window.matchMedia && window.matchMedia(LIST_BREAKPOINT).matches;

    var rotationOffset = 0; // radians, accumulated from drag
    var driftPaused = false;
    var driftTimer = null;
    var lastDriftTick = null;

    // getComputedStyle().getPropertyValue on a custom property returns
    // its literal clamp() text, not a resolved length, so the radius is
    // read off a hidden probe element whose width is set to the
    // variable in CSS (see .misc-cluster-radius-probe in styles.css).
    function radius() {
      if (!radiusProbe) return 0;
      return radiusProbe.getBoundingClientRect().width;
    }

    // Nodes sit on a tilted-ellipse orbit (Saturn-ring look) instead of
    // a flat circle: a = horizontal semi-axis (read from CSS), b = a *
    // ELLIPSE_RATIO for the vertical squeeze. Depth (front/back) comes
    // straight out of the same sin(angle) used for y, so it's already
    // in sync with position: nodes toward the bottom of the ellipse
    // read as "close" (bigger, more opaque), nodes toward the top read
    // as "far" (smaller, dimmer).
    function layout() {
      if (listMode) return;
      var a = radius();
      var b = a * ELLIPSE_RATIO;
      var total = nodes.length;
      nodes.forEach(function (node, i) {
        var angle = (i / total) * Math.PI * 2 - Math.PI / 2 + rotationOffset;
        var x = Math.cos(angle) * a;
        var y = Math.sin(angle) * b;
        var depth = (Math.sin(angle) + 1) / 2; // 0 = back, 1 = front
        var scale = SCALE_BACK + (SCALE_FRONT - SCALE_BACK) * depth;
        var opacity = OPACITY_BACK + (OPACITY_FRONT - OPACITY_BACK) * depth;
        node.style.transform = 'translate(-50%, -50%) translate(' + x + 'px, ' + y + 'px) scale(' + scale + ')';
        node.style.opacity = opacity;
        node.style.zIndex = String(2 + Math.round(depth * 8));
      });
    }

    // ---- Drag to rotate (pointer covers mouse + touch + pen) ----
    var pointerId = null;
    var startClientX = 0, startClientY = 0;
    var startPointerAngle = 0, startRotation = 0;
    var dragMoved = false;

    function angleFromCenter(clientX, clientY) {
      var rect = cluster.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      return Math.atan2(clientY - cy, clientX - cx);
    }

    function onPointerMove(e) {
      if (e.pointerId !== pointerId) return;
      var dx = e.clientX - startClientX;
      var dy = e.clientY - startClientY;
      if (!dragMoved && Math.sqrt(dx * dx + dy * dy) > DRAG_THRESHOLD) {
        dragMoved = true;
      }
      if (dragMoved) {
        var currentAngle = angleFromCenter(e.clientX, e.clientY);
        rotationOffset = startRotation + (currentAngle - startPointerAngle);
        layout();
      }
    }

    function onPointerUp(e) {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      cluster.classList.remove('is-dragging');
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('pointercancel', onPointerUp);
    }

    function onPointerDown(e) {
      if (listMode || (e.button !== undefined && e.button !== 0)) return;
      pointerId = e.pointerId;
      startClientX = e.clientX;
      startClientY = e.clientY;
      startPointerAngle = angleFromCenter(e.clientX, e.clientY);
      startRotation = rotationOffset;
      dragMoved = false;
      cluster.classList.add('is-dragging');
      document.addEventListener('pointermove', onPointerMove);
      document.addEventListener('pointerup', onPointerUp);
      document.addEventListener('pointercancel', onPointerUp);
    }

    cluster.addEventListener('pointerdown', onPointerDown);

    // Swallow the click that would otherwise fire on whatever node ends
    // up under the pointer after a drag, so dragging never triggers a
    // navigation; a plain tap (no movement past the threshold) still
    // reaches the link normally.
    cluster.addEventListener('click', function (e) {
      if (dragMoved) {
        e.preventDefault();
        e.stopPropagation();
        dragMoved = false;
      }
    }, true);

    // ---- Optional auto-drift: slow, pausable, off under reduced motion.
    // setInterval rather than requestAnimationFrame: rAF is suspended
    // outright in some background/inactive-tab conditions, which would
    // silently freeze a continuous loop like this one; setInterval
    // keeps ticking (browsers only throttle its rate), which is all a
    // slow drift like this needs. Rotation itself is still computed
    // from real elapsed time (Date.now() deltas), not tick count, so
    // the speed stays correct regardless of how often it fires. */
    var DRIFT_INTERVAL_MS = 50;

    function driftTick() {
      var now = Date.now();
      if (!driftPaused) {
        if (lastDriftTick !== null) {
          rotationOffset += (now - lastDriftTick) * DRIFT_SPEED;
          layout();
        }
        lastDriftTick = now;
      } else {
        lastDriftTick = null;
      }
    }

    function pauseDrift() { driftPaused = true; }
    function resumeDrift() { driftPaused = false; }

    function startDrift() {
      if (driftTimer) return;
      lastDriftTick = null;
      driftTimer = setInterval(driftTick, DRIFT_INTERVAL_MS);
    }
    function stopDrift() {
      if (!driftTimer) return;
      clearInterval(driftTimer);
      driftTimer = null;
    }

    if (!reduceMotion && !listMode) {
      // Bound per node (not the whole cluster) so drift only pauses when
      // the pointer is actually over a circle, not merely near one.
      nodes.forEach(function (node) {
        node.addEventListener('pointerenter', pauseDrift);
        node.addEventListener('pointerleave', function () {
          if (pointerId === null) resumeDrift();
        });
        node.addEventListener('touchstart', pauseDrift, { passive: true });
      });
      cluster.addEventListener('focusin', pauseDrift);
      cluster.addEventListener('focusout', function () {
        if (!cluster.contains(document.activeElement)) resumeDrift();
      });
      startDrift();
    }

    // ---- Custom "View" cursor pill: follows the pointer while hovering
    // a node (mouse/trackpad only; the default cursor is hidden there
    // via CSS). Touch is excluded since there's no hover to follow.
    var cursorPill = document.getElementById('miscCursorPill');
    if (cursorPill) {
      nodes.forEach(function (node) {
        node.addEventListener('pointerenter', function (e) {
          if (e.pointerType === 'touch') return;
          // Position immediately on entry (not just on the next
          // pointermove) so the pill never flashes at its off-screen
          // default spot before the first movement tick.
          cursorPill.style.transform = 'translate(' + (e.clientX + 16) + 'px, ' + (e.clientY + 16) + 'px)';
          cursorPill.classList.add('is-visible');
        });
        node.addEventListener('pointermove', function (e) {
          if (e.pointerType === 'touch') return;
          cursorPill.style.transform = 'translate(' + (e.clientX + 16) + 'px, ' + (e.clientY + 16) + 'px)';
        });
        node.addEventListener('pointerleave', function (e) {
          if (e.pointerType === 'touch') return;
          cursorPill.classList.remove('is-visible');
        });
      });
    }

    layout();

    window.addEventListener('resize', function () {
      var nowListMode = window.matchMedia && window.matchMedia(LIST_BREAKPOINT).matches;
      if (nowListMode !== listMode) {
        listMode = nowListMode;
        if (listMode) {
          stopDrift();
        } else if (!reduceMotion) {
          startDrift();
        }
      }
      layout();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== MISC PAGE: HIDE-UNTIL-HOVER HEADER ====================
  The header is hidden off-screen by default on this page (see #header
  in styles.css there) so the cluster owns the full viewport. It slides
  back in when the pointer is within ~60px of the top edge, when the
  page scrolls upward, or when keyboard focus lands inside it, and
  slides back out otherwise. Scoped by checking for #miscClusterSection
  first, so it never touches the header on any other page. */
(function () {
  var REVEAL_ZONE_PX = 60;

  function init() {
    var page = document.getElementById('miscClusterSection');
    var header = document.getElementById('header');
    if (!page || !header) return;

    function reveal() { header.classList.add('is-revealed'); }
    function hide() {
      if (!header.contains(document.activeElement)) {
        header.classList.remove('is-revealed');
      }
    }

    document.addEventListener('mousemove', function (e) {
      if (e.clientY <= REVEAL_ZONE_PX) {
        reveal();
      } else if (!header.contains(document.activeElement)) {
        hide();
      }
    });

    header.addEventListener('focusin', reveal);
    header.addEventListener('focusout', function () {
      // Let focus settle on its new target before deciding whether to hide.
      setTimeout(hide, 0);
    });

    var lastScrollY = window.scrollY;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (y < lastScrollY) {
        reveal();
      } else if (y > lastScrollY && y > REVEAL_ZONE_PX) {
        hide();
      }
      lastScrollY = y;
    }, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== SLIDING PILL MOTION (shared) ====================
  Stretch-and-spring motion for a highlight pill moving between two
  boxes: it first stretches across to cover both the old and the new box
  (squashing slightly), then settles into the new one with a small spring
  overshoot, ~400ms. Used by the section nav and by every pill tab bar
  (.hbom-tabs__bar on HBOM/Wearby, .persona-tabs on the homepage). */
(function () {
  window.animatePill = function (indicator, from, to) {
    if (!indicator || !indicator.animate || !from.width) return null;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
    var spanLeft = Math.min(from.left, to.left);
    var spanRight = Math.max(from.left + from.width, to.left + to.width);
    return indicator.animate([
      { transform: 'translateX(' + from.left + 'px) scaleY(1)', width: from.width + 'px', easing: 'cubic-bezier(0.3, 0, 0.2, 1)' },
      { transform: 'translateX(' + spanLeft + 'px) scaleY(0.92)', width: (spanRight - spanLeft) + 'px', offset: 0.34, easing: 'cubic-bezier(0.3, 1.12, 0.6, 1)' },
      { transform: 'translateX(' + to.left + 'px) scaleY(1)', width: to.width + 'px' }
    ], { duration: 400 });
  };
})();

/*==================== PILL TAB BARS: SLIDING HIGHLIGHT ====================
  Gives every pill tab bar one highlight that slides to the selected tab
  instead of each tab switching its own background. It watches
  aria-selected, so it works with the existing tab scripts untouched and
  responds to clicks, arrow keys, and scripted changes alike. Without JS
  (or the Web Animations API) the tabs keep their own selected styling. */
(function () {
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.hbom-tabs__bar, .persona-tabs'), function (bar) {
      var tabs = Array.prototype.slice.call(bar.querySelectorAll('[role="tab"]'));
      if (tabs.length < 2) return;

      var indicator = document.createElement('span');
      indicator.className = 'pill-indicator';
      indicator.setAttribute('aria-hidden', 'true');
      bar.insertBefore(indicator, bar.firstChild);
      bar.classList.add('has-pill-indicator');

      var targetLeft = null;
      var targetWidth = null;
      var slide = null;

      function place(animate) {
        var active = tabs.filter(function (tab) { return tab.getAttribute('aria-selected') === 'true'; })[0];
        if (!active || !active.offsetWidth) return;
        var left = active.offsetLeft;
        var width = active.offsetWidth;
        if (targetLeft !== null && Math.abs(left - targetLeft) < 0.5 && Math.abs(width - targetWidth) < 0.5) return;

        var barRect = bar.getBoundingClientRect();
        var box = indicator.getBoundingClientRect();
        var from = { left: box.left - barRect.left + bar.scrollLeft - bar.clientLeft, width: box.width };
        var hadTarget = targetLeft !== null;
        targetLeft = left;
        targetWidth = width;

        if (slide) { slide.cancel(); slide = null; }
        indicator.style.width = width + 'px';
        indicator.style.transform = 'translateX(' + left + 'px)';
        if (!animate || !hadTarget) return;

        var run = window.animatePill(indicator, from, { left: left, width: width });
        if (!run) return;
        slide = run;
        run.onfinish = function () { if (slide === run) slide = null; };
      }

      place(false);
      var observer = new MutationObserver(function () { place(true); });
      tabs.forEach(function (tab) { observer.observe(tab, { attributes: true, attributeFilter: ['aria-selected'] }); });
      if ('ResizeObserver' in window) {
        var resizeObserver = new ResizeObserver(function () { place(false); });
        resizeObserver.observe(bar);
        tabs.forEach(function (tab) { resizeObserver.observe(tab); });
      }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(false); });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== HEADER MENU: GLIDING PILL ====================
  Work / About / Resume share one highlight pill that sits on the current
  page's link and glides (stretch and spring, via animatePill) to whichever
  link is hovered or keyboard-focused, then back when the pointer leaves.
  Desktop only (the CSS hides the pill, and the phone menu is a plain list).
  No-ops where the menu has fewer than two links or isn't laid out. */
(function () {
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.site-menu'), function (menu) {
      var links = Array.prototype.slice.call(menu.querySelectorAll('.nav-link'));
      if (links.length < 2) return;

      var indicator = document.createElement('span');
      indicator.className = 'site-menu__indicator';
      indicator.setAttribute('aria-hidden', 'true');
      menu.insertBefore(indicator, menu.firstChild);
      menu.classList.add('has-indicator');

      var current = null; // the link the pill is on
      var slide = null;
      var ready = false;

      function activeLink() {
        return links.filter(function (link) { return link.classList.contains('active'); })[0] || null;
      }

      function box(link) {
        return { left: link.offsetLeft, width: link.offsetWidth, top: link.offsetTop, height: link.offsetHeight };
      }

      function moveTo(link, animate) {
        if (!link || !link.offsetWidth) return;
        var to = box(link);
        var rect = indicator.getBoundingClientRect();
        var menuRect = menu.getBoundingClientRect();
        var from = { left: rect.left - menuRect.left, width: rect.width };
        if (slide) { slide.cancel(); slide = null; }
        indicator.style.top = to.top + 'px';
        indicator.style.height = to.height + 'px';
        indicator.style.width = to.width + 'px';
        indicator.style.transform = 'translateX(' + to.left + 'px)';
        var moved = current && current !== link;
        current = link;
        if (!animate || !ready || !moved || !from.width) return;
        var run = window.animatePill(indicator, from, { left: to.left, width: to.width });
        if (!run) return;
        slide = run;
        run.onfinish = function () { if (slide === run) slide = null; };
      }

      function rest() {
        menu.classList.remove('is-roaming');
        moveTo(activeLink() || current, true);
      }

      moveTo(activeLink() || links[0], false);
      setTimeout(function () { ready = true; }, 400);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveTo(current, false); });
      window.addEventListener('resize', function () { moveTo(current, false); });

      links.forEach(function (link) {
        link.addEventListener('pointerenter', function (event) {
          if (event.pointerType === 'touch') return;
          menu.classList.toggle('is-roaming', link !== activeLink());
          moveTo(link, true);
        });
        link.addEventListener('focus', function () {
          if (!link.matches(':focus-visible')) return;
          menu.classList.toggle('is-roaming', link !== activeLink());
          moveTo(link, true);
        });
      });
      menu.addEventListener('pointerleave', rest);
      menu.addEventListener('focusout', function () {
        setTimeout(function () { if (!menu.contains(document.activeElement)) rest(); }, 0);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== HOMEPAGE HERO: MESSAGES CLOSER TO THE MEMOJI ====================
  The Memoji circle sits centered over the left tile and the messages start at
  the right tile's edge, which left a wide gap between them. The gap, measured
  from the raised hand (it reaches 1.118 of the avatar box's width from its
  left edge), is cut to a quarter by moving the Memoji right and the messages
  left by 3/8 of it each, so the pair stays where it was. Desktop only. */
(function () {
  function init() {
    var inner = document.querySelector('.hero-chat__inner');
    var avatar = inner && inner.querySelector('.hero-chat__avatar');
    var stage = inner && inner.querySelector('.hero-chat__stage');
    if (!avatar || !stage) return;
    var compact = window.matchMedia ? window.matchMedia('(max-width: 900px)') : null;

    function update() {
      inner.style.setProperty('--hero-pull', '0px');
      if (compact && compact.matches) return;
      var a = avatar.getBoundingClientRect();
      var b = stage.getBoundingClientRect();
      var gap = b.left - (a.left + a.width * 1.118);
      if (gap > 0) inner.style.setProperty('--hero-pull', (gap * 0.375).toFixed(1) + 'px');
    }

    update();
    window.addEventListener('resize', update);
    window.addEventListener('load', update);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
    if (window.ResizeObserver) new ResizeObserver(update).observe(avatar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== FOOTER LINKS: GLIDING PILL ====================
  Email / LinkedIn / Resume share one highlight pill, like the header menu:
  it fades in on the first link you hover or focus, glides (stretch and
  spring, via animatePill) to the next one, and fades out when you leave.
  Hover devices only; without JS each link keeps its own hover background. */
(function () {
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('.footer__links'), function (row) {
      var links = Array.prototype.slice.call(row.querySelectorAll('.footer__btn'));
      if (links.length < 2) return;

      var indicator = document.createElement('span');
      indicator.className = 'footer__indicator';
      indicator.setAttribute('aria-hidden', 'true');
      row.insertBefore(indicator, row.firstChild);
      row.classList.add('has-indicator');

      var current = null;
      var slide = null;
      var shown = false;
      var hideTimer = null;

      function place(link, animate) {
        if (!link || !link.offsetWidth) return;
        var rect = indicator.getBoundingClientRect();
        var rowRect = row.getBoundingClientRect();
        var from = { left: rect.left - rowRect.left, width: rect.width };
        var to = { left: link.offsetLeft, width: link.offsetWidth };
        if (slide) { slide.cancel(); slide = null; }
        indicator.style.top = link.offsetTop + 'px';
        indicator.style.height = link.offsetHeight + 'px';
        indicator.style.width = to.width + 'px';
        indicator.style.transform = 'translateX(' + to.left + 'px)';
        var moved = current && current !== link;
        current = link;
        if (!animate || !shown || !moved || !from.width) return;
        var run = window.animatePill(indicator, from, to);
        if (!run) return;
        slide = run;
        run.onfinish = function () { if (slide === run) slide = null; };
      }

      function show(link) {
        window.clearTimeout(hideTimer);
        place(link, true);
        shown = true;
        row.classList.add('is-active');
      }

      function hide() {
        row.classList.remove('is-active');
        window.clearTimeout(hideTimer);
        // Once it has faded out, the next entry places it without a glide.
        hideTimer = window.setTimeout(function () { shown = false; }, 220);
      }

      links.forEach(function (link) {
        link.addEventListener('pointerenter', function (event) {
          if (event.pointerType === 'touch') return;
          show(link);
        });
        link.addEventListener('focus', function () {
          if (link.matches(':focus-visible')) show(link);
        });
        if (window.ResizeObserver) {
          // The Email label swaps to "Copied!", so keep the pill snug to it.
          new ResizeObserver(function () { if (shown && current === link) place(link, false); }).observe(link);
        }
      });
      row.addEventListener('pointerleave', hide);
      row.addEventListener('focusout', function () {
        window.setTimeout(function () { if (!row.contains(document.activeElement)) hide(); }, 0);
      });
      window.addEventListener('resize', function () { if (shown && current) place(current, false); });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== SECTION NAV: SCROLL-SPY ====================
  Reusable per-case section nav (see .section-nav-layout/.section-nav
  in styles.css). Scrolling and keyboard access are native (plain
  <a href="#id"> + sitewide scroll-behavior: smooth); this only tracks
  which section is currently under the "active" band near the top of
  the viewport and mirrors that onto the matching nav link. Works for
  any number of .section-nav elements found on the page, so dropping
  the same markup on hbom/ootd with a different anchor list needs no
  JS changes here. */
(function () {
  function initSectionNav(nav) {
    var links = Array.prototype.slice.call(nav.querySelectorAll('.section-nav__link'));
    if (!links.length) return;

    var sections = links
      .map(function (link) { return document.getElementById(link.getAttribute('href').slice(1)); })
      .filter(Boolean);
    if (!sections.length || !('IntersectionObserver' in window)) return;

    // A single highlight slides to the active pill (desktop bar only; the
    // CSS hides it elsewhere). Placement is instant until the page has
    // settled so fonts loading doesn't animate it on arrival.
    var list = nav.querySelector('.section-nav__list');
    var indicator = null;
    var settled = false;
    if (list) {
      indicator = document.createElement('span');
      indicator.className = 'section-nav__indicator';
      indicator.setAttribute('aria-hidden', 'true');
      list.insertBefore(indicator, list.firstChild);
      nav.classList.add('has-indicator');
      setTimeout(function () { settled = true; }, 800);
    }

    // Magic-slide motion: the pill first stretches across to cover both the
    // old and new pill (and squashes a touch), then snaps into the new one
    // with a small spring overshoot. It starts on the click itself and, if
    // interrupted, restarts from wherever it currently is.
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var targetLeft = null;
    var targetWidth = null;
    var slide = null;

    function placeIndicator(animate) {
      if (!indicator) return;
      var active = links.filter(function (link) { return link.classList.contains('is-active'); })[0];
      if (!active || !active.offsetWidth) return;
      var left = active.offsetLeft;
      var width = active.offsetWidth;
      if (targetLeft !== null && Math.abs(left - targetLeft) < 0.5 && Math.abs(width - targetWidth) < 0.5) return;

      var listRect = list.getBoundingClientRect();
      var from = indicator.getBoundingClientRect();
      var fromLeft = from.left - listRect.left;
      var fromWidth = from.width;
      var hadTarget = targetLeft !== null;
      targetLeft = left;
      targetWidth = width;

      if (slide) { slide.cancel(); slide = null; }
      indicator.style.width = width + 'px';
      indicator.style.transform = 'translateX(' + left + 'px)';

      if (!animate || !settled || !hadTarget || !fromWidth) return;
      var run = window.animatePill(indicator, { left: fromLeft, width: fromWidth }, { left: left, width: width });
      if (!run) return;
      slide = run;
      run.onfinish = function () { if (slide === run) slide = null; };
    }

    function setActive(id) {
      links.forEach(function (link) {
        var isActive = link.getAttribute('href') === '#' + id;
        link.classList.toggle('is-active', isActive);
        if (isActive) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      placeIndicator(true);
    }

    if (indicator && 'ResizeObserver' in window) {
      var resizeObserver = new ResizeObserver(function () { placeIndicator(false); });
      resizeObserver.observe(list);
      links.forEach(function (link) { resizeObserver.observe(link); });
    }

    // After clicking a pill, jump the highlight straight to that section and
    // ignore the sections the smooth scroll passes on the way, so the pills
    // don't flicker through every one in between.
    var lockTimer = null;
    var settleTimer = null;
    var locked = false;
    function releaseLock() {
      locked = false;
      clearTimeout(lockTimer);
      clearTimeout(settleTimer);
    }
    // The lock ends once the page has actually stopped scrolling (no scroll
    // event for a moment), not on a possibly stale "scrollend" from an
    // earlier, interrupted scroll.
    function armSettle(ms) {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(releaseLock, ms);
    }

    // Sections without their own pill can opt into one with data-nav-group="<pill id>"
    // (e.g. a second Deliverable section), so that pill stays lit while reading them.
    var extras = Array.prototype.slice.call(document.querySelectorAll('[data-nav-group]')).filter(function (el) {
      return el.id && links.some(function (link) { return link.getAttribute('href') === '#' + el.getAttribute('data-nav-group'); });
    });
    var observed = sections.concat(extras).sort(function (x, y) {
      return x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    var visible = Object.create(null);
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        visible[entry.target.id] = entry.isIntersecting;
      });
      if (locked) return;
      var topmost = observed.find(function (s) { return visible[s.id]; });
      if (topmost) setActive(topmost.getAttribute('data-nav-group') || topmost.id);
      // Back above the first section (e.g. scrolled up to the hero): no
      // section is in the band, so fall back to the first pill.
      else if (sections[0].getBoundingClientRect().top > window.innerHeight * 0.3) setActive(sections[0].id);
    }, { rootMargin: '-15% 0px -70% 0px', threshold: 0 });

    sections.forEach(function (section) { observer.observe(section); });
    extras.forEach(function (section) { observer.observe(section); });
    setActive(sections[0].id);

    // At smaller widths the header shows just the active section first.
    // Tapping or focusing it expands the full path without needing hover.
    var compactQuery = window.matchMedia('(max-width: 1024px)');
    function closeCompactNav() { nav.classList.remove('is-expanded'); }

    nav.addEventListener('click', function (event) {
      var link = event.target.closest('.section-nav__link');
      if (!link || !compactQuery.matches) return;
      if (!nav.classList.contains('is-expanded')) {
        event.preventDefault();
        nav.classList.add('is-expanded');
        return;
      }
      closeCompactNav();
    });

    nav.addEventListener('click', function (event) {
      var link = event.target.closest('.section-nav__link');
      if (!link || event.defaultPrevented) return;
      var id = link.getAttribute('href').slice(1);
      if (!document.getElementById(id)) return;
      setActive(id);
      locked = true;
      clearTimeout(lockTimer);
      lockTimer = setTimeout(releaseLock, 2500);
      armSettle(300);
    });
    window.addEventListener('scroll', function () {
      if (locked) armSettle(140);
    }, { passive: true });
    ['wheel', 'touchstart', 'keydown'].forEach(function (type) {
      window.addEventListener(type, function (event) {
        if (type === 'keydown' && event.key === 'Tab') return;
        releaseLock();
      }, { passive: true });
    });

    nav.addEventListener('focusin', function () {
      if (compactQuery.matches) nav.classList.add('is-expanded');
    });
    nav.addEventListener('focusout', function () {
      setTimeout(function () {
        if (!nav.contains(document.activeElement)) closeCompactNav();
      }, 0);
    });
    document.addEventListener('click', function (event) {
      if (compactQuery.matches && !nav.contains(event.target)) closeCompactNav();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeCompactNav();
    });

    var hoverQuery = window.matchMedia('(hover: hover)');
    nav.addEventListener('pointerenter', function () {
      if (compactQuery.matches && hoverQuery.matches) {
        nav.classList.add('is-expanded');
      }
    });
    nav.addEventListener('pointerleave', function () {
      if (compactQuery.matches && hoverQuery.matches) closeCompactNav();
    });
  }

  function init() {
    var navs = document.querySelectorAll('.section-nav');
    navs.forEach(initSectionNav);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== FOOTER EMAIL COPY ====================*/
(function () {
  function fallbackCopy(text) {
    var field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    var copied = false;
    try { copied = document.execCommand('copy'); } catch (error) { /* no-op */ }
    field.remove();
    return copied;
  }

  function copyEmail(email) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(email).catch(function () {
        fallbackCopy(email);
      });
    }
    fallbackCopy(email);
    return Promise.resolve();
  }

  function init() {
    document.querySelectorAll('.footer__btn[aria-label="Email"]').forEach(function (link) {
      if (link.dataset.copyEmailReady) return;
      var email = (link.getAttribute('href') || '').replace(/^mailto:/i, '');
      if (!email) return;
      link.dataset.copyEmailReady = 'true';
      link.classList.add('footer__btn--copy');
      var label = document.createElement('span');
      label.className = 'footer__copy-label';
      label.textContent = link.textContent.trim();
      link.textContent = '';
      link.appendChild(label);
      link.insertAdjacentHTML('beforeend', '<span class="footer__copy-icon" aria-hidden="true"></span>');

      // A small hint on hover/focus: clicking copies the address, it never
      // opens a mail app.
      var tip = document.createElement('span');
      tip.className = 'footer__tip';
      tip.id = 'footerEmailTip';
      tip.setAttribute('role', 'tooltip');
      tip.textContent = "Don't worry! It won\u2019t\nopen Mail app ;)";
      link.appendChild(tip);
      link.setAttribute('aria-describedby', tip.id);

      link.addEventListener('click', function (event) {
        event.preventDefault();
        copyEmail(email).then(function () {
          link.classList.add('is-copied');
          label.textContent = 'Copied!';
          link.setAttribute('aria-label', 'Email address copied');
          window.setTimeout(function () {
            link.classList.remove('is-copied');
            label.textContent = 'Email';
            link.setAttribute('aria-label', 'Email');
          }, 1600);
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== FOOTER: NEW-TAB HINTS ====================
  Same gray message bubble as the Email hint, for the two footer links that
  open a new tab. LinkedIn and Resume share one bubble position above the
  link row, centered between the two buttons; only the tail changes sides
  (lower left for LinkedIn, lower right for Resume). Shown on hover or
  keyboard focus (CSS). main.js only measures how far each button sits from
  that shared center. */
(function () {
  function init() {
    var jobs = [
      { match: /linkedin\.com/i, id: 'footerLinkedinTip', tail: 'left' },
      { match: /\.pdf(\?|$)/i, id: 'footerResumeTip', tail: 'right' }
    ];
    var entries = [];
    Array.prototype.forEach.call(document.querySelectorAll('.footer__btn[target="_blank"]'), function (link) {
      var href = link.getAttribute('href') || '';
      var job = jobs.filter(function (candidate) { return candidate.match.test(href); })[0];
      if (!job || link.querySelector('.footer__tip')) return;
      var tip = document.createElement('span');
      tip.className = 'footer__tip footer__tip--shared footer__tip--tail-' + job.tail;
      tip.id = job.id;
      tip.setAttribute('role', 'tooltip');
      tip.textContent = 'Yes, this will open a new tab';
      link.appendChild(tip);
      link.setAttribute('aria-describedby', job.id);
      entries.push({ link: link, tip: tip, tail: job.tail });
    });
    if (entries.length < 2) return;

    // Each button's distance from the midpoint between the two buttons.
    function measure() {
      var left = entries.filter(function (e) { return e.tail === 'left'; })[0];
      var right = entries.filter(function (e) { return e.tail === 'right'; })[0];
      if (!left || !right) return;
      var a = left.link.getBoundingClientRect();
      var b = right.link.getBoundingClientRect();
      var half = ((b.left + b.width / 2) - (a.left + a.width / 2)) / 2;
      left.tip.style.setProperty('--tip-dx', half + 'px');
      right.tip.style.setProperty('--tip-dx', (-half) + 'px');
    }
    measure();
    window.addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    entries.forEach(function (e) { e.link.addEventListener('pointerenter', measure); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*==================== HBOM PROJECT: FEATURE TAB SHOWCASE ====================
  Click-only ARIA tabs (role=tablist/tab/tabpanel): clicking a tab shows its
  panel and hides the rest; Left/Right arrow keys move focus to the next tab
  and activate it (standard tabs keyboard pattern), wrapping at the ends.
  No hover-triggered switching anywhere. No-ops on pages without .hbom-tabs. */
(function () {
  function init() {
    var roots = Array.prototype.slice.call(document.querySelectorAll('.hbom-tabs'));
    roots.forEach(function (root) {
      var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
      if (!tabs.length) return;

      function activate(tab) {
        tabs.forEach(function (t) {
          var selected = t === tab;
          t.setAttribute('aria-selected', selected ? 'true' : 'false');
          t.tabIndex = selected ? 0 : -1;
          var panel = document.getElementById(t.getAttribute('aria-controls'));
          if (panel) {
            panel.classList.toggle('is-active', selected);
            // Walkthrough videos only play while their tab is showing.
            Array.prototype.forEach.call(panel.querySelectorAll('video'), function (video) {
              if (selected) {
                var started = video.play();
                if (started && started.catch) started.catch(function () {});
              } else {
                video.pause();
              }
            });
          }
        });
      }

      tabs.forEach(function (tab, i) {
        tab.addEventListener('click', function () {
          activate(tab);
        });
        tab.addEventListener('keydown', function (e) {
          var next;
          if (e.key === 'ArrowRight') {
            next = tabs[(i + 1) % tabs.length];
          } else if (e.key === 'ArrowLeft') {
            next = tabs[(i - 1 + tabs.length) % tabs.length];
          } else {
            return;
          }
          e.preventDefault();
          next.focus();
          activate(next);
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* Desktop projects enter after the conversation, or immediately on scroll intent. */
(function () {
  var portfolio = document.querySelector('.home-page #portfolio');
  var chat = document.querySelector('[data-hero-chat]');
  var desktop = window.matchMedia('(min-width: 901px)');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!portfolio || !chat || !desktop.matches || reduced.matches || window.scrollY > 12) return;
  if (chat.dataset.chatDone === 'true') return;
  portfolio.classList.add('portfolio--waiting');
  portfolio.inert = true;
  var initialY = window.scrollY;
  var observer = new MutationObserver(function () {
    if (chat.dataset.chatDone === 'true') revealProjects();
  });
  function revealProjects() {
    if (!portfolio.classList.contains('portfolio--waiting')) return;
    portfolio.classList.remove('portfolio--waiting');
    portfolio.classList.add('portfolio--arriving');
    portfolio.inert = false;
    observer.disconnect();
    window.removeEventListener('scroll', onScroll);
    desktop.removeEventListener('change', revealProjects);
    reduced.removeEventListener('change', revealProjects);
    portfolio.addEventListener('animationend', function (event) {
      if (event.target === portfolio) portfolio.classList.remove('portfolio--arriving');
    });
  }
  function onScroll() {
    if (window.scrollY > initialY + 12) revealProjects();
  }
  observer.observe(chat, { attributes: true, attributeFilter: ['data-chat-done'] });
  window.addEventListener('scroll', onScroll, { passive: true });
  desktop.addEventListener('change', revealProjects);
  reduced.addEventListener('change', revealProjects);
})();
