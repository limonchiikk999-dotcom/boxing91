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
