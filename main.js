"use strict";
{
const $ = id => document.getElementById(id);
const all = q => [...document.querySelectorAll(q)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Steam and Discord: the addresses come from links.js. Until Steam has one, the Discord is the main button. */
const links = window.LINKS || {};
for (const e of all("[data-when]")) e.hidden = (e.dataset.when === "steam") !== Boolean(links.steam);
for (const e of all("[data-need]")) e.hidden = !links[e.dataset.need];
const soon = {
  steam: "The Steam page isn’t up yet. It will open right here.",
  discord: "The Discord isn’t open yet. It will open right here.",
};
let hush;
const tell = text => {
  $("toast").textContent = text;
  $("toast").classList.add("on");
  clearTimeout(hush);
  hush = setTimeout(() => $("toast").classList.remove("on"), 3200);
};
for (const a of all("[data-link]")) {
  const kind = a.dataset.link, url = links[kind];
  if (kind === "email") { a.href = `mailto:${url}`; a.textContent = url; continue; }
  /* On a phone it opens in the same tab: the browsers inside other apps often block new ones. */
  if (url) { a.href = url; a.rel = "noopener"; if (matchMedia("(hover: hover)").matches) a.target = "_blank"; continue; }
  a.setAttribute("role", "button");
  a.tabIndex = 0;
  a.addEventListener("click", () => tell(soon[kind]));
  a.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tell(soon[kind]); }
  });
}

/* First screen: scrolling brings the bridge down behind the squad. */
const hero = document.querySelector(".hero"), pick = q => hero.querySelector(q);
const far = [...hero.querySelectorAll(".far")], smoke = pick(".smoke"), haze = pick(".haze");
const squad = pick(".squad"), logo = pick(".logo"), beat = pick(".beat"), intro = pick(".intro");
const step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/* Where the view leans, from -1 to 1. The mouse or the tilt of a phone sets the goal, and `near` is the extra zoom a phone needs to move further. */
const lean = { x: 0, y: 0, near: 0 }, goal = { x: 0, y: 0, near: 0 };
const wide = matchMedia("(min-aspect-ratio: 2/1)");
let waiting = false, seen = true, drift = false;
const draw = () => {
  waiting = false;
  const p = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight - innerHeight)));
  document.getElementById("top").classList.toggle("on", p > .55);
  seen = p < 1;
  smoke.style.opacity = step(.2, .46, p);
  haze.style.opacity = .85 * step(.16, .32, p) * (1 - step(.34, .62, p));
  logo.style.opacity = 1 - step(.06, .3, p);
  beat.style.opacity = step(.32, .48, p);
  intro.style.opacity = 1 - step(.04, .2, p);
  intro.style.visibility = p > .2 ? "hidden" : "visible";
  if (calm) return;
  const shake = step(.18, .3, p) * (1 - step(.3, .44, p)) * 5;
  for (const f of far) f.style.transform = `translate(${-lean.x * 6 + Math.sin(p * 260) * shake}px,${-lean.y * 4 + Math.cos(p * 310) * shake}px) scale(${1.02 + .03 * lean.near + .07 * p})`;
  squad.style.transform = `translate(${-lean.x * 20}px,${-lean.y * 10 - 6 * lean.near}px) scale(${1.03 + .08 * lean.near + (wide.matches ? .1 : .24) * p})`;
  logo.style.transform = `translate(${-lean.x * 11}px,calc(${-p * 60}vh - ${lean.y * 7}px))`;
  beat.style.transform = `translateY(${(1 - step(.32, .62, p)) * 40}px)`;
};
const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
addEventListener("scroll", ask, { passive: true });
addEventListener("resize", ask);
draw();

/* On a phone the view drifts by itself until the phone says how it is held, and then leans with it. What counts is the turn away from how it is usually held, and that follows slowly. */
function tilt() {
  const Turn = window.DeviceOrientationEvent, button = $("tilt");
  drift = true;
  if (!Turn) return;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], hold = v => Math.max(-1, Math.min(1, v));
  let right, up, held, then = 0;
  const turn = e => {
    if (e.beta === null || e.gamma === null || !seen) return;
    drift = false;
    const [a, b, g] = [e.alpha || 0, e.beta, e.gamma].map(d => d * Math.PI / 180);
    const [sa, ca, sb, cb, sg, cg] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(g), Math.cos(g)];
    const x = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg], y = [-cb * sa, ca * cb, sb];
    const out = [cg * sa * sb + ca * sg, sa * sg - ca * cg * sb, cb * cg];
    const angle = (screen.orientation ? screen.orientation.angle : window.orientation || 0) * Math.PI / 180;
    const now = performance.now(), blend = Math.min(1, (now - then) / 9000);
    if (!right || angle !== held || now - then > 1000) { right = x; up = y; held = angle; }
    else { right = right.map((v, i) => v + (x[i] - v) * blend); up = up.map((v, i) => v + (y[i] - v) * blend); }
    then = now;
    const h = dot(out, right), v = dot(out, up), c = Math.cos(angle), s = Math.sin(angle);
    goal.x = hold(-(h * c - v * s) / .26); goal.y = hold((h * s + v * c) / .26); goal.near = 1;
  };
  const listen = () => addEventListener("deviceorientation", turn);
  listen();
  if (!Turn.requestPermission) return;
  /* Apple only lets a page read the tilt after a tap and a yes, so on an iPhone that is an extra behind a small button. */
  const answer = said => { button.hidden = true; if (said === "granted") { removeEventListener("deviceorientation", turn); listen(); } };
  Turn.requestPermission().then(answer, () => { button.hidden = false; });
  button.addEventListener("click", () => Turn.requestPermission().then(answer, () => { button.hidden = true; }));
}

