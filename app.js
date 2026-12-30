const LEVEL_NAMES = { easy: "쉬움", normal: "중간", hard: "어려움" };
const PRIZE = "현금 5만원";
const RANKS = [
  { rank: 1, text: "내 마니또를 맞히고, 나는 안 들켰어요" },
  { rank: 2, text: "내 마니또를 맞혔지만, 나도 들켰어요" },
  { rank: 3, text: "내 마니또를 못 맞혔지만, 나는 안 들켰어요" },
  { rank: 4, text: "내 마니또를 못 맞히고, 나는 들켰어요" },
];
const rankOf = (right, caught) => (right ? (caught ? 2 : 1) : caught ? 4 : 3);
const app = document.getElementById("app");

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k in el && k !== "style") el[k] = v;
    else el.setAttribute(k, v);
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

function show(...children) {
  app.replaceChildren(...children.flat().filter((c) => c != null && c !== false));
  window.scrollTo(0, 0);
}

const [year, month, day] = DATA.date.split("-").map(Number);
const dateLabel = `${month}월 ${day}일`;
const isRevealDay = () => DATA.demo || Date.now() >= new Date(year, month - 1, day).getTime();

const missionList = (missions) => h("ul", { className: "missions" }, missions.map((m) => h("li", {},
  h("span", { className: "day" }, m.day, h("span", { className: `level ${m.level}` }, LEVEL_NAMES[m.level])),
  h("span", { className: "text" }, m.text))));

const fakeBox = (fake, hint) => h("div", { className: "fake" },
  h("p", { className: "day" }, "훼이크 미션"),
  h("p", {}, h("strong", {}, fake.targets.join(", ")), `에게 ${hint}`),
  h("p", { className: "text" }, fake.text));

/* ---------- 첫 화면 ---------- */

function homeScreen() {
  const slot = h("div");
  const buttons = DATA.names.map((name, i) => h("button", {
    type: "button", className: "name", "aria-pressed": "false",
    onclick: () => {
      buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      slot.replaceChildren(pinForm(i));
      slot.querySelector("input").focus();
    },
  }, name));

  const guessText = h("p");
  const guessButton = h("button", { type: "button", className: "btn", onclick: () => guessScreen() }, "마니또 맞히기");
  function updateGate() {
    guessButton.disabled = !isRevealDay();
    guessText.textContent = isRevealDay()
      ? "모두 모였나요? 휴대폰 하나를 돌려 가며 각자 자기 마니또를 맞혀 보세요."
      : `${dateLabel}에 다 같이 모이면 열 수 있어요.`;
  }
  updateGate();
  document.onvisibilitychange = updateGate; // 켜 둔 채로 공개일이 되어도 열리게

  show(
    DATA.demo && h("p", { className: "demo" }, "연습판이에요. 진짜 추첨 결과가 아니에요."),
    Sheep.letter(),
    h("h1", { className: "center" }, "박가네 마니또"),
    h("p", { className: "center" }, "내 이름을 누르고 번호를 넣으면 비밀 쪽지가 열려요."),
    h("div", { className: "names" }, buttons),
    slot,
    h("section", {}, h("h2", {}, "마니또 공개"),
      h("p", {}, "내 마니또를 맞히고, 나는 들키지 않으면 ", h("strong", {}, "1등"), "! 상금은 ", h("strong", {}, PRIZE), "이에요."),
      guessText, guessButton),
  );
}

function pinForm(index) {
  const name = DATA.names[index];
  const pin = h("input", { id: "pin", className: "pin", type: "password", inputMode: "numeric", autocomplete: "off", maxLength: 4 });
  const error = h("p", { className: "error", role: "alert" });
  const button = h("button", { className: "btn" }, "내 쪽지 열기");
  async function submit(e) {
    e.preventDefault();
    if (!/^\d{4}$/.test(pin.value)) {
      error.textContent = "전달받은 숫자 4자리를 넣어 주세요.";
      return pin.focus();
    }
    error.textContent = "";
    button.disabled = true;
    const note = await Lock.openNote(DATA, index, pin.value);
    if (!button.isConnected) return; // 여는 동안 다른 이름을 눌렀음
    if (note) return missionScreen(note);
    button.disabled = false;
    error.textContent = `${name}의 번호가 아니에요. 다시 확인해 주세요.`;
    pin.value = "";
    pin.focus();
  }
  return h("form", { className: "field", onsubmit: submit },
    h("label", { htmlFor: "pin" }, `${name}의 번호 4자리`), pin, error, button);
}

