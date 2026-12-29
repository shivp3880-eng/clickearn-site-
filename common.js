import { auth, db, SETTINGS } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc, setDoc, increment, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const today = () => new Date().toLocaleDateString("en-CA");
export const toINR = p => (p / SETTINGS.pointsPerRupee).toFixed(2);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const fmtDate = t => t?.toDate ? t.toDate().toLocaleDateString("en-IN") : "-";

export function toast(msg) {
  let t = document.getElementById("toast");
  if (!t) { t = document.createElement("div"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.style.display = "block";
  clearTimeout(t._t); t._t = setTimeout(() => t.style.display = "none", 3000);
}

export function requireUser(cb) {
  onAuthStateChanged(auth, u => u ? cb(u) : (location.href = "login.html"));
}
export async function logout() { await signOut(auth); location.href = "index.html"; }

export async function ensureUserDoc(user, name) {
  const ref = doc(db, "users", user.uid);
  if ((await getDoc(ref)).exists()) return;
  await setDoc(ref, {
    name: String(name || user.displayName || user.email.split("@")[0]).trim().slice(0, 60),
    email: user.email,
    refCode: "CEI" + Math.random().toString(36).slice(2, 8).toUpperCase(),
    referredBy: String(localStorage.getItem("ref") || "").slice(0, 20),
    points: 0, todayPoints: 0, todayDate: today(), lastCheckin: 0, spinDate: "", spinCount: 0, quizDate: "", earned: 0, tasks: 0,
    createdAt: serverTimestamp()
  });
  setDoc(doc(db, "stats", "global"), { totalUsers: increment(1) }, { merge: true }).catch(() => {});
}

// Profile photo (Google) ya naam ke initials dikhata hai
export function paintAvatar(el, u, name) {
  if (!el) return;
  const n = (name || u.displayName || u.email || "U").trim();
  el.textContent = (n.split(/\s+/).map(w => w[0]).join("").slice(0, 2) || "U").toUpperCase();
  if (u.photoURL) {
    const im = new Image(); im.referrerPolicy = "no-referrer"; im.alt = "";
    im.onload = () => { el.textContent = ""; el.appendChild(im); };
    im.src = u.photoURL;
  }
}

// ===== Phone preferences (Settings se badalte hain, har page par lagte hain) =====
export const pref = {
  get(k, dflt) { try { const v = localStorage.getItem("ce_pref_" + k); return v === null ? dflt : v === "1"; } catch (e) { return dflt; } },
  set(k, v) { try { localStorage.setItem("ce_pref_" + k, v ? "1" : "0"); } catch (e) {} applyPrefs(); }
};
export function applyPrefs() {
  if (!document.body) return;
  document.body.classList.toggle("ce-big", pref.get("bigtext", false));
  document.body.classList.toggle("ce-lite", pref.get("lite", false));
}
export function buzz(ms) { if (pref.get("vibrate", true) && navigator.vibrate) { try { navigator.vibrate(ms || 40); } catch (e) {} } }
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", applyPrefs);
else applyPrefs();

// ===== Help Chat: sirf ClickEarnIndia website ke sawalon ke jawab =====
const CHAT_QA = [
  [/withdraw|paisa|paise|upi|payment|nikal|cash/, "Paise nikalne ke liye neeche Wallet par jao. Minimum ₹150 (15,000 points) chahiye. UPI ID dalo, request bhej do — payment UPI par aayega aur Gmail par bhi khabar milegi."],
  [/point.*(rate|kitna|rupee)|100 point|rate/, "100 points = ₹1. Matlab 15,000 points par ₹150 ka withdrawal hoga."],
  [/spin/, "Spin Earn page par hai. Har 2 spin ke baad ek chhota ad dekhna padta hai, fir agle spin khul jate hain. Spin unlimited hai."],
  [/ad.*(nahi|nhi|band|chal)|ad nahi|ads/, "Ad na khule to: 1) Page refresh karo. 2) Ad dekho dabao, agar bada 'Ad kholo' button aaye to use dabao. 3) Browser mein pop-up allow karo. 4) Kabhi-kabhi ad company ke paas ad nahi hota, thodi der baad phir try karo — tab tak survey/game se points kamao."],
  [/survey|offer|game.*point|points nahi aaye|points nhi/, "Survey/offer poora karne ke baad points aane mein kuch minute lag sakte hain, kabhi company check karke der se deti hai. Settings mein 'Meri Activity' mein dikhega. Adhoora chhoda survey par points nahi milte."],
  [/quiz/, "Quiz Earn page par hai, roz 5 sawal. Har sahi jawab par points milte hain."],
  [/check.?in|daily|bonus/, "Daily check-in Home page par hai. Roz ek baar dabao, bonus points milenge. 24 ghante baad phir milega."],
  [/password|login|account.*(nahi|band)|bhool/, "Password bhool gaye to login page par 'Forgot password' se Gmail par reset link aayega. Settings mein bhi 'Password reset email bhejo' option hai. Apna password/OTP kisi ko mat do — hum kabhi nahi mangte."],
  [/refer|dost|invite|share/, "Home page par tumhara referral link hai. WhatsApp par doston ko bhejo, woh us link se join karega to uska account tumhare code se jud jayega."],
  [/ban|block/, "Ek aadmi ka ek hi account rakho. Bot, auto-clicker, VPN ya galat tareeke se points lene par account ban ho sakta hai."],
  [/kitna.*(time|der)|kab.*(aayega|milega)/, "Withdrawal request ke baad payment check karke bheja jata hai. Paid hone par Gmail par mail aayega."],
  [/namaste|hello|hi|hey/, "Namaste! Main sirf ClickEarnIndia website ke baare mein madad kar sakta hoon. Withdrawal, points, spin, ad ya survey — jo poochna hai poochho."],
];
export function openHelpChat() {
  let box = document.getElementById("ceChat");
  if (box) { box.hidden = false; return; }
  box = document.createElement("div"); box.id = "ceChat";
  box.innerHTML =
    '<div class="ce-chat-head"><b>Help Chat</b><small>Sirf website ke sawal</small>' +
    '<button type="button" id="ceChatX" aria-label="Band karo">✕</button></div>' +
    '<div class="ce-chat-body" id="ceChatBody"></div>' +
    '<div class="ce-chat-chips">' +
    ["Paise kaise nikalu?", "Ad nahi chal raha", "Spin kaise chalta hai?", "Survey ke points nahi aaye", "100 points kitne rupee?"]
      .map(q => '<button type="button" class="ce-chip">' + q + "</button>").join("") + "</div>" +
    '<form class="ce-chat-form" id="ceChatForm"><input id="ceChatIn" placeholder="Apna sawal likho…" autocomplete="off">' +
    '<button type="submit">Bhejo</button></form>';
  document.body.appendChild(box);
  const body = box.querySelector("#ceChatBody");
  const add = (text, me) => {
    const d = document.createElement("div");
    d.className = "ce-msg" + (me ? " me" : ""); d.textContent = text;
    body.appendChild(d); body.scrollTop = body.scrollHeight;
  };
  const answer = q => {
    const s = q.toLowerCase();
    for (const [re, a] of CHAT_QA) if (re.test(s)) return a;
    return "Main sirf ClickEarnIndia website ke baare mein jawab de sakta hoon — withdrawal, points, spin, ad, survey, quiz ya account ke baare mein poochho. Upar wale button bhi daba sakte ho.";
  };
  const ask = q => { if (!q.trim()) return; add(q, true); setTimeout(() => add(answer(q), false), 350); };
  add("Namaste! Website ke baare mein jo poochna hai, poochho.", false);
  box.querySelector("#ceChatX").onclick = () => { box.hidden = true; };
  box.querySelectorAll(".ce-chip").forEach(c => c.onclick = () => ask(c.textContent));
  box.querySelector("#ceChatForm").onsubmit = e => {
    e.preventDefault();
    const inp = box.querySelector("#ceChatIn"); ask(inp.value); inp.value = "";
  };
}
// Har app page par chat button (login/register par nahi)
if (document.body && document.body.classList.contains("app")) {
  const fab = document.createElement("button");
  fab.id = "ceChatFab"; fab.type = "button"; fab.setAttribute("aria-label", "Help Chat");
  fab.innerHTML = '<span class="mi">chat</span>';
  fab.onclick = openHelpChat;
  document.body.appendChild(fab);
}

window.__ceReady = true;

// ===== Swipe se page badlo (YouTube jaisa slide) =====
(function () {
  const pages = ["dashboard.html", "earn.html", "withdraw.html", "settings.html"];
  const cur = location.pathname.split("/").pop();
  const idx = pages.indexOf(cur);
  if (idx < 0) return;
  let sx = 0, sy = 0, st = 0, tracking = false;
  document.addEventListener("touchstart", e => {
    const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); tracking = true;
  }, { passive: true });
  document.addEventListener("touchend", e => {
    if (!tracking || window.__ceNoSwipe) return;
    tracking = false;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (Date.now() - st > 800 || Math.abs(dx) < 60 || Math.abs(dy) > 80) return;
    if (e.target.closest && e.target.closest("input,textarea,select,canvas,#helpPanel,.bnav,.tabs")) return;
    const next = dx < 0 ? idx + 1 : idx - 1;
    if (next < 0 || next >= pages.length) return;
    location.href = pages[next];
  }, { passive: true });
})();

// ===== iOS 26 jaisa glass slide: golla ungli ke saath smoothly chalta hai =====
(function () {
  function glassBar(bar, items, onPick, currentIdx) {
    if (!bar || !items.length) return;
    bar.style.position = "relative";
    const pill = document.createElement("div");
    pill.className = "ce-pill";
    bar.appendChild(pill);
    bar.style.touchAction = "none";
    if (!document.getElementById("ceDragCss")) {
      const st = document.createElement("style"); st.id = "ceDragCss";
      st.textContent = "html body:not(#_):not(#__):not(#___) :is(.bnav,.tabs).ce-drag :is(a,.btn){background:transparent!important}";
      document.head.appendChild(st);
    }
    let hideT = 0;
    function reset() {
      down = false; clearTimeout(hideT); cancelAnimationFrame(raf);
      pill.classList.remove("on"); pill.style.opacity = ""; bar.classList.remove("ce-drag");
      const on = items.findIndex(el => el.classList.contains("on"));
      last = on < 0 ? currentIdx : on;
    }
    addEventListener("pageshow", reset);
    let down = false, targetX = 0, curX = 0, raf = 0, last = currentIdx;
    const center = i => { const r = items[i].getBoundingClientRect(), b = bar.getBoundingClientRect(); return r.left - b.left + r.width / 2; };
    const width = i => items[i].getBoundingClientRect().width;
    function place(x, i, animate) {
      pill.style.width = width(i) + "px";
      pill.style.transform = "translateX(" + (x - width(i) / 2) + "px)" + (down ? " scale(1.12)" : "");
      pill.style.opacity = "1";
    }
    function loop() {
      curX += (targetX - curX) * 0.35;
      if (Math.abs(targetX - curX) < 0.5) curX = targetX;
      place(curX, last);
      if (down || curX !== targetX) raf = requestAnimationFrame(loop);
    }
    function nearest(x) {
      let best = 0, bd = 1e9;
      items.forEach((el, i) => { const d = Math.abs(x - center(i)); if (d < bd) { bd = d; best = i; } });
      return best;
    }
    function move(clientX) {
      const b = bar.getBoundingClientRect();
      let x = clientX - b.left;
      x = Math.max(center(0), Math.min(center(items.length - 1), x));
      targetX = x;
      const i = nearest(x);
      if (i !== last) { last = i; if (navigator.vibrate) navigator.vibrate(6); }
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    bar.addEventListener("touchstart", e => {
      down = true; clearTimeout(hideT); pill.classList.add("on"); bar.classList.add("ce-drag");
      curX = center(last); targetX = curX;
      move(e.touches[0].clientX);
    }, { passive: true });
    bar.addEventListener("touchmove", e => { if (!down) return; e.preventDefault(); move(e.touches[0].clientX); }, { passive: false });
    const end = () => {
      if (!down) return; down = false;
      targetX = center(last); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      onPick(last);
      hideT = setTimeout(reset, 400);
    };
    bar.addEventListener("touchend", end, { passive: true });
    bar.addEventListener("touchcancel", end, { passive: true });
    // mouse bhi (computer par test ke liye)
    bar.addEventListener("mousedown", e => { down = true; clearTimeout(hideT); pill.classList.add("on"); bar.classList.add("ce-drag"); curX = center(last); move(e.clientX); });
    addEventListener("mousemove", e => { if (down) move(e.clientX); });
    addEventListener("mouseup", () => { if (down) end(); });
  }
  window.__ceGlassBar = glassBar;
  const nav = document.querySelector(".bnav");
  if (nav) {
    const links = [...nav.querySelectorAll("a")];
    const cur = Math.max(0, links.findIndex(a => a.classList.contains("on")));
    glassBar(nav, links, i => { const href = links[i].getAttribute("href"); if (href && !location.pathname.endsWith(href)) setTimeout(() => location.href = href, 180); }, cur);
  }
})();

// ===== Liquid glass click: paani jaisa ripple har jagah =====
(function () {
  document.addEventListener("touchstart", e => {
    const el = e.target.closest(".btn,.card,.bnav a,.tabs .btn,.srow,.qa,.chip");
    if (!el) return;
    const t = e.touches[0], r = el.getBoundingClientRect();
    const rip = document.createElement("span");
    rip.className = "ce-ripple";
    const size = Math.max(r.width, r.height) * 1.6;
    rip.style.width = rip.style.height = size + "px";
    rip.style.left = (t.clientX - r.left - size / 2) + "px";
    rip.style.top = (t.clientY - r.top - size / 2) + "px";
    if (getComputedStyle(el).position === "static") el.style.position = "relative";
    el.style.overflow = "hidden";
    el.appendChild(rip);
    setTimeout(() => rip.remove(), 650);
  }, { passive: true });
})();

// ===== Bottom bar hamesha screen par fix rakho =====
(function () {
  const nav = document.querySelector(".bnav");
  if (!nav) return;
  function fix() {
    nav.style.position = "fixed";
    nav.style.left = "50%";
    nav.style.transform = "translateX(-50%)";
    nav.style.zIndex = "9999";
    const vv = window.visualViewport;
    if (vv) {
      const hidden = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      nav.style.bottom = (14 + hidden) + "px";
    } else {
      nav.style.bottom = "14px";
    }
  }
  fix();
  addEventListener("scroll", fix, { passive: true });
  addEventListener("resize", fix);
  if (window.visualViewport) {
    visualViewport.addEventListener("resize", fix);
    visualViewport.addEventListener("scroll", fix);
  }
  setInterval(fix, 800);
})();
