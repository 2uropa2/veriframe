"use strict";

const byId = (id) => document.getElementById(id);
const ko = document.documentElement.lang === "ko";
const text = (korean, english) => ko ? korean : english;
const menu = byId("menu");
const nav = byId("navigation");

function toggleMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", open);
}
menu.addEventListener("click", () => toggleMenu(!nav.classList.contains("open")));
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
document.querySelector(".language").addEventListener("click", () => {
  try { sessionStorage.setItem("vf-language", ko ? "en" : "ko"); } catch {}
});

const frame = byId("frame");
const split = byId("split");
const view = byId("viewer");
const full = byId("full");
const expand = byId("expand");
const state = byId("state");
const media = new URL("./", byId("before").src);
const buttons = Array.from(document.querySelectorAll(".scenes button"));
const times = ["00:01", "00:04.17", "00:07"];

function moveSplit() {
  frame.style.setProperty("--split", split.value + "%");
  split.setAttribute("aria-valuetext", text("원본 ", "Original ") + split.value + "%");
}
split.addEventListener("input", moveSplit);
moveSplit();

// Only switch scenes after both matching frames have decoded.
let request = 0;
const sources = new Map();
function loadPair(n) {
  if (!sources.has(n)) {
    const frames = ["original", "compressed"].map(async (version) => {
      const img = new Image();
      img.src = new URL(version + "-" + n + ".webp", media).href;
      await img.decode();
      return img;
    });
    sources.set(n, Promise.all(frames));
  }
  return sources.get(n);
}
async function showScene(i) {
  const key = ++request;
  state.textContent = text("장면을 불러오는 중…", "Loading scene…");
  try {
    const [left, right] = await loadPair(i + 1);
    if (key !== request) return;
    byId("before").src = left.src;
    byId("after").src = right.src;
    byId("timecode").textContent = times[i];
    buttons.forEach((button, j) => button.setAttribute("aria-pressed", i === j));
    state.textContent = "";
  } catch {
    sources.delete(i + 1);
    if (key === request) state.textContent = text("장면을 다시 선택해 주세요.", "Select a scene to try again.");
  }
}
buttons.forEach((button, i) => button.addEventListener("click", () => showScene(i)));
for (const id of ["before", "after"]) {
  const image = byId(id);
  const failed = () => { state.textContent = text("장면을 다시 선택해 주세요.", "Select a scene to try again."); };
  image.addEventListener("error", failed);
  if (image.complete && !image.naturalWidth) failed();
}

for (const dialog of document.querySelectorAll("dialog")) {
  dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (dialog === full || event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
}
for (const button of document.querySelectorAll("[data-open]")) {
  button.addEventListener("click", () => byId(button.dataset.open).showModal());
}
const slot = byId("slot");
const expandGraphic = expand.innerHTML;
const expandTitle = expand.getAttribute("aria-label");
expand.addEventListener("click", () => {
  if (full.open) { full.close(); return; }
  slot.style.minHeight = slot.offsetHeight + "px";
  full.append(view);
  expand.innerHTML = full.querySelector("[data-close]").innerHTML;
  expand.setAttribute("aria-label", text("전체 화면 닫기", "Exit full screen"));
  full.showModal();
  split.focus({preventScroll:true});
});
full.addEventListener("close", () => {
  slot.append(view);
  slot.style.minHeight = "";
  expand.innerHTML = expandGraphic;
  expand.setAttribute("aria-label", expandTitle);
  expand.focus({preventScroll:true});
});
const cinema = byId("cinema");
const video = cinema.querySelector("video");
byId("play").addEventListener("click", (event) => {
  event.preventDefault();
  cinema.showModal();
  video.currentTime = 0;
  video.play().catch(() => { /* Native controls are available. */ });
});
cinema.addEventListener("close", () => video.pause());
const zoom = byId("zoom");
const preview = zoom.querySelector("img");
for (const link of document.querySelectorAll("[data-shot]")) {
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    preview.alt = link.querySelector("img").alt;
    preview.src = link.href;
    zoom.showModal();
  });
}
