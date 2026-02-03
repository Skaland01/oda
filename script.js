const giftScreen = document.getElementById("gift-screen");
const giftBox = document.getElementById("gift-box");
const valentineContainer = document.getElementById("valentine-container");
const yesButton = document.getElementById("yes-button");
const noButton = document.getElementById("no-button");
const titleEl = document.getElementById("valentine-title");
const imageWrap = document.getElementById("valentine-image-wrap");
const successWrap = document.getElementById("valentine-success-wrap");
const cardEl = document.querySelector(".card");
const popSound = document.getElementById("pop-sound");
const successSound = document.getElementById("success-sound");

let giftOpened = false;

function openGift() {
  if (giftOpened) return;
  giftOpened = true;

  giftBox.classList.add("shake");
  setTimeout(() => {
    giftBox.classList.add("opening");
  }, 200);

  setTimeout(() => {
    if (popSound) {
      popSound.currentTime = 0;
      popSound.play().catch(() => {});
    }
  }, 600);

  setTimeout(() => {
    giftScreen.classList.add("hidden");
    valentineContainer.classList.add("visible");
    // Nei-knappen skal starte på plass ved siden av Ja
    if (noButton) {
      const buttonsWrap = document.querySelector(".buttons");
      if (noButton.parentElement === document.body && buttonsWrap) {
        buttonsWrap.appendChild(noButton);
      }
      noButton.style.position = "";
      noButton.style.left = "";
      noButton.style.top = "";
      noButton.textContent = "Nei";
      noButtonHasMoved = false;
    }
    // Start GIF (Tenor-embed kan være pauset når den lastet skjult)
    const wrap = document.getElementById("valentine-image-wrap");
    const iframe = wrap && wrap.querySelector("iframe");
    if (iframe && iframe.src) {
      iframe.src = iframe.src.split("?")[0] + "?_=" + Date.now();
    }
  }, 1200);
}

if (giftScreen && giftBox) {
  giftScreen.addEventListener("click", openGift);
}

let missCount = 0;
let yesScale = 1;
let noButtonHasMoved = false;
let lastMoveTime = 0;

const SAFE_DISTANCE_PX = 140;
/** Min tid mellom hver flytting (ms) – må være lengre enn CSS-transisjonen så knappen rekker å rømme */
const MOVE_COOLDOWN_MS = 500;

const NEI_TEXTS = [
  "Nei",
  "Er du sikker?",
  "Pliiiiiis.",
  "Vær så snill?",
  "Nå er du slem:(",
  "Gir meg ikke!",
];

function getNoButtonText() {
  if (missCount <= 0) return NEI_TEXTS[0];
  const index = (missCount - 1) % NEI_TEXTS.length;
  return NEI_TEXTS[index];
}

/* Nei-knappen holdes nær sentrum: innenfor ±25 % av skjermens bredde/høyde fra midten */
const CENTER_ZONE = 0.25;

function getSafeBounds(width, height) {
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = document.documentElement.clientHeight || window.innerHeight;
  const cx = (vw - width) / 2;
  const cy = (vh - height) / 2;
  const rangeX = Math.max(0, vw * CENTER_ZONE);
  const rangeY = Math.max(0, vh * CENTER_ZONE);
  const minLeft = Math.floor(cx - rangeX);
  const maxLeft = Math.floor(cx + rangeX);
  const minTop = Math.floor(cy - rangeY);
  const maxTop = Math.floor(cy + rangeY);
  return { minLeft: Math.max(0, minLeft), minTop: Math.max(0, minTop), maxLeft: Math.min(vw - width, maxLeft), maxTop: Math.min(vh - height, maxTop) };
}

function clampPosition(left, top, width, height) {
  const { minLeft, minTop, maxLeft, maxTop } = getSafeBounds(width, height);
  return {
    left: Math.max(minLeft, Math.min(Math.floor(left), maxLeft)),
    top: Math.max(minTop, Math.min(Math.floor(top), maxTop)),
  };
}

function moveNoButton() {
  const now = Date.now();
  if (now - lastMoveTime < MOVE_COOLDOWN_MS) return;
  lastMoveTime = now;

  missCount += 1;

  yesScale += 0.12;
  yesButton.style.transform = `scale(${yesScale})`;

  noButton.textContent = getNoButtonText();

  if (popSound) {
    popSound.currentTime = 0;
    popSound.play().catch(() => {});
  }

  const btnRect = noButton.getBoundingClientRect();
  const w = btnRect.width;
  const h = btnRect.height;
  const { minLeft, minTop, maxLeft, maxTop } = getSafeBounds(w, h);
  const rangeX = Math.max(0, maxLeft - minLeft);
  const rangeY = Math.max(0, maxTop - minTop);
  const newLeft = minLeft + (rangeX > 0 ? Math.random() * rangeX : 0);
  const newTop = minTop + (rangeY > 0 ? Math.random() * rangeY : 0);
  const clamped = clampPosition(newLeft, newTop, w, h);

  /* Flytt knappen til body slik at position:fixed er relativt til viewport (ikke kortet med transform) */
  if (!noButtonHasMoved) {
    document.body.appendChild(noButton);
    noButtonHasMoved = true;
  }

  noButton.style.position = "fixed";
  noButton.style.left = clamped.left + "px";
  noButton.style.top = clamped.top + "px";
}

