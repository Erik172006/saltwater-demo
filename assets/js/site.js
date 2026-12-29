/* Saltwater Oyster & Grill (demo) — public website logic (multi-page) */
(() => {
  const CFG = window.SOLA_CONFIG || {};
  const LIVE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  const API = LIVE ? CFG.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" : "";
  const SITE = String(CFG.SITE || "saltwater");
  const HEAD = LIVE ? { apikey: CFG.SUPABASE_ANON_KEY } : {};
  if (LIVE && /^eyJ/.test(CFG.SUPABASE_ANON_KEY)) HEAD.Authorization = "Bearer " + CFG.SUPABASE_ANON_KEY;
  const PAGE = document.body.dataset.page || "home";
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (p) => (p === null || p === undefined || p === "" ? "" : "$" + (Number(p) % 1 ? Number(p).toFixed(2) : Number(p)));
  const lines = (s) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const paras = (s) => String(s || "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const safeUrl = (u) => (/^(https?:|mailto:|tel:|#|\/|\.\/|assets\/|[a-z]+\.html)/i.test(String(u || "").trim()) ? String(u).trim() : "#");
  const initials = (n) => String(n || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  // links saved by the admin panel as "#reserve" etc. become real pages
  const LINKMAP = { "#reserve": "reserve.html", "#menu": "menu.html", "#events": "events.html", "#gallery": "gallery.html", "#visit": "reserve.html#visit", "#about": "about.html" };
  const link = (u) => safeUrl(LINKMAP[u] || u);
  const stars = (n) => "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
  const ACC = ["#f2674d", "#18b5a6", "#c8993f", "#2f7fc1", "#b2527f", "#4f9d5d"];

  /* ---------------- Data ---------------- */
  async function get(path) {
    const r = await fetch(API + path, { headers: HEAD });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }
  function defaults() {
    const D = window.SOLA_DEFAULT;
    const cats = D.categories.map((c, i) => ({ id: i + 1, ...c }));
    const items = D.items.map((it, i) => ({ id: i + 1, category_id: cats.find((c) => c.key === it.cat).id, available: true, image_url: "", tags: [], ...it }));
    return { settings: D.settings, slides: D.slides, cats, items, events: D.events, gallery: D.gallery, team: D.team || [], reviews: (D.reviews || []).filter((r) => r.approved) };
  }
  async function load() {
    const D = window.SOLA_DEFAULT, base = defaults();
    if (!LIVE) return base;
    const soft = (p, fb) => p.catch((e) => { console.warn("Using sample content for one section:", e); return fb; }); // new tables may not exist yet
    try {
      const [st, slides, cats, items, events, gallery, team, reviews] = await Promise.all([
        get(`settings?site=eq.${SITE}&select=data`),
        get(`slides?site=eq.${SITE}&active=eq.true&order=sort.asc,id.asc`),
        get(`menu_categories?site=eq.${SITE}&active=eq.true&order=sort.asc,id.asc`),
        get(`menu_items?site=eq.${SITE}&order=sort.asc,id.asc`),
        get(`events?site=eq.${SITE}&active=eq.true&order=event_date.asc.nullslast,id.asc`),
        get(`gallery?site=eq.${SITE}&order=sort.asc,id.asc`),
        soft(get(`team_members?site=eq.${SITE}&active=eq.true&order=sort.asc,id.asc`), base.team),
        soft(get(`reviews?site=eq.${SITE}&approved=eq.true&order=created_at.desc&limit=24`), base.reviews),
      ]);
      return { settings: { ...D.settings, ...(st[0]?.data || {}) }, slides, cats, items, events, gallery, team, reviews };
    } catch (e) {
      console.warn("Could not load from Supabase, showing default content.", e);
      return base;
    }
  }
  async function post(table, row) {
    const r = await fetch(API + table, { method: "POST", headers: { ...HEAD, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(row) });
    if (!r.ok && r.status !== 409) throw new Error(await r.text());
  }

  /* ---------------- Shared chrome: header, footer ---------------- */
  const NAV = [["menu.html", "Menu", "menu"], ["about.html", "About us", "about"], ["events.html", "Events", "events"], ["gallery.html", "Gallery", "gallery"], ["private.html", "Private & gifts", "private"]];
  const WAVE = '<svg class="wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40c120 40 240 40 360 0s240-40 360 0 240 40 360 0 240-40 360 0v40H0z"/></svg>';
  const LOGO = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 23c4-5 8-5 11 0s7 5 10 0 5-3 7-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6 29c4-5 8-5 11 0s7 5 10 0 5-3 7-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".5"/><circle cx="26" cy="12" r="3.2" fill="currentColor"/></svg>';

  function buildChrome(S) {
    const short = S.short_name || S.name;
    $("#siteTop").innerHTML = `
      <div class="announce" id="announce" hidden><span id="announceText"></span><button id="announceClose" aria-label="Close announcement">×</button></div>
      <header class="nav" id="nav"><div class="nav-in">
        <a class="logo" href="index.html" aria-label="${esc(S.name)} — home">${LOGO}<span>${esc(short)}</span></a>
        <nav class="links" id="navLinks" aria-label="Main">${NAV.map(([h, t, k]) => `<a href="${h}"${k === PAGE ? ' class="active" aria-current="page"' : ""}>${t}</a>`).join("")}<a class="btn btn-gold m-only" href="reserve.html">Reserve a table</a></nav>
        <a class="btn btn-gold nav-cta" href="reserve.html">Reserve a table</a>
        <button class="burger" id="burger" aria-label="Menu" aria-expanded="false"><i></i><i></i></button>
      </div></header>`;
    const hoursL = lines(S.hours), tel = "tel:" + String(S.phone).replace(/[^\d+]/g, "");
    const socials = [["Instagram", S.instagram_url], ["Facebook", S.facebook_url], ["TripAdvisor", S.tripadvisor_url]].filter((x) => x[1]);
    $("#siteFoot").innerHTML = `${WAVE}
      <div class="wrap foot-grid">
        <div class="foot-brand"><a class="logo" href="index.html">${LOGO}<span>${esc(short)}</span></a>
          <p>${esc(S.tagline || "")}</p>
          <form class="news" id="newsForm" novalidate><label class="sr" for="newsEmail">Email</label><input id="newsEmail" name="email" type="email" placeholder="Your email for news and events" autocomplete="email" /><button class="btn btn-gold">Join</button></form>
          <p class="form-msg" id="newsMsg" role="status"></p></div>
        <div><h4>Visit</h4><p><a href="${esc(safeUrl(S.maps_link || "https://maps.google.com/?q=" + encodeURIComponent(S.address)))}" target="_blank" rel="noopener">${esc(S.address)}</a></p>
          <p>${hoursL.map(esc).join("<br>")}</p></div>
        <div><h4>Contact</h4><p><a href="${tel}">${esc(S.phone)}</a><br><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></p>
          <p class="soc">${socials.map(([n, u]) => `<a href="${esc(safeUrl(u))}" target="_blank" rel="noopener">${n}</a>`).join("")}</p></div>
        <div><h4>Explore</h4><p class="foot-links">${NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join("")}<a href="reserve.html">Reservations</a></p></div>
      </div>
      <div class="wrap foot-bar"><span>© <span id="year"></span> ${esc(S.name)}. Demo restaurant — not a real business.</span><a href="https://erik172006.github.io/restaurant-website-demo/admin/">Staff login</a></div>`;
    $("#year").textContent = new Date().getFullYear();

    // announcement bar
    if (S.announcement_active && S.announcement && storeGet("annClosed") !== S.announcement) {
      $("#announce").hidden = false; $("#announceText").textContent = S.announcement;
      $("#announceClose").onclick = () => { $("#announce").hidden = true; storeSet("annClosed", S.announcement); sizeTop(); };
    }
    const nav = $("#nav"), burger = $("#burger"), top = $("#siteTop");
    function sizeTop() { document.documentElement.style.setProperty("--top-h", top.offsetHeight + "px"); }
    sizeTop(); addEventListener("resize", sizeTop);
    const onScroll = () => top.classList.toggle("solid", scrollY > 40);
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    const closeMenu = () => { top.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; };
    burger.onclick = () => { const o = top.classList.toggle("open"); burger.setAttribute("aria-expanded", String(o)); document.body.style.overflow = o ? "hidden" : ""; };
    $("#navLinks").addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(); });
    matchMedia("(min-width: 961px)").addEventListener("change", (e) => e.matches && closeMenu());
    addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());

    // newsletter
    const nf = $("#newsForm"), nm = $("#newsMsg");
    nf.addEventListener("submit", async (e) => {
      e.preventDefault(); const email = nf.email.value.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) { nm.className = "form-msg err"; nm.textContent = "Please enter a valid email."; return; }
      if (!LIVE) { nm.className = "form-msg ok"; nm.textContent = "Thanks! (Demo mode: connect Supabase to save subscribers.)"; nf.reset(); return; }
      try { await post("subscribers", { site: SITE, email }); nm.className = "form-msg ok"; nm.textContent = "You're on the list. See you soon!"; nf.reset(); }
      catch (err) { console.error(err); nm.className = "form-msg err"; nm.textContent = "Couldn't subscribe right now. Please try again."; }
    });
  }
  function storeGet(k) { try { return sessionStorage.getItem(k); } catch { return null; } }
  function storeSet(k, v) { try { sessionStorage.setItem(k, v); } catch {} }

  /* ---------------- Motion helpers ---------------- */
  function motion() {
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); if (en.target.dataset.count) countUp(en.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    const watch = () => $$("[data-r]:not(.in), [data-count]:not(.in)").forEach((el) => io.observe(el));
    watch();
    // soft parallax + tilt on devices that can hover
    const par = $$("[data-par]");
    if (par.length && !REDUCED) {
      let tick = false;
      addEventListener("scroll", () => { if (tick) return; tick = true; requestAnimationFrame(() => { par.forEach((el) => { const r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) return; el.style.setProperty("--py", ((r.top + r.height / 2 - innerHeight / 2) * -(+el.dataset.par || 0.08)).toFixed(1) + "px"); }); tick = false; }); }, { passive: true });
    }
    if (!REDUCED && matchMedia("(hover:hover) and (pointer:fine)").matches) {
      document.addEventListener("pointermove", (e) => {
        const c = e.target.closest && e.target.closest(".tilt"); if (!c) return;
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = `perspective(900px) rotateY(${(x * 7).toFixed(2)}deg) rotateX(${(-y * 7).toFixed(2)}deg) translateY(-4px)`;
      });
      document.addEventListener("pointerout", (e) => { const c = e.target.closest && e.target.closest(".tilt"); if (c && !c.contains(e.relatedTarget)) c.style.transform = ""; });
    }
    // gentle page transition
    document.addEventListener("click", (e) => {
      const a = e.target.closest && e.target.closest("a[href]"); if (!a || REDUCED) return;
      const h = a.getAttribute("href");
      if (a.target || e.metaKey || e.ctrlKey || e.shiftKey || !/^[a-z]+\.html(#.*)?$/i.test(h) || h.split("#")[0] === location.pathname.split("/").pop()) return;
      e.preventDefault(); document.body.classList.add("leaving"); setTimeout(() => (location.href = h), 260);
    });
    addEventListener("pageshow", () => document.body.classList.remove("leaving"));
    return watch;
  }
  function countUp(el) {
    const raw = String(el.dataset.count), n = parseFloat(raw.replace(/[^\d.]/g, "")); if (!isFinite(n) || REDUCED) return;
    const suffix = raw.replace(/[\d.,\s]/g, ""), t0 = performance.now(), dur = 1400;
    const step = (t) => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(n * e) + suffix; if (p < 1) requestAnimationFrame(step); };
    el.textContent = "0" + suffix; requestAnimationFrame(step);
  }

  /* ---------------- Reusable pieces ---------------- */
  function pageHero(title, sub) {
    const h = $("#pageHero"); if (!h) return;
    h.innerHTML = `<div class="wrap"><h1 class="ph-title">${esc(title)}</h1>${sub ? `<p class="ph-sub">${esc(sub)}</p>` : ""}</div><div class="ph-glow g1"></div><div class="ph-glow g2"></div>${WAVE}`;
  }
  function eventCard(e) {
    const d = e.event_date ? new Date(e.event_date + "T00:00") : null;
    const meta = [d ? d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "", e.event_time].filter(Boolean).join(" · ");
    return `<article class="event" data-r>
      <div class="event-img">${e.image_url ? `<img src="${esc(e.image_url)}" alt="" loading="lazy" onerror="this.remove()">` : ""}${d ? `<div class="date-badge"><strong>${d.getDate()}</strong><span>${d.toLocaleString("en-US", { month: "short" })}</span></div>` : `<div class="date-badge ongoing"><span>Every<br>week</span></div>`}</div>
      <div class="event-body">${meta ? `<p class="event-meta">${esc(meta)}</p>` : ""}<h3>${esc(e.title)}</h3><p>${esc(e.description)}</p></div></article>`;
  }
  function upcoming(events) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return events.filter((e) => !e.event_date || new Date(e.event_date + "T00:00") >= today);
  }
  function reviewCard(r) { return `<figure class="rev"><div class="rev-stars" aria-label="${r.rating} out of 5">${stars(r.rating)}</div><blockquote>${esc(r.body)}</blockquote><figcaption>${esc(r.name)}</figcaption></figure>`; }

  /* reviews: list + "write a review" dialog */
  function reviewsBlock(reviews, S) {
    const box = $("#reviewsBox"); if (!box) return;
    const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
    $("#revSummary").innerHTML = reviews.length ? `<div class="rev-score">${avg.toFixed(1)}</div><div><div class="rev-stars big">${stars(Math.round(avg))}</div><div class="rev-count">${reviews.length} guest review${reviews.length === 1 ? "" : "s"}</div></div>` : "";
    box.innerHTML = reviews.length ? reviews.map(reviewCard).join("") : `<p class="empty">Be the first to share your evening with us.</p>`;
    const track = box;
    $("#revPrev") && ($("#revPrev").onclick = () => track.scrollBy({ left: -track.clientWidth * 0.8, behavior: "smooth" }));
    $("#revNext") && ($("#revNext").onclick = () => track.scrollBy({ left: track.clientWidth * 0.8, behavior: "smooth" }));
    $$("[data-write-review]").forEach((b) => (b.onclick = () => openDialog("reviewDlg")));
    const dlg = $("#reviewDlg"), f = $("#reviewForm"), msg = $("#reviewMsg");
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); msg.className = "form-msg";
      const name = f.name.value.trim(), body = f.body.value.trim(), rating = +(f.rating.value || 0);
      if (!name || !body || !rating) { msg.className = "form-msg err"; msg.textContent = "Please add your name, a rating and a few words."; return; }
      const btn = $("button.btn", f); btn.disabled = true;
      try {
        if (LIVE) await post("reviews", { site: SITE, name, rating, body, approved: false });
        f.reset(); msg.className = "form-msg ok"; msg.textContent = "Thank you! Your review will appear on the site after our team approves it.";
        setTimeout(() => closeDialog(dlg), 2600);
      } catch (err) { console.error(err); msg.className = "form-msg err"; msg.textContent = `Sorry, we couldn't send that. Please try again or call ${S.phone}.`; }
      finally { btn.disabled = false; }
    });
  }
  function openDialog(id) { const d = $("#" + id); d.hidden = false; document.body.style.overflow = "hidden"; requestAnimationFrame(() => d.classList.add("show")); const i = $("input,textarea,button.x", d); i && i.focus(); }
  function closeDialog(d) { d.classList.remove("show"); setTimeout(() => { d.hidden = true; document.body.style.overflow = ""; }, 200); }
  document.addEventListener("click", (e) => { const d = e.target.closest && e.target.closest(".dlg"); if (!d) return; if (e.target === d || e.target.closest("[data-close]")) closeDialog(d); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") $$(".dlg.show").forEach(closeDialog); });

  /* ---------------- HOME ---------------- */
  function renderHome(d) {
    const S = d.settings;
    // hero slider
    let slides = d.slides.length ? d.slides : window.SOLA_DEFAULT.slides;
    const arch = $("#heroArch"), txt = $("#heroText"), dots = $("#heroDots");
    arch.innerHTML = slides.map((s, i) => `<div class="hs${i === 0 ? " on" : ""}" data-bg="${esc(s.image_url)}"></div>`).join("");
    const els = $$(".hs", arch);
    const bg = (el) => { if (el.dataset.bg && !el.style.backgroundImage) { const im = new Image(); im.onload = () => (el.style.backgroundImage = `url("${el.dataset.bg}")`); im.src = el.dataset.bg; } };
    bg(els[0]); els[1] && bg(els[1]);
    dots.innerHTML = slides.map((_, i) => `<button class="dot${i === 0 ? " on" : ""}" aria-label="Slide ${i + 1}"></button>`).join("");
    const dEls = $$(".dot", dots);
    const words = (t) => esc(t).split(/\s+/).map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(" ");
    let cur = 0, timer;
    function paint(i) {
      const s = slides[i];
      txt.classList.remove("in"); void txt.offsetWidth;
      $("#heroTitle").innerHTML = words(s.title);
      $("#heroSub").textContent = s.subtitle || "";
      const cta = $("#heroCta"); cta.textContent = s.cta_label || "Reserve a table"; cta.href = link(s.cta_link || "#reserve");
      txt.classList.add("in");
    }
    function go(n) {
      els[cur].classList.remove("on"); dEls[cur].classList.remove("on");
      cur = (n + els.length) % els.length;
      els[cur].classList.add("on"); void dEls[cur].offsetWidth; dEls[cur].classList.add("on");
      bg(els[cur]); bg(els[(cur + 1) % els.length]); paint(cur); restart();
    }
    const DUR = 6500; dots.style.setProperty("--dur", DUR + "ms");
    function restart() { clearTimeout(timer); if (els.length > 1) timer = setTimeout(() => go(cur + 1), DUR); }
    dEls.forEach((b, i) => (b.onclick = () => go(i)));
    document.addEventListener("visibilitychange", () => (document.hidden ? clearTimeout(timer) : restart()));
    paint(0); restart();
    if (els.length < 2) dots.style.display = "none";
    $("#heroSide").style.backgroundImage = "";
    const side = slides[1]?.image_url || slides[0]?.image_url;
    if (side) { const im = new Image(); im.onload = () => ($("#heroSide").style.backgroundImage = `url("${side}")`); im.src = side; }

    // marquee
    const mw = ["Raw bar", "Wood-fired grill", "Dockside deck", "Live music Saturdays", "Craft beer & wine", "Private dining", S.address.split(",")[1]?.trim() || "On the pier"];
    const one = mw.map((w) => `<span>${esc(w)}</span>`).join("");
    $("#marquee").innerHTML = `<div class="mq">${one}${one}${one}${one}</div>`;

    // welcome
    const pics = d.gallery.map((g) => g.image_url).concat(slides.map((s) => s.image_url)).filter(Boolean);
    const setImg = (el, src) => { if (el && src) { el.src = src; el.onerror = () => (el.style.opacity = 0); } };
    setImg($("#wImg1"), pics[2] || pics[0]); setImg($("#wImg2"), pics[3] || pics[1]);
    $("#aboutTitle").textContent = S.about_title;
    $("#aboutText").innerHTML = paras(S.about_text).slice(0, 2).map((p) => `<p>${esc(p)}</p>`).join("");
    $("#features").innerHTML = lines(S.features).map((f) => `<li>${esc(f)}</li>`).join("");

    // category tiles
    const vis = d.cats.filter((c) => d.items.some((i) => i.category_id === c.id));
    $("#catTiles").innerHTML = vis.map((c, n) => {
      const its = d.items.filter((i) => i.category_id === c.id), from = Math.min(...its.map((i) => i.price || 1e9));
      return `<a class="tile tilt" data-r style="--acc:${ACC[n % ACC.length]};--d:${n * 70}ms" href="menu.html#c${c.id}"><span class="t-n">${its.length} dishes</span><h3>${esc(c.name)}</h3><p>${esc(c.description || its.slice(0, 2).map((i) => i.name).join(", "))}</p><span class="t-go">${from < 1e8 ? "from " + money(from) : "See all"}<i>→</i></span></a>`;
    }).join("");

    // signatures
    let fav = d.items.filter((i) => (i.tags || []).some((t) => /signature|chef|house/i.test(t)) && i.available !== false);
    if (fav.length < 3) fav = fav.concat(d.items.filter((i) => i.price >= 20 && !fav.includes(i))).slice(0, 6);
    fav = fav.slice(0, 6);
    $("#sigGrid").innerHTML = fav.map((i, n) => `<article class="sig tilt" data-r style="--acc:${ACC[n % ACC.length]};--d:${n * 70}ms">
      ${i.image_url ? `<img src="${esc(i.image_url)}" alt="" loading="lazy" onerror="this.remove()">` : ""}<div><h3>${esc(i.name)}</h3><p>${esc(i.description)}</p></div><span class="price">${money(i.price)}</span></article>`).join("");
    if (!fav.length) $("#signatures").hidden = true;

    // events
    const ev = upcoming(d.events).slice(0, 3);
    $("#eventsList").innerHTML = ev.map(eventCard).join("");
    if (!ev.length) $("#eventsHome").hidden = true;

    reviewsBlock(d.reviews, S);
  }

  /* ---------------- MENU ---------------- */
  function renderMenu(d, S) {
    pageHero("The menu", S.menu_intro || "Shucked, grilled and fried to order. Ask your server what came in today.");
    const cats = d.cats.filter((c) => d.items.some((i) => i.category_id === c.id)), items = d.items;
    const tabs = $("#tabs"), body = $("#menuBody"), search = $("#menuSearch"), chips = $("#dietChips");
    let active = "all", diet = "";
    tabs.innerHTML = `<button class="tab on" data-c="all" style="--acc:#0b3a44">All</button>` + cats.map((c, n) => `<button class="tab" data-c="${c.id}" style="--acc:${ACC[n % ACC.length]}">${esc(c.name)}</button>`).join("");
    const known = ["vegan", "vegetarian", "gluten-free", "signature"];
    const present = known.filter((t) => items.some((i) => (i.tags || []).includes(t)));
    chips.innerHTML = present.map((t) => `<button class="chip" data-t="${t}" aria-pressed="false">${t === "signature" ? "Signature dishes" : t.replace(/^./, (c) => c.toUpperCase())}</button>`).join("");
    const item = (i) => `<article class="mi${i.available === false ? " sold" : ""}${i.image_url ? " has-img" : ""}">
      ${i.image_url ? `<img src="${esc(i.image_url)}" alt="${esc(i.name)}" loading="lazy" onerror="this.parentNode.classList.remove('has-img');this.remove()">` : ""}
      <div class="mi-main"><div class="mi-top"><h4>${esc(i.name)}</h4><span class="dots"></span><span class="price">${i.available === false ? "Sold out" : money(i.price)}</span></div>
      ${i.description ? `<p>${esc(i.description)}</p>` : ""}
      ${(i.tags || []).length ? `<div class="tags">${i.tags.map((t) => `<span class="tag ${esc(String(t).toLowerCase().replace(/\s+/g, "-"))}">${esc(t)}</span>`).join("")}</div>` : ""}</div></article>`;
    function draw() {
      const q = search.value.trim().toLowerCase();
      const html = cats.map((c, n) => [c, n]).filter(([c]) => active === "all" || String(c.id) === active).map(([c, n]) => {
        const list = items.filter((i) => i.category_id === c.id && (!diet || (i.tags || []).includes(diet)) && (!q || (i.name + " " + i.description + " " + (i.tags || []).join(" ")).toLowerCase().includes(q)));
        if (!list.length) return "";
        return `<section class="mcat" id="c${c.id}" style="--acc:${ACC[n % ACC.length]}"><header><h2>${esc(c.name)}</h2>${c.description ? `<p>${esc(c.description)}</p>` : ""}</header><div class="mgrid">${list.map(item).join("")}</div></section>`;
      }).join("");
      body.innerHTML = html || `<p class="empty">Nothing matches your search. Try another word or clear the filters.</p>`;
    }
    const setActive = (id) => { active = id; $$(".tab", tabs).forEach((t) => t.classList.toggle("on", t.dataset.c === id)); draw(); };
    tabs.addEventListener("click", (e) => { const b = e.target.closest(".tab"); if (!b) return; setActive(b.dataset.c); b.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); });
    chips.addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (!b) return; diet = diet === b.dataset.t ? "" : b.dataset.t; $$(".chip", chips).forEach((c) => { const on = c.dataset.t === diet; c.classList.toggle("on", on); c.setAttribute("aria-pressed", on); }); draw(); });
    search.addEventListener("input", draw);
    const h = location.hash.match(/^#c(\d+)$/); if (h && cats.some((c) => String(c.id) === h[1])) setActive(h[1]); else draw();
    $("#menuNotes").innerHTML = lines(S.menu_notes).map((n) => `<li>${esc(n)}</li>`).join("");
  }

  /* ---------------- ABOUT ---------------- */
  function renderAbout(d, S) {
    pageHero("Our story", S.tagline);
    $("#aboutTitle").textContent = S.about_title;
    $("#aboutText").innerHTML = paras(S.about_text).map((p) => `<p>${esc(p)}</p>`).join("");
    const pics = d.gallery.map((g) => g.image_url).concat(d.slides.map((s) => s.image_url)).filter(Boolean);
    [["#aImg1", pics[1]], ["#aImg2", pics[4] || pics[2]]].forEach(([s, src]) => { const el = $(s); if (el && src) { el.src = src; el.onerror = () => (el.style.opacity = 0); } });
    const st = [[S.stat1_number, S.stat1_label], [S.stat2_number, S.stat2_label], [S.stat3_number, S.stat3_label]].filter((x) => x[0]);
    $("#stats").innerHTML = st.map(([n, l], i) => `<div class="stat" data-r style="--d:${i * 90}ms"><strong data-count="${esc(n)}">${esc(n)}</strong><span>${esc(l)}</span></div>`).join("");
    if (!st.length) $("#statsWrap").hidden = true;
    $("#values").innerHTML = lines(S.features).map((f, n) => `<li style="--acc:${ACC[n % ACC.length]}" data-r><span class="v-dot"></span>${esc(f)}</li>`).join("");
    const t = d.team;
    $("#teamGrid").innerHTML = t.map((m, n) => `<article class="member tilt" data-r style="--acc:${ACC[n % ACC.length]};--d:${n * 80}ms">
      <div class="m-photo"><span class="m-init">${esc(initials(m.name))}</span>${m.image_url ? `<img src="${esc(m.image_url)}" alt="${esc(m.name)}" loading="lazy" onerror="this.remove()">` : ""}</div>
      <h3>${esc(m.name)}</h3><p class="m-role">${esc(m.role)}</p>${m.bio ? `<p class="m-bio">${esc(m.bio)}</p>` : ""}</article>`).join("");
    if (!t.length) $("#team").hidden = true;
    reviewsBlock(d.reviews, S);
  }

  /* ---------------- EVENTS ---------------- */
  function renderEvents(d, S) {
    pageHero("What's on", "Live music, tastings and good company on the deck.");
    const list = upcoming(d.events);
    $("#eventsList").innerHTML = list.length ? list.map(eventCard).join("") : `<p class="empty">New events are coming soon. Join our email list below to hear first.</p>`;
  }

  /* ---------------- GALLERY ---------------- */
  function renderGallery(d, S) {
    pageHero("Gallery", "A look at the food, the deck and the pier.");
    const g = d.gallery;
    $("#galleryGrid").innerHTML = g.length ? g.map((p, i) => `<button class="g-item" data-r data-i="${i}" style="--d:${(i % 6) * 60}ms" aria-label="Open photo: ${esc(p.caption || "photo")}"><img src="${esc(p.image_url)}" alt="${esc(p.caption)}" loading="lazy" onerror="this.parentNode.remove()">${p.caption ? `<span>${esc(p.caption)}</span>` : ""}</button>`).join("") : `<p class="empty">Photos are coming soon.</p>`;
    const lb = $("#lightbox"); let i = 0;
    const show = (n) => { i = (n + g.length) % g.length; $("#lbImg").src = g[i].image_url; $("#lbImg").alt = g[i].caption || ""; $("#lbCap").textContent = g[i].caption || ""; };
    $("#galleryGrid").addEventListener("click", (e) => { const b = e.target.closest(".g-item"); if (!b) return; show(+b.dataset.i); lb.hidden = false; document.body.style.overflow = "hidden"; $("#lbClose").focus(); });
    const close = () => { lb.hidden = true; document.body.style.overflow = ""; };
    $("#lbClose").onclick = close; $("#lbPrev").onclick = () => show(i - 1); $("#lbNext").onclick = () => show(i + 1);
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    document.addEventListener("keydown", (e) => { if (lb.hidden) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
  }

  /* ---------------- RESERVE ---------------- */
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  function closedDays(hours) {
    const set = new Set(), idx = (w) => DAY_NAMES.findIndex((d) => d.slice(0, 3).toLowerCase() === String(w).slice(0, 3).toLowerCase());
    lines(hours).forEach((l) => {
      const m = l.match(/^([A-Za-z]+)\s*(?:[–—-]|to)?\s*([A-Za-z]+)?\s*:\s*(.*)$/);
      if (!m || !/closed/i.test(m[3])) return;
      const a = idx(m[1]), b = m[2] ? idx(m[2]) : a; if (a < 0 || b < 0) return;
      for (let x = a; ; x = (x + 1) % 7) { set.add(x); if (x === b) break; }
    });
    return set;
  }
  function slotList(hours) {
    const m = String(hours).match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\s*[–—-]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
    const to24 = (h, mi, ap) => (+h % 12) + (/pm/i.test(ap) ? 12 : 0) + (+(mi || 0)) / 60;
    let a = 17, b = 22; if (m) { a = to24(m[1], m[2], m[3]); b = to24(m[4], m[5], m[6]); if (b <= a) b += 24; }
    const out = []; for (let t = a; t <= b - 1 + 1e-9; t += 0.5) { const h = Math.floor(t) % 24, mi = t % 1 ? "30" : "00", h12 = h % 12 || 12; out.push(`${h12}:${mi} ${h >= 12 ? "PM" : "AM"}`); }
    return out.length ? out : ["7:00 PM"];
  }
  const isoDate = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

  function bookingCard(S, resForm) {
    const bookUrl = /^https:\/\//i.test(String(S.reservation_url || "").trim()) ? String(S.reservation_url).trim() : "";
    if (!bookUrl) return;
    const embed = S.reservation_embed === true || S.reservation_embed === "true";
    resForm.hidden = true; resForm.style.display = "none";
    const card = document.createElement("div"); card.className = "card book"; card.id = "extBook";
    const fallback = `<p class="form-msg" style="margin:10px 6px 4px">Calendar not loading? <a target="_blank" rel="noopener" href="${esc(bookUrl)}">Open the booking page</a> or call ${esc(S.phone)}.</p>`;
    if (embed) {
      let cal = null; try { const u = new URL(bookUrl); if (/(^|\.)cal\.com$/i.test(u.hostname)) cal = u.pathname.replace(/^\/+|\/+$/g, ""); } catch (e) {}
      if (cal) {
        card.innerHTML = '<div id="calEmbed" style="width:100%;min-height:560px;overflow:auto;border-radius:14px;background:#fff"></div>' + fallback;
        (function (C, A, L) { let p = function (a, ar) { a.q.push(ar); }; let dd = C.document; C.Cal = C.Cal || function () { let c = C.Cal; let ar = arguments; if (!c.loaded) { c.ns = {}; c.q = c.q || []; dd.head.appendChild(dd.createElement("script")).src = A; c.loaded = true; } if (ar[0] === L) { const api = function () { p(api, arguments); }; const namespace = ar[1]; api.q = api.q || []; if (typeof namespace === "string") { c.ns[namespace] = c.ns[namespace] || api; p(c.ns[namespace], ar); p(c, ["initNamespace", namespace]); } else p(c, ar); return; } p(c, ar); }; })(window, "https://app.cal.com/embed/embed.js", "init");
        window.Cal("init", { origin: "https://cal.com" });
        window.Cal("inline", { elementOrSelector: "#calEmbed", calLink: cal, layout: "month_view", config: { layout: "month_view", theme: "light" } });
        window.Cal("ui", { theme: "light", hideEventTypeDetails: true, layout: "month_view" });
      } else {
        const src = bookUrl + (bookUrl.includes("?") ? "&" : "?") + "embed=true&theme=light&layout=month_view";
        card.innerHTML = `<iframe title="Book a table" src="${esc(src)}" loading="lazy" style="width:100%;height:700px;border:0;border-radius:14px;background:#fff"></iframe>` + fallback;
      }
    } else {
      card.innerHTML = `<h2>Book online</h2><p>Pick a day and time on our booking page and you will get an email confirmation right away.</p><a class="btn btn-coral btn-block" target="_blank" rel="noopener" href="${esc(bookUrl)}">Open booking page</a><p class="form-msg" style="margin-top:12px">Prefer to call? ${esc(S.phone)}</p>`;
    }
    resForm.after(card);
  }

  function renderReserve(d, S) {
    pageHero("Reserve a table", S.reservation_note);
    const tel = "tel:" + String(S.phone).replace(/[^\d+]/g, "");
    $("#vPhone").textContent = S.phone; $("#vPhone").href = tel;
    $("#vEmail").textContent = S.email; $("#vEmail").href = "mailto:" + S.email;
    $("#vAddr").textContent = S.address; $("#vAddr").href = safeUrl(S.maps_link || "https://maps.google.com/?q=" + encodeURIComponent(S.address));
    $("#vHours").innerHTML = lines(S.hours).map(esc).join("<br>");
    $("#vPrice").textContent = S.price_range || "";
    $("#map").src = "https://maps.google.com/maps?q=" + encodeURIComponent(S.name + ", " + S.address) + "&z=15&output=embed";

    const f = $("#resForm"), msg = $("#resMsg"), closed = closedDays(S.hours), t = new Date();
    f.res_date.min = isoDate(t); f.res_date.value = isoDate(t);
    const slots = slotList(S.hours), def = slots.includes("7:00 PM") ? "7:00 PM" : slots[Math.min(2, slots.length - 1)];
    $("#resTime").innerHTML = slots.map((x) => `<option${x === def ? " selected" : ""}>${x}</option>`).join("");
    $("#resGuests").innerHTML = Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}"${i === 1 ? " selected" : ""}>${i + 1} ${i ? "guests" : "guest"}</option>`).join("");
    bookingCard(S, f);
    f.addEventListener("submit", async (e) => {
      e.preventDefault(); msg.className = "form-msg"; msg.textContent = "";
      let bad = false;
      [f.name, f.phone, f.res_date].forEach((el) => { const v = el.value.trim(); const ok = v && (el !== f.phone || v.replace(/\D/g, "").length >= 7); el.classList.toggle("invalid", !ok); if (!ok) bad = true; });
      if (!/^\S+@\S+\.\S+$/.test(f.email.value.trim())) { f.email.classList.add("invalid"); bad = true; } else f.email.classList.remove("invalid");
      const dow = new Date(f.res_date.value + "T00:00").getDay();
      if (closed.has(dow)) { msg.className = "form-msg err"; msg.textContent = `We're closed on ${DAY_NAMES[dow]}s. Please choose another day.`; return; }
      if (bad) { msg.className = "form-msg err"; msg.textContent = "Please fill in your name, a valid phone number, your email and a date."; return; }
      const data = { site: SITE, name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), res_date: f.res_date.value, res_time: f.res_time.value, guests: +f.guests.value, notes: f.notes.value.trim() };
      if (!LIVE) return mailFallback("Reservation request — " + data.name, `Name: ${data.name}\nPhone: ${data.phone}\nDate: ${data.res_date} at ${data.res_time}\nGuests: ${data.guests}\nNotes: ${data.notes}`, S, msg);
      const btn = $("#resBtn"); btn.disabled = true; btn.textContent = "Sending…";
      try {
        await post("reservations", data);
        f.reset(); f.res_date.value = isoDate(t); $("#resTime").value = def; $("#resGuests").value = "2";
        msg.className = "form-msg ok"; msg.textContent = `Thank you, ${data.name.split(" ")[0]}! We received your request and will confirm shortly.`;
      } catch (err) { console.error(err); msg.className = "form-msg err"; msg.textContent = `Sorry, something went wrong. Please call us at ${S.phone}.`; }
      finally { btn.disabled = false; btn.textContent = "Request reservation"; }
    });
  }
  function mailFallback(subject, body, S, msg) {
    location.href = `mailto:${S.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    msg.className = "form-msg ok"; msg.textContent = "Your email app should open now, or call us instead.";
  }

  /* ---------------- PRIVATE DINING & GIFT CARDS ---------------- */
  function renderPrivate(d, S) {
    pageHero("Private dining & gift cards", "Celebrate with us, or give someone a table by the water.");
    $("#pTitle").textContent = S.private_title; $("#pText").textContent = S.private_text; $("#pCap").textContent = S.private_capacity || "";
    $("#gText").textContent = S.gift_text;
    const pics = d.gallery.map((g) => g.image_url).concat(d.slides.map((s) => s.image_url)).filter(Boolean);
    [["#pImg", pics[3] || pics[0]], ["#gImg", pics[2] || pics[1]]].forEach(([s, src]) => { const el = $(s); if (el && src) { el.src = src; el.onerror = () => (el.style.opacity = 0); } });
    const tabs = $$("[data-tab]"), panes = $$("[data-pane]");
    const show = (k) => { tabs.forEach((t) => { const on = t.dataset.tab === k; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); }); panes.forEach((p) => (p.hidden = p.dataset.pane !== k)); };
    tabs.forEach((t) => (t.onclick = () => { show(t.dataset.tab); history.replaceState(null, "", "#" + t.dataset.tab); }));
    show(location.hash === "#gift" ? "gift" : "private");
    addEventListener("hashchange", () => show(location.hash === "#gift" ? "gift" : "private"));
    const t = new Date(); $("#pDate").min = isoDate(t);

    const amts = String(S.gift_amounts || "50,100,150,250").split(/[,\s]+/).map(Number).filter((n) => n > 0);
    const gf = $("#giftForm"); let amount = amts[1] || amts[0] || 100;
    const draw = () => { $("#amtChips").innerHTML = amts.map((a) => `<button type="button" class="chip${a === amount ? " on" : ""}" data-a="${a}" aria-pressed="${a === amount}">$${a}</button>`).join("") + `<label class="chip other${amts.includes(amount) ? "" : " on"}">Other <input type="number" min="10" max="2000" step="5" id="amtOther" placeholder="$" value="${amts.includes(amount) ? "" : amount}"></label>`; };
    draw();
    $("#amtChips").addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (!b) return; amount = +b.dataset.a; draw(); });
    $("#amtChips").addEventListener("input", (e) => { if (e.target.id === "amtOther") { amount = +e.target.value || 0; $$("#amtChips .chip").forEach((c) => c.classList.toggle("on", c.classList.contains("other"))); } });
    $$("input[name=delivery]", gf).forEach((r) => (r.onchange = () => ($("#recipEmailWrap").hidden = gf.delivery.value !== "email")));

    const send = async (form, msgEl, btn, row, subject, body) => {
      msgEl.className = "form-msg";
      if (!LIVE) return mailFallback(subject, body, S, msgEl);
      btn.disabled = true; const old = btn.textContent; btn.textContent = "Sending…";
      try { await post("inquiries", { site: SITE, status: "new", ...row }); form.reset(); msgEl.className = "form-msg ok"; msgEl.textContent = `Thank you! We received your request and will email or call you within one business day.`; return true; }
      catch (err) { console.error(err); msgEl.className = "form-msg err"; msgEl.textContent = `Sorry, something went wrong. Please call us at ${S.phone}.`; }
      finally { btn.disabled = false; btn.textContent = old; }
    };
    const valid = (f, msgEl) => {
      let bad = false;
      [f.name, f.email].forEach((el) => { const ok = el === f.email ? /^\S+@\S+\.\S+$/.test(el.value.trim()) : el.value.trim(); el.classList.toggle("invalid", !ok); if (!ok) bad = true; });
      if (bad) { msgEl.className = "form-msg err"; msgEl.textContent = "Please add your name and a valid email."; }
      return !bad;
    };
    const pf = $("#privForm");
    pf.addEventListener("submit", (e) => {
      e.preventDefault(); const m = $("#privMsg"); if (!valid(pf, m)) return;
      const row = { kind: "private", name: pf.name.value.trim(), email: pf.email.value.trim(), phone: pf.phone.value.trim(), event_date: pf.event_date.value || null, guests: +pf.guests.value || null, message: pf.message.value.trim() };
      send(pf, m, $("#privBtn"), row, "Private dining enquiry — " + row.name, `Name: ${row.name}\nEmail: ${row.email}\nPhone: ${row.phone}\nDate: ${row.event_date || ""}\nGuests: ${row.guests || ""}\n\n${row.message}`);
    });
    gf.addEventListener("submit", (e) => {
      e.preventDefault(); const m = $("#giftMsg"); if (!valid(gf, m)) return;
      if (!(amount >= 10)) { m.className = "form-msg err"; m.textContent = "Please choose an amount of $10 or more."; return; }
      const how = gf.delivery.value === "email" ? `Email the card to ${gf.recipient_email.value.trim() || "(recipient email missing)"}` : "Pick up at the restaurant";
      const row = { kind: "gift", name: gf.name.value.trim(), email: gf.email.value.trim(), phone: gf.phone.value.trim(), amount, recipient: gf.recipient.value.trim(), message: `${how}.${gf.message.value.trim() ? "\nCard message: " + gf.message.value.trim() : ""}` };
      send(gf, m, $("#giftBtn"), row, "Gift card request — $" + amount, `Amount: $${amount}\nFrom: ${row.name} (${row.email}, ${row.phone})\nFor: ${row.recipient}\n${row.message}`).then((ok) => ok && (amount = amts[1] || amts[0] || 100, draw()));
    });
  }

  /* ---------------- Boot ---------------- */
  (async () => {
    const watch = motion();
    const d = await load(), S = d.settings;
    document.title = (PAGE === "home" ? S.name : ({ menu: "Menu", about: "About us", events: "Events", gallery: "Gallery", reserve: "Reserve a table", private: "Private dining & gift cards" }[PAGE] || "") + " — " + S.name);
    buildChrome(S);
    ({ home: renderHome, menu: renderMenu, about: renderAbout, events: renderEvents, gallery: renderGallery, reserve: renderReserve, private: renderPrivate }[PAGE] || (() => {}))(d, S);
    document.body.classList.add("ready");
    watch();
    if (location.hash && PAGE !== "private" && PAGE !== "menu") { const el = $(location.hash); el && setTimeout(() => el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" }), 250); }
  })();
})();
