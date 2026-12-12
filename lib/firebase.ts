import { initializeApp, getApps } from "firebase/app";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect,
  getRedirectResult, signOut
} from "firebase/auth";
import {
  getFirestore, initializeFirestore, persistentLocalCache,
  persistentMultipleTabManager, memoryLocalCache
} from "firebase/firestore";

export const SUPER = "nasirahmadrahmati19@gmail.com";
export const OWNER = SUPER;
export const WS = SUPER;

export const WEB3FORMS_KEY = "";
export const emailOn = WEB3FORMS_KEY.length > 0;

const firebaseConfig = {
  apiKey: "AIzaSyAg7WgAMepgUUSKkbnhqSMNNrYWaTWL0_E",
  authDomain: "gachsaran-badghis-app.firebaseapp.com",
  projectId: "gachsaran-badghis-app",
  storageBucket: "gachsaran-badghis-app.firebasestorage.app",
  messagingSenderId: "1075257849264",
  appId: "1:1075257849264:web:54adbc1c731a00a1305275"
};

export const configured = true;

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);

function makeDb() {
  if (typeof window === "undefined") return getFirestore(app);
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    });
  } catch {
    try { return initializeFirestore(app, { localCache: memoryLocalCache() }); }
    catch { return getFirestore(app); }
  }
}
export const db = makeDb();

export async function googleSignIn() {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: "select_account" });
  try {
    await signInWithPopup(auth, p);
  } catch (e: any) {
    const c = e?.code || "";
    if (c === "auth/popup-blocked" || c === "auth/operation-not-supported-in-this-environment" || c === "auth/cancelled-popup-request") {
      await signInWithRedirect(auth, p);
    } else throw e;
  }
}
export { getRedirectResult, signOut };
