/* Grundwerte, kleine Helfer, Runde aus dem Link, Zustand dieses Geräts */
const DEFC = [
  ["Farbe", "Farbe, Klarheit"],
  ["Flaschendesign", "Etikett & Flasche"],
  ["Geschmack", "das Wichtigste"],
  ["Schaum & Kohlensäure", "Krone, Spritzigkeit"],
  ["Mundgefühl", "Körper, Abgang"],
  ["Wiederholbarkeit", "nochmal trinken?"],
].map(([n, h], i) => ({ id: "c" + i, n, h }));
const WORDS = ["–", "Plörre", "Naja", "Solide", "Lecker", "Göttlich"];
const COLORS = [
  "#d7301f",
  "#f5a300",
  "#2f6fd6",
  "#8a4fd1",
  "#1f9e8a",
  "#e0559b",
  "#7a4a22",
  "#ff7a1a",
  "#3b8fb0",
  "#b33a6b",
];
// Sync-Server (ntfy). Für einen eigenen Server nur diese Adresse ändern, z. B. "https://ntfy.example.de/".
const NT = "https://ntfy.sh/";
const $ = (s) => document.querySelector(s),
  main = $("#main");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const col = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : "#f5a300");
const imgSrc = (v) =>
  typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : "";
const rnd = (n) => {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return [...a].map((x) => "abcdefghijkmnpqrstuvwxyz23456789"[x & 31]).join("");
};
const f1 = (v) => (v == null ? "–" : v.toFixed(1).replace(".", ","));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lsG = (k) => {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  },
  lsS = (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  };

let topic = (location.hash.slice(1).match(/^bp-[a-z0-9]{8,24}$/) || [])[0];
if (!topic) {
  topic = "bp-" + rnd(12);
  try {
    history.replaceState(null, "", "#" + topic);
  } catch (e) {
    location.hash = topic;
  }
}
addEventListener("hashchange", () => location.reload());
const dev =
  lsG("bp_dev") ||
  (() => {
    const d = rnd(8);
    lsS("bp_dev", d);
    return d;
  })();
const LK = (k) => "bp_" + k + "_" + topic;
let E = {};
try {
  const c = JSON.parse(lsG(LK("E")) || "{}");
  if (c && typeof c === "object") E = c;
} catch (e) {}
let me = lsG(LK("me")) || "",
  tab = lsG(LK("tab")) || "",
  cur = lsG(LK("cur")) || "",
  tabChosen = !!tab;
let net = "conn",
  armed = null,
  editId = null,
  pendFile = null,
  saving = false,
  finRun = 0,
  showSeen = null,
  rq = 0,
  es = null;
