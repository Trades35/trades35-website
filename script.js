/* ============================================================
   TRADES35 — TACTICAL COMMAND script
   ============================================================
   INIT ORDER MATTERS: boot -> DTG -> live status -> chrome ->
   terminal -> radar -> signal feed -> counters ->
   scroll-spy -> scroll-reveal -> markToday -> command palette.
   ============================================================ */

const STREAM_CONFIG = {
  isLive: false,
  nextStream: "FRIDAY 20:00 AEST",
  boot: true,
  uptimeBase: 1800 * 3600 // seconds — reflects historical streaming hours
};

/* ============================================================
   MOBILE MENU
   ============================================================ */
const menuButton = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('#nav-links');

menuButton?.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  navLinks?.classList.toggle('open', !isOpen);
});

navLinks?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuButton?.setAttribute('aria-expanded', 'false');
    navLinks?.classList.remove('open');
  });
});

document.addEventListener('click', (e) => {
  if (!navLinks?.classList.contains('open')) return;
  if (e.target.closest('#nav-links') || e.target.closest('.menu-toggle')) return;
  menuButton?.setAttribute('aria-expanded', 'false');
  navLinks?.classList.remove('open');
});

/* ============================================================
   DTG — Date-Time Group (military format)
   Format: DDhhmmZ MON YYYY  e.g. 141512Z JUL 2026
   ============================================================ */
function makeDTG(date = new Date()) {
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hhmm =
    String(date.getUTCHours()).padStart(2, '0') +
    String(date.getUTCMinutes()).padStart(2, '0');
  const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const mon = months[date.getUTCMonth()];
  const yyyy = date.getUTCFullYear();
  return `${d}${hhmm}Z ${mon} ${yyyy}`;
}

function initDTG() {
  const targets = ['cls-dtg', 'ov-dtg', 'doc-dtg']
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  if (!targets.length) return;

  const update = () => {
    const dtg = makeDTG();
    targets.forEach((el) => { el.textContent = dtg; });
  };
  update();
  setInterval(update, 30000);
}

/* ============================================================
   COMMAND BAR — clock, uptime, latency
   ============================================================ */
function initCommandBar() {
  const clock = document.getElementById('cb-clock');
  const uptime = document.getElementById('cb-uptime');
  const latency = document.getElementById('cb-latency');

  if (clock) {
    const update = () => {
      const now = new Date();
      const hh = String(now.getUTCHours()).padStart(2, '0');
      const mm = String(now.getUTCMinutes()).padStart(2, '0');
      const ss = String(now.getUTCSeconds()).padStart(2, '0');
      clock.textContent = `${hh}:${mm}:${ss}Z`;
    };
    update();
    setInterval(update, 1000);
  }

  if (uptime) {
    const start = Date.now();
    const update = () => {
      const elapsed = Math.floor((Date.now() - start) / 1000) + STREAM_CONFIG.uptimeBase;
      const h = String(Math.floor(elapsed / 3600)).padStart(2, '0');
      const m = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
      const s = String(elapsed % 60).padStart(2, '0');
      uptime.textContent = `${h}:${m}:${s}`;
    };
    update();
    setInterval(update, 1000);
  }

  if (latency) {
    const update = () => {
      latency.textContent = `${28 + Math.floor(Math.random() * 22)} ms`;
    };
    update();
    setInterval(update, 2600);
  }
}

/* ============================================================
   LIVE STATUS — nav pill + live banner
   ============================================================ */
function initLiveStatus() {
  const isLive = Boolean(STREAM_CONFIG.isLive);

  // Nav status pill
  const navStatus = document.getElementById('nav-status');
  const navLabel = document.getElementById('nav-status-label');
  if (navStatus) {
    navStatus.dataset.live = String(isLive);
    navStatus.setAttribute(
      'aria-label',
      isLive ? 'Stream status: live' : 'Stream status: offline'
    );
    if (navLabel) navLabel.textContent = isLive ? 'LIVE' : 'OFFLINE';
  }

  // Live banner
  const banner = document.getElementById('live-banner');
  const pillLabel = document.getElementById('live-pill-label');
  const info = document.getElementById('live-banner-info');
  const cta = document.getElementById('live-banner-cta');
  const ctaLabel = document.getElementById('live-banner-cta-label');

  if (banner) banner.dataset.live = String(isLive);
  if (pillLabel) pillLabel.textContent = isLive ? 'LIVE NOW' : 'OFFLINE';

  if (info) {
    if (isLive) {
      info.innerHTML = 'Streaming now · <b>CHAOS-35 is on air</b> · Drop in.';
    } else {
      info.innerHTML =
        `Next stream: <b>${STREAM_CONFIG.nextStream}</b> · Add it to your calendar, then drop in.`;
    }
  }

  if (cta && ctaLabel) {
    if (isLive) {
      cta.href = 'https://www.twitch.tv/trades35';
      ctaLabel.textContent = 'WATCH LIVE';
    } else {
      cta.href = 'https://www.twitch.tv/trades35';
      ctaLabel.textContent = 'SET A REMINDER';
    }
  }
}

