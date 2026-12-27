// Moves the menu pill to the section currently on screen.
const links = [...document.querySelectorAll('.site-header nav a[href^="#"]')];
const targets = links.map((link) => document.querySelector(link.hash));

function setCurrent(active) {
  links.forEach((link) => {
    if (link === active) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

function updateMenu() {
  // A section becomes current once its top passes 40% of the window height
  const line = window.innerHeight * 0.4;
  let current = 0;
  targets.forEach((target, i) => {
    if (target.getBoundingClientRect().top <= line) current = i;
  });

  // At the very bottom of the page, the last section is always current
  const page = document.documentElement;
  if (window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2) {
    current = links.length - 1;
  }

  setCurrent(links[current]);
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

document.querySelectorAll('.site-header a[href^="#"]').forEach((link) => {
  link.addEventListener('click', () => {
    travelling = true;
    setCurrent(links.find((item) => item.hash === link.hash));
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
