export const ADMIN_USER = "admin";
export const ADMIN_PASS_SHA256 = "a9bf06de41ede81164c7e48645732690f6c211081021d31944c36dcbe490ae66";
const SESSION_KEY = "haat.admin";

export async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function passwordMatches(username, password) {
  if (username !== ADMIN_USER) return false;
  const hash = await sha256(password);
  return hash === ADMIN_PASS_SHA256;
}

export function isSignedIn() {
  return sessionStorage.getItem(SESSION_KEY) === "1";
}

export function signIn() {
  sessionStorage.setItem(SESSION_KEY, "1");
}

export function signOut() {
  sessionStorage.removeItem(SESSION_KEY);
}
