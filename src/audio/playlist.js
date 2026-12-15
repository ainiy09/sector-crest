// Случайный порядок фоновой музыки.
const skMusicFiles = skContent.music;
function Yp() {
  if (!skMusicFiles.length) return {setWave() {}, setPlaying() {}, reset() {}, track: () => ""};
  const media = new Audio();
  media.preload = "metadata";
  media.volume = .34;
  let bag = [],
    current = -1,
    playing = false,
    failures = 0;
  function choose() {
    if (!bag.length) {
      bag = skMusicFiles.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.random() * (i + 1) | 0;
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.at(-1) === current) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]];
    }
    current = bag.pop();
    media.src = skMusicFiles[current].file;
    ie.music.title = skMusicFiles[current].name;
  }
  function start() {
    if (!playing) return;
    if (current < 0) choose();
    media.play().catch(() => {});
  }
  media.addEventListener("ended", () => {
    failures = 0;
    choose();
    if (playing) start();
  });
  media.addEventListener("error", () => {
    failures++;
    if (failures < skMusicFiles.length) {
      choose();
      if (playing) start();
    }
  });
  return {
    setWave() {},
    setPlaying(on) {
      playing = !!on;
      if (on) start();else media.pause();
    },
    reset() {
      media.pause();
      bag = [];
      playing = false;
      choose();
    },
    track: () => current < 0 ? "" : skMusicFiles[current].name
  };
}