/* ============================================================
   COMMS TERMINAL — typewriter in the hero
   ============================================================
   Messages come from comms.json {"interval", "messages": [...]}.
   {next} in a message is replaced with the derived next deployment.
   Falls back to a single built-in message if the fetch fails.
   ============================================================ */
const COMMS_FALLBACK =
  'STATUS: ready // TASKING: standby // NEXT DEPLOYMENT: {next} // SQUADRON: 1AR9B // COMMANDER: Trades35';

async function initCommsTerminal() {
  const el = document.getElementById('ovt-typed');
  if (!el) return;

  let interval = 6000;
  let messages = [COMMS_FALLBACK];

  try {
    const res = await fetch('comms.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (Array.isArray(data.messages) && data.messages.length) {
      messages = data.messages;
      if (Number(data.interval) > 0) interval = Number(data.interval);
    }
  } catch (err) {
    console.warn('[comms] falling back to the built-in message', err);
  }

  const fill = (m) => m.replace('{next}', STREAM_CONFIG.nextStream);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduced) {
    el.textContent = fill(messages[0]);
    return;
  }

  let msgIdx = 0;
  let i = 0;

  const typeMsg = () => {
    const msg = fill(messages[msgIdx]);
    if (i <= msg.length) {
      el.textContent = msg.slice(0, i);
      i++;
      setTimeout(typeMsg, 28);
    } else {
      setTimeout(() => {
        msgIdx = (msgIdx + 1) % messages.length;
        i = 0;
        el.textContent = '';
        typeMsg();
      }, interval);
    }
  };
  setTimeout(typeMsg, 500);
}

/* ============================================================
   RADAR SWEEP — animates #tac-sweep around the tacmap centre
   ============================================================ */
