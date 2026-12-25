const photo = document.querySelector("#iroha-photo");
const playback = document.querySelector("#playback");
const official = "https://www.cho-kaguyahime.com/assets/img/character/";
const slides = ["character_1main.webp", "character_1main_2.webp", "character_1main_3.webp"]
  .map((file) => official + file);
let index = 0;
let timer;

for (const source of slides.slice(1)) {
  const preload = new Image();
  preload.referrerPolicy = "no-referrer";
  preload.src = source;
}

function show(offset) {
  index = (index + offset + slides.length) % slides.length;
  photo.alt = "酒寄彩叶角色图 " + (index + 1) + " / " + slides.length;
  photo.src = slides[index];
}

function setPlaying(playing) {
  clearInterval(timer);
  timer = playing ? setInterval(() => show(1), 4500) : undefined;
  playback.textContent = playing ? "暂停" : "播放";
}

photo.addEventListener("error", () => {
  if (photo.getAttribute("src") === "hero.png") return;
  photo.alt = "以酒寄彩叶为灵感的月夜插画";
  photo.src = "hero.png";
});
if (photo.complete && !photo.naturalWidth) photo.dispatchEvent(new Event("error"));

document.querySelector("#previous").addEventListener("click", () => {
  show(-1);
  setPlaying(Boolean(timer));
});
document.querySelector("#next").addEventListener("click", () => {
  show(1);
  setPlaying(Boolean(timer));
});
playback.addEventListener("click", () => setPlaying(!timer));
setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
