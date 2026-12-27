// Moves the menu pill to the section currently on screen.
const links = [...document.querySelectorAll('.site-header nav a[href^="#"]')];

function setCurrent(active) {
  links.forEach((link) => {
    if (link === active) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

function updateMenu() {
  // A section becomes current once its top passes 40% of the window height
  const line = window.innerHeight * 0.4;
  // (links hidden on small screens are ignored)
  const visible = links.filter((link) => link.offsetParent !== null);
  let current = visible[0];
  visible.forEach((link) => {
    const section = document.querySelector(link.hash);
    if (section.getBoundingClientRect().top <= line) current = link;
  });

  // At the very bottom of the page, the last section is always current
  const page = document.documentElement;
  if (window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2) {
    current = visible[visible.length - 1];
  }

  setCurrent(current);
}

// After a click, the pill goes straight to the chosen link and stays there
// until the page stops moving, ignoring the sections it scrolls past.
let travelling = false;
let stopTimer;
function waitForStop() {
  clearTimeout(stopTimer);
  stopTimer = setTimeout(() => {
    travelling = false;
    updateMenu();
  }, 200);
}

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  const menuLink = links.find((item) => item.hash === link.hash);
  if (!menuLink) return;
  link.addEventListener('click', () => {
    travelling = true;
    setCurrent(menuLink);
    waitForStop();
  });
});

let queued = false;
function onScroll() {
  if (travelling) {
    waitForStop();
    return;
  }
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    if (!travelling) updateMenu();
  });
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
updateMenu();

// Copyright year: starts at the year written in the page, then follows the calendar.
const year = document.querySelector('[data-year]');
year.textContent = Math.max(Number(year.textContent), new Date().getFullYear());