function initRadarSweep() {
  const sweep = document.getElementById('tac-sweep');
  if (!sweep) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const cx = 250, cy = 190, r = 150;
  let angle = 0;
  const step = () => {
    angle = (angle + 1.2) % 360;
    const rad = (angle - 90) * Math.PI / 180;
    const x2 = cx + Math.cos(rad) * r;
    const y2 = cy + Math.sin(rad) * r;
    sweep.setAttribute('x2', x2.toFixed(1));
    sweep.setAttribute('y2', y2.toFixed(1));
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ============================================================
   SIGNAL FEED — scrolling ticker
   ============================================================ */
function initSignalFeed() {
  const track = document.getElementById('signal-track');
  if (!track) return;

  const events = [
    { sev: 'CRIT', cls: 'sev-crit', text: 'WARFRAME mission_09 engaged' },
    { sev: 'WARN', cls: 'sev-warn', text: 'friendly_fire in comms — stand by' },
    { sev: 'INFO', cls: 'sev-info', text: 'new personnel: operator_x joined' },
    { sev: 'OK',   cls: 'sev-ok',   text: 'clutch_win secured' },
    { sev: 'CRIT', cls: 'sev-crit', text: 'taken_out_by_tree // repeat incident' },
    { sev: 'WARN', cls: 'sev-warn', text: 'mod_queue overflow — routing' },
    { sev: 'INFO', cls: 'sev-info', text: 'after_action_clip saved: moment_35' },
    { sev: 'OK',   cls: 'sev-ok',   text: 'unit_raid incoming: +42 operators' },
    { sev: 'CRIT', cls: 'sev-crit', text: 'questionable_decision executed' },
    { sev: 'INFO', cls: 'sev-info', text: 'mission_clock synced' },
    { sev: 'WARN', cls: 'sev-warn', text: 'chaos_level: ELEVATED' },
    { sev: 'OK',   cls: 'sev-ok',   text: 'sector_nominal: AU-EAST' },
    { sev: 'OK',   cls: 'sev-ok',   text: 'squadron_1AR9B ready for tasking' },
    { sev: 'OK',   cls: 'sev-ok',   text: 'active_matter extraction_in_progress' }
  ];

  const create = () => {
    const e = events[Math.floor(Math.random() * events.length)];
    const now = new Date();
    const time =
      String(now.getUTCHours()).padStart(2, '0') +
      String(now.getUTCMinutes()).padStart(2, '0') +
      String(now.getUTCSeconds()).padStart(2, '0') + 'Z';
    const el = document.createElement('span');
    el.className = 'signal-item';
    el.innerHTML = `<span class="${e.cls}">[${e.sev}]</span><span>${time}</span><span>${e.text}</span>`;
    return el;
  };

  // Seed the track with TWO identical copies of the event list.
  // The CSS marquee animates translateX(-50%), which is only seamless
  // when the second half exactly duplicates the first. The timestamps are
  // captured once and reused for both halves so the copies match.
  const stamp = () => {
    const now = new Date();
    return (
      String(now.getUTCHours()).padStart(2, '0') +
      String(now.getUTCMinutes()).padStart(2, '0') +
      String(now.getUTCSeconds()).padStart(2, '0') + 'Z'
    );
  };

  const build = (e, time) => {
    const el = document.createElement('span');
    el.className = 'signal-item';
    el.innerHTML = `<span class="${e.cls}">[${e.sev}]</span><span>${time}</span><span>${e.text}</span>`;
    return el;
  };

  const time = stamp();
  for (let pass = 0; pass < 2; pass++) {
    events.forEach((e) => track.appendChild(build(e, time)));
  }
}

/* ============================================================
   ANIMATED COUNTERS — on .vital-num
   ============================================================ */
function initCounters() {
  const nums = document.querySelectorAll('.vital-num');
  if (!nums.length) return;

  const animate = (el) => {
    const target = parseInt(el.dataset.count, 10) || 0;
    const suffix = el.dataset.suffix || '';
    const duration = 1400;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString() + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (!('IntersectionObserver' in window)) {
    nums.forEach(animate);
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animate(entry.target);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.4 });

  nums.forEach((el) => io.observe(el));
}

/* ============================================================
   SCROLL-SPY — aria-current on the active nav link
   ============================================================ */
function initScrollSpy() {
  const links = Array.from(document.querySelectorAll('[data-nav]'));
  if (!links.length) return;

  const sectionIds = links
    .map((a) => a.dataset.nav)
    .filter(Boolean);

  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (!sections.length) return;

  const setActive = (id) => {
    links.forEach((a) => {
      if (a.dataset.nav === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };

  if (!('IntersectionObserver' in window)) {
    return; // graceful degradation — no active state
  }

  const visible = new Map();

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          visible.set(entry.target.id, entry.intersectionRatio);
        } else {
          visible.delete(entry.target.id);
        }
      });

      if (visible.size === 0) return;

      // Pick the section with the highest visibility ratio
      let bestId = null;
      let bestRatio = 0;
      visible.forEach((ratio, id) => {
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = id;
        }
      });

      if (bestId) setActive(bestId);
    },
    {
      rootMargin: '-30% 0px -40% 0px',
      threshold: [0, 0.2, 0.5, 0.75, 1]
    }
  );

  sections.forEach((sec) => io.observe(sec));

  // Clear active state when at the very top (hero in view)
  const onScroll = () => {
    if (window.scrollY < 200) {
      links.forEach((a) => a.removeAttribute('aria-current'));
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
}

/* ============================================================
   SCROLL-REVEAL — .reveal becomes .is-visible on intersection
   ============================================================ */
function initScrollReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      io.unobserve(entry.target);
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -60px 0px'
  });

  items.forEach((el) => io.observe(el));
}

/* ============================================================
   MARK TODAY IN SCHEDULE — single authoritative "LIVE TODAY"
   ============================================================ */
