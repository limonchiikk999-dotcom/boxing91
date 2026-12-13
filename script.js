const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

if (menuToggle && mainNav) {
  menuToggle.setAttribute("aria-controls", "mainNav");
  menuToggle.setAttribute("aria-expanded", "false");

  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  mainNav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// Keep the active navigation item tied to the current page,
// not to whichever content section happens to enter the viewport.
const currentPath = window.location.pathname.replace(/\/$/, "/index.html");
const navLinks = document.querySelectorAll("#mainNav a[href]");

navLinks.forEach(link => {
  const linkPath = new URL(link.getAttribute("href"), window.location.href).pathname;
  const isCurrent = linkPath === currentPath;
  link.classList.toggle("active", isCurrent);
  if (isCurrent) link.setAttribute("aria-current", "page");
  else link.removeAttribute("aria-current");
});


// Show the next sourced bout on the homepage when the data feed is available.
const featuredFight = document.querySelector(".featured-fight");
if (featuredFight) {
  fetch("data/fights.json")
    .then(response => {
      if (!response.ok) throw new Error("Fight data unavailable");
      return response.json();
    })
    .then(data => {
      const next = (Array.isArray(data.fights) ? data.fights : [])
        .filter(fight => fight.status === "upcoming" || fight.status === "live")
        .sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")))[0];

      if (!next) return;
      const left = featuredFight.querySelector(".fighter-left h3");
      const right = featuredFight.querySelector(".fighter-right h3");
      const date = featuredFight.querySelector(".versus span");
      if (left) left.textContent = next.fighter1 || "Боксёр 1";
      if (right) right.textContent = next.fighter2 || "Боксёр 2";
      if (date) {
        const parsed = next.date ? new Date(next.date + "T00:00:00Z") : null;
        const formatted = parsed && !Number.isNaN(parsed.getTime())
          ? parsed.toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" })
          : "Дата уточняется";
        date.textContent = formatted + (next.venue ? " · " + next.venue : "");
      }
    })
    .catch(() => {
      // The static fallback remains visible when the feed is not configured.
    });
}
