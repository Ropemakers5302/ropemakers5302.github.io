const photo = document.querySelector("#iroha-photo");
const portrait = photo.closest(".portrait");
const sourceLinks = portrait.querySelectorAll("a");
const first = { url: photo.src, alt: photo.alt, source: sourceLinks[0].href };
const frames = [
  first,
  {
    url: "https://contents.oricon.co.jp/upimg/news/2438000/2437430/20260219_162116_p_o_59761278.jpg",
    alt: "酒寄彩叶与辉夜穿着浴衣逛夏日祭",
    source: first.source,
  },
  {
    url: "https://static.promediateknologi.id/crop/0x0%3A0x0/1200x0/webp/photo/p1/294/2026/01/07/unnamed-2026-01-07T105010077-2138307304.jpg",
    alt: "酒寄彩叶拿着肩背式键盘，与辉夜站在祭典舞台上",
    source: "https://www.hops.id/hot/29416527906/film-anime-cosmic-princess-kaguya-siap-tayang-januari-2026-di-netflix-catat-sinopsis-dan-tanggal-rilisnya",
  },
];

for (const frame of frames) {
  frame.image = new Image();
  frame.image.referrerPolicy = "no-referrer";
  frame.image.src = frame.url;
}

let index = 0;
function show(frame) {
  photo.src = frame.url;
  photo.alt = frame.alt;
  for (const link of sourceLinks) link.href = frame.source;
}

function next() {
  for (let offset = 1; offset <= frames.length; offset++) {
    const candidate = (index + offset) % frames.length;
    if (!frames[candidate].image.naturalWidth) continue;
    index = candidate;
    show(frames[index]);
    return;
  }
}

photo.addEventListener("error", next);
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  setInterval(next, 4500);
}