/* ---------- 내 쪽지 ---------- */

function missionScreen(note) {
  document.onvisibilitychange = () => { if (document.hidden) homeScreen(); };
  show(
    h("div", { className: "note open" },
      h("p", {}, `${note.name}의 비밀 상대는`),
      h("h1", { className: "to" }, note.target),
      missionList(note.missions),
      fakeBox(note.fake, "일부러 티 나게 해 보세요. 이틀 중 아무 때나 괜찮아요.")),
    h("p", { style: "margin-top:20px" }, `하루에 하나씩, 들키지 않고 해 보세요. 정답은 ${dateLabel}에 공개해요.`),
    h("button", { type: "button", className: "btn", onclick: homeScreen }, "쪽지 접기"),
    h("p", { className: "soft small", style: "margin-top:12px" }, "다른 앱으로 나가면 쪽지가 저절로 접혀요."),
  );
}

/* ---------- 마니또 맞히기: 각자 자기 마니또 고르기 ---------- */

function guessScreen(guesses = []) {
  document.onvisibilitychange = null;
  const i = guesses.length;
  const who = DATA.names[i];
  const pick = async (name) => {
    const next = [...guesses, name];
    if (next.length < DATA.names.length) return guessScreen(next);
    circleScreen(next, await Lock.openAnswers(DATA));
  };
  show(
    h("p", { className: "soft" }, `${DATA.names.length}명 중 ${i + 1}번째`),
    h("h1", {}, `${who} 차례예요`),
    h("p", {}, `휴대폰을 ${who}에게 넘겨 주세요. 나를 몰래 챙겨 준 마니또는 누구였을까요? 혼자 보고 골라 주세요.`),
    h("div", { className: "names" }, DATA.names.filter((x) => x !== who).map((name) =>
      h("button", { type: "button", className: "name", onclick: () => pick(name) }, name))),
    h("button", {
      type: "button", className: "btn plain", style: "margin-top:28px",
      onclick: () => (i ? guessScreen(guesses.slice(0, -1)) : homeScreen()),
    }, i ? "앞사람 다시 고르기" : "처음으로"),
  );
}

/* ---------- 정답: 동그랗게 이어지는 마니또 ---------- */

