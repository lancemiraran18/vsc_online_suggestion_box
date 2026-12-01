/* ============================================================
   Student boot
   Runs first: marks the page as JS-enabled and reveals sections.
   ============================================================ */

document.documentElement.classList.add("js");
setTimeout(() => document.querySelectorAll(".rv").forEach(e => e.classList.add("in")), 1200);
