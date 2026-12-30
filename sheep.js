/* 양 그림. 색은 style.css의 --wool, --wool-line, --face로 정합니다. */
const Sheep = (() => {
  // 동그라미를 둘러 세워 복슬복슬한 털을 만듭니다.
  function wool(cx, cy, rx, ry, count, r, line) {
    const puffs = Array.from({ length: count }, (_, i) => {
      const a = (2 * Math.PI * i) / count - Math.PI / 2;
      return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
    });
    const layer = (extra, cls) => `<g class="${cls}"><ellipse cx="${cx}" cy="${cy}" rx="${rx + extra}" ry="${ry + extra}"/>` +
      puffs.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r + extra}"/>`).join("") + "</g>";
    return layer(line, "wool-line") + layer(0, "wool");
  }

  function svg(viewBox, body, className) {
    const box = document.createElement("template");
    box.innerHTML = `<svg class="${className}" viewBox="${viewBox}" aria-hidden="true">${body}</svg>`;
    return box.content.firstChild;
  }

  // 첫 화면: 쪽지를 물고 있는 양
  const letter = () => svg("0 0 200 164",
    `<g class="face"><rect x="70" y="124" width="12" height="36" rx="6"/><rect x="118" y="124" width="12" height="36" rx="6"/></g>` +
    wool(100, 80, 56, 38, 13, 20, 2) +
    `<g class="face"><ellipse cx="64" cy="72" rx="16" ry="7.5" transform="rotate(-16 64 72)"/>` +
    `<ellipse cx="136" cy="72" rx="16" ry="7.5" transform="rotate(16 136 72)"/><ellipse cx="100" cy="82" rx="27" ry="32"/></g>` +
    `<g class="wool"><circle cx="84" cy="54" r="12"/><circle cx="100" cy="49" r="14"/><circle cx="116" cy="54" r="12"/></g>` +
    `<g class="eyes"><circle cx="89" cy="82" r="3.6"/><circle cx="111" cy="82" r="3.6"/></g>` +
    `<g class="letter"><rect x="75" y="102" width="50" height="33" rx="4"/><path d="M77 105l23 17 23-17"/></g>`,
    "sheep");

  // 동그란 공개 화면: 털 안에 이름이 들어가는 작은 양
  const small = () => svg("0 0 100 100",
    wool(50, 58, 30, 27, 12, 11, 1.8) +
    `<g class="face"><ellipse cx="35" cy="17" rx="8" ry="4" transform="rotate(-14 35 17)"/>` +
    `<ellipse cx="65" cy="17" rx="8" ry="4" transform="rotate(14 65 17)"/><ellipse cx="50" cy="21" rx="12" ry="14"/></g>` +
    `<g class="wool tuft"><circle cx="43" cy="9" r="5.5"/><circle cx="50" cy="7" r="6.5"/><circle cx="57" cy="9" r="5.5"/></g>` +
    `<g class="eyes"><circle cx="45.5" cy="21" r="1.9"/><circle cx="54.5" cy="21" r="1.9"/></g>`,
    "sheep");

  return { letter, small };
})();