/* Embers over the bridge. They stand still when nobody can see them. */
if (!calm) {
  const can = $("ash"), c = can.getContext("2d");
  let w, h, bits = [], last = 0;
  const make = any => ({
    x: Math.random() * w, y: any ? Math.random() * h : h + 10, r: .6 + Math.random() * 2.1,
    v: 14 + Math.random() * 46, s: Math.random() * 6.3, hot: Math.random() < .6,
  });
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    w = can.clientWidth; h = can.clientHeight;
    can.width = w * d; can.height = h * d; c.setTransform(d, 0, 0, d, 0, 0);
    bits = Array.from({ length: Math.round(Math.min(90, w / 11)) }, () => make(true));
  };
  const fly = now => {
    requestAnimationFrame(fly);
    if (!seen || document.hidden) { last = now; return; }
    const t = Math.min(.05, (now - last) / 1000); last = now;
    c.clearRect(0, 0, w, h);
    for (const b of bits) {
      b.y -= b.v * t; b.s += t; b.x += (14 + Math.sin(b.s * 1.7) * 20) * t;
      if (b.y < -10 || b.x > w + 10) Object.assign(b, make(false), { x: Math.random() * w * 1.1 - w * .1 });
      c.globalAlpha = (b.hot ? .9 : .5) * (.55 + .45 * Math.sin(b.s * 3));
      c.fillStyle = b.hot ? "#ffb066" : "#2a1a14";
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, 6.3); c.fill();
    }
    if (drift) { goal.x = Math.sin(now / 1900) * .8; goal.y = Math.sin(now / 2700) * .6; goal.near = 1; }
    for (const k in lean) if (Math.abs(goal[k] - lean[k]) > .002) { lean[k] += (goal[k] - lean[k]) * Math.min(1, t * 7); ask(); }
    can.style.transform = `translate(${-lean.x * 34 * lean.near}px,${-lean.y * 20 * lean.near}px)`;
  };
  size(); addEventListener("resize", size); requestAnimationFrame(fly);
  if (matchMedia("(hover: hover)").matches) hero.addEventListener("pointermove", e => { goal.x = e.clientX / innerWidth * 2 - 1; });
  else tilt();
}

/* The body camera plays while it is on the screen. */
new IntersectionObserver(([e]) => {
  const v = $("cam");
  if (e.isIntersecting && !calm) { v.src ||= innerWidth * devicePixelRatio > 1400 && innerWidth > 900 ? "video/bodycam-1080.mp4" : "video/bodycam.mp4"; v.play().catch(() => {}); } else v.pause();
}, { threshold: .25 }).observe($("cam"));

new IntersectionObserver(([e]) => {
  const v = $("inside");
  if (e.isIntersecting && !calm) { v.src ||= "video/anatomy.mp4"; v.play().catch(() => {}); } else v.pause();
}, { threshold: .25 }).observe($("inside"));

/* Co-op: one officer lights up for each player. Where they stand in the picture is in percent. */
const crew = [
  { x: 14.7, y: 14.5 }, { x: 40, y: 19.3 }, { x: 60.6, y: 15 }, { x: 78.4, y: 20.5 },
];
const alone = [
  "You lead, and the computer plays the other three.",
  "One friend, two officers of the computer, and 15% more infected.",
  "Two friends and 30% more infected, with more of them on their feet at once.",
  "A full team and 45% more infected. Nobody can blame the computer now.",
];
$("lineup").innerHTML = '<img class="dim" src="img/team-1920.webp" srcset="img/team-1080.webp 1080w, img/team-1920.webp 1920w" width="1920" height="1080" loading="lazy" alt="Four officers in front of Marrow Court at night">'
  + crew.map(o => `<img class="lit" src="img/team-1920.webp" srcset="img/team-1080.webp 1080w, img/team-1920.webp 1920w" loading="lazy" alt="" style="--strip:radial-gradient(15% 62% at ${o.x}% 56%,#000 62%,#0000)"><b style="left:${o.x}%;top:${o.y}%"></b>`).join("");
