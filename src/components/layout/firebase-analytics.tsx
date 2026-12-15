"use client";

import { useEffect } from "react";

const firebaseConfig = {
  apiKey: "AIzaSyC4tVT_pbNjEC0g4Z9Qyx16BrcGw6ZsrbQ",
  authDomain: "boutique-product-catalogue.firebaseapp.com",
  projectId: "boutique-product-catalogue",
  storageBucket: "boutique-product-catalogue.firebasestorage.app",
  messagingSenderId: "351893889991",
  appId: "1:351893889991:web:b9e421e250579669456fe2",
  measurementId: "G-HMV8ZWN6SW",
};

async function startAnalytics() {
  const { getAnalytics, isSupported } = await import("firebase/analytics");
  if (!(await isSupported())) return;

  const { initializeApp } = await import("firebase/app");
  getAnalytics(initializeApp(firebaseConfig));
}

export function FirebaseAnalytics() {
  useEffect(() => {
    void startAnalytics().catch((error: unknown) => {
      console.warn("Firebase Analytics could not initialize.", error);
    });
  }, []);

  return null;
}
