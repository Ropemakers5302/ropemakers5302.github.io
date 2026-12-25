const photo = document.querySelector("#iroha-photo");
const descriptions = [
  "酒寄彩叶穿着校服坐在甜点旁",
  "酒寄彩叶的狐耳造型，周围点缀红色爱心",
  "酒寄彩叶手持键盘的彩色肖像",
  "酒寄彩叶与其他角色的群像插画",
];

function startCarousel() {
  const frames = descriptions.map((alt, index) => {
    const image = new Image();
    image.src = "iroha-" + (index + 1) + ".png";
    return { image, alt };
  });
  let current = 0;

  setInterval(() => {
    for (let step = 1; step < frames.length; step++) {
      const index = (current + step) % frames.length;
      const { image, alt } = frames[index];
      if (!image.naturalWidth) continue;
      photo.src = image.src;
      photo.alt = alt;
      current = index;
      break;
    }
  }, 4500);
}

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  if (photo.complete) startCarousel();
  else photo.addEventListener("load", startCarousel, { once: true });
}