$("count").innerHTML = crew.map((_, i) => `<button type="button" aria-label="${i + 1} ${i ? "players" : "player"}">${i + 1}</button>`).join("");
const lit = all("#lineup .lit"), names = all("#lineup b"), seats = all("#count button");
let arriving = 0;
const join = n => {
  lit.forEach((l, i) => l.classList.toggle("on", i < n));
  names.forEach((b, i) => { b.classList.toggle("on", i < n); b.textContent = i >= n ? "Computer" : i ? `Friend ${i}` : "You"; });
  seats.forEach((b, i) => b.setAttribute("aria-pressed", i === n - 1));
  $("crew").textContent = alone[n - 1];
};
seats.forEach((b, i) => b.addEventListener("click", () => { clearInterval(arriving); join(i + 1); }));
join(calm ? 4 : 1);
const arrive = new IntersectionObserver(([e]) => {
  if (!e.isIntersecting || calm) return;
  arrive.disconnect();
  let n = 1;
  arriving = setInterval(() => { join(++n); if (n === 4) clearInterval(arriving); }, 650);
}, { threshold: .3 });
arrive.observe($("lineup"));

/* No menu with "Save video as", and no download button in the player. */
for (const v of all("video, .player")) v.addEventListener("contextmenu", e => e.preventDefault());

/* The trailer. */
$("go").addEventListener("click", () => {
  const v = $("clip");
  $("go").hidden = true; v.controls = true; v.classList.add("on");
  v.play().catch(() => {}); v.focus();
});
/* The line about the build steps aside for the end card. In full screen only the video shows, so there it is a caption. */
const END_CARD = 6.5;
const stamp = () => {
  const v = $("clip"), over = v.duration - v.currentTime < END_CARD;
  $("footage").classList.toggle("off", over);
  $("stamped").track.mode = document.fullscreenElement === v && !over ? "showing" : "disabled";
};
for (const e of ["timeupdate", "seeked", "play"]) $("clip").addEventListener(e, stamp);
document.addEventListener("fullscreenchange", stamp);

/* Bitten or clean? */
const people = [
  { bite: true, on: "First in line. Says it’s nothing.", at: "A ring of teeth on the back of the hand." },
  { bite: false, on: "A surgeon from the hospital, two days without sleep.", at: "Three thin lines on the forearm. That’s a scratch, not a bite." },
  { bite: true, on: "A nurse, who has been checking everybody else.", at: "On the neck, right under the hair." },
  { bite: true, on: "Last one. The bus driver is honking.", at: "On the calf, right below the shorts." },
];
const look = $("look"), boxes = [...$("line").children];
let who = 0, sent = [], near = false;
const show = name => {
  look.poster = `img/${name}.webp`; look.src = `video/${name}.mp4`;
  if (near) look.play().catch(() => {});
};
const call = () => {
  $("stamp").hidden = true; $("choose").hidden = false; $("after").hidden = true;
  $("told").textContent = people[who].on;
  boxes.forEach((b, i) => b.classList.toggle("now", i === who));
  show(`check-${who + 1}`);
};
const judge = bitten => {
  const p = people[who], right = bitten === p.bite;
  sent.push({ bitten, bite: p.bite });
  boxes[who].className = right ? "good" : "bad";
  $("stamp").textContent = p.bite ? "Bitten" : "Clean";
  $("stamp").classList.toggle("ok", !p.bite); $("stamp").hidden = false;
  $("told").textContent = p.at + (right ? " Good eye." : p.bite ? " And now it’s on the bus." : " You tied up a healthy surgeon.");
  $("choose").hidden = true; $("after").hidden = false;
  $("next").textContent = who < 3 ? "Next in line" : "See who made it";
  $("wish").hidden = true;
  show(`close-${who + 1}`);
  $("next").focus({ preventScroll: true });
};
const finish = () => {
  const missed = sent.filter(s => s.bite && !s.bitten).length, tied = sent.some(s => !s.bite && s.bitten);
  $("stamp").hidden = true;
  look.pause(); look.removeAttribute("src"); look.load();
  look.poster = missed ? "img/gym-1920.webp" : "img/bite-check-1920.webp";
  $("told").textContent = missed
    ? `You let ${["", "one", "two", "all three"][missed]} of them through. By midnight the shelter was gone.`
    : tied ? "Nobody turned. But the surgeon would have been useful." : "Four out of four. The buses leave, and nobody on them turns.";
  $("next").textContent = "Check them again"; $("wish").hidden = false;
};
$("clean").addEventListener("click", () => judge(false));
$("bitten").addEventListener("click", () => judge(true));
$("next").addEventListener("click", () => {
  if (who < 3) { who++; call(); }
  else if (sent.length === 4 && $("wish").hidden) finish();
  else { who = 0; sent = []; boxes.forEach(b => { b.className = ""; }); call(); }
});
boxes[0].classList.add("now");
new IntersectionObserver(([e]) => {
  near = e.isIntersecting;
  if (near && !look.src && !sent.length) look.src = "video/check-1.mp4";
  if (near && look.src) look.play().catch(() => {}); else look.pause();
}, { rootMargin: "200px" }).observe(look);

