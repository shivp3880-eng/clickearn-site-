import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Firebase Console > Project settings > Your apps > Web app
export const firebaseConfig = {
  apiKey: "AIzaSyAj2F9C0ru9a0OzfQTa1KgwiBk-W88OMPM",
  authDomain: "click-earn-india-c9f0c.firebaseapp.com",
  projectId: "click-earn-india-c9f0c",
  storageBucket: "click-earn-india-c9f0c.firebasestorage.app",
  messagingSenderId: "56962745525",
  appId: "1:56962745525:web:564ee9bd75a183f1d96afc",
  measurementId: "G-20YEG0T7H2"
};

// Balanced economy:
// - Low enough so you don't lose money on low CPM days
// - High enough so users still feel progress
// 100 points = ₹1
export const SETTINGS = {
  pointsPerRupee: 100,   // 100 points = ₹1
  adReward: 8,           // ~₹0.08 per ad (safe for low CPM)
  adSeconds: 15,
  dailyBonus: 40,        // daily check-in ~₹0.40
  spinsPerDay: 9999,  // unlimited (ad every 2 spins in earn.html)        // more spins, but each needs an ad
  quizPerCorrect: 6,     // 5 questions ≈ ₹0.30 if all correct
  minWithdraw: 150,
  adminEmail: "dookai79@gmail.com"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
