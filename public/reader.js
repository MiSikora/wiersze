import urls from "./urls.js";

const canonical = document.querySelector("link[rel=canonical]");
const current = canonical ? new URL(canonical.href).pathname : null;
const otherPoems = urls.filter((url) => url !== current);
const storageKey = "poetry:read";
const shuffle = document.querySelector("nav button");

function rememberCurrentPoem() {
  const seen = new Set(current ? [current] : []);
  try {
    const saved = localStorage.getItem(storageKey) || "[]";
    for (const url of JSON.parse(saved)) seen.add(url);
    localStorage.setItem(storageKey, JSON.stringify([...seen]));
  } catch {
    // Without storage, only the current poem is excluded.
  }
  return seen;
}

function nextCandidates() {
  const seen = rememberCurrentPoem();
  const unread = otherPoems.filter((url) => !seen.has(url));
  if (unread.length) return unread;

  try {
    localStorage.removeItem(storageKey);
  } catch {}
  return otherPoems;
}

if (current) window.addEventListener("pageshow", rememberCurrentPoem);
shuffle.hidden = otherPoems.length === 0;
shuffle.addEventListener("click", () => {
  const candidates = nextCandidates();
  const index = Math.floor(Math.random() * candidates.length);
  location.assign(candidates[index]);
});
