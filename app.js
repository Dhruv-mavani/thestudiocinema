(() => {
  const S = window.SITE, T = window.I18N;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const store = {
    get: () => { try { return +localStorage.getItem("lang") || 0; } catch { return 0; } },
    set: v => { try { localStorage.setItem("lang", v); } catch {} }
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  let lang = [0, 1, 2].includes(store.get()) ? store.get() : 0;
  const t = (key, vars = {}, i = lang) => (T[key] ? T[key][i] : key).replace(/\{(\w+)\}/g, (m, v) => (v in vars ? vars[v] : m));
  const locale = () => ["en-IN", "en-IN", "gu-IN"][lang];
  const rupees = n => "₹" + n.toLocaleString("en-IN");

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 6, today.getDate());
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const parse = v => { const [y, m, d] = v.split("-").map(Number); return v ? new Date(y, m - 1, d) : null; };

  const state = { name: "", occasion: "moviedate", date: null, pack: "gold", guests: 8, addons: new Set(), step: 0 };
  const pack = () => S.packages.find(p => p.id === state.pack);
  const occasion = () => S.occasions.find(o => o.id === state.occasion);
  const packMeta = p => t(p.hours === 1 ? "meta1" : "meta2", { n: p.guests, h: p.hours });

  const links = {
    call: "tel:" + S.phone, instagram: S.instagram, tourReel: S.tourReel, maps: S.maps, reviews: S.reviews,
    whatsapp: `https://wa.me/${S.whatsapp}?text=${encodeURIComponent("Hello The Studio Cinema, I would like to book a show.")}`
  };
  $$("[data-link]").forEach(a => { a.href = links[a.dataset.link]; });

  /* ---------- Opening curtain: remove it when it has finished, or when the visitor taps Skip ---------- */
  const intro = $("#intro"), page = document.documentElement;
  if (intro) {
    const finish = () => { page.classList.remove("intro-on"); intro.remove(); };
    if (page.classList.contains("intro-on")) {
      $(".intro-skip", intro).onclick = () => { intro.classList.add("leave"); setTimeout(finish, 1300); };
      setTimeout(finish, 3700);
    } else finish();
  }

  /* ---------- Hero: the name and occasion preview ---------- */
  const signA = $("#signA"), signB = $("#signB");
  function drawSign() { signA.textContent = occasion().sign; signB.textContent = state.name.trim() || t("default_name"); }
  function setOccasion(id) {
    state.occasion = id;
    $("#sign").style.setProperty("--occ", occasion().color);
    drawSign(); renderOccasions(); renderLede(); updateMessage();
  }
  function toggle(label, on, click) {
    const b = el("button", { type: "button", className: "switch", textContent: label });
    b.setAttribute("aria-pressed", on);
    b.onclick = click;
    return b;
  }
  // Re-rendering replaces buttons, so put keyboard focus back on the same position.
  function fill(box, nodes) {
    const at = [...box.children].indexOf(document.activeElement);
    box.replaceChildren(...nodes);
    if (at > -1) box.children[at].focus({ preventScroll: true });
  }
  function renderOccasions() {
    fill($("#occasions"), S.occasions.map(o => toggle(t("o_" + o.id), o.id === state.occasion, () => setOccasion(o.id))));
  }
  $("#name").addEventListener("input", e => { state.name = e.target.value; drawSign(); renderLede(); updateMessage(); });
  $("#name").addEventListener("keydown", e => { if (e.key === "Enter") e.target.blur(); });

  // A soft light follows the pointer across the hero.
  const hero = $("#sign");
  if (!reduced.matches && matchMedia("(hover: hover)").matches) {
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", (e.clientX - r.left) + "px"); hero.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });
  }
  const heroVideo = $(".hero-media video"), ambient = $(".ambient");
  if (reduced.matches) { heroVideo.removeAttribute("autoplay"); heroVideo.pause(); heroVideo.controls = true; ambient.removeAttribute("autoplay"); ambient.pause(); }

  /* The header is clear over the hero, then turns to glass; its colours follow the section behind it. */
  const topbar = $(".top"), darks = $$(".dark");
  function paintTop() {
    const mid = topbar.offsetHeight / 2;
    topbar.classList.toggle("solid", scrollY > 24);
    topbar.classList.toggle("on-light", !darks.some(d => { const r = d.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }));
  }
  let paintQueued = false;
  addEventListener("scroll", () => { if (!paintQueued) { paintQueued = true; requestAnimationFrame(() => { paintQueued = false; paintTop(); }); } }, { passive: true });
  addEventListener("resize", paintTop); paintTop();

  /* ---------- Step inside: a swipeable row; on a computer, scrolling slides it sideways ---------- */
  const exp = $("#experience"), stick = $(".stick", exp), reel = $("#reel"), cards = $$(".card", reel), bar = $("#reelBar"), light = $("#light"), walkHint = $("#walkHint");
  const clamp = v => Math.min(1, Math.max(0, v));
  const wide = matchMedia("(min-width: 1000px) and (hover: hover) and (min-height: 600px)");
  let pinned = false, travel = 0, queued = false;
  function openLight(src, name) { $("img", light).src = src; $("img", light).alt = name; $("p", light).textContent = name; light.showModal(); }
  cards.forEach(c => { c.onclick = () => openLight($("img", c).currentSrc || $("img", c).src, $("h3", c).textContent); });
  const nudge = (box, dir) => box.scrollBy({ left: dir * box.clientWidth * 0.7, behavior: reduced.matches ? "auto" : "smooth" });
  $("#reelL").onclick = () => nudge(reel, -1);
  $("#reelR").onclick = () => nudge(reel, 1);

  // Phones and tablets: a progress line under the swipeable row.
  function reelBar() {
    if (pinned) return;
    const max = reel.scrollWidth - reel.clientWidth, share = Math.min(1, reel.clientWidth / reel.scrollWidth);
    bar.style.width = share * 100 + "%";
    bar.style.transform = `translateX(${(max > 0 ? reel.scrollLeft / max : 0) * (1 / share - 1) * 100}%)`;
  }
  reel.addEventListener("scroll", () => requestAnimationFrame(reelBar), { passive: true });

  // Computers: the section stays in view while the page scroll pulls the row sideways.
  const sectionScroll = () => exp.offsetHeight - stick.offsetHeight;
  function measure() {
    if (!pinned) { exp.style.height = ""; return; }
    travel = Math.max(0, reel.offsetWidth - innerWidth);
    exp.style.height = stick.offsetHeight + travel + "px";
  }
  function drawRow() {
    queued = false;
    if (!pinned) return;
    const p = clamp((topbar.offsetHeight - exp.getBoundingClientRect().top) / sectionScroll()), x = p * travel;
    reel.style.transform = `translate3d(${-x}px,0,0)`;
    cards.forEach(c => {
      const d = (c.offsetLeft + c.offsetWidth / 2 - x - innerWidth / 2) / innerWidth, a = Math.min(1, Math.abs(d)); // 0 in the middle of the screen
      c.style.transform = `scale(${1 - 0.1 * a})`;
      c.style.opacity = 1 - 0.5 * a;
      $("img", c).style.transform = `translate3d(${-d * 14}%,0,0) scale(1.2)`; // the photo drifts slower than its frame
    });
    bar.style.transform = `scaleX(${p})`;
  }
  const queueRow = () => { if (!queued) { queued = true; requestAnimationFrame(drawRow); } };
  function setPinned() {
    const on = wide.matches && !reduced.matches;
    if (on !== pinned) {
      pinned = on;
      exp.classList.toggle("hscroll", on);
      if (!on) {
        reel.style.transform = ""; bar.style.transform = "";
        cards.forEach(c => { c.style.transform = c.style.opacity = ""; $("img", c).style.transform = ""; });
      }
      walkHint.dataset.i18n = on ? "walk_hint_pc" : "walk_hint";
      walkHint.textContent = t(walkHint.dataset.i18n);
    }
    measure(); reelBar(); queueRow();
  }
  addEventListener("scroll", queueRow, { passive: true });
  addEventListener("resize", setPinned);
  wide.addEventListener("change", setPinned); reduced.addEventListener("change", setPinned);
  if ("ResizeObserver" in window) new ResizeObserver(() => { measure(); queueRow(); }).observe(reel);
  window.addEventListener("load", setPinned);

  /* ---------- More corners ---------- */
  const strip = $("#strip"), tour = $(".tour", strip);
  let ownerGallery = null; // the owner's gallery, once loaded
  function renderGallery() {
    strip.replaceChildren(tour, ...(ownerGallery || S.gallery).map(g => {
      const name = g.title || t(g.key);
      const b = el("button", { type: "button", className: "shot" }, el("img", { src: g.src, alt: "", loading: "lazy" }), el("span", { textContent: name }));
      b.onclick = () => openLight(g.src, name);
      return b;
    }));
  }
  $("#left").onclick = () => nudge(strip, -1);
  $("#right").onclick = () => nudge(strip, 1);
  light.addEventListener("click", e => { if (e.target.tagName !== "IMG") light.close(); });

  /* ---------- Photos the owner changed on /admin ---------- */
  // If this fails for any reason, the photos built into the site stay in place.
  // When the owner jumps here from /admin, skip the caches so a just-saved photo is already there.
  const fromAdmin = new URLSearchParams(location.search).has("spot");
  fetch(fromAdmin ? "/api/photos?fresh=" + Date.now() : "/api/photos").then(r => r.ok ? r.json() : Promise.reject()).then(list => {
    $$("img[data-slot]").forEach(img => {
      const src = list.slots?.[img.dataset.slot], original = img.getAttribute("src");
      if (!src) return;
      img.onerror = () => { img.onerror = null; img.src = original; };
      img.src = src;
    });
    if (Array.isArray(list.gallery)) { ownerGallery = list.gallery; renderGallery(); }
  }).catch(() => {}).finally(() => {
    const spot = new URLSearchParams(location.search).get("spot");
    if (spot) setTimeout(() => showSpot(spot), 400);
  });

  /* ---------- "Show me on website" from /admin: /?spot=walk-3, tour-card or gallery-4 ---------- */
  function showSpot(spot) {
    const [, kind, n] = spot.match(/^(walk|gallery)-(\d+)$/) || [];
    let target, box;
    if (kind === "walk" && cards[n - 1]) {
      target = cards[n - 1];
      if (pinned) { // bring that photo to the middle of the screen
        const x = clamp((target.offsetLeft + target.offsetWidth / 2 - innerWidth / 2) / travel) * travel;
        scrollTo({ top: exp.offsetTop - topbar.offsetHeight + (x / travel) * sectionScroll(), behavior: "instant" });
        target.classList.add("marked");
        const note = el("div", { className: "spot-note", role: "status" }, el("span", { textContent: "This is the photo you picked" }),
          el("button", { type: "button", textContent: "OK", onclick: () => { note.remove(); target.classList.remove("marked"); } }));
        document.body.append(note);
        return;
      }
      box = reel;
    }
    else { target = spot === "tour-card" ? tour : kind === "gallery" ? strip.children[+n + 1] : null; box = strip; }
    if (!target) return;
    box.scrollIntoView({ behavior: "instant", block: "center" });
    box.scrollTo({ left: target.offsetLeft - box.offsetLeft - (box.clientWidth - target.offsetWidth) / 2, behavior: "instant" });
    target.classList.add("marked");
    const note = el("div", { className: "spot-note", role: "status" }, el("span", { textContent: "This is the photo you picked" }),
      el("button", { type: "button", textContent: "OK", onclick: () => { note.remove(); target.classList.remove("marked"); } }));
    document.body.append(note);
  }

  /* ---------- Clips: play only while on screen (muted); with reduced motion the visitor presses play ---------- */
  const clips = $$(".reels video");
  if (!reduced.matches && "IntersectionObserver" in window) {
    clips.forEach(v => { v.controls = false; });
    const watch = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.preload = "auto"; e.target.play().catch(() => { e.target.controls = true; }); } else e.target.pause();
    }), { threshold: 0.4 });
    clips.forEach(v => watch.observe(v));
  }

  /* ---------- Streaming apps: an endless row that drifts left to right; scroll or drag it any time ---------- */
  const ottRow = $("#ottRow"), ottSet = $(".ott-set", ottRow);
  let dragFrom = null, dragStart = 0, moved = false;
  ottRow.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" || e.button !== 0) return; dragFrom = e.clientX; dragStart = ottRow.scrollLeft; moved = false; });
  addEventListener("pointermove", e => {
    if (dragFrom === null) return;
    const dx = e.clientX - dragFrom;
    if (!moved && Math.abs(dx) > 4) { moved = true; ottRow.classList.add("drag"); }
    if (moved) ottRow.scrollLeft = dragStart - dx;
  });
  const endDrag = () => { dragFrom = null; ottRow.classList.remove("drag"); };
  addEventListener("pointerup", endDrag); addEventListener("pointercancel", endDrag);

  if (!reduced.matches) {
    // One copy of the row is P wide. Extra copies follow it, and the view is kept inside one copy's width so it never reaches an end.
    let P = 0, pos = 0, last = 0, hold = false, visible = true, holdTimer = 0, prevT = 0;
    const wrap = v => (v < P * 0.5 ? v + P : v > P * 1.5 ? v - P : v);
    function build() {
      $$(".ott-set[aria-hidden]", ottRow).forEach(n => n.remove());
      P = ottSet.offsetWidth;
      if (!P) return;
      ottRow.classList.add("loop");
      P = ottSet.offsetWidth;
      for (let k = 1, n = Math.ceil(ottRow.clientWidth / P) + 2; k < n; k++) { const copy = ottSet.cloneNode(true); copy.setAttribute("aria-hidden", "true"); ottRow.append(copy); }
      pos = last = ottRow.scrollLeft = P;
    }
    ottRow.addEventListener("scroll", () => {
      if (!P) return;
      const now = ottRow.scrollLeft, w = wrap(now);
      if (w !== now) { ottRow.scrollLeft = w; pos = last = w; dragStart += w - now; }
    }, { passive: true });
    const pause = () => { clearTimeout(holdTimer); hold = true; };
    const resume = (delay = 0) => { clearTimeout(holdTimer); holdTimer = setTimeout(() => { hold = false; }, delay); };
    ottRow.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") pause(); });
    ottRow.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") resume(); });
    ottRow.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") pause(); });
    addEventListener("pointerup", e => { if (e.pointerType !== "mouse") resume(1800); });
    addEventListener("pointercancel", e => { if (e.pointerType !== "mouse") resume(1800); });
    ottRow.addEventListener("focusin", pause); ottRow.addEventListener("focusout", () => resume());
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(ottRow);
    function tick(t) {
      const dt = Math.min(64, t - prevT) / 1000; prevT = t;
      if (P && visible && !hold && !document.hidden && dragFrom === null) {
        if (Math.abs(ottRow.scrollLeft - last) > 1.5) pos = ottRow.scrollLeft; // the visitor moved it
        pos = wrap(pos - 36 * dt); // the row moves to the right
        ottRow.scrollLeft = pos; last = pos;
      }
      requestAnimationFrame(tick);
    }
    if ("ResizeObserver" in window) new ResizeObserver(build).observe(ottSet); else build();
    addEventListener("resize", build);
    requestAnimationFrame(tick);
  }

  /* ---------- Plans and add-ons ---------- */
  function setPack(id) { state.pack = id; state.guests = Math.min(state.guests, pack().guests); renderPlans(); renderParty(); }
  const goBooking = () => $("#booking").scrollIntoView();
  function renderPlans() {
    const focused = $$("#planGrid button").indexOf(document.activeElement);
    $("#planGrid").replaceChildren(...S.packages.map(p => {
      const on = p.id === state.pack;
      const b = el("button", { type: "button", className: "btn" + (on ? "" : " btn-ghost"), textContent: t(on ? "chosen" : "choose") });
      b.onclick = () => { if (on) goBooking(); else setPack(p.id); };
      return el("article", { className: "plan" + (on ? " on" : "") },
        el("p", { className: "tier", textContent: p.name }),
        el("p", { className: "price", textContent: rupees(p.price) }),
        el("p", { className: "meta", textContent: packMeta(p) }),
        el("ul", {}, ...p.features.map(f => el("li", { className: f === "led" ? "plus" : "", textContent: (f === "led" ? "+ " : "") + t("f_" + f) }))),
        b);
    }));
    if (focused > -1) $$("#planGrid button")[focused].focus({ preventScroll: true });
  }
  function renderAddons() {
    fill($("#addons"), S.addons.map(a => toggle(t("a_" + a), state.addons.has(a), () => {
      state.addons.delete(a) || state.addons.add(a); renderAddons(); updateMessage();
    })));
  }

  /* ---------- Booking, in three steps ---------- */
  const error = $("#error"), dateInput = $("#date");
  dateInput.min = iso(today); dateInput.max = iso(lastDay);
  const validDate = () => state.date && state.date >= today && state.date <= lastDay;

  function renderLede() {
    const name = state.name.trim(), box = $("#bkLede");
    const parts = t(name ? "bk_lede" : "bk_lede_none").split(/(\{name\}|\{occasion\})/);
    box.replaceChildren(...parts.map(part =>
      part === "{name}" ? el("b", { textContent: name }) : part === "{occasion}" ? el("b", { textContent: t("o_" + state.occasion) }) : part));
  }
  function renderDays() {
    fill($("#days"), Array.from({ length: 14 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
      const b = el("button", { type: "button", className: "day" },
        el("small", { textContent: d.toLocaleDateString(locale(), { weekday: "short" }) }),
        el("b", { textContent: d.getDate() }),
        el("small", { textContent: d.toLocaleDateString(locale(), { month: "short" }) }));
      b.setAttribute("aria-pressed", !!state.date && +d === +state.date);
      b.setAttribute("aria-label", d.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" }));
      b.onclick = () => { state.date = d; dateInput.value = iso(d); error.textContent = ""; renderDays(); updateMessage(); };
      return b;
    }));
  }
  dateInput.addEventListener("change", () => { state.date = parse(dateInput.value); error.textContent = ""; renderDays(); updateMessage(); });

  function renderParty() {
    fill($("#formPlans"), S.packages.map(p => toggle(`${rupees(p.price)} · ${packMeta(p)}`, p.id === state.pack, () => setPack(p.id))));
    $("#guests").textContent = state.guests;
    $("#max").textContent = t("max", { n: pack().guests });
    $("#minus").disabled = state.guests <= 1;
    $("#plus").disabled = state.guests >= pack().guests;
    updateMessage();
  }
  $("#minus").onclick = () => { state.guests--; renderParty(); };
  $("#plus").onclick = () => { state.guests++; renderParty(); };

  // The message is always in English so the team gets a consistent format.
  function updateMessage() {
    const p = pack(), you = $("#you").value.trim(), time = $("#time").value, notes = $("#notes").value.trim();
    $("#msg").textContent = [
      "Hello The Studio Cinema,",
      "I would like to enquire about the private theatre.",
      `Occasion: ${t("o_" + state.occasion, {}, 0)}`,
      state.name.trim() && `Celebrating: ${state.name.trim()}`,
      you && `My name: ${you}`,
      `Date: ${state.date ? state.date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "(not selected)"}`,
      time && `Start time: ${time}`,
      `Package: ${p.name} ${rupees(p.price)} / ${p.hours} hour${p.hours > 1 ? "s" : ""}`,
      `Guests: ${state.guests}`,
      state.addons.size && `Add-ons: ${[...state.addons].map(a => t("a_" + a, {}, 0)).join(", ")}`,
      notes && `Notes: ${notes}`,
      "Is this slot available? Please confirm the payment details."
    ].filter(Boolean).join("\n");
  }
  ["#you", "#time", "#notes"].forEach(s => $(s).addEventListener("input", updateMessage));

  function showStep(n) {
    if (n > 0 && !validDate()) { n = 0; error.textContent = t("err_date"); } else error.textContent = "";
    state.step = n;
    $$(".step").forEach(s => { s.hidden = +s.dataset.step !== n; });
    $$(".progress button").forEach((b, i) => {
      b.classList.toggle("done", i <= n);
      if (i === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
    });
    $("#back").hidden = n === 0;
    $("#go").textContent = t(n === 2 ? "send" : "next");
    updateMessage();
  }
  $$(".progress button").forEach(b => { b.onclick = () => showStep(+b.dataset.go); });
  $("#back").onclick = () => showStep(state.step - 1);
  $("#form").addEventListener("submit", e => {
    e.preventDefault();
    if (state.step < 2 || !validDate()) { showStep(Math.min(2, state.step + 1)); return; }
    window.open(`https://wa.me/${S.whatsapp}?text=${encodeURIComponent($("#msg").textContent)}`, "_blank", "noopener");
  });

  /* ---------- Language ---------- */
  function applyLang(i) {
    lang = i; store.set(i);
    document.documentElement.lang = ["en", "hi-Latn", "gu"][i];
    $$("[data-i18n]").forEach(n => {
      const text = t(n.dataset.i18n);
      if (text.includes("*")) n.replaceChildren(...text.split("*").map((p, k) => (k % 2 ? el("em", { textContent: p }) : p))); // *word* is shown in gold italics
      else n.textContent = text;
    });
    $$("[data-i18n-ph]").forEach(n => { n.placeholder = t(n.dataset.i18nPh); });
    $$(".langs button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.lang === i));
    drawSign(); renderOccasions(); renderGallery(); renderPlans(); renderAddons(); renderLede(); renderDays(); renderParty(); showStep(state.step);
  }
  $$(".langs button").forEach(b => { b.onclick = () => applyLang(+b.dataset.lang); });

  /* ---------- Start ---------- */
  $("#sign").style.setProperty("--occ", occasion().color);
  applyLang(lang);
  setPinned();
  window.ready = true;

  // Soft reveal as sections arrive (content is always in the HTML; this only adds the fade).
  if ("IntersectionObserver" in window && !reduced.matches) {
    const seen = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } }), { threshold: 0.12 });
    $$(".band .head, .strip, .why > *, .why-grid li, .motion > *, .plans > h2, .plans > p, .plan-grid, .extras, .rules, .reviews > *, .rev-grid .review, .booking > h2, .booking > p, form, .visit-grid > *, .studio").forEach(n => { n.classList.add("rv"); seen.observe(n); });
  }

  // Phones: a booking bar appears once the hero is behind you, and steps aside at the booking form.
  const dock = $("#dock");
  if ("IntersectionObserver" in window) {
    let past = false, atBooking = false;
    const sync = () => dock.classList.toggle("show", past && !atBooking);
    new IntersectionObserver(([e]) => { past = !e.isIntersecting; sync(); }).observe($(".cta-row"));
    new IntersectionObserver(([e]) => { atBooking = e.isIntersecting; sync(); }).observe($("#booking"));
  }
})();
