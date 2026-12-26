import urls from "./urls.js";

const canonical = document.querySelector("link[rel=canonical]");
const current = canonical ? new URL(canonical.href).pathname : null;
const otherPoems = urls.filter((url) => url !== current);
const shuffle = document.querySelector("nav button");
const readKey = "poetry:read";
const roundKey = "poetry:round";
const bookmarkKey = "poetry:bookmark";

function load(key, fallback = []) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved))
      return new Set(
        saved.map((url) => url.replace(/^\/poetry\//, "/wiersze/")),
      );
  } catch {
    // Storage may be unavailable.
  }
  return new Set(fallback);
}

function save(key, poems) {
  try {
    localStorage.setItem(key, JSON.stringify([...poems]));
  } catch {
    // Random navigation still works without storage.
  }
}

function readingHistory() {
  const read = load(readKey);
  const round = load(roundKey, read);
  if (current) {
    read.add(current);
    round.add(current);
  }
  return { read, round };
}

function updateButton() {
  const { read, round } = readingHistory();
  save(readKey, read);
  save(roundKey, round);
  shuffle.textContent = urls.every((url) => round.has(url))
    ? "Jeszcze raz"
    : "Jeszcze jeden";
}

function nextCandidates() {
  const { read, round } = readingHistory();
  const newPoems = otherPoems.filter((url) => !read.has(url));
  if (newPoems.length) return newPoems;

  const remaining = otherPoems.filter((url) => !round.has(url));
  if (remaining.length) return remaining;

  save(roundKey, []);
  return otherPoems;
}

function updateBookmark() {
  try {
    if (shuffle) {
      localStorage.setItem(bookmarkKey, current);
    } else {
      const last = localStorage.getItem(bookmarkKey);
      document.querySelector("nav a").href = urls.includes(last)
        ? last
        : "/wiersze/";
    }
  } catch {
    // The static link opens the newest poem.
  }
}

if (current) window.addEventListener("pageshow", updateBookmark);
if (shuffle) {
  if (current) window.addEventListener("pageshow", updateButton);
  shuffle.hidden = otherPoems.length === 0;
  shuffle.addEventListener("click", () => {
    const candidates = nextCandidates();
    const index = Math.floor(Math.random() * candidates.length);
    location.assign(candidates[index]);
  });
}