function markToday() {
  const days = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
  const today = days[new Date().getDay()];

  document.querySelectorAll('.ops-row').forEach((row) => {
    const name = row.querySelector('.ops-day')?.textContent.trim();
    const statusEl = row.querySelector('.ops-status');
    const isToday = name === today;
    const isOff = row.classList.contains('ops-off');

    if (isToday && !isOff) {
      row.classList.add('ops-live');
      if (statusEl) {
        statusEl.classList.remove('ops-status-ok', 'ops-status-off');
        statusEl.classList.add('ops-status-live');
        statusEl.textContent = '● LIVE TODAY';
      }
    } else {
      row.classList.remove('ops-live');
      if (statusEl && statusEl.classList.contains('ops-status-live')) {
        // Revert to SCHEDULED (or OFFLINE if the row is a stand-down)
        statusEl.classList.remove('ops-status-live');
        if (isOff) {
          statusEl.classList.add('ops-status-off');
          statusEl.textContent = 'OFFLINE';
        } else {
          statusEl.classList.add('ops-status-ok');
          statusEl.textContent = 'SCHEDULED';
        }
      }
    }
  });
}

/* ============================================================
   BOOT SEQUENCE — sessionStorage-gated, skippable
   ============================================================ */
function initBoot() {
  const boot = document.getElementById('boot');
  const log = document.getElementById('boot-log');

  if (!boot || !log) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const alreadyBooted = (() => {
    try {
      return sessionStorage.getItem('trades35.booted') === '1';
    } catch {
      return false; // sessionStorage unavailable (private mode etc)
    }
  })();

  if (!STREAM_CONFIG.boot || reduced || alreadyBooted) {
    boot.classList.add('is-hidden');
    return;
  }

  const lines = [
    "[ 0.001 ] BIOS check .................... OK",
    "[ 0.142 ] Loading command runtime ....... OK",
    "[ 0.309 ] Initializing telemetry ....... OK",
    "[ 0.517 ] Establishing secure channel .. OK",
    "[ 0.688 ] Authenticating operator ...... OK",
    "[ 0.871 ] Loading stream schedule ...... OK",
    "[ 1.024 ] Mounting asset inventory ..... OK",
    "[ 1.187 ] Syncing Discord unit ......... OK",
    "[ 1.261 ] Loading squadron crest ....... OK",
    "[ 1.352 ] Signal intelligence feed ..... LIVE",
    "[ 1.500 ] ACCESS GRANTED.",
    "",
    "> operator@trades35:~/command# welcome"
  ];

  let lineIdx = 0, charIdx = 0;
  const speed = 12;

  const finish = () => {
    boot.classList.add('is-hidden');
    try {
      sessionStorage.setItem('trades35.booted', '1');
    } catch {
      /* ignore */
    }
  };

  function type() {
    if (lineIdx >= lines.length) {
      setTimeout(finish, 500);
      return;
    }
    const line = lines[lineIdx];
    if (charIdx <= line.length) {
      log.textContent = lines.slice(0, lineIdx).join('\n') + '\n' + line.slice(0, charIdx);
      charIdx++;
      setTimeout(type, speed);
    } else {
      lineIdx++;
      charIdx = 0;
      setTimeout(type, 40);
    }
  }
  type();

  // Skip handlers
  const skip = () => {
    if (boot.classList.contains('is-hidden')) return;
    finish();
  };
  boot.addEventListener('click', skip);
  document.addEventListener('keydown', function onKey(e) {
    if (e.key) {
      skip();
      document.removeEventListener('keydown', onKey);
    }
  });
}

/* ============================================================
   COMMAND PALETTE — ⌘K / Ctrl+K, with focus trap
   ============================================================ */
