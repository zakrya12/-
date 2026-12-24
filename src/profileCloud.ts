const SUPABASE_URL = "https://qcaruxtvelvbbtcfxduo.supabase.co";
const SUPABASE_KEY = "sb_publishable_sAf50i-nUMVjrvpTm19srg_a4C8H7ca";
const SESSION_KEY = "kingdom_auth_session";

export type CloudSession = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: { id: string; email?: string; phone?: string };
};

function saveSession(session: CloudSession | null) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else localStorage.removeItem(SESSION_KEY);
}
function readSession(): CloudSession | null {
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    return value?.access_token && value?.refresh_token && value?.user?.id ? value : null;
  } catch { return null; }
}
export async function consumeAuthRedirect(): Promise<CloudSession | null> {
  if (location.hash.includes("access_token=")) {
    const params = new URLSearchParams(location.hash.slice(1));
    const access_token = params.get("access_token") || "";
    const refresh_token = params.get("refresh_token") || "";
    if (access_token && refresh_token) {
      const expires = Number(params.get("expires_in") || 3600);
      const response = await fetch(SUPABASE_URL + "/auth/v1/user", {
        headers: { apikey: SUPABASE_KEY, authorization: "Bearer " + access_token },
      });
      if (!response.ok) throw new Error("تعذر التحقق من جلسة الحساب.");
      const user = await response.json();
      const session = { access_token, refresh_token, expires_at: Date.now() + expires * 1000, user };
      saveSession(session);
      history.replaceState({}, document.title, location.pathname + location.search);
      return session;
    }
  }
  return readSession();
}
async function refreshSession(session: CloudSession): Promise<CloudSession> {
  if (session.expires_at > Date.now() + 60_000) return session;
  const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "content-type": "application/json" },
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  const data = await response.json();
  if (!response.ok) { saveSession(null); throw new Error(data.msg || data.message || "انتهت الجلسة، سجّل الدخول مجددًا."); }
  const next = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Date.now() + Number(data.expires_in || 3600) * 1000, user: data.user };
  saveSession(next);
  return next;
}
export async function cloudRequest(path: string, init: RequestInit = {}) {
  let session = readSession();
  if (!session) throw new Error("سجّل الدخول أولًا.");
  session = await refreshSession(session);
  const run = (token: string) => fetch(SUPABASE_URL + path, {
    ...init,
    headers: {
      apikey: SUPABASE_KEY,
      authorization: "Bearer " + token,
      "content-type": "application/json",
      ...(init.headers || {}),
    },
  });
  let response = await run(session.access_token);
  if (response.status === 401) {
    saveSession({ ...session, expires_at: 0 });
    session = await refreshSession({ ...session, expires_at: 0 });
    response = await run(session.access_token);
  }
  const raw = await response.text();
  let data: any = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) throw new Error(data?.message || data?.msg || data?.hint || "تعذر الاتصال بحساب اللاعب.");
  return data;
}
export async function signIn(email: string, password: string) {
  const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
    method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.msg || data.message || "تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور.");
  const session = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Date.now() + Number(data.expires_in || 3600) * 1000, user: data.user };
  saveSession(session);
  return session;
}
export async function signUp(email: string, password: string) {
  const response = await fetch(SUPABASE_URL + "/auth/v1/signup", {
    method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email, password, data: { game: "kingdom-of-gems" } }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.msg || data.message || "تعذر إنشاء الحساب.");
  if (data.access_token && data.refresh_token) {
    const session = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Date.now() + Number(data.expires_in || 3600) * 1000, user: data.user };
    saveSession(session);
    return { session, confirmationRequired: false };
  }
  return { session: null, confirmationRequired: true };
}
export async function resetPassword(email: string) {
  const response = await fetch(SUPABASE_URL + "/auth/v1/recover?redirect_to=" + encodeURIComponent(location.origin + location.pathname), {
    method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" },
    body: JSON.stringify({ email }),
  });
  if (!response.ok) { const data = await response.json(); throw new Error(data.msg || data.message || "تعذر إرسال رابط الاستعادة."); }
}
export async function sendPhoneCode(phone: string) {
  const response = await fetch(SUPABASE_URL + "/auth/v1/otp", {
    method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" },
    body: JSON.stringify({ phone, create_user: true }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || "تعذر إرسال رمز الهاتف. تأكد من تفعيل SMS في Supabase.");
}
export async function verifyPhoneCode(phone: string, token: string): Promise<CloudSession> {
  const response = await fetch(SUPABASE_URL + "/auth/v1/verify", {
    method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" },
    body: JSON.stringify({ phone, token, type: "sms" }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.msg || data.message || data.error_description || "رمز التحقق غير صحيح أو انتهت صلاحيته.");
  if (!data.access_token || !data.refresh_token || !data.user?.id) throw new Error("لم تكتمل جلسة الهاتف. حاول إرسال رمز جديد.");
  const session: CloudSession = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: Date.now() + Number(data.expires_in || 3600) * 1000, user: data.user };
  saveSession(session);
  return session;
}
export async function signOut() {
  const session = readSession();
  if (session) await fetch(SUPABASE_URL + "/auth/v1/logout", { method: "POST", headers: { apikey: SUPABASE_KEY, authorization: "Bearer " + session.access_token } }).catch(() => {});
  saveSession(null);
}
export function currentSession() { return readSession(); }

export async function updatePassword(password: string) {
  let session = readSession();
  if (!session) throw new Error("انتهت جلسة استعادة كلمة المرور. افتح الرابط مرة أخرى.");
  session = await refreshSession(session);
  const response = await fetch(SUPABASE_URL + "/auth/v1/user", {
    method: "PUT",
    headers: { apikey: SUPABASE_KEY, authorization: "Bearer " + session.access_token, "content-type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.msg || data.message || "تعذر تحديث كلمة المرور.");
}