function circleScreen(guesses, answers, allOpen = false) {
  const n = DATA.names.length;
  // chain[k]의 마니또가 chain[k + 1]이고, 마지막은 처음으로 돌아옵니다.
  const chain = [DATA.names[0]];
  const steps = [];
  for (let k = 0; k < n; k++) {
    const who = chain[k];
    const manito = answers.find((a) => a.target === who);
    const guess = guesses[DATA.names.indexOf(who)];
    steps.push({ who, manito: manito.name, missions: manito.missions, fake: manito.fake, guess, right: guess === manito.name });
    if (k < n - 1) chain.push(manito.name);
  }

  const RADIUS = 39; // 화면 너비에 대한 %
  const at = (k, r = RADIUS) => {
    const angle = (2 * Math.PI * k) / n - Math.PI / 2;
    return [50 + r * Math.cos(angle), 50 + r * Math.sin(angle)];
  };
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("aria-hidden", "true");
  // 마니또에서 상대 쪽으로 화살표를 그립니다.
  const arrows = steps.map((_, k) => {
    const [x1, y1] = at((k + 1) % n), [x2, y2] = at(k);
    const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    const gap = 12.2, tipX = x2 - ux * gap, tipY = y2 - uy * gap;
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", `M${x1 + ux * gap} ${y1 + uy * gap}L${tipX} ${tipY}` +
      `M${tipX - ux * 3 - uy * 2.4} ${tipY - uy * 3 + ux * 2.4}L${tipX} ${tipY}L${tipX - ux * 3 + uy * 2.4} ${tipY - uy * 3 - ux * 2.4}`);
    svg.append(path);
    return path;
  });
  const nodes = chain.map((_, k) => {
    const [x, y] = at(k);
    return h("button", {
      type: "button", className: "node", disabled: true, style: `left:${x}%;top:${y}%`,
      "aria-label": "아직 모르는 사람", onclick: () => showCard((k + n - 1) % n),
    }, Sheep.small(), h("span", {}, "?"));
  });

  const title = h("h1");
  const score = h("div", { className: "score" });
  const next = h("button", { type: "button", className: "btn" });
  const card = h("div", { "aria-live": "polite" });
  let opened = 0;

  function reveal(k) {
    nodes[k].querySelector("span").textContent = chain[k];
    nodes[k].removeAttribute("aria-label");
    nodes[k].classList.add("known");
  }
  function showCard(k) {
    const s = steps[k];
    nodes.forEach((node, j) => node.classList.toggle("now", j === (k + 1) % n));
    arrows.forEach((a, j) => a.classList.toggle("now", j === k));
    card.replaceChildren(h("div", { className: "note open" },
      h("p", {}, `${s.who}의 마니또는`),
      h("h2", { className: "to" }, s.manito),
      h("p", { className: "mark" }, s.right ? `${s.who}의 정답! 마니또가 들켰어요` : `${s.who}의 예상은 ${s.guess}. 마니또는 안 들켰어요`),
      missionList(s.missions),
      fakeBox(s.fake, "한 건 훼이크였어요.")));
  }
  function update() {
    const right = steps.slice(0, opened).filter((s) => s.right).length;
    score.replaceChildren(h("strong", {}, String(right)), "명 맞힘");
    if (opened < n) {
      title.textContent = "마니또를 이어 볼까요?";
      next.textContent = `${chain[opened]}의 마니또 공개`;
    } else {
      title.textContent = "모두 하나로 이어졌어요";
      next.textContent = "순위 보기";
    }
  }
  const openNext = () => {
    const k = opened++;
    if (k < n - 1) reveal(k + 1);
    arrows[k].classList.add("on");
    nodes[(k + 1) % n].disabled = false; // 누르면 그 사람이 한 미션을 다시 볼 수 있음
    showCard(k);
    update();
  };
  next.addEventListener("click", () => (opened < n ? openNext() : rankScreen(guesses, answers, steps)));

  reveal(0);
  update();
  while (allOpen && opened < n) openNext();
  show(title,
    h("p", {}, "화살표는 몰래 챙겨 준 방향이에요. 이름을 누르면 그 사람의 미션을 다시 볼 수 있어요."),
    h("div", { className: "circle" }, svg, nodes, score), next, card);
}

/* ---------- 순위 ---------- */

function rankScreen(guesses, answers, steps) {
  const people = DATA.names.map((name) => ({
    name,
    rank: rankOf(
      steps.find((s) => s.who === name).right, // 내 마니또를 맞혔나
      steps.find((s) => s.manito === name).right, // 내 상대가 나를 맞혔나
    ),
  }));
  show(
    h("h1", {}, "순위를 발표합니다"),
    h("ol", { className: "ranks" }, RANKS.map(({ rank, text }) => {
      const names = people.filter((p) => p.rank === rank).map((p) => p.name);
      if (!names.length && rank !== 1) return null;
      return h("li", { className: rank === 1 ? "first" : "" },
        h("p", { className: "place" }, `${names.length > 1 ? "공동 " : ""}${rank}등`),
        h("p", { className: "winners" }, names.join(", ") || "아무도 없어요"),
        h("p", {}, text),
        rank === 1 && names.length > 0 && h("p", { className: "prize" }, `상금 ${PRIZE}`));
    })),
    h("button", { type: "button", className: "btn plain", onclick: () => circleScreen(guesses, answers, true) }, "정답 다시 보기"),
    h("button", { type: "button", className: "btn plain", onclick: homeScreen }, "처음으로"),
  );
}

homeScreen();
