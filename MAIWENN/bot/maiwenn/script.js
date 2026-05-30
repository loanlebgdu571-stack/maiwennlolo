/**
 * Site Maiwenn — logique interactive
 * Personnalise tout dans config.js
 */
(function () {
  const C = SITE_CONFIG;
  const STORAGE_KEY = "maiwenn-site-prefs";

  // ── Utilitaires ──
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  function loadPrefs() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function savePrefs(prefs) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }

  function showToast(msg) {
    const toast = $("#toast");
    toast.textContent = msg;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 2800);
  }

  function daysBetween(start, end) {
    const a = new Date(start);
    const b = new Date(end);
    return Math.floor((b - a) / (1000 * 60 * 60 * 24));
  }

  // ── Préférences ──
  let prefs = {
    theme: C.options.themeDefaut,
    background: null,
    bgOverlayOpacity: C.options.overlayFond ?? 0.65,
    customBackgrounds: [],
    particles: C.options.particules,
    music: C.options.musiqueAuto,
    reduced: false,
    ...loadPrefs(),
  };

  // Nettoie les anciens fonds invalides
  if (
    prefs.background &&
    prefs.background !== "none" &&
    !(prefs.customBackgrounds || []).some((b) => b.id === prefs.background)
  ) {
    prefs.background = null;
  }
  if (!prefs.customBackgrounds) prefs.customBackgrounds = [];

  function getCustomBackgrounds() {
    return prefs.customBackgrounds || [];
  }

  function getBackgroundById(id) {
    return getCustomBackgrounds().find((b) => b.id === id) || null;
  }

  function getActiveBackground() {
    if (prefs.background === "none") return null;
    if (prefs.background) {
      const custom = getBackgroundById(prefs.background);
      if (custom) return custom;
    }
    if (C.options.fondDefaut) {
      return { id: "defaut", type: "image", src: C.options.fondDefaut, label: "Notre photo" };
    }
    return null;
  }

  function applyBackground() {
    const bgEl = $("#page-bg");
    const bgImg = $("#page-bg-img");
    const overlay = $("#page-bg-overlay");
    const bg = getActiveBackground();
    const overlayVal = prefs.bgOverlayOpacity ?? 0.65;
    const clearBtn = $("#bg-clear");

    document.documentElement.style.setProperty("--bg-overlay", overlayVal);

    $$(".bg-swatch").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.bgId === prefs.background);
    });

    if ($("#bg-overlay-range")) {
      $("#bg-overlay-range").value = Math.round(overlayVal * 100);
    }

    if (clearBtn) {
      clearBtn.hidden = !bg;
    }

    if (bg?.type === "image" && bg.src) {
      bgImg.src = bg.src;
      bgEl.classList.add("has-photo");
      overlay.style.opacity = overlayVal;
      document.body.classList.add("has-bg-image");
      return;
    }

    bgImg.removeAttribute("src");
    bgEl.classList.remove("has-photo");
    overlay.style.opacity = 0;
    document.body.classList.remove("has-bg-image");
  }

  function buildBackgroundPicker() {
    const picker = $("#bg-picker");
    if (!picker) return;

    const photos = getCustomBackgrounds();

    if (!photos.length) {
      picker.innerHTML = `<p class="bg-empty">Aucune photo — ajoute la tienne ci-dessous</p>`;
      return;
    }

    picker.innerHTML = photos
      .map((bg) => {
        const inlineStyle = bg.src
          ? ` style="background-image:url('${bg.src}')"`
          : "";

        return `
        <div class="bg-swatch" role="button" tabindex="0" data-bg-id="${bg.id}" title="${bg.label}"${inlineStyle}>
          <button type="button" class="bg-remove" data-remove="${bg.id}" aria-label="Supprimer">×</button>
          <span class="bg-swatch-label">${bg.label}</span>
        </div>`;
      })
      .join("");
  }

  function compressImage(file, maxW = 1600, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxW / img.width);
          const w = Math.round(img.width * scale);
          const h = Math.round(img.height * scale);
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  function applyPrefs() {
    document.documentElement.setAttribute("data-theme", prefs.theme);
    document.body.classList.toggle("reduced-motion", prefs.reduced);
    $("#toggle-particles").checked = prefs.particles;
    $("#toggle-music").checked = prefs.music;
    $("#toggle-reduced").checked = prefs.reduced;
    $$(".theme-swatch").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.theme === prefs.theme);
    });
    applyBackground();
    initParticles();
    updateMusicPlayerVisibility();
  }

  // ── Navigation ──
  const NAV_ITEMS = [
    { href: "#accueil", label: "Accueil" },
    { href: "#pour-toi", label: "Pour toi" },
    { href: "#histoire", label: "Histoire" },
    { href: "#moments", label: "Moments" },
    { href: "#lettres", label: "Lettres" },
    { href: "#reves", label: "Rêves" },
    { href: "#fun", label: "Secrets" },
    { href: "#musique", label: "Musique" },
    { href: "#message", label: "Message" },
  ];

  function buildNav() {
    const ul = $("#nav-links");
    ul.innerHTML = NAV_ITEMS.map(
      (i) => `<li><a href="${i.href}">${i.label}</a></li>`
    ).join("");
    $("#nav-logo").textContent = C.initiales;
    $("#footer-name").textContent = C.prenom;
  }

  // ── Hero ──
  function initHero() {
    $("#hero-eyebrow").textContent = C.hero.eyebrow;
    $("#hero-title").textContent = C.hero.titre;
    $("#hero-sub").textContent = C.hero.sousTitre;
    $("#hero-cta span").textContent = C.hero.cta;

    const days = daysBetween(C.dateRencontre, new Date());
    $("#days-together").textContent = days >= 0 ? days : "—";

    function updateClock() {
      const now = new Date();
      $("#live-clock").textContent = now.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    }
    updateClock();
    setInterval(updateClock, 1000);
  }

  // ── Stats ──
  function initStats() {
    const grid = $("#stats-grid");
    grid.innerHTML = C.stats
      .map(
        (s) => `
      <div class="stat-item reveal">
        <span class="stat-value" data-target="${s.valeur}" data-suffix="${s.suffixe}">0</span>
        <span class="stat-label">${s.label}</span>
      </div>`
      )
      .join("");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target.querySelector(".stat-value");
          if (!el || el.dataset.animated) return;
          el.dataset.animated = "1";
          const target = +el.dataset.target;
          const suffix = el.dataset.suffix || "";
          let current = 0;
          const step = Math.ceil(target / 60);
          const tick = () => {
            current = Math.min(current + step, target);
            el.textContent = current + suffix;
            if (current < target) requestAnimationFrame(tick);
          };
          tick();
        });
      },
      { threshold: 0.3 }
    );
    $$(".stat-item").forEach((item) => observer.observe(item));
  }

  // ── Qualités ──
  function initQualites() {
    const container = $("#qualites-cards");
    container.innerHTML = C.qualites
      .map(
        (q, i) => `
      <article class="card reveal" data-index="${i}">
        <div class="card-icon">${q.icon}</div>
        <h3>${q.titre}</h3>
        <p>${q.texte}</p>
        <div class="card-detail">${q.texte} — Et ce n'est qu'un début de la liste… ♡</div>
      </article>`
      )
      .join("");

    container.addEventListener("click", (e) => {
      const card = e.target.closest(".card");
      if (!card) return;
      const wasExpanded = card.classList.contains("expanded");
      $$(".card", container).forEach((c) => c.classList.remove("expanded"));
      if (!wasExpanded) card.classList.add("expanded");
    });
  }

  // ── Timeline ──
  function initTimeline() {
    $("#timeline").innerHTML = C.timeline
      .map(
        (t) => `
      <div class="timeline-item reveal">
        <span class="timeline-date">${t.date}</span>
        <h3>${t.titre}</h3>
        <p>${t.texte}</p>
      </div>`
      )
      .join("");
  }

  // ── Galerie ──
  function initGallery() {
    const gallery = $("#gallery");
    const placeholders = ["📷", "🌸", "✨", "💫", "🦋", "☽"];

    gallery.innerHTML = C.galerie
      .map((item, i) => {
        const hasImg = item.src && item.src.trim();
        const inner = hasImg
          ? `<img src="${item.src}" alt="${item.alt}" loading="lazy" />
             <span class="gallery-caption">${item.legende || item.alt}</span>`
          : `<div class="gallery-placeholder">
               <span>${placeholders[i % placeholders.length]}</span>
               <p>${item.legende || item.alt}</p>
             </div>`;
        return `
        <div class="gallery-item reveal" data-category="${item.categorie}" data-index="${i}" style="--i:${i}">
          ${inner}
        </div>`;
      })
      .join("");

    $$(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$(".filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const filter = btn.dataset.filter;
        $$(".gallery-item").forEach((item) => {
          const cat = item.dataset.category;
          item.classList.toggle("hidden", filter !== "all" && cat !== filter);
        });
      });
    });

    gallery.addEventListener("click", (e) => {
      const item = e.target.closest(".gallery-item");
      if (!item) return;
      const idx = +item.dataset.index;
      const data = C.galerie[idx];
      if (data.src) {
        $("#lightbox-img").src = data.src;
        $("#lightbox-img").alt = data.alt;
        $("#lightbox-caption").textContent = data.legende || data.alt;
        openModal("#modal-lightbox");
      } else {
        showToast("Ajoute une photo dans config.js → galerie");
      }
    });
  }

  // ── Lettres ──
  function initLettres() {
    $("#lettres-grid").innerHTML = C.lettres
      .map(
        (l, i) => `
      <div class="lettre-card reveal" data-index="${i}">
        <span class="envelope">✉</span>
        <h3>${l.titre}</h3>
      </div>`
      )
      .join("");

    $("#lettres-grid").addEventListener("click", (e) => {
      const card = e.target.closest(".lettre-card");
      if (!card) return;
      const l = C.lettres[+card.dataset.index];
      $("#modal-lettre-titre").textContent = l.titre;
      $("#modal-lettre-contenu").textContent = l.contenu;
      openModal("#modal-lettre");
    });
  }

  // ── Bucket list ──
  function initBucket() {
    const list = $("#bucket-list");
    list.innerHTML = C.bucketList
      .map(
        (b, i) => `
      <li class="${b.fait ? "done" : ""}" data-index="${i}">
        <span class="bucket-check">${b.fait ? "✓" : ""}</span>
        <span>${b.texte}</span>
      </li>`
      )
      .join("");
    updateBucketProgress();

    list.addEventListener("click", (e) => {
      const li = e.target.closest("li");
      if (!li) return;
      const i = +li.dataset.index;
      C.bucketList[i].fait = !C.bucketList[i].fait;
      li.classList.toggle("done", C.bucketList[i].fait);
      li.querySelector(".bucket-check").textContent = C.bucketList[i].fait ? "✓" : "";
      updateBucketProgress();
    });
  }

  function updateBucketProgress() {
    const done = C.bucketList.filter((b) => b.fait).length;
    const pct = Math.round((done / C.bucketList.length) * 100);
    $("#bucket-progress").textContent = `${pct}%`;
  }

  // ── Fun facts ──
  function initFunFacts() {
    $("#fun-facts").innerHTML = C.funFacts
      .map(
        (f) => `
      <div class="fun-card reveal">
        <div class="fun-q">${f.question}</div>
        <div class="fun-a hidden">${f.reponse}</div>
        <div class="fun-hint">Clique pour révéler</div>
      </div>`
      )
      .join("");

    $("#fun-facts").addEventListener("click", (e) => {
      const card = e.target.closest(".fun-card");
      if (!card) return;
      card.classList.toggle("flipped");
      card.querySelector(".fun-a").classList.toggle("hidden");
      card.querySelector(".fun-hint").textContent = card.classList.contains("flipped")
        ? ""
        : "Clique pour révéler";
    });
  }

  // ── Playlist ──
  const audio = $("#audio-player");
  let currentTrack = 0;

  function initPlaylist() {
    const section = $("#playlist");
    if (!C.musique.pistes.length) {
      section.innerHTML = `<p style="text-align:center;color:var(--text-muted)">Ajoute des pistes dans config.js</p>`;
      return;
    }

    section.innerHTML = C.musique.pistes
      .map(
        (p, i) => `
      <div class="playlist-item reveal" data-index="${i}">
        <span class="playlist-num">${String(i + 1).padStart(2, "0")}</span>
        <div class="playlist-info">
          <strong>${p.titre}</strong>
          <span>${p.artiste}</span>
        </div>
        <span class="playlist-play">▶</span>
      </div>`
      )
      .join("");

    section.addEventListener("click", (e) => {
      const item = e.target.closest(".playlist-item");
      if (!item) return;
      playTrack(+item.dataset.index);
    });

    if (C.musique.pisteDefaut) playTrack(0, C.musique.pisteDefaut);
  }

  function playTrack(index, overrideUrl) {
    const track = C.musique.pistes[index];
    if (!track) return;
    const url = overrideUrl || track.url;
    currentTrack = index;

    $$(".playlist-item").forEach((el, i) => el.classList.toggle("playing", i === index));
    $("#music-title").textContent = track.titre;
    $("#music-artist").textContent = track.artiste;

    if (!url) {
      showToast("Ajoute l'URL audio dans config.js");
      return;
    }

    audio.src = url;
    audio.play().catch(() => showToast("Impossible de lire — vérifie le fichier audio"));
    $("#music-toggle").textContent = "❚❚";
  }

  function updateMusicPlayerVisibility() {
    const player = $("#music-player");
    const hasMusic = C.musique.activerLecteur && C.musique.pistes.some((p) => p.url || C.musique.pisteDefaut);
    player.hidden = !hasMusic;
    if (prefs.music && hasMusic && C.musique.pisteDefaut) {
      audio.src = C.musique.pisteDefaut;
      audio.play().catch(() => {});
      $("#music-toggle").textContent = "❚❚";
    }
  }

  $("#music-toggle")?.addEventListener("click", () => {
    if (audio.paused) {
      if (!audio.src && C.musique.pistes[0]?.url) playTrack(0);
      else audio.play().catch(() => showToast("Aucune piste configurée"));
      $("#music-toggle").textContent = "❚❚";
    } else {
      audio.pause();
      $("#music-toggle").textContent = "▶";
    }
  });

  // ── Message ──
  function initMessage() {
    $("#message-tag").textContent = C.messageFinal.titre;
    $("#message-text").innerHTML = C.messageFinal.texte;
    $("#message-signature").textContent = `— ${C.messageFinal.signature || C.auteur}`;

    $("#btn-copy-message").addEventListener("click", async () => {
      const text = $("#message-text").innerText;
      try {
        await navigator.clipboard.writeText(text);
        showToast("Message copié ♡");
      } catch {
        showToast("Copie impossible sur ce navigateur");
      }
    });

    $("#btn-confetti").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      launchHearts(24);
      showToast("Des cœurs pour toi, Maiwenn ♡");
    });
  }

  // ── Surprise & confetti ──
  function initSurprise() {
    $("#btn-surprise").addEventListener("click", () => {
      const msg = C.compliments[Math.floor(Math.random() * C.compliments.length)];
      showToast(msg);
      launchHearts(8);
    });

    if (C.options.confettiSecret) {
      $("#footer-secret").addEventListener("click", () => {
        launchHearts(20);
        showToast(`Je t'aime, ${C.prenom} ♡`);
      });
    }
  }

  function launchHearts(count = 15) {
    const symbols = ["♡", "✦", "♥", "✨", "🌸"];
    const duration = 2.5;

    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "heart-particle";
      el.setAttribute("aria-hidden", "true");
      el.textContent = symbols[i % symbols.length];
      el.style.left = Math.random() * 95 + 2.5 + "vw";
      el.style.top = "-24px";
      const animDuration = duration + Math.random() * 1.5;
      el.style.animationDuration = animDuration + "s";
      el.style.animationDelay = Math.random() * 0.4 + "s";
      document.body.appendChild(el);
      setTimeout(() => el.remove(), (animDuration + 0.5) * 1000);
    }
  }

  // ── Modales ──
  function openModal(sel) {
    const modal = $(sel);
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModals() {
    $$(".modal").forEach((m) => (m.hidden = true));
    document.body.style.overflow = "";
  }

  $$(".modal-backdrop, .modal-close").forEach((el) => {
    el.addEventListener("click", closeModals);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModals();
  });

  // ── Settings ──
  function initSettings() {
    const panel = $("#settings-panel");
    const overlay = $("#settings-overlay");

    buildBackgroundPicker();

    function openSettings() {
      panel.classList.add("open");
      panel.setAttribute("aria-hidden", "false");
      overlay.classList.add("visible");
    }

    function closeSettings() {
      panel.classList.remove("open");
      panel.setAttribute("aria-hidden", "true");
      overlay.classList.remove("visible");
    }

    $("#open-settings").addEventListener("click", openSettings);
    $("#close-settings").addEventListener("click", closeSettings);
    overlay.addEventListener("click", closeSettings);

    $("#bg-picker").addEventListener("click", (e) => {
      const removeBtn = e.target.closest(".bg-remove");
      if (removeBtn) {
        e.stopPropagation();
        const id = removeBtn.dataset.remove;
        prefs.customBackgrounds = (prefs.customBackgrounds || []).filter((b) => b.id !== id);
        if (prefs.background === id) prefs.background = null;
        savePrefs(prefs);
        buildBackgroundPicker();
        applyBackground();
        showToast("Photo supprimée");
        return;
      }

      const swatch = e.target.closest(".bg-swatch");
      if (!swatch) return;
      prefs.background = swatch.dataset.bgId;
      savePrefs(prefs);
      applyBackground();
    });

    $("#bg-picker").addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const swatch = e.target.closest(".bg-swatch");
      if (!swatch || e.target.closest(".bg-remove")) return;
      e.preventDefault();
      prefs.background = swatch.dataset.bgId;
      savePrefs(prefs);
      applyBackground();
    });

    $("#bg-upload").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file || !file.type.startsWith("image/")) return;

      if (!prefs.customBackgrounds) prefs.customBackgrounds = [];
      if (prefs.customBackgrounds.length >= 6) {
        showToast("Maximum 6 photos perso — supprime-en une d'abord");
        return;
      }

      try {
        const dataUrl = await compressImage(file);
        const id = "upload-" + Date.now();
        const label = file.name.replace(/\.[^.]+$/, "").slice(0, 12) || "Ma photo";
        prefs.customBackgrounds.push({ id, label, type: "image", src: dataUrl });
        prefs.background = id;
        savePrefs(prefs);
        buildBackgroundPicker();
        applyBackground();
        showToast("Photo ajoutée ♡");
      } catch {
        showToast("Impossible de charger cette image");
      }
    });

    $("#bg-overlay-range").addEventListener("input", (e) => {
      prefs.bgOverlayOpacity = +e.target.value / 100;
      savePrefs(prefs);
      applyBackground();
    });

    $("#bg-clear").addEventListener("click", () => {
      prefs.background = "none";
      savePrefs(prefs);
      buildBackgroundPicker();
      applyBackground();
      showToast("Fond photo retiré");
    });

    $$(".theme-swatch").forEach((btn) => {
      btn.addEventListener("click", () => {
        prefs.theme = btn.dataset.theme;
        savePrefs(prefs);
        applyPrefs();
      });
    });

    $("#toggle-particles").addEventListener("change", (e) => {
      prefs.particles = e.target.checked;
      savePrefs(prefs);
      initParticles();
    });

    $("#toggle-music").addEventListener("change", (e) => {
      prefs.music = e.target.checked;
      savePrefs(prefs);
      if (!e.target.checked) audio.pause();
      else updateMusicPlayerVisibility();
    });

    $("#toggle-reduced").addEventListener("change", (e) => {
      prefs.reduced = e.target.checked;
      savePrefs(prefs);
      applyPrefs();
    });
  }

  // ── Particules ──
  let particlesAnim = null;

  function initParticles() {
    const canvas = $("#particles");
    const ctx = canvas.getContext("2d");
    if (particlesAnim) cancelAnimationFrame(particlesAnim);

    if (!prefs.particles || prefs.reduced) {
      canvas.style.display = "none";
      return;
    }
    canvas.style.display = "block";

    let w, h;
    const particles = [];
    const count = 40;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }

    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 2 + 0.5,
        dx: (Math.random() - 0.5) * 0.4,
        dy: (Math.random() - 0.5) * 0.4,
        o: Math.random() * 0.4 + 0.1,
      });
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const color = getComputedStyle(document.documentElement)
        .getPropertyValue("--accent")
        .trim();

      particles.forEach((p) => {
        p.x += p.dx;
        p.y += p.dy;
        if (p.x < 0 || p.x > w) p.dx *= -1;
        if (p.y < 0 || p.y > h) p.dy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.globalAlpha = p.o;
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      particlesAnim = requestAnimationFrame(draw);
    }
    draw();
  }

  // ── Nav mobile & scroll ──
  function initNavBehavior() {
    const nav = $(".nav");
    window.addEventListener("scroll", () => {
      nav.classList.toggle("scrolled", window.scrollY > 40);
    });

    const toggle = $(".nav-toggle");
    const links = $("#nav-links");

    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.classList.toggle("active", open);
      toggle.setAttribute("aria-expanded", open);
    });

    links.addEventListener("click", (e) => {
      if (e.target.matches("a")) {
        links.classList.remove("open");
        toggle.classList.remove("active");
        toggle.setAttribute("aria-expanded", "false");
      }
    });

    const sections = NAV_ITEMS.map((i) => $(i.href)).filter(Boolean);
    window.addEventListener("scroll", () => {
      let current = "";
      sections.forEach((sec) => {
        if (window.scrollY >= sec.offsetTop - 120) current = sec.id;
      });
      $$(".nav-links a").forEach((a) => {
        a.classList.toggle("active", a.getAttribute("href") === `#${current}`);
      });
    });
  }

  // ── Reveal ──
  function initReveal() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("visible");
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    $$(".reveal").forEach((el) => observer.observe(el));

    requestAnimationFrame(() => {
      $$(".hero .reveal").forEach((el, i) => {
        setTimeout(() => el.classList.add("visible"), 120 + i * 100);
      });
    });
  }

  // ── Init ──
  function init() {
    $("#year").textContent = new Date().getFullYear();
    buildNav();
    initHero();
    initStats();
    initQualites();
    initTimeline();
    initGallery();
    initLettres();
    initBucket();
    initFunFacts();
    initPlaylist();
    initMessage();
    initSurprise();
    initSettings();
    initNavBehavior();
    initReveal();
    applyPrefs();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
