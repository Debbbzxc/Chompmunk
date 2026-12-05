(function () {
  'use strict';

  var STORAGE_KEY = 'chompmunk-theme';
  var DAILY_GOAL_KCAL = 2150;
  var RING_CIRCUMFERENCE = 2 * Math.PI * 25;

  var SCREENS = {
    today: {
      title: 'Today',
      copy: 'See how many calories you have left on the ring, tap any meal to tweak portions or calories, swipe to remove with undo, or type a new meal at the bottom.',
      points: [
        'Clean numbers line up neatly as you log breakfast, lunch, and dinner',
        'Review and edit AI suggestions before anything is added to your day',
        'Works without internet so you can log anywhere, even on a flight'
      ],
      light: './assets/screenshots/dashboard-light.png',
      dark: './assets/screenshots/dashboard-dark.png',
      alt: 'Chompmunk Today screen screenshot'
    },
    calories: {
      title: 'Weekly Progress',
      copy: 'Compare the last 7 days of meals side by side against your daily target so you can spot patterns without digging through menus.',
      points: [
        'Seven-day bars show at a glance how close you stayed to your goal',
        'Updates immediately as soon as you add or edit a meal',
        'Helps balance busy weekdays and relaxed weekends'
      ],
      light: './assets/screenshots/history-calories-light.png',
      dark: './assets/screenshots/history-calories-dark.png',
      alt: 'Chompmunk Weekly Progress screenshot'
    },
    weight: {
      title: 'Weight Trend',
      copy: 'Log weigh-ins in kilograms or pounds and watch your long-term weight curve settle smoothly alongside your Lose, Maintain, or Gain goal.',
      points: [
        'Switch between metric (kg) and imperial (lb) units anytime',
        'Included in your personal spreadsheet exports and optional cloud sync',
        'Keeps daily calorie fluctuations in perspective over time'
      ],
      light: './assets/screenshots/weight-trend-light.png',
      dark: './assets/screenshots/weight-trend-dark.png',
      alt: 'Chompmunk Weight Trend screenshot'
    },
    settings: {
      title: 'Settings',
      copy: 'Switch between Light and Dark mode, paste your free Google Gemini key, recalculate your daily goal, or save a portable backup of your history.',
      points: [
        'Choose Light or Dark appearance to match how you like to read',
        'Add or update your Google Gemini API key in one simple field',
        'Export your meals and weights as CSV or JSON whenever you want'
      ],
      light: './assets/screenshots/settings-light.png',
      dark: './assets/screenshots/settings-dark.png',
      alt: 'Chompmunk Settings screenshot'
    }
  };

  var PRESETS = {
    lunch: {
      prompt: '200g grilled chicken breast, 1 cup cooked rice, and a flat white',
      items: [
        { name: 'Grilled chicken breast (200g)', macros: '62g protein, 0g carbs, 7g fat', kcal: 330 },
        { name: 'Cooked white rice (1 cup)', macros: '4g protein, 45g carbs, 0.4g fat', kcal: 205 },
        { name: 'Flat white (whole milk, 240ml)', macros: '6g protein, 9g carbs, 6g fat', kcal: 113 }
      ]
    },
    breakfast: {
      prompt: '2 scrambled eggs on sourdough toast with half an avocado',
      items: [
        { name: 'Scrambled eggs (2 large)', macros: '12g protein, 1g carbs, 10g fat', kcal: 148 },
        { name: 'Sourdough toast (1 slice, 50g)', macros: '4g protein, 24g carbs, 0.6g fat', kcal: 120 },
        { name: 'Avocado (1/2 medium)', macros: '1.5g protein, 6g carbs, 11g fat', kcal: 120 }
      ]
    },
    snack: {
      prompt: '170g Greek yogurt, 1 tbsp honey, and 30g roasted almonds',
      items: [
        { name: 'Plain Greek yogurt (170g)', macros: '17g protein, 6g carbs, 0.7g fat', kcal: 100 },
        { name: 'Honey (1 tbsp)', macros: '0g protein, 17g carbs, 0g fat', kcal: 64 },
        { name: 'Roasted almonds (30g)', macros: '6g protein, 6g carbs, 15g fat', kcal: 174 }
      ]
    }
  };

  var state = {
    activeScreen: 'today',
    activePreset: 'lunch',
    dismissed: {}
  };

  function getInitialTheme() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') {
        return saved;
      }
    } catch (e) {
      // Ignore storage errors in restricted browsing modes
    }
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  function applyTheme(choice, persist) {
    var resolved = choice === 'dark' ? 'dark' : 'light';

    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.setAttribute('data-resolved-theme', resolved);

    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', resolved === 'dark' ? '#15141E' : '#D48814');
    }

    document.querySelectorAll('.theme-switcher').forEach(function (switcher) {
      switcher.setAttribute('data-active-index', resolved === 'dark' ? '1' : '0');
    });

    document.querySelectorAll('.theme-btn').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-theme-choice') === resolved ? 'true' : 'false');
    });

    document.querySelectorAll('.theme-img').forEach(function (img) {
      var targetSrc = img.getAttribute('data-' + resolved);
      if (targetSrc && img.getAttribute('src') !== targetSrc) {
        img.setAttribute('src', targetSrc);
      }
    });

    renderActiveScreen();

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, resolved);
      } catch (e) {
        // Ignore storage errors in restricted browsing modes
      }
    }
  }

  function renderActiveScreen() {
    var spec = SCREENS[state.activeScreen] || SCREENS.today;
    var resolved = document.documentElement.getAttribute('data-resolved-theme') || 'light';

    var img = document.getElementById('active-screen-img');
    var heading = document.getElementById('active-screen-heading');
    var copy = document.getElementById('active-screen-copy');
    var points = document.getElementById('active-screen-points');

    if (img) {
      img.setAttribute('src', resolved === 'dark' ? spec.dark : spec.light);
      img.setAttribute('alt', spec.alt);
    }
    if (heading) heading.textContent = spec.title;
    if (copy) copy.textContent = spec.copy;
    if (points) {
      points.innerHTML = '';
      spec.points.forEach(function (pointText) {
        var li = document.createElement('li');
        li.textContent = pointText;
        points.appendChild(li);
      });
    }
  }

  function renderParserDemo() {
    var preset = PRESETS[state.activePreset] || PRESETS.lunch;
    var promptEl = document.getElementById('demo-prompt-text');
    var listEl = document.getElementById('demo-items-list');
    var totalEl = document.getElementById('demo-total-kcal');
    var ringFill = document.getElementById('demo-ring-fill');

    if (promptEl) promptEl.textContent = preset.prompt;
    if (!listEl) return;

    listEl.innerHTML = '';
    var totalKcal = 0;

    preset.items.forEach(function (item, idx) {
      var key = state.activePreset + ':' + idx;
      var isDismissed = !!state.dismissed[key];
      if (!isDismissed) {
        totalKcal += item.kcal;
      }

      var li = document.createElement('li');
      li.className = 'parsed-item' + (isDismissed ? ' is-dismissed' : '');

      var main = document.createElement('div');
      main.className = 'parsed-item-main';

      var nameSpan = document.createElement('span');
      nameSpan.className = 'parsed-item-name';
      nameSpan.textContent = item.name;

      var macroSpan = document.createElement('span');
      macroSpan.className = 'parsed-item-macros';
      macroSpan.textContent = item.macros;

      main.appendChild(nameSpan);
      main.appendChild(macroSpan);

      var right = document.createElement('div');
      right.className = 'parsed-item-right';

      var kcalSpan = document.createElement('span');
      kcalSpan.className = 'parsed-item-kcal';
      kcalSpan.textContent = item.kcal + ' kcal';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'item-toggle-btn';
      btn.textContent = isDismissed ? 'Restore' : 'Remove';
      btn.setAttribute('aria-label', (isDismissed ? 'Restore ' : 'Remove ') + item.name);
      btn.addEventListener('click', function () {
        state.dismissed[key] = !state.dismissed[key];
        renderParserDemo();
      });

      right.appendChild(kcalSpan);
      right.appendChild(btn);

      li.appendChild(main);
      li.appendChild(right);
      listEl.appendChild(li);
    });

    if (totalEl) totalEl.textContent = totalKcal + ' kcal';
    if (ringFill) {
      var ratio = Math.min(1, Math.max(0, totalKcal / DAILY_GOAL_KCAL));
      ringFill.style.strokeDasharray = RING_CIRCUMFERENCE.toFixed(2);
      ringFill.style.strokeDashoffset = (RING_CIRCUMFERENCE * (1 - ratio)).toFixed(2);
    }
  }

  function initNavScrollSpy() {
    var nav = document.querySelector('.primary-nav');
    var indicator = nav ? nav.querySelector('.nav-glass-indicator') : null;
    if (!nav || !indicator) return;

    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    var sections = links
      .map(function (link) {
        var id = link.getAttribute('href').slice(1);
        return { link: link, el: id ? document.getElementById(id) : null };
      })
      .filter(function (entry) { return !!entry.el; });

    var activeLink = null;

    function moveIndicator(link) {
      activeLink = link;
      links.forEach(function (item) {
        item.classList.toggle('is-current', item === link);
      });
      if (!link) {
        nav.classList.remove('has-active');
        indicator.style.setProperty('--ind-w', '0px');
        return;
      }
      nav.classList.add('has-active');
      indicator.style.setProperty('--ind-x', link.offsetLeft + 'px');
      indicator.style.setProperty('--ind-w', link.offsetWidth + 'px');
    }

    links.forEach(function (link) {
      link.addEventListener('click', function () {
        moveIndicator(link);
      });
    });

    if ('IntersectionObserver' in window && sections.length) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var match = sections.find(function (s) { return s.el === entry.target; });
              if (match) moveIndicator(match.link);
            }
          });
        },
        { rootMargin: '-25% 0px -60% 0px', threshold: 0 }
      );
      sections.forEach(function (s) { observer.observe(s.el); });
    }

    window.addEventListener('scroll', function () {
      if (window.scrollY < 160) {
        moveIndicator(null);
      }
    }, { passive: true });

    window.addEventListener('resize', function () {
      if (activeLink) moveIndicator(activeLink);
    });
  }

  function init() {
    applyTheme(getInitialTheme(), false);
    initNavScrollSpy();

    document.querySelectorAll('.theme-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(btn.getAttribute('data-theme-choice'), true);
      });
    });

    // Mobile navigation drawer
    var menuToggle = document.getElementById('menu-toggle');
    var mobileDrawer = document.getElementById('mobile-drawer');
    if (menuToggle && mobileDrawer) {
      menuToggle.addEventListener('click', function () {
        var isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
        menuToggle.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        mobileDrawer.hidden = isOpen;
      });
      mobileDrawer.querySelectorAll('a').forEach(function (link) {
        link.addEventListener('click', function () {
          menuToggle.setAttribute('aria-expanded', 'false');
          mobileDrawer.hidden = true;
        });
      });
    }

    // Screen tabs
    document.querySelectorAll('.screen-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        var next = tab.getAttribute('data-screen');
        if (!next || !SCREENS[next]) return;
        state.activeScreen = next;
        document.querySelectorAll('.screen-tab').forEach(function (t) {
          var active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        renderActiveScreen();
      });
    });

    // Interactive prompt demo presets
    document.querySelectorAll('.preset-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var presetKey = chip.getAttribute('data-preset');
        if (!presetKey || !PRESETS[presetKey]) return;
        state.activePreset = presetKey;
        document.querySelectorAll('.preset-chip').forEach(function (c) {
          c.classList.toggle('is-active', c === chip);
        });
        renderParserDemo();
      });
    });
    renderParserDemo();

    // Copy build command
    var copyBtn = document.getElementById('copy-clone-btn');
    if (copyBtn && navigator.clipboard) {
      copyBtn.addEventListener('click', function () {
        var text = copyBtn.getAttribute('data-copy');
        if (!text) return;
        navigator.clipboard.writeText(text).then(function () {
          var original = copyBtn.textContent;
          copyBtn.textContent = 'Copied';
          setTimeout(function () {
            copyBtn.textContent = original;
          }, 1800);
        }).catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
