(() => {
  "use strict";

  const GITHUB_USER = "elbehi-ahmed";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
    sget(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
    sset(k, v) { try { sessionStorage.setItem(k, v); } catch {} },
  };

  const root = document.documentElement;

  /* ---------- Language (EN / FR) ---------- */
  // English is written in the page; French comes from i18n.js (window.I18N_FR), keyed by data-i18n.
  const FR = window.I18N_FR || null;
  let lang = store.get("lang");
  if (lang !== "en" && lang !== "fr") lang = /^fr\b/i.test(navigator.language || "") ? "fr" : "en";
  if (!FR) lang = "en";
  const isFr = () => lang === "fr";
  const metaDesc = $('meta[name="description"]');
  const EN_META = { title: document.title, description: metaDesc ? metaDesc.content : "" };
  const langBtn = $("#langToggle");
  const applyStatic = () => {
    root.lang = lang;
    $$("[data-i18n]").forEach(el => {
      if (el.dataset.en === undefined) el.dataset.en = el.innerHTML;
      const fr = FR && FR.text[el.dataset.i18n];
      const next = isFr() && fr != null ? fr : el.dataset.en;
      if (el.innerHTML !== next) el.innerHTML = next;
    });
    document.title = isFr() ? FR.meta.title : EN_META.title;
    if (metaDesc) metaDesc.content = isFr() ? FR.meta.description : EN_META.description;
    if (langBtn) {
      langBtn.dataset.lang = lang;
      langBtn.setAttribute("aria-label", isFr() ? FR.ui.switchTo : "Passer en français");
    }
  };
  const langListeners = [];
  const setLang = l => {
    if (l === lang) return;
    lang = l;
    store.set("lang", l);
    applyStatic();
    langListeners.forEach(fn => fn());
  };
  applyStatic();
  if (langBtn) {
    if (!FR) langBtn.hidden = true;
    langBtn.addEventListener("click", () => setLang(isFr() ? "en" : "fr"));
  }

  /* ---------- Nav, burger, progress, active link ---------- */
  const nav = $("#nav"), progress = $("#progress"), links = $("#navLinks"), burger = $("#burger");
  burger.addEventListener("click", () => { links.classList.toggle("open"); burger.classList.toggle("open"); });
  $$("#navLinks a").forEach(a => a.addEventListener("click", () => { links.classList.remove("open"); burger.classList.remove("open"); }));
  const sections = $$("main section[id]");
  const onScroll = () => {
    const y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle("scrolled", y > 20);
    progress.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
    let current = "";
    sections.forEach(s => { if (s.offsetTop - 140 <= y) current = s.id; });
    $$("#navLinks a").forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + current));
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  $("#year").textContent = new Date().getFullYear();

  /* ---------- Cursor glow ---------- */
  const glow = $("#cursorGlow");
  if (!reduced && matchMedia("(pointer:fine)").matches) {
    addEventListener("pointermove", e => { glow.style.left = e.clientX + "px"; glow.style.top = e.clientY + "px"; }, { passive: true });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      en.target.dispatchEvent(new CustomEvent("revealed"));
      revealObs.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  const observeReveals = scope => {
    $$(".reveal:not(.in)", scope).forEach(el => {
      const siblings = [...el.parentElement.children].filter(c => c.classList.contains("reveal"));
      el.style.setProperty("--d", Math.min(siblings.indexOf(el), 6) * 0.08 + "s");
      revealObs.observe(el);
    });
  };
  observeReveals(document);

  /* ---------- Name scramble ---------- */
  const nameEl = $("[data-scramble]");
  const NAME = nameEl.dataset.scramble, GLYPHS = "!<>-_\\/[]{}=+*^?#01";
  if (!reduced) {
    nameEl.setAttribute("aria-label", NAME);
    nameEl.classList.add("split");
    let n = 0;
    nameEl.innerHTML = NAME.split(" ").map(w => `<span class="word" aria-hidden="true">${
      w.split("").map(c => `<span class="ch" style="--c:${n++}">${esc(c)}</span>`).join("")}</span>`).join(" ");
  }
  // each letter flickers through random glyphs, then locks in as it lands
  const scrambleName = () => {
    $$(".ch", nameEl).forEach((ch, i) => {
      const final = ch.textContent, settle = 520 + i * 55, t0 = performance.now();
      const id = setInterval(() => {
        if (performance.now() - t0 > settle) { clearInterval(id); ch.textContent = final; return; }
        ch.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }, 45);
    });
  };

  /* ---------- Typed roles ---------- */
  const ROLES_EN = [
    "Networking & Telecom Engineering student",
    "Cybersecurity & cryptography enthusiast",
    "CTF player @ Securinets INSAT",
    "Cisco CCNA ITN · SRWE · ENSA",
    "Android & IoT developer",
  ];
  const typed = $("#typed");
  const roles = () => (isFr() ? FR.roles : ROLES_EN);
  let startTyped = () => {};
  if (reduced) {
    typed.textContent = roles()[0];
    langListeners.push(() => { typed.textContent = roles()[0]; });
  } else {
    let r = 0, i = 0, del = false;
    langListeners.push(() => { i = 0; del = false; }); // restart the current line in the new language
    const loop = () => {
      const list = roles(), word = list[r % list.length];
      typed.textContent = word.slice(0, i);
      if (!del && i < word.length) { i++; setTimeout(loop, 45 + Math.random() * 40); }
      else if (!del) { del = true; setTimeout(loop, 1800); }
      else if (i > 0) { i--; setTimeout(loop, 22); }
      else { del = false; r = (r + 1) % roles().length; setTimeout(loop, 300); }
    };
    startTyped = () => setTimeout(loop, 1250);
  }

  /* ---------- Terminal ---------- */
  const TERM_EN = {
    whoami: "ahmed.elbahi — 3rd-year Networking & Telecom Eng. @ INSAT",
    focus: ["cybersecurity", "cryptography", "IoT", "android"],
    bac: "Baccalauréat Sciences 2024 — mention Très Bien",
    status: "✔ open to internships",
  };
  const termLines = () => {
    const t = isFr() ? FR.term : TERM_EN;
    return [
    { cmd: "whoami" },
    { out: [["", t.whoami]] },
    { cmd: "cat focus.txt" },
    { out: t.focus.flatMap((w, i) => (i ? [["m", " · "], ["k", w]] : [["k", w]])) },
    { cmd: "ls clubs/" },
    { out: [["", "securinets_insat/   "], ["m", "# 2025 → now"]] },
    { out: [["", "android_club_insat/ "], ["m", "# 2026 → 2027"]] },
    { cmd: "ls certs/ --issuer=cisco" },
    { out: [["k", "ccna-itn.badge  ccna-srwe.badge  ccna-ensa.badge"]] },
    { cmd: "ls projects/ --team" },
    { out: [["k", "routeguard-lab/  agrisense-ai/  hopital-ro/"]] },
    { cmd: "./achievements --top" },
    { out: [["w", "[TB] "], ["", t.bac]] },
    { cmd: "echo $STATUS" },
    { out: [["c", t.status]] },
    ];
  };
  const term = $("#term");
  const prompt = '<span class="c">➜</span> <span class="k">~</span> ';
  const renderOut = segs => segs.map(([c, t]) => c ? `<span class="${c}">${esc(t)}</span>` : esc(t)).join("");
  let termDone = false;
  const runTerminal = async () => {
    let html = "";
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    for (const line of termLines()) {
      if (line.cmd) {
        for (let i = 0; i <= line.cmd.length; i++) {
          term.innerHTML = html + prompt + esc(line.cmd.slice(0, i)) + '<span class="caret"></span>';
          await sleep(reduced ? 0 : 38 + Math.random() * 40);
        }
        html += prompt + esc(line.cmd) + "\n";
        await sleep(reduced ? 0 : 260);
      } else {
        html += renderOut(line.out) + "\n";
        term.innerHTML = html;
        await sleep(reduced ? 0 : 90);
      }
    }
    term.innerHTML = html + prompt + '<span class="caret"></span>';
    termDone = true;
  };
  // after it has finished typing, a language switch redraws it at once
  langListeners.push(() => {
    if (!termDone) return;
    term.innerHTML = termLines().map(l => (l.cmd ? prompt + esc(l.cmd) : renderOut(l.out)) + "\n").join("") + prompt + '<span class="caret"></span>';
  });
  $(".terminal").addEventListener("revealed", runTerminal, { once: true });

  /* ---------- Counters ---------- */
  const countUp = el => {
    const target = +el.dataset.count, prefix = el.dataset.prefix || "";
    if (reduced) { el.textContent = prefix + target; return; }
    const t0 = performance.now(), dur = 1400;
    const step = t => {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(target * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const countObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { countUp(e.target); countObs.unobserve(e.target); }
  }), { threshold: 0.6 });
  $$("[data-count]").forEach(el => countObs.observe(el));

  /* ---------- Tilt + spotlight + magnetic ---------- */
  const bindTilt = scope => {
    if (reduced || !matchMedia("(pointer:fine)").matches) return;
    $$(".tilt, .project, .cert", scope).forEach(card => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = 1;
      const strength = card.classList.contains("photo-frame") ? 10 : 5;
      card.addEventListener("pointermove", e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.transform = `perspective(900px) rotateX(${(0.5 - y) * strength}deg) rotateY(${(x - 0.5) * strength}deg)`;
        card.style.setProperty("--mx", x * 100 + "%");
        card.style.setProperty("--my", y * 100 + "%");
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; });
    });
  };
  bindTilt(document);
  if (!reduced && matchMedia("(pointer:fine)").matches) {
    $$(".magnetic").forEach(btn => {
      btn.addEventListener("pointermove", e => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`;
      });
      btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
    });
  }

  /* ---------- Network canvas (hero) ---------- */
  const canvas = $("#net"), ctx = canvas.getContext("2d");
  let W, H, nodes = [], mouse = { x: -9999, y: -9999 }, running = true, rgb = "46,230,166";
  const readColor = () => { rgb = getComputedStyle(root).getPropertyValue("--net").trim() || rgb; };
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(110, Math.floor((W * H) / 14000));
    nodes = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 1.6 + 0.6, pulse: Math.random() * Math.PI * 2,
    }));
  };
  const packets = [];
  let bornAt = 0;
  const draw = () => {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    const bp = reduced ? 1 : bornAt ? Math.min((performance.now() - bornAt) / 1800, 1) : 0;
    const k = 1 - Math.pow(1 - bp, 4);
    if (k === 0) { requestAnimationFrame(draw); return; }
    if (k < 1) {
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(k, k); ctx.rotate((1 - k) * 0.5); ctx.translate(-W / 2, -H / 2);
    }
    const maxD = 140;
    for (const p of nodes) {
      p.x += p.vx; p.y += p.vy; p.pulse += 0.02;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      const dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.hypot(dx, dy);
      if (d < 180) { p.x -= dx * 0.004; p.y -= dy * 0.004; }
    }
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < maxD) {
          ctx.strokeStyle = `rgba(${rgb},${(1 - d / maxD) * 0.22})`;
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (!reduced && Math.random() < 0.0006 && packets.length < 14) packets.push({ a, b, t: 0 });
        }
      }
    }
    for (const p of nodes) {
      ctx.fillStyle = `rgba(${rgb},${0.45 + Math.sin(p.pulse) * 0.25})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    for (let k = packets.length - 1; k >= 0; k--) {
      const pk = packets[k]; pk.t += 0.02;
      if (pk.t >= 1) { packets.splice(k, 1); continue; }
      const x = pk.a.x + (pk.b.x - pk.a.x) * pk.t, y = pk.a.y + (pk.b.y - pk.a.y) * pk.t;
      ctx.fillStyle = `rgba(${rgb},0.95)`;
      ctx.shadowColor = `rgba(${rgb},1)`; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
    if (k < 1) ctx.restore();
    requestAnimationFrame(draw);
  };
  readColor(); resize();
  addEventListener("resize", resize);
  canvas.parentElement.addEventListener("pointermove", e => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  canvas.parentElement.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
  new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was) draw(); }).observe(canvas);
  if (reduced) { running = false; requestAnimationFrame(() => { running = true; draw(); running = false; }); } else draw();

  /* ---------- Projects (live from GitHub, curated fallback) ---------- */
  const LANG_COLORS = {
    Kotlin: "#A97BFF", "C++": "#f34b7d", C: "#7f8c9b", Python: "#3572A5", PHP: "#4F5D95",
    Twig: "#c1d026", CSS: "#663399", JavaScript: "#f1e05a", HTML: "#e34c26", Dockerfile: "#384d54",
    Shell: "#89e051", Makefile: "#427819", Java: "#b07219",
  };
  const CURATED = {
    "IoT-Smart-Lighting-System": {
      title: "IoT Smart Lighting System", cats: ["iot"], featured: true, label: "IoT · Android · MQTT",
      points: [
        "Kotlin Android app controls an ESP32 in real time over MQTT (HiveMQ Cloud)",
        "TRIAC dimming, DHT11 monitoring, LCD and LDR closed-loop auto-brightness",
        "Local usage history & statistics with a Room database; two documented prototypes",
      ],
    },
    "RouteGuard-Lab": {
      title: "RouteGuard Lab — BGP Hijack & RPKI", cats: ["security", "networking"], featured: true, label: "Routing security · Team",
      desc: "A containerised multi-AS lab that performs a real BGP prefix hijack, then stops it with RPKI and Route Origin Validation, and measures how and how fast.",
      points: [
        "4 ASes, 6 FRRouting routers and a local RPKI (Krill CA + Routinator) over RTR, built with Containerlab",
        "Compares two ROV deployments: reject at the eBGP edge vs. RFC 8097 community tagging downstream",
        "Automated experiments with PCAP evidence, convergence timing and an animated Streamlit GUI",
      ],
    },
    "AgriSense-AI": {
      title: "AgriSense AI — Edge-AI Smart Farm", cats: ["iot", "ai"], label: "Edge AI · ESP32-S3 · Team",
      desc: "Smart-farm controller on the ESP32-S3: sensor acquisition, on-device image classification, flash logging and MQTT telemetry.",
      points: [
        "YOLOv8n-cls (INT8, ESP-DL) classifies fire / flood / rain on the board in ~44 ms",
        "ESP-IDF firmware, Node.js web dashboard and a Kotlin Android app over MQTT",
        "Hardware-in-the-loop test bench driving a real board",
      ],
    },
    "socket-monitoring": {
      title: "Client–Server Network Monitoring", cats: ["networking"], label: "Networking · Python sockets",
      desc: "Centralised CPU / RAM monitoring over TCP and UDP sockets, written in Python with the standard library only.",
      points: [
        "Multi-threaded TCP + UDP collector with its own text protocol (HELLO / REPORT / BYE)",
        "Abuse protection: rate limiting, one session per IP, strikes, temporary bans, anti-spoofing",
        "Live web dashboard + JSON API; 68 tests and CI on Linux and Windows",
      ],
    },
    "university_assistant-": {
      title: "University Assistant", cats: ["web"], label: "Web · Symfony",
      points: [
        "Symfony 7.4 · PHP 8.3 · Doctrine · MySQL 8 — one-command Docker setup",
        "Student, teacher and admin roles with dashboards, assignments, exams and weighted grades",
        "Security first: invite-only whitelist, hashed passwords, CSRF, role-restricted areas",
      ],
    },
    "Wiener-s-Attack-RSA": {
      title: "Wiener's Attack on RSA", cats: ["security"], label: "Cryptanalysis",
      points: [
        "Recovers d, p, q from weak RSA keys via continued fractions",
        "Client-side BigInt calculator + Python reference implementation",
      ],
    },
    "Hashing-Algorithms": {
      title: "Hashing Algorithms in C", cats: ["security", "systems"], label: "Crypto · C",
      points: [
        "MD5, SHA-1, SHA-256, SHA-3 and BLAKE2 implemented from scratch",
        "Non-cryptographic hashes too: DJB2 and MurmurHash3",
      ],
    },
    "hopital-ro-decision-suite": {
      title: "Hospital Decision Suite (Operations Research)", cats: ["ai"], label: "Optimization · Team",
      desc: "Decision-support suite for a regional health centre: three chained optimisation models and a web interface to drive them.",
      points: [
        "LP for budgets and MRI / CT hours → MILP for doctor and nurse scheduling → mixed model for blood-stock ordering",
        "Gurobi with automatic HiGHS fallback; Streamlit + Plotly dashboard with Gantt charts and scenario comparison",
      ],
    },
    "Dictionary-data-stucture": {
      title: "Dictionary (Hash Map) in C", cats: ["systems"], label: "Data structures · C",
      points: [
        "Insert, lookup, update and delete with collision handling",
        "Manual memory management, Makefile build and complexity notes",
      ],
    },
  };
  const ORDER = Object.keys(CURATED);
  // Team repos owned by friends where I'm a collaborator (GitHub doesn't list these under my repos).
  const COLLABS = [
    "Youssef-BCHIR/RouteGuard-Lab",
    "Ahmedzaafouri/AgriSense-AI",
    "Ahmedzaafouri/hopital-ro-decision-suite",
  ];
  const FALLBACK = [
    { name: "RouteGuard-Lab", owner: "Youssef-BCHIR", description: "", stargazers_count: 3, html_url: "https://github.com/Youssef-BCHIR/RouteGuard-Lab", homepage: "", pushed_at: "2026-12-08", languages: { Python: 126907, Shell: 20849, HTML: 11906 } },
    { name: "AgriSense-AI", owner: "Ahmedzaafouri", description: "", stargazers_count: 1, html_url: "https://github.com/Ahmedzaafouri/AgriSense-AI", homepage: "", pushed_at: "2026-11-30", languages: { Kotlin: 82992, Python: 72290, JavaScript: 56209, C: 44482 } },
    { name: "socket-monitoring", description: "", stargazers_count: 1, html_url: `https://github.com/${GITHUB_USER}/socket-monitoring`, homepage: "", pushed_at: "2026-11-27", languages: { Python: 154831 } },
    { name: "hopital-ro-decision-suite", owner: "Ahmedzaafouri", description: "", stargazers_count: 0, html_url: "https://github.com/Ahmedzaafouri/hopital-ro-decision-suite", homepage: "", pushed_at: "2026-12-02", languages: { Python: 14485 } },
    { name: "IoT-Smart-Lighting-System", description: "An end-to-end IoT smart solution utilizing an Android app to remotely control and monitor physical hardware appliances via ESP32 and MQTT.", stargazers_count: 1, html_url: `https://github.com/${GITHUB_USER}/IoT-Smart-Lighting-System`, homepage: "", pushed_at: "2026-11-24", languages: { Kotlin: 78932, "C++": 32234 } },
    { name: "university_assistant-", description: "A web platform that brings a student's whole academic life — subjects, assignments, exams and grades — into one place.", stargazers_count: 1, html_url: `https://github.com/${GITHUB_USER}/university_assistant-`, homepage: "", pushed_at: "2026-11-23", languages: { PHP: 257760, Twig: 181012, CSS: 63256, JavaScript: 15881 } },
    { name: "Wiener-s-Attack-RSA", description: "An educational platform and interactive calculator demonstrating Wiener's Attack on RSA cryptography.", stargazers_count: 2, html_url: `https://github.com/${GITHUB_USER}/Wiener-s-Attack-RSA`, homepage: `https://${GITHUB_USER}.github.io/Wiener-s-Attack-RSA/`, pushed_at: "2026-08-25", languages: { Python: 4306 } },
    { name: "Hashing-Algorithms", description: "A comprehensive collection of hashing algorithms implemented from scratch in C.", stargazers_count: 1, html_url: `https://github.com/${GITHUB_USER}/Hashing-Algorithms`, homepage: "", pushed_at: "2026-08-26", languages: { C: 27658 } },
    { name: "Dictionary-data-stucture", description: "An in-depth study of the Dictionary (Hash Map) data structure implemented in C.", stargazers_count: 1, html_url: `https://github.com/${GITHUB_USER}/Dictionary-data-stucture`, homepage: "", pushed_at: "2026-07-24", languages: { C: 9452, Makefile: 2905 } },
  ];

  const UI_EN = {
    code: "Code", demo: "Live demo", team: "Team project · with", updated: "updated",
    today: "today", yesterday: "yesterday",
    days: n => `${n} days ago`, months: n => `${n} mo ago`, years: n => `${n} yr ago`,
  };
  const ui = () => (isFr() ? FR.ui : UI_EN);
  const timeAgo = iso => {
    const d = (Date.now() - new Date(iso)) / 864e5, t = ui();
    if (d < 1) return t.today;
    if (d < 2) return t.yesterday;
    if (d < 30) return t.days(Math.floor(d));
    if (d < 365) return t.months(Math.floor(d / 30));
    return t.years(Math.floor(d / 365));
  };
  const icon = {
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg>',
    code: '<svg viewBox="0 0 24 24"><path d="M8 6l-6 6 6 6M16 6l6 6-6 6"/></svg>',
    team: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M21 20a6 6 0 0 0-4-5.6"/></svg>',
    ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/></svg>',
  };

  let shownRepos = [];
  const renderProjects = (repos, instant = false) => {
    shownRepos = repos;
    const grid = $("#projectsGrid"), t = ui();
    grid.innerHTML = repos.map(r => {
      const base = CURATED[r.name] || { title: r.name.replace(/[-_]+/g, " ").trim(), cats: ["other"], label: r.language || "Project" };
      const meta = { ...base, ...(isFr() && FR.projects[r.name] ? FR.projects[r.name] : {}) };
      const langs = meta.langs || r.languages || {};
      const total = Object.values(langs).reduce((a, b) => a + b, 0) || 1;
      const top = Object.entries(langs).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const bar = top.map(([l, v]) => `<i style="width:${(v / total) * 100}%;background:${LANG_COLORS[l] || "#888"}"></i>`).join("");
      const legend = top.map(([l, v]) => `<span><b style="background:${LANG_COLORS[l] || "#888"}"></b>${esc(l)} ${((v / total) * 100).toFixed(0)}%</span>`).join("");
      const points = (meta.points || []).map(p => `<li>${esc(p)}</li>`).join("");
      return `
        <article class="project reveal${instant ? " in" : ""}${meta.featured ? " featured" : ""}" data-name="${esc(r.name)}" data-cats="${meta.cats.join(" ")}">
          <div class="p-top">
            <span class="p-cat">${esc(meta.label)}</span>
            <div class="p-meta"><span>${icon.star}${r.stargazers_count}</span>${r.pushed_at ? `<span class="updated">${esc(t.updated)} ${timeAgo(r.pushed_at)}</span>` : ""}</div>
          </div>
          <h3>${esc(meta.title)}</h3>
          ${r.owner ? `<a class="p-team" href="https://github.com/${esc(r.owner)}" target="_blank" rel="noopener">${icon.team}${esc(t.team)} @${esc(r.owner)}</a>` : ""}
          <p>${esc(meta.desc || r.description || "")}</p>
          ${points ? `<ul class="p-points">${points}</ul>` : ""}
          ${top.length ? `<div class="langbar">${bar}</div><div class="langs">${legend}</div>` : ""}
          <div class="p-bottom">
            <div class="p-links">
              <a href="${r.html_url}" target="_blank" rel="noopener">${icon.code}${esc(t.code)}</a>
              ${r.homepage ? `<a href="${r.homepage}" target="_blank" rel="noopener">${icon.ext}${esc(t.demo)}</a>` : ""}
            </div>
          </div>
        </article>`;
    }).join("");
    observeReveals(grid);
    bindTilt(grid);
    applyFilter(currentFilter);
  };

  let currentFilter = "all";
  langListeners.push(() => renderProjects(shownRepos, true));
  const applyFilter = f => {
    currentFilter = f;
    $$("#projectsGrid .project").forEach(p => {
      const show = f === "all" || p.dataset.cats.split(" ").includes(f);
      p.classList.toggle("hide", !show);
      p.classList.toggle("featured", show && f === "all" && !!CURATED[p.dataset.name]?.featured);
    });
  };
  $$("#filters button").forEach(b => b.addEventListener("click", () => {
    $$("#filters button").forEach(x => x.classList.toggle("active", x === b));
    applyFilter(b.dataset.filter);
  }));

  const sortRepos = repos => repos.sort((a, b) => {
    const ia = ORDER.indexOf(a.name), ib = ORDER.indexOf(b.name);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return new Date(b.pushed_at) - new Date(a.pushed_at);
  });

  const loadRepos = async () => {
    const cached = store.sget("gh-repos-v3");
    if (cached) {
      try {
        const { t, data } = JSON.parse(cached);
        if (Date.now() - t < 36e5) return data;
      } catch {}
    }
    const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`);
    if (!res.ok) throw new Error("GitHub " + res.status);
    const list = (await res.json()).filter(r => !r.fork && r.name !== GITHUB_USER && !/\.github\.io$/i.test(r.name));
    const team = await Promise.all(COLLABS.map(async full => {
      try { const tr = await fetch(`https://api.github.com/repos/${full}`); return tr.ok ? await tr.json() : null; }
      catch { return null; }
    }));
    team.forEach(r => { if (r && !r.private) { r.owner_login = r.owner.login; list.push(r); } });
    await Promise.all(list.map(async r => {
      try { const lr = await fetch(r.languages_url); r.languages = lr.ok ? await lr.json() : {}; }
      catch { r.languages = {}; }
    }));
    const slim = list.map(({ name, description, stargazers_count, html_url, homepage, pushed_at, language, languages, owner_login }) =>
      ({ name, description, stargazers_count, html_url, homepage, pushed_at, language, languages, owner: owner_login }));
    store.sset("gh-repos-v3", JSON.stringify({ t: Date.now(), data: slim }));
    return slim;
  };

  renderProjects(sortRepos([...FALLBACK]));
  loadRepos().then(repos => {
    if (!repos.length) return;
    FALLBACK.forEach(f => { if (f.owner && !repos.some(r => r.name === f.name)) repos.push(f); });
    renderProjects(sortRepos(repos));
    const rc = $("#repoCount");
    rc.dataset.count = repos.length;
    if (rc.textContent !== "0") rc.textContent = repos.length;
  }).catch(() => { /* offline or rate-limited: keep curated fallback */ });

  /* ---------- Tech band (marquee) ---------- */
  const DI = n => `https://cdn.jsdelivr.net/npm/devicon@2.16.0/icons/${n}.svg`;
  const ic = {
    brain: '<svg viewBox="0 0 24 24"><path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/></svg>',
    net: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="M12 7v5M12 12l-6 5M12 12l6 5"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 2l8 4v6c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
    chip: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>',
  };
  // Edit these two lists to add/remove technologies.
  const BAND = [
    [
      ["Java", "java/java-original"], ["Python", "python/python-original"], ["C", "c/c-original"],
      ["C++", "cplusplus/cplusplus-original"], ["Kotlin", "kotlin/kotlin-original"], ["Machine Learning", null, "brain"],
      ["PHP", "php/php-original"], ["JavaScript", "javascript/javascript-original"], ["HTML5", "html5/html5-original"],
      ["CSS3", "css3/css3-original"], ["SQL / MySQL", "mysql/mysql-original"], ["Cryptography", null, "lock"],
    ],
    [
      ["Linux", "linux/linux-original"], ["Git", "git/git-original"], ["GitHub", "github/github-original", null, true],
      ["Docker", "docker/docker-original"], ["Android", "android/android-original"], ["Symfony", "symfony/symfony-original", null, true],
      ["Arduino / ESP32", "arduino/arduino-original"], ["MQTT", null, "net"], ["NumPy", "numpy/numpy-original"],
      ["Pandas", "pandas/pandas-original", null, true], ["scikit-learn", "scikitlearn/scikitlearn-original"],
      ["Jupyter", "jupyter/jupyter-original"], ["CTF / Security", null, "shield"], ["Networking", null, "chip"],
    ],
  ];
  BAND.forEach((items, idx) => {
    const row = $(`[data-band="${idx + 1}"]`);
    const html = items.map(([label, icon, svg, inv]) => `
      <span class="tech">${icon
        ? `<img src="${DI(icon)}" alt="" loading="lazy" width="26" height="26"${inv ? ' class="inv"' : ""}>`
        : `<span class="t-ic">${ic[svg]}</span>`}${esc(label)}</span>`).join("");
    row.innerHTML = html + html.replace(/class="tech"/g, 'class="tech" aria-hidden="true"'); // duplicated for a seamless loop
  });

  /* ---------- CV viewer ---------- */
  const CV_URL = "assets/Ahmed-Elbahi-CV.pdf";
  const cvModal = $("#cvModal"), cvFrame = $("#cvFrame");
  const openCv = async () => {
    cvModal.classList.add("open");
    cvModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (cvFrame.dataset.loaded) return;
    let ok = true;
    try { ok = (await fetch(CV_URL, { method: "HEAD" })).ok; } catch { ok = location.protocol === "file:"; }
    cvModal.classList.toggle("missing", !ok);
    if (ok) { cvFrame.src = CV_URL + "#view=FitH"; cvFrame.dataset.loaded = 1; }
  };
  const closeCv = () => {
    cvModal.classList.remove("open");
    cvModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  };
  $$("[data-cv]").forEach(b => b.addEventListener("click", openCv));
  $("#cvClose").addEventListener("click", closeCv);
  cvModal.addEventListener("click", e => { if (e.target === cvModal) closeCv(); });
  addEventListener("keydown", e => { if (e.key === "Escape") closeCv(); });

  /* ---------- Opening: boot screen → hero entrance ---------- */
  $$(".hero .cta > *, .socials a, .hero-tags li").forEach(el => el.style.setProperty("--j", [...el.parentElement.children].indexOf(el)));
  let heroStarted = false;
  const startHero = () => {
    if (heroStarted) return;
    heroStarted = true;
    root.classList.add("go");
    bornAt = performance.now();
    if (!reduced) scrambleName();
    startTyped();
  };
  const intro = $("#intro");
  const showIntro = intro && !reduced && !root.classList.contains("no-intro");
  if (!showIntro) {
    intro?.remove();
    requestAnimationFrame(startHero);
  } else {
    store.sset("introSeen", "1");
    document.body.style.overflow = "hidden";
    $$(".intro-line", intro).forEach((l, i) => setTimeout(() => l.classList.add("on"), 200 + i * 320));
    const pct = $("#introPct"), bar = $("#introBar"), t0 = performance.now(), dur = 1300;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      intro.classList.add("done");
      document.body.style.overflow = "";
      setTimeout(startHero, 220);
      setTimeout(() => intro.remove(), 1200);
    };
    const tick = t => {
      if (finished) return;
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      pct.textContent = Math.round(e * 100) + "%";
      bar.style.transform = `scaleX(${e})`;
      if (p < 1) requestAnimationFrame(tick); else setTimeout(finish, 220);
    };
    requestAnimationFrame(tick);
    intro.addEventListener("click", finish);
    addEventListener("keydown", finish, { once: true });
  }

  addEventListener("keydown", e => { if (e.key === "Escape") closeLb(); });
})();
