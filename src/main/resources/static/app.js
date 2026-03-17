(() => {
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const qs = (s, r = document) => r.querySelector(s);
  const qsa = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Footer year
  const y = document.querySelector("[data-year]");
  if (y) y.textContent = String(new Date().getFullYear());

  // Toasts
  const toastWrap = qs("[data-toasts]");
  const toast = (msg) => {
    if (!toastWrap) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<div class="toast-msg"></div><button class="toast-x" type="button" aria-label="Dismiss">×</button>`;
    el.querySelector(".toast-msg").textContent = msg;
    const kill = () => {
      el.style.transition = "opacity 180ms ease, transform 180ms ease";
      el.style.opacity = "0";
      el.style.transform = "translateY(8px)";
      window.setTimeout(() => el.remove(), 200);
    };
    el.querySelector(".toast-x").addEventListener("click", kill);
    toastWrap.appendChild(el);
    window.setTimeout(kill, 3800);
  };

  // Dialog helpers
  const openDialog = (name) => {
    const d = qs(`[data-dialog="${name}"]`);
    if (!d) return;
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "true");
  };
  const closeDialog = (name) => {
    const d = qs(`[data-dialog="${name}"]`);
    if (!d) return;
    if (typeof d.close === "function") d.close();
    else d.removeAttribute("open");
  };

  // Tilt effect (minimal JS, premium card feel)
  const tiltCards = document.querySelectorAll("[data-tilt]");
  for (const card of tiltCards) {
    let raf = 0;
    const state = { rx: 0, ry: 0, px: 50, py: 50 };

    const apply = () => {
      raf = 0;
      card.style.setProperty("--rx", `${state.rx}deg`);
      card.style.setProperty("--ry", `${state.ry}deg`);
      card.style.setProperty("--px", `${state.px}%`);
      card.style.setProperty("--py", `${state.py}%`);
      card.classList.add("tilting");
    };

    const onMove = (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const ry = (x - 0.5) * 14; // rotateY
      const rx = -(y - 0.5) * 12; // rotateX

      state.rx = clamp(rx, -14, 14);
      state.ry = clamp(ry, -16, 16);
      state.px = clamp(x * 100, 0, 100);
      state.py = clamp(y * 100, 0, 100);

      if (!raf) raf = requestAnimationFrame(apply);
    };

    const onLeave = () => {
      card.classList.remove("tilting");
      card.style.setProperty("--rx", `0deg`);
      card.style.setProperty("--ry", `0deg`);
      card.style.setProperty("--px", `50%`);
      card.style.setProperty("--py", `50%`);
    };

    card.addEventListener("mousemove", onMove, { passive: true });
    card.addEventListener("mouseleave", onLeave, { passive: true });
  }

  // Player chips: update stats strip
  const strip = qs("[data-player-strip]");
  const pName = qs("[data-p-name]");
  const pRole = qs("[data-p-role]");
  const pKd = qs("[data-p-kd]");
  const pClutch = qs("[data-p-clutch]");
  const chips = qsa(".player-chip");
  const selectPlayer = (btn) => {
    if (!btn) return;
    for (const c of chips) c.classList.toggle("active", c === btn);
    const raw = btn.getAttribute("data-player");
    if (!raw) return;
    try {
      const p = JSON.parse(raw);
      if (pName) pName.textContent = p.name ?? "—";
      if (pRole) pRole.textContent = p.role ?? "—";
      if (pKd) pKd.textContent = p.kd ?? "—";
      if (pClutch) pClutch.textContent = p.clutch ?? "—";
      strip?.setAttribute("aria-label", `Player stats for ${p.name ?? "player"}`);
      toast(`Selected ${p.name} • ${p.role} • K/D ${p.kd}`);
    } catch {
      // ignore
    }
  };
  chips.forEach((btn) => btn.addEventListener("click", () => selectPlayer(btn)));
  if (chips[1]) selectPlayer(chips[1]); // Nyx by default

  // Enter arena: smooth scroll + spotlight toast
  qsa("[data-enter-arena]").forEach((b) =>
    b.addEventListener("click", () => {
      const target = qs("#teams");
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
      toast("Entered the Arena • Teams unlocked");
      window.setTimeout(() => target?.classList.add("spotlight"), 380);
      window.setTimeout(() => target?.classList.remove("spotlight"), 2100);
    }),
  );

  // Teams: click-to-flip 180°, click again to return (one open at a time)
  qsa(".team-card[data-team]").forEach((card) => {
    const id = card.getAttribute("data-team") || "team";
    const toggle = () => {
      const on = !card.classList.contains("flipped");
      if (on) {
        qsa(".team-card.flipped").forEach((c) => c.classList.remove("flipped"));
        card.classList.add("flipped");
        toast(`${id.replaceAll("-", " ").toUpperCase()} • intel unlocked`);
      } else {
        card.classList.remove("flipped");
        toast("Card closed");
      }
    };
    card.addEventListener("click", toggle);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      }
    });
  });

  // (Team modal removed per request)

  // Game details (carousel buttons)
  const infoTitle = qs("[data-info-title]");
  const infoBody = qs("[data-info-body]");
  qsa("[data-game]").forEach((b) =>
    b.addEventListener("click", () => {
      const game = b.getAttribute("data-game") || "Game";
      if (infoTitle) infoTitle.textContent = `${game} • MODE DATA`;
      if (infoBody) {
        infoBody.innerHTML = `
          <div style="display:grid; gap:12px">
            <div><strong style="font-family:Orbitron;letter-spacing:.10em">Recommended Mode:</strong> Neon Ranked</div>
            <div><strong style="font-family:Orbitron;letter-spacing:.10em">Featured Map:</strong> Circuit Grid</div>
            <div><strong style="font-family:Orbitron;letter-spacing:.10em">Live Tip:</strong> Use your utility to win space — then trade fast.</div>
            <div><strong style="font-family:Orbitron;letter-spacing:.10em">Arena Queue:</strong> 00:12</div>
          </div>
        `;
      }
      openDialog("info");
    }),
  );

  // Highlights tiles: open info dialog
  qsa("[data-highlight]").forEach((b) =>
    b.addEventListener("click", () => {
      const text = b.getAttribute("data-highlight") || "Highlight";
      if (infoTitle) infoTitle.textContent = "HIGHLIGHT";
      if (infoBody) infoBody.textContent = text;
      openDialog("info");
    }),
  );

  // 3D cube faces: click for details
  qsa("[data-cube-face]").forEach((face) =>
    face.addEventListener("click", () => {
      const title = face.getAttribute("data-cube-face") || "Highlight";
      if (infoTitle) infoTitle.textContent = title.toUpperCase();
      if (infoBody)
        infoBody.innerHTML =
          "<div style='display:grid;gap:10px'>" +
          "<div><strong style='font-family:Orbitron;letter-spacing:.10em'>Moment:</strong> " +
          title +
          "</div>" +
          "<div><strong style='font-family:Orbitron;letter-spacing:.10em'>Breakdown:</strong> Fast entry, clean trades, and a zero-mistake closeout.</div>" +
          "<div><strong style='font-family:Orbitron;letter-spacing:.10em'>Tag:</strong> NEXUS HIGHLIGHT REEL</div>" +
          "</div>";
      openDialog("info");
    }),
  );

  // Image loading + fallback: swap data-src -> src, fallback to local SVG if it fails
  const fallback = "./assets/fallback.svg";
  qsa("img[data-src]").forEach((img) => {
    const src = img.getAttribute("data-src");
    if (!src) return;
    img.addEventListener("error", () => {
      img.src = fallback;
    });
    img.src = src;
  });

  // Social links
  qsa("[data-social]").forEach((b) =>
    b.addEventListener("click", () => {
      const s = b.getAttribute("data-social");
      toast(`${s} link clicked • (connect placeholder)`);
      if (infoTitle) infoTitle.textContent = `${s} • CONNECT`;
      if (infoBody)
        infoBody.innerHTML =
          "<div>Hook this up to your real social URL when you’re ready.</div><div style='margin-top:10px;opacity:.85'>For now, it’s an interactive placeholder so every button “works”.</div>";
      openDialog("info");
    }),
  );

  // Generic toast buttons
  qsa("[data-toast]").forEach((b) =>
    b.addEventListener("click", () => {
      toast(b.getAttribute("data-toast") || "Done");
    }),
  );

  // (Live feed removed per request)

  // Carousel (auto rotate + arrows + dots)
  const carousel = document.querySelector("[data-carousel]");
  if (carousel) {
    const track = carousel.querySelector("[data-track]");
    const prev = carousel.querySelector("[data-prev]");
    const next = carousel.querySelector("[data-next]");
    const dotsWrap = carousel.querySelector("[data-dots]");
    const slides = track ? Array.from(track.children) : [];

    let i = 0;
    let timer = 0;

    const gameTitle = qs("[data-game-title]", carousel);
    const gameSub = qs("[data-game-sub]", carousel);
    const gameMode = qs("[data-game-mode]", carousel);
    const gameFocus = qs("[data-game-focus]", carousel);

    const metaById = {
      valorant: {
        title: "Valorant",
        sub: "Tactical abilities • precision duels",
        mode: "Ranked",
        focus: "Utility + trades",
      },
      cs2: { title: "CS2", sub: "Classic gunplay • economy mastery", mode: "Premier", focus: "Crossfires + timings" },
      fortnite: { title: "Fortnite", sub: "Build fights • chaotic endgames", mode: "FNCS", focus: "Rotations + refresh" },
      pubg: { title: "PUBG", sub: "Rotations • survival pressure", mode: "PCS", focus: "Positioning + cover" },
      apex: { title: "Apex Legends", sub: "Abilities • movement • team fights", mode: "ALGS", focus: "Macro + reset" },
    };

    const renderInfo = () => {
      const slide = track?.children?.[i];
      const id = slide?.getAttribute?.("data-game-id") || "valorant";
      const m = metaById[id] || metaById.valorant;
      if (gameTitle) gameTitle.textContent = m.title;
      if (gameSub) gameSub.textContent = m.sub;
      if (gameMode) gameMode.textContent = m.mode;
      if (gameFocus) gameFocus.textContent = m.focus;
    };

    const setIndex = (nextIndex, { animate = true } = {}) => {
      if (!track || slides.length === 0) return;
      i = (nextIndex + slides.length) % slides.length;
      track.style.transitionDuration = animate ? "" : "0ms";
      track.style.transform = `translate3d(${-i * 100}%, 0, 0)`;
      renderInfo();
      if (dotsWrap) {
        for (let d = 0; d < dotsWrap.children.length; d++) {
          dotsWrap.children[d].setAttribute("aria-current", d === i ? "true" : "false");
        }
      }
    };

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = 0;
    };
    const start = () => {
      stop();
      timer = window.setInterval(() => setIndex(i + 1), 4200);
    };

    // Dots
    if (dotsWrap && slides.length) {
      dotsWrap.innerHTML = "";
      slides.forEach((_, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dot";
        b.setAttribute("aria-label", `Go to slide ${idx + 1}`);
        b.setAttribute("aria-current", idx === 0 ? "true" : "false");
        b.addEventListener("click", () => {
          setIndex(idx);
          start();
        });
        dotsWrap.appendChild(b);
      });
    }

    prev?.addEventListener("click", () => {
      setIndex(i - 1);
      start();
    });
    next?.addEventListener("click", () => {
      setIndex(i + 1);
      start();
    });

    carousel.addEventListener("mouseenter", stop, { passive: true });
    carousel.addEventListener("mouseleave", start, { passive: true });

    // Init
    setIndex(0, { animate: false });
    start();
  }

  // Spotlight style hook (added dynamically)
  const teams = qs("#teams");
  if (teams) {
    const style = document.createElement("style");
    style.textContent =
      "#teams.spotlight{animation:spot 1.8s ease both}@keyframes spot{0%{filter:brightness(1)}50%{filter:brightness(1.12)}100%{filter:brightness(1)}}";
    document.head.appendChild(style);
  }

  // Dynamic globe stats updater
  const liveNodes = qs("#live-nodes");
  const livePing = qs("#live-ping");
  if (liveNodes && livePing) {
    const updateStats = () => {
      const baseNodes = 214;
      const nodeVariation = Math.floor(Math.random() * 7) - 3; // -3 to +3
      const newNodes = baseNodes + nodeVariation;
      
      const basePing = 12;
      const pingVariation = Math.floor(Math.random() * 5) - 2; // -2 to +2
      const newPing = Math.max(8, basePing + pingVariation);
      
      liveNodes.textContent = newNodes;
      livePing.textContent = `${newPing}ms`;
      
      // Add pulse effect
      liveNodes.style.transition = "transform 0.3s ease, text-shadow 0.3s ease";
      livePing.style.transition = "transform 0.3s ease, text-shadow 0.3s ease";
      liveNodes.style.transform = "scale(1.15)";
      livePing.style.transform = "scale(1.15)";
      liveNodes.style.textShadow = "0 0 20px rgba(39,215,255,.85), 0 0 40px rgba(177,76,255,.55)";
      livePing.style.textShadow = "0 0 20px rgba(39,215,255,.85), 0 0 40px rgba(177,76,255,.55)";
      
      setTimeout(() => {
        liveNodes.style.transform = "scale(1)";
        livePing.style.transform = "scale(1)";
        liveNodes.style.textShadow = "var(--glow)";
        livePing.style.textShadow = "var(--glow)";
      }, 300);
    };
    
    // Update every 3.5 seconds
    setInterval(updateStats, 3500);
  }
})();

