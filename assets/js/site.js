// Site-wide: remember contrast mode, reveal cards on scroll.
(function () {
  const root = document.documentElement;
  if (localStorage.getItem("contrast") === "1") root.classList.add("contrast");
  window.toggleContrast = function () {
    const on = root.classList.toggle("contrast");
    localStorage.setItem("contrast", on ? "1" : "0");
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
