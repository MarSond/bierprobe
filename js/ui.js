/* Bausteine: Kronkorken, Glas, Bilder, Hinweise, Teilen/Kopieren */
const BOT =
  '<svg viewBox="0 0 40 100" class="bot" aria-hidden="true"><path d="M15 4h10v18c0 6 9 10 9 22v48c0 3-2 5-5 5H11c-3 0-5-2-5-5V44c0-12 9-16 9-22Z"/><rect x="6" y="52" width="28" height="22" class="botl"/></svg>';
/* Kronkorken in leichter Schrägansicht: geriffelter Rand (Schürze) unten, gewölbter Deckel oben */
const CAP = (() => {
  let d = "";
  const N = 210;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2,
      w = 1 + 0.055 * Math.cos(a * 21);
    d += (i ? "L" : "M") + (50 + 45 * w * Math.cos(a)).toFixed(2) + " " + (57 + 34 * w * Math.sin(a)).toFixed(2);
  }
  return d + "Z";
})();
const PLEATS = (() => {
  let d = "";
  for (let k = 0; k < 21; k++) {
    const a = (k / 21) * Math.PI * 2 + Math.PI / 21;
    if (Math.sin(a) < 0.12) continue;
    d += `M${(50 + 38 * Math.cos(a)).toFixed(1)} ${(45 + 28 * Math.sin(a)).toFixed(1)}L${(50 + 44.5 * Math.cos(a)).toFixed(1)} ${(57 + 33.5 * Math.sin(a)).toFixed(1)}`;
  }
  return d;
})();
const capSvg = (n) =>
  `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${CAP}" class="cp"/><path d="${PLEATS}" class="cpl"/><ellipse cx="50" cy="45" rx="38" ry="28" class="cd"/><ellipse cx="50" cy="45" rx="31" ry="22.5" class="ci"/><path d="M24 37a30 22 0 0 1 22-12" class="chl"/><text x="50" y="54" text-anchor="middle" class="cn" transform="translate(0 9) scale(1 .84)">${n}</text></svg>`;
let gid = 0;
const GL = (f, cls = "") => {
  const id = ++gid;
  return `<svg class="gl ${cls}" viewBox="0 0 120 190" aria-hidden="true"><defs><clipPath id="c${id}"><path d="M16 10H104L93 180H27Z"/></clipPath><linearGradient id="g${id}" x1="0" x2="1"><stop offset="0" stop-color="#d98200"/><stop offset=".45" stop-color="#ffc53d"/><stop offset="1" stop-color="#c97400"/></linearGradient></defs><g clip-path="url(#c${id})"><rect width="120" height="190" class="glbg"/><g class="lvl" style="transform:translateY(${(170 * (1 - f)).toFixed(1)}px);opacity:${f > 0 ? 1 : 0}"><rect y="10" width="120" height="190" fill="url(#g${id})"/>${[24, 42, 60, 76, 92].map((x, i) => `<circle class="bub" cx="${x}" cy="190" r="${1.6 + (i % 3)}" style="animation-delay:${(i * 0.5).toFixed(1)}s"/>`).join("")}<path class="foam" d="M-30 6q7.5-9 15 0t15 0t15 0t15 0t15 0t15 0t15 0t15 0t15 0t15 0t15 0V22H-30Z"/></g></g><path d="M16 10H104L93 180H27Z" class="glo"/><path d="M28 24L35 164" class="glh"/></svg>`;
};
const pic = (b) => {
  const s = imgSrc(b && b.img);
  return s ? `<img src="${s}" alt="" loading="lazy">` : BOT;
};
const bn = (b) => b.name || "Bier #" + b.nr;
const dot = (c) => `<i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${col(c)}"></i>`;
const link = () => location.href.split("#")[0] + "#" + topic;
const emptyV = (h, p, act, lab) =>
  `<div class="card empty">${GL(0)}<h3>${h}</h3><p>${p}</p>${act ? `<button class="btn amber" data-act="${act}">${lab}</button>` : ""}</div>`;

let tt,
  undoFn = null;
function toast(m, ms = 2600, lab, fn) {
  const t = $("#toast");
  t.textContent = m;
  undoFn = fn || null;
  if (lab) {
    const b = document.createElement("button");
    b.className = "linkbtn";
    b.dataset.act = "undo";
    b.textContent = lab;
    t.append(b);
  }
  t.hidden = false;
  clearTimeout(tt);
  tt = setTimeout(() => {
    t.hidden = true;
    undoFn = null;
  }, ms);
}
function arm(key, el, fn, lab) {
  if (armed === key) {
    armed = null;
    if (el.dataset.o != null) {
      el.innerHTML = el.dataset.o;
      el.classList.remove("armed");
      delete el.dataset.o;
    }
    fn();
    return;
  }
  armed = key;
  el.dataset.o = el.innerHTML;
  el.textContent = lab || "Sicher? Nochmal tippen";
  el.classList.add("armed");
  setTimeout(() => {
    if (armed === key) {
      armed = null;
      if (el.isConnected) {
        el.innerHTML = el.dataset.o;
        el.classList.remove("armed");
      }
    }
  }, 3000);
}
async function copyIt(text, msg) {
  try {
    await navigator.clipboard.writeText(text);
    toast(msg || "Kopiert");
    return;
  } catch (e) {}
  try {
    const t = document.createElement("textarea");
    t.value = text;
    t.setAttribute("readonly", "");
    t.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(t);
    t.select();
    t.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    t.remove();
    if (ok) {
      toast(msg || "Kopiert");
      return;
    }
  } catch (e) {}
  toast("Kopieren ging nicht – bitte „Teilen“ nutzen");
}
async function shareIt(text, url) {
  const full = url ? text + "\n" + url : text;
  try {
    if (navigator.share) {
      await navigator.share({ title: "Die große Bierprobe", text: full });
      return;
    }
  } catch (e) {
    if (e && e.name === "AbortError") return;
  }
  copyIt(full, "Kopiert – jetzt in die Gruppe einfügen");
}
