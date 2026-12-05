import { initializeApp, getApps } from "firebase/app";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect,
  getRedirectResult, signOut
} from "firebase/auth";
import {
  getFirestore, initializeFirestore, persistentLocalCache,
  persistentMultipleTabManager, memoryLocalCache
} from "firebase/firestore";

// ── مدیر کل برنامه ──
export const SUPER = "nasirahmadrahmati19@gmail.com";
export const OWNER = SUPER;
export const WS = SUPER; // فقط برای سازگاری با نسخه قبلی؛ فضای کاری هر کاربر از پروفایل خوانده می‌شود

// اختیاری: برای ارسال ایمیل درخواست به جیمیل مدیر (web3forms.com)
export const WEB3FORMS_KEY = "PASTE_WEB3FORMS_KEY";
export const emailOn = !WEB3FORMS_KEY.startsWith("PASTE");

// ⚠️ این سه مقدار را از Firebase Console → Project settings → Your apps کپی کنید
// authDomain / projectId / storageBucket پروژه شما از قبل درست است
const firebaseConfig = {
  apiKey: "PASTE_API_KEY",
  authDomain: "gachsaran-badghis-app.firebaseapp.com",
  projectId: "gachsaran-badghis-app",
  storageBucket: "gachsaran-badghis-app.firebasestorage.app",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID"
};

export const configured = !firebaseConfig.apiKey.startsWith("PASTE");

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
