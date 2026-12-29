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

document.querySelectorAll('a[href^="#"]:not(.topics a)').forEach((link) => {
  const menuLink = links.find((item) => item.hash === link.hash);
  if (!menuLink) return;
  link.addEventListener('click', () => {
    travelling = true;
    setCurrent(menuLink);
    waitForStop();
  });
});

// Contact link: on small screens, goes further down than the top of the section to
// show the contact button, but never so far that the title is hidden.
document.querySelector('.site-header a[href="#contact"]').addEventListener('click', (event) => {
  event.preventDefault();
  const headerHeight = document.querySelector('.site-header').offsetHeight;
  const sectionTop = document.querySelector('#contact').getBoundingClientRect().top - headerHeight;
  const buttonBottom = document.querySelector('[data-open-contact]').getBoundingClientRect().bottom + 16;
  const titleTop = document.querySelector('#contact-title').getBoundingClientRect().top - headerHeight - 14;
  window.scrollBy({ top: Math.min(titleTop, Math.max(sectionTop, buttonBottom - window.innerHeight)) });
  history.pushState(null, '', '#contact');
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

// Contact window: the button or a topic card opens it; the cross, Escape or a click outside closes it.
// What has been typed is kept until the message is sent.
const contactWindow = document.querySelector('#contact-window');
const form = contactWindow.querySelector('form');
const formStatus = form.querySelector('.status');
const sendButton = form.querySelector('[type="submit"]');

function openContact(topicIndex) {
  form.elements.topic.selectedIndex = topicIndex;
  formStatus.textContent = '';
  contactWindow.showModal();
  form.querySelector('input').focus();
}
// The button opens it with no topic chosen (0 is "Choose a topic")
document.querySelector('[data-open-contact]').addEventListener('click', () => openContact(0));

// A topic card opens the window with its topic already chosen.
// The cards and the list in the form must stay in the same order.
document.querySelectorAll('.topics a').forEach((card, index) => {
  card.addEventListener('click', (event) => {
    event.preventDefault();
    openContact(index + 1);
  });
});
form.querySelector('.close').addEventListener('click', () => contactWindow.close());
contactWindow.addEventListener('mousedown', (event) => {
  if (event.target === contactWindow) contactWindow.close();
});

// Characters used, out of the limit set in the page (maxlength)
const message = form.elements.message;
const count = form.querySelector('.count');
function updateCount() {
  count.textContent = `${message.value.length} / ${message.maxLength}`;
}
message.addEventListener('input', updateCount);
updateCount();

// An email needs an @ and an ending such as .com or .fr.
// The hint shows under the field as soon as the visitor leaves it.
const email = form.elements.email;
const emailError = form.querySelector('#form-email-error');
const emailFormat = /^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/;

function checkEmail() {
  const value = email.value.trim();
  const wrong = value !== '' && !emailFormat.test(value);
  email.setCustomValidity(wrong ? email.dataset.invalid : '');
  return wrong;
}
function showEmailError() {
  const wrong = checkEmail();
  emailError.textContent = wrong ? email.dataset.invalid : '';
  email.setAttribute('aria-invalid', String(wrong));
}
email.addEventListener('blur', showEmailError);
email.addEventListener('invalid', showEmailError);
email.addEventListener('input', () => {
  // While typing: only removes the hint once the address is right
  if (!checkEmail()) showEmailError();
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const address = form.getAttribute('action');
  if (!address.startsWith('https://')) {
    formStatus.textContent = form.dataset.offline;
    formStatus.scrollIntoView({ block: 'nearest' });
    return;
  }

  sendButton.disabled = true;
  formStatus.textContent = form.dataset.sending;
  try {
    const answer = await fetch(address, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(form),
    });
    if (!answer.ok) throw new Error(answer.status);
    form.reset();
    updateCount();
    formStatus.textContent = form.dataset.sent;
  } catch {
    formStatus.textContent = form.dataset.error;
  }
  sendButton.disabled = false;
  formStatus.scrollIntoView({ block: 'nearest' });
});

// Soft appearance on scroll: texts, photos and cards fade in once, when first reached.
// The top photo and title are left out, so the page shows at once.
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const blocks = document.querySelectorAll(`
    .welcome-card, .welcome .copy, .understanding h2, .split > *,
    .about-intro .copy, .portrait, .about-training .wrap,
    .help h3, .topics li, .closing, .panel`);

  const watcher = new IntersectionObserver((entries) => {
    let card = 0;
    entries.forEach(({ target, isIntersecting, boundingClientRect }) => {
      const passed = boundingClientRect.bottom < 0; // already scrolled past: no effect
      if (!isIntersecting && !passed) return;
      watcher.unobserve(target);
      target.classList.remove('waiting');
      if (passed) return;
      if (target.matches('.topics li')) {
        target.style.setProperty('--delay', `${card * 0.07}s`); // cards one after the other
        card += 1;
      }
      target.classList.add('appear');
    });
  }, { rootMargin: '0px 0px -25% 0px' }); // starts a quarter of the screen up, where it can be seen

  blocks.forEach((block) => {
    if (block.getBoundingClientRect().top < window.innerHeight) return; // visible from the start
    block.classList.add('waiting');
    watcher.observe(block);
  });
}
