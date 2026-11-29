/* Sync über ntfy: gebündelt senden, empfangen, Verbindung selbst heilen */
let saveT = 0;
const saveE = () => {
  clearTimeout(saveT);
  saveT = setTimeout(() => lsS(LK("E"), JSON.stringify(E)), 300);
};
const DG = { sent: 0, recv: 0, lastEvt: 0, lastMsg: 0, lastSend: 0, err: "", errAt: 0, reconn: 0, n429: 0 };
let lastId = lsG(LK("lid")) || "";
function apply(m) {
  if (!m || typeof m.k !== "string" || !KRE.test(m.k)) return false;
  const t = +m.t || 0,
    d = String(m.d || "").slice(0, 12),
    o = E[m.k];
  if (o && (o.t > t || (o.t === t && o.d >= d))) return false;
  E[m.k] = { v: m.v && typeof m.v === "object" ? m.v : null, t, d };
  if (m.k === "m:cats") CATS = cats();
  return true;
}
const out = new Map();
try {
  for (const m of JSON.parse(lsG(LK("out")) || "[]")) if (m && m.k) out.set(m.k, m);
} catch (e) {}
const saveOut = () => lsS(LK("out"), JSON.stringify([...out.values()]));
let flushing = false;
const dErr = (e) => {
  DG.err = e;
  DG.errAt = Date.now();
};
/* Bündeln: alle anstehenden Änderungen gehen gemeinsam in eine Nachricht (max. ~3,9 KB) */
const enc = new TextEncoder(),
  bytes = (x) => enc.encode(x).length;
let flT = 0;
function queue(m, now) {
  out.set(m.k, m);
  saveOut();
  clearTimeout(flT);
  if (now) flush();
  else flT = setTimeout(flush, 900);
  head();
}
async function flush() {
  clearTimeout(flT);
  if (flushing) return;
  flushing = true;
  let back = 4000;
  while (out.size) {
    const batch = [];
    let size = 8;
    for (const m of out.values()) {
      const n = bytes(JSON.stringify(m)) + 1;
      if (batch.length && size + n > 3900) break;
      batch.push(m);
      size += n;
    }
    const body = batch.length === 1 ? JSON.stringify(batch[0]) : JSON.stringify({ b: batch });
    try {
      const r = await fetch(NT + topic, { method: "POST", body });
      if (r.status === 429) {
        let j = {};
        try {
          j = await r.json();
        } catch (e) {}
        DG.n429++;
        dErr("429 " + (j.error || "zu viele Anfragen"));
        net = /daily|quota/i.test(j.error || "") ? "quota" : "slow";
        head();
        await sleep(net === "quota" ? 60000 : back);
        back = Math.min(back * 1.5, 30000);
        continue;
      }
      if (!r.ok) {
        dErr("HTTP " + r.status);
        throw 0;
      }
      for (const m of batch) if (out.get(m.k) === m) out.delete(m.k);
      saveOut();
      back = 4000;
      DG.sent++;
      DG.lastSend = Date.now();
      if (net === "slow" || net === "off" || net === "quota") net = es && es.readyState === 1 ? "live" : "conn";
      head();
    } catch (e) {
      if (!DG.err || Date.now() - DG.errAt > 5000) dErr("Senden fehlgeschlagen (offline?)");
      net = "off";
      head();
      await sleep(6000);
    }
  }
  flushing = false;
  head();
}
function send(k, v) {
  const m = { k, v, t: Date.now(), d: dev };
  apply(m);
  saveE();
  queue(m, /^(m:show|m:round|s:)/.test(k));
  soon();
}
const tm = {};
function sendSoon(k, v, ms = 8000) {
  const m = { k, v, t: Date.now(), d: dev };
  apply(m);
  saveE();
  clearTimeout(tm[k]);
  tm[k] = setTimeout(() => {
    delete tm[k];
    queue({ k, v: E[k].v, t: E[k].t, d: dev });
  }, ms);
  head();
}
function flushNow() {
  for (const k of Object.keys(tm)) {
    clearTimeout(tm[k]);
    delete tm[k];
    if (E[k]) out.set(k, { k, v: E[k].v, t: E[k].t, d: dev });
  }
  if (out.size) {
    saveOut();
    flush();
  }
}
function onMsg(o) {
  if (!o || typeof o !== "object") return;
  DG.lastEvt = Date.now();
  if (o.event && o.event !== "message") return;
  if (typeof o.message !== "string") return;
  if (typeof o.id === "string" && /^[A-Za-z0-9]{6,20}$/.test(o.id)) {
    lastId = o.id;
    lsS(LK("lid"), lastId);
  }
  let m;
  try {
    m = JSON.parse(o.message);
  } catch (x) {
    return;
  }
  DG.recv++;
  DG.lastMsg = Date.now();
  const list = m && Array.isArray(m.b) ? m.b.slice(0, 80) : [m];
  let ch = false;
  for (const x of list)
    if (apply(x)) {
      ch = true;
      if (x.k === "m:show") checkShow();
      if (x.k === "m:round") onRound();
      if (x.k[0] === "s") spIn(x.k);
    }
  if (ch) {
    saveE();
    soon();
  }
}
/* Verbindung, die sich selbst heilt: Handys kappen Streams beim Sperren still und heimlich.
   Ein Wächter merkt, wenn länger nichts kam (ntfy schickt alle 45 s ein Lebenszeichen), und verbindet neu –
   mit "seit der letzten Nachricht", damit nichts verloren geht. */
let rcT = 0,
  rcBack = 2000;
function connect() {
  clearTimeout(rcT);
  try {
    es && es.close();
  } catch (e) {}
  try {
    es = new EventSource(NT + topic + "/sse?since=" + (lastId || "all"));
    DG.lastEvt = Date.now();
    es.onopen = () => {
      rcBack = 2000;
      DG.lastEvt = Date.now();
      if (net !== "quota") net = "live";
      head();
    };
    es.onmessage = (e) => {
      let o;
      try {
        o = JSON.parse(e.data);
      } catch (x) {
        return;
      }
      onMsg(o);
    };
    es.addEventListener("keepalive", () => {
      DG.lastEvt = Date.now();
      if (net === "conn") net = "live";
      head();
    });
    es.addEventListener("open", () => {
      DG.lastEvt = Date.now();
    });
    es.onerror = () => {
      if (net !== "quota") net = navigator.onLine ? "conn" : "off";
      head();
      if (es.readyState === 2) {
        dErr("Verbindung abgebrochen");
        rcT = setTimeout(reconnect, rcBack);
        rcBack = Math.min(rcBack * 2, 30000);
      }
    };
  } catch (e) {
    net = "off";
    dErr("Live-Verbindung nicht möglich");
  }
}
function reconnect() {
  DG.reconn++;
  connect();
}
setInterval(() => {
  if (document.visibilityState === "visible" && Date.now() - DG.lastEvt > 75000) reconnect();
}, 10000);
addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") flushNow();
  else {
    if (Date.now() - DG.lastEvt > 25000) reconnect();
    if (out.size) flush();
  }
});
addEventListener("pagehide", flushNow);
addEventListener("pageshow", (e) => {
  if (e.persisted) reconnect();
});
addEventListener("online", () => {
  reconnect();
  if (out.size) flush();
});
function soon() {
  if (!rq)
    rq = setTimeout(() => {
      rq = 0;
      render();
    }, 40);
}