function checkDistance(clientX, clientY) {
  if (!giftOpened) return;
  if (Date.now() - lastMoveTime < MOVE_COOLDOWN_MS) return;
  const btnRect = noButton.getBoundingClientRect();
  const centerX = btnRect.left + btnRect.width / 2;
  const centerY = btnRect.top + btnRect.height / 2;
  const dx = clientX - centerX;
  const dy = clientY - centerY;
  const distance = Math.hypot(dx, dy);
  if (distance < SAFE_DISTANCE_PX) moveNoButton();
}

window.addEventListener("mousemove", (e) => checkDistance(e.clientX, e.clientY));
window.addEventListener("touchmove", (e) => {
  if (e.touches.length) checkDistance(e.touches[0].clientX, e.touches[0].clientY);
}, { passive: true });

["mousedown", "click"].forEach((type) => {
  noButton.addEventListener(type, (e) => {
    e.preventDefault();
    e.stopPropagation();
    moveNoButton();
  });
});

window.addEventListener("resize", () => {
  if (!noButtonHasMoved) return;
  const left = parseFloat(noButton.style.left) || 0;
  const top = parseFloat(noButton.style.top) || 0;
  const btnRect = noButton.getBoundingClientRect();
  const clamped = clampPosition(left, top, btnRect.width, btnRect.height);
  noButton.style.left = clamped.left + "px";
  noButton.style.top = clamped.top + "px";
});

const FLOATING_CAT_TENOR_IDS = [
  "9174051665391375627",  // kristigocouple2024 – katt klemmer annen med hjerte i munnen
  "4554901245312209227",  // peach and goma hug love
  "15358902588064505364", // cat – morsom fjes med labber
  "6892218099699146160",  // cat – katter som klemmer med hjerte
];

const CAT_DIRECTIONS = ["cat-right", "cat-left", "cat-down", "cat-diag1", "cat-diag2"];

function spawnFloatingCats() {
  const container = document.getElementById("floating-cats");
  if (!container) return;

  function addCat(delayMs) {
    setTimeout(() => {
      const dir = CAT_DIRECTIONS[Math.floor(Math.random() * CAT_DIRECTIONS.length)];
      const postId = FLOATING_CAT_TENOR_IDS[Math.floor(Math.random() * FLOATING_CAT_TENOR_IDS.length)];
      const el = document.createElement("iframe");
      el.className = "cat-float " + dir;
      el.src = "https://tenor.com/embed/" + postId;
      el.title = "";

      const size = 56 + Math.random() * 88;
      el.style.width = size + "px";
      el.style.height = size + "px";
      el.style.setProperty("--cat-dur", (10 + Math.random() * 8) + "s");
      el.style.setProperty("--cat-delay", "0s");
      if (dir === "cat-down") {
        el.style.setProperty("--cat-x", (8 + Math.random() * 84) + "%");
      } else if (dir === "cat-right" || dir === "cat-left") {
        el.style.top = (8 + Math.random() * 78) + "vh";
      }

      container.appendChild(el);

      const duration = (10 + Math.random() * 8) * 1000;
      setTimeout(() => el.remove(), duration + 500);
    }, delayMs);
  }

  for (let i = 0; i < 12; i++) {
    addCat(i * 900 + Math.random() * 400);
  }
}

const HEART_DIRECTIONS = ["hr-right", "hr-left", "hr-up", "hr-diag1", "hr-diag2"];

function spawnFloatingHearts() {
  const container = document.getElementById("floating-hearts");
  if (!container) return;

  function addHeart(delayMs) {
    setTimeout(() => {
      const dir = HEART_DIRECTIONS[Math.floor(Math.random() * HEART_DIRECTIONS.length)];
      const el = document.createElement("span");
      el.className = "heart-float " + dir;
      el.textContent = "♥";
      el.setAttribute("aria-hidden", "true");

      const opacity = 0.25 + Math.random() * 0.65;
      const size = 1 + Math.random() * 1.8;
      el.style.setProperty("--hr-opacity", String(opacity));
      el.style.setProperty("--hr-dur", (8 + Math.random() * 7) + "s");
      el.style.setProperty("--hr-delay", "0s");
      el.style.fontSize = size + "rem";

      if (dir === "hr-right" || dir === "hr-left") {
        el.style.top = (5 + Math.random() * 85) + "vh";
      } else if (dir === "hr-up") {
        el.style.left = (5 + Math.random() * 90) + "%";
      } else {
        el.style.top = (10 + Math.random() * 75) + "vh";
      }

      container.appendChild(el);
      const duration = (8 + Math.random() * 7) * 1000;
      setTimeout(() => el.remove(), duration + 500);
    }, delayMs);
  }

  for (let i = 0; i < 18; i++) {
    addHeart(i * 400 + Math.random() * 300);
  }
}

yesButton.addEventListener("click", () => {
  titleEl.textContent = "YAY! 🎉";
  if (imageWrap) imageWrap.style.display = "none";
  if (successWrap) successWrap.style.display = "block";
  cardEl.classList.add("success");

  spawnFloatingCats();
  spawnFloatingHearts();

  if (typeof confetti === "function") {
    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6 },
    });
    setTimeout(() => {
      confetti({
        particleCount: 80,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
      });
      confetti({
        particleCount: 80,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
      });
    }, 150);
  }

  if (successSound) {
    successSound.currentTime = 0;
    successSound.play().catch(() => {});
  }

  yesButton.style.opacity = "0";
  noButton.style.opacity = "0";
  yesButton.style.pointerEvents = "none";
  noButton.style.pointerEvents = "none";

  setTimeout(() => {
    yesButton.style.display = "none";
    noButton.style.display = "none";
  }, 250);
});
