// Site-wide: remember contrast mode, reveal cards on scroll.
(function () {
  const root = document.documentElement;
  if (localStorage.getItem("contrast") === "1") root.classList.add("contrast");
  window.toggleContrast = function () {
    const on = root.classList.toggle("contrast");
    localStorage.setItem("contrast", on ? "1" : "0");
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // smooth, weighted scrolling on desktop (touch keeps native scrolling)
  if (!reduce && window.Lenis) {
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, anchors: { offset: -70 } });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    window.lenis = lenis;
  }
  const targets = document.querySelectorAll(".reveal, .card-x, .section-title, .memo-hero, .now-list li, .philosophy p");
  if (reduce || !("IntersectionObserver" in window)) { targets.forEach((el) => el.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  targets.forEach((el) => {
    if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("reveal"); io.observe(el); }
    else el.classList.add("in");
  });
})();

// One-page navigation: menu items scroll to homepage sections and track the one in view.
(function () {
  const home = document.querySelector("main.home");
  const links = document.querySelectorAll(".nav-link[data-section]");
  const go = (id) => {
    const el = document.getElementById(id); if (!el) return false;
    if (window.lenis) window.lenis.scrollTo(el, { offset: -64, duration: 1.2 });
    else el.scrollIntoView({ behavior: "smooth" });
    history.replaceState(null, "", "#" + id);
    const open = document.querySelector(".navbar-collapse.show, .navbar-collapse-main.show");
    if (open) document.querySelector(".navbar-toggler")?.click();
    return true;
  };
  if (home) {
    links.forEach((a) => a.addEventListener("click", (e) => { if (go(a.dataset.section)) e.preventDefault(); }));
    document.querySelectorAll('a[href^="/#"], a[href^="#"]').forEach((a) => {
      if (a.dataset.section) return;
      const id = a.getAttribute("href").split("#")[1];
      if (id && document.getElementById(id)) a.addEventListener("click", (e) => { e.preventDefault(); go(id); });
    });
    // arriving from another page with /#section
    const first = location.hash.slice(1);
    if (first && document.getElementById(first)) setTimeout(() => go(first), 300);
    // highlight the section in view
    const ids = [...links].map((a) => a.dataset.section);
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((a) => a.parentElement.classList.toggle("active", a.dataset.section === e.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  }
})();