function initCommandPalette() {
  const cmdk = document.getElementById('cmdk');
  const input = document.getElementById('cmdk-input');
  const results = document.getElementById('cmdk-results');
  if (!cmdk || !input || !results) return;

  const commands = [
    {
      icon: '◉',
      label: 'watch --twitch',
      hint: 'open Twitch',
      action: () => window.open('https://www.twitch.tv/trades35', '_blank', 'noopener')
    },
    {
      icon: '▶',
      label: 'watch --youtube',
      hint: 'open YouTube',
      action: () => window.open('https://www.youtube.com/@trades3517', '_blank', 'noopener')
    },
    {
      icon: '⬢',
      label: 'join --discord',
      hint: 'open Discord',
      action: () => window.open('https://discord.gg/VwJH3JGg6', '_blank', 'noopener')
    },
    {
      icon: '★',
      label: 'join --squadron',
      hint: 'War Thunder 1AR9B',
      action: () => document.getElementById('squadron')?.scrollIntoView({ behavior: 'smooth' })
    },
    {
      icon: '◈',
      label: 'goto --sitrep',
      hint: 'situation report',
      action: () => document.getElementById('situation')?.scrollIntoView({ behavior: 'smooth' })
    },
    {
      icon: '◈',
      label: 'goto --operations',
      hint: 'schedule',
      action: () => document.getElementById('operations')?.scrollIntoView({ behavior: 'smooth' })
    },
    {
      icon: '◈',
      label: 'goto --intel',
      hint: 'stream channels',
      action: () => document.getElementById('intel')?.scrollIntoView({ behavior: 'smooth' })
    },
    {
      icon: '◈',
      label: 'goto --assets',
      hint: 'game inventory',
      action: () => document.getElementById('assets')?.scrollIntoView({ behavior: 'smooth' })
    },
    {
      icon: '◈',
      label: 'goto --squadron',
      hint: 'War Thunder squadron',
      action: () => document.getElementById('squadron')?.scrollIntoView({ behavior: 'smooth' })
    },
    {
      icon: '↗',
      label: 'goto --top',
      hint: 'back to top',
      action: () => window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  ];

  let selected = 0;
  let filtered = commands;
  let lastFocused = null;

  const render = () => {
    results.innerHTML = '';
    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'cmdk-empty';
      empty.textContent = `no command matching "${input.value}"`;
      results.appendChild(empty);
      return;
    }
    filtered.forEach((cmd, i) => {
      const el = document.createElement('div');
      el.className = 'cmdk-result' + (i === selected ? ' is-selected' : '');
      el.setAttribute('role', 'option');
      el.setAttribute('aria-selected', i === selected ? 'true' : 'false');
      el.innerHTML =
        `<span class="cmdk-result-icon">${cmd.icon}</span>` +
        `<span>${cmd.label}</span>` +
        `<span class="cmdk-result-hint">${cmd.hint}</span>`;
      el.addEventListener('click', () => {
        cmd.action();
        close();
      });
      results.appendChild(el);
    });
  };

  const open = () => {
    lastFocused = document.activeElement;
    cmdk.classList.add('is-open');
    cmdk.setAttribute('aria-hidden', 'false');
    input.value = '';
    filtered = commands;
    selected = 0;
    render();
    setTimeout(() => input.focus(), 20);
  };

  const close = () => {
    cmdk.classList.remove('is-open');
    cmdk.setAttribute('aria-hidden', 'true');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  };

  // Global key handler
  document.addEventListener('keydown', (e) => {
    // Open with ⌘K / Ctrl+K
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (cmdk.classList.contains('is-open')) close();
      else open();
      return;
    }

    if (!cmdk.classList.contains('is-open')) return;

    if (e.key === 'Escape') {
      close();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selected = Math.min(selected + 1, Math.max(filtered.length - 1, 0));
      render();
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      selected = Math.max(selected - 1, 0);
      render();
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selected]) {
        filtered[selected].action();
        close();
      }
      return;
    }

    // Focus trap on Tab — keep focus on the input (only focusable element)
    if (e.key === 'Tab') {
      e.preventDefault();
      input.focus();
    }
  });

  input.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim();
    filtered = commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.hint.toLowerCase().includes(q)
    );
    selected = 0;
    render();
  });

  cmdk.querySelector('.cmdk-backdrop')?.addEventListener('click', close);
}

/* ============================================================
   DEFCON
   ============================================================
   Driven by defcon.json ({"level": 3}). Edit that file to change the
   site's condition — no code change needed. The level is written to
   <html data-defcon="N"> so style.css can respond.
   Falls back to level 3 (the default look) if the fetch fails.
   ============================================================ */
const DEFCON_DEFAULT = 3;
const DEFCON_STATES = {
  5: { alert: 'NORMAL',       tone: 'ok'    },
  4: { alert: 'ELEVATED',     tone: 'ok'    },
  3: { alert: 'YELLOW',       tone: 'warn'  },
  2: { alert: 'ORANGE',       tone: 'alert' },
  1: { alert: 'RED — HIGH',   tone: 'alert' }
};

const applyDefcon = (level) => {
  const n = Number(level);
  const state = DEFCON_STATES[n];
  if (!state) return; // unknown level — leave the page as-is

  document.documentElement.dataset.defcon = String(n);

  const levelEl = document.getElementById('defcon-val');
  if (levelEl) levelEl.textContent = String(n);

  const alertEl = document.getElementById('alert-val');
  if (alertEl) {
    alertEl.textContent = state.alert;
    alertEl.classList.remove('cb-ok', 'cb-warn', 'cb-alert');
    alertEl.classList.add('cb-' + state.tone);
  }
};

