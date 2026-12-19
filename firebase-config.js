import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyAj2F9C0ru9a0OzfQTa1KgwiBk-W88OMPM",
  authDomain: "click-earn-india-c9f0c.firebaseapp.com",
  projectId: "click-earn-india-c9f0c",
  storageBucket: "click-earn-india-c9f0c.firebasestorage.app",
  messagingSenderId: "56962745525",
  appId: "1:56962745525:web:564ee9bd75a183f1d96afc",
  measurementId: "G-20YEG0T7H2"
};

export const SETTINGS = {
  pointsPerRupee: 100,
  adReward: 8,
  adSeconds: 15,
  dailyBonus: 40,
  spinsPerDay: 9999,
  quizPerCorrect: 6,
  minWithdraw: 150,
  adminEmail: "dookai79@gmail.com"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Keep user logged in after closing browser / tab (like normal apps)
setPersistence(auth, browserLocalPersistence).catch(() => {});