/* The map. Places are in pixels of the game's map, which is 3000 by 2000. */
const places = [
  ["Mercy County General", 560, 520, "waiting-room", "Get the samples from intensive care, and stop the first patient."],
  ["Alder Point High School", 2480, 1455, "bite-check", "Find who is bitten before the lights go out."],
  ["Marrow Court", 1140, 1255, "marrow", "Search three floors, then seal the building."],
  ["Maple Row", 720, 1520, "maple", "A plane came down here. Search the houses before the fire does."],
  ["Harlan Bridge", 1520, 716, "bridge", "Hold the bridge until the last bus is across."],
  ["Exchange Station", 1810, 1050, "subway", "A train full of people never arrived. Walk the tunnel."],
  ["Channel 6", 1290, 330, "channel6", "Somebody is still on the air. Bring them down."],
];
$("pins").innerHTML = places.map(([n, x, y], i) =>
  `<button type="button" id="pin-${i}" aria-label="${n}" style="left:${x / 30}%;top:${y / 20}%"><svg viewBox="0 0 60 60" style="rotate:${i * 47}deg"><path d="M44 9C31 1 10 7 6 25 2 45 20 57 36 53 52 49 59 32 51 18 46 9 34 4 22 8"/></svg></button>`).join("");
const pins = [...$("pins").children];
let spot = 0;
const go = i => {
  spot = (i + places.length) % places.length;
  const [n, , , img, job] = places[spot];
  $("shot").src = `img/${img}-960.webp`; $("shot").alt = `${n} in the game`;
  $("place").textContent = n; $("job").textContent = job;
  pins.forEach((p, k) => p.setAttribute("aria-pressed", k === spot));
};
pins.forEach((p, i) => p.addEventListener("click", () => go(i)));
$("back").addEventListener("click", () => go(spot - 1));
$("on").addEventListener("click", () => go(spot + 1));
go(0);

/* Day 1 and day 14. */
const rooms = $("rooms"), day = $("day");
rooms.innerHTML = [["hospital-0", "The hospital waiting room"], ["hospital-1", "The staff kitchen of the hospital"], ["school-0", "The gym of the high school"], ["school-1", "The school cafeteria"]]
  .map(([f, n]) => `<div class="room"><img src="img/day-${f}-1.webp" width="810" height="1440" loading="lazy" alt="${n} on day 1"><img src="img/day-${f}-14.webp" width="810" height="1440" loading="lazy" alt="The same room on day 14"></div>`).join("");
day.addEventListener("input", () => rooms.style.setProperty("--x", `${day.value}%`));

/* The playtest list. Kit keeps the addresses. links.js has the number of its form, which is no secret. */
if (links.playtest) {
  const form = $("join"), mail = $("mail"), heard = $("heard"), send = form.querySelector("button");
  form.action = `https://app.kit.com/forms/${links.playtest}/subscriptions`;
  const say = (words, good) => {
    heard.textContent = words;
    heard.classList.toggle("good", !!good);
    mail.setAttribute("aria-invalid", !good && !!words);
  };
  mail.addEventListener("input", () => say(""));
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (send.disabled) return;
    if (!mail.value.trim() || !mail.checkValidity()) {
      say(mail.value.trim() ? "That doesn’t look like an email address." : "Write your email on the line first.");
      return mail.focus();
    }
    send.disabled = true;
    say("Sending…", true);
    try {
      const answer = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      const told = await answer.json();
      // Kit wants to see first that this is no robot, and shows its own page for that.
      if (told.status === "quarantined" && told.url) return void (location.href = told.url);
      if (!answer.ok || told.status !== "success") throw new Error(told.status);
      $("listed").hidden = false;
      mail.readOnly = send.hidden = true;
      say("Almost done. Click the button in the email we just sent you, and you’re on the list. Can’t see it? Look in your spam folder and mark it as not spam.", true);
    } catch (e) {
      // The answer could not be read. The plain way always works, and ends on Kit's own page.
      if (e instanceof TypeError && navigator.onLine) return void form.submit();
      send.disabled = false;
      say("That didn’t go through. Try again in a minute.");
    }
  });
}
}