async function initDefcon() {
  try {
    const res = await fetch('defcon.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    applyDefcon(data.level);
  } catch (err) {
    console.warn('[defcon] falling back to DEFCON ' + DEFCON_DEFAULT, err);
    applyDefcon(DEFCON_DEFAULT);
  }
}

/* ============================================================
   NEXT DEPLOYMENT — derived from the schedule rows
   ============================================================
   Walks the rows from today (AEST, UTC+10), skips stand-downs, and
   returns the first upcoming one as "DAY hh:mm AEST". Today's row only
   counts if its start time is still ahead. Returns null if every row
   is off, so the hardcoded STREAM_CONFIG.nextStream stays as the
   last-resort fallback.
   ============================================================ */
function nextDeploymentFromRows(rows) {
  if (!Array.isArray(rows) || !rows.length) return null;

  const order = ['SUN','MON','TUE','WED','THU','FRI','SAT'];

  // Convert "now" to AEST (UTC+10) to get the day index and minutes since midnight.
  const now = new Date(Date.now() + 10 * 3600 * 1000);
  const todayIdx = now.getUTCDay();
  const nowMins = now.getUTCHours() * 60 + now.getUTCMinutes();

  const toMins = (t) => {
    const m = /^(\d{1,2}):(\d{2})/.exec(t || '');
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
  };

  for (let d = 0; d < 7; d++) {
    const idx = (todayIdx + d) % 7;
    const row = rows.find((r) => r && !r.off && r.day === order[idx]);
    if (!row) continue;

    const startMins = toMins(row.time);
    if (d === 0 && startMins !== null && startMins <= nowMins) continue; // already started

    return `${row.day} ${row.time}`;
  }

  return null;
}

function updateNextDeployment(value) {
  if (!value) return;
  STREAM_CONFIG.nextStream = value;

  const info = document.getElementById('live-banner-info');
  if (info && !STREAM_CONFIG.isLive) {
    info.innerHTML = `Next stream: <b>${value}</b> · Add it to your calendar, then drop in.`;
  }
}

/* ============================================================
   SCHEDULE — driven by schedule.json
   ============================================================
   Rebuilds the .ops-row list from {"rows": [...]}. The rows already in
   index.html are the fallback: if the fetch fails, they stay put.
   markToday() then runs over the rebuilt rows to mark today's row.
   ============================================================ */
async function initSchedule() {
  const head = document.querySelector('.ops-head');
  if (!head) return;

  try {
    const res = await fetch('schedule.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const rows = Array.isArray(data.rows) ? data.rows : [];
    if (!rows.length) return;

    // Remove the hardcoded rows, keep the header row.
    document.querySelectorAll('.ops-row').forEach((el) => el.remove());

    // head.after(el) inserts immediately below the header, so inserting in
    // forward order would push each row ahead of the previous one (reversed).
    // Iterate a reversed copy so the final order matches schedule.json.
    [...rows].reverse().forEach((r) => {
      const el = document.createElement('div');
      el.className = 'ops-row' + (r.off ? ' ops-off' : '');

      const day = document.createElement('span');
      day.className = 'ops-day';
      day.textContent = r.day ?? '';

      const op = document.createElement('span');
      op.className = 'ops-op';
      op.textContent = r.op ?? '';

      const time = document.createElement('span');
      time.className = 'ops-time';
      time.textContent = r.time ?? '--:--';

      const dur = document.createElement('span');
      dur.className = 'ops-dur';
      dur.textContent = r.dur ?? '--';

      const status = document.createElement('span');
      status.className = 'ops-status ' + (r.off ? 'ops-status-off' : 'ops-status-ok');
      status.textContent = r.off ? 'OFFLINE' : 'SCHEDULED';

      el.append(day, op, time, dur, status);
      head.after(el);
    });

    markToday();
    updateNextDeployment(nextDeploymentFromRows(rows));
  } catch (err) {
    console.warn('[schedule] falling back to the rows in index.html', err);
  }
}

/* ============================================================
   INIT — order matters (boot first so it can capture the screen)
   ============================================================ */
initDTG();
initDefcon();
initCommandBar();
initLiveStatus();
initCommsTerminal();
initRadarSweep();
initSignalFeed();
initCounters();
initScrollSpy();
initScrollReveal();
initCommandPalette();
initSchedule();
initBoot();