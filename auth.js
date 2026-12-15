import { auth } from "./firebase-config.js";
import { GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { ensureUserDoc, toast } from "./common.js";
import { tx } from "./i18n.js";

const ref = new URLSearchParams(location.search).get("ref");
if (ref) localStorage.setItem("ref", ref.toUpperCase().slice(0, 20));
const go = () => (location.href = "dashboard.html");
const MSG = {
  "auth/invalid-credential": "a_e_cred", "auth/wrong-password": "a_e_cred", "auth/user-not-found": "a_e_cred", "auth/invalid-email": "a_e_cred",
  "auth/email-already-in-use": "a_e_exists", "auth/weak-password": "a_e_weak", "auth/network-request-failed": "a_e_net", "auth/too-many-requests": "a_e_many"
};
const fail = e => {
  if (e.code === "auth/popup-closed-by-user" || e.code === "auth/cancelled-popup-request") return;
  toast(MSG[e.code] ? tx(MSG[e.code]) : String(e.code || e.message).replace("auth/", "").replaceAll("-", " "));
};
// WhatsApp/Instagram jaise app ke andar ke browser mein Google login block hota hai
const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)/i.test(navigator.userAgent);

document.getElementById("google").onclick = async () => {
  if (inApp) return toast(tx("a_e_inapp"));
  try { const r = await signInWithPopup(auth, new GoogleAuthProvider()); await ensureUserDoc(r.user); go(); } catch (e) { fail(e); }
};
document.getElementById("form").onsubmit = async ev => {
  ev.preventDefault();
  const f = ev.target, btn = f.querySelector("button"), email = f.email.value.trim(), pw = f.password.value;
  btn.disabled = true;
  try {
    const reg = document.body.dataset.page === "register";
    const r = reg ? await createUserWithEmailAndPassword(auth, email, pw) : await signInWithEmailAndPassword(auth, email, pw);
    await ensureUserDoc(r.user, reg ? f.name.value.trim() : "");
    go();
  } catch (e) { fail(e); btn.disabled = false; }
};
const fg = document.getElementById("forgot");
if (fg) fg.onclick = async e => {
  e.preventDefault();
  const em = document.getElementById("form").email.value.trim();
  if (!em) return toast(tx("a_needemail"));
  try { await sendPasswordResetEmail(auth, em); toast(tx("a_resetsent")); } catch (x) { fail(x); }
};
