import * as configuration from "../api-config.js";
const { apiUrl } = configuration;

const prefix = "lumina:" + location.pathname + ":";
const sessionKey = prefix + "session";
const flowKey = prefix + "login";

async function request(path, options) {
  if (!apiUrl) throw new Error("Сервис входа ещё не подключён.");
  const response = await fetch(apiUrl.replace(/\/$/, "") + path, options);
  if (!response.ok) {
    const error = new Error("Не удалось выполнить вход.");
    error.status = response.status;
    throw error;
  }
  return response.json();
}

function post(path, body) {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function encode(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function beginLogin() {
  const { client_id, redirect_uri } = await request("/auth/config");
  const verifier = encode(crypto.getRandomValues(new Uint8Array(32)));
  const state = encode(crypto.getRandomValues(new Uint8Array(32)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  // Canonical Pages URL may differ from the current path (e.g. /index.html).
  const callbackKey = "lumina:" + new URL(redirect_uri).pathname + ":login";
  sessionStorage.setItem(callbackKey, JSON.stringify({ state, verifier }));
  const query = new URLSearchParams({
    client_id, redirect_uri, response_type: "code", scope: "openid profile",
    state, code_challenge: encode(new Uint8Array(digest)), code_challenge_method: "S256",
  });
  location.assign("https://oauth.telegram.org/auth?" + query);
}

export async function authenticate() {
  if (configuration.localKey) {
    const result = await request("/auth/local", {
      method: "POST",
      headers: { "X-Local-Key": configuration.localKey },
    });
    sessionStorage.setItem(sessionKey, result.token);
    return result.user;
  }
  const url = new URL(location.href);
  const params = url.searchParams;
  const initData = window.Telegram?.WebApp?.initData;
  let result;
  if (initData) {
    result = await post("/auth/mini-app", { init_data: initData });
  } else if (params.has("code") || params.has("error")) {
    const flow = JSON.parse(sessionStorage.getItem(flowKey));
    sessionStorage.removeItem(flowKey);
    const code = params.get("code");
    const state = params.get("state");
    for (const key of ["code", "state", "error", "error_description", "iss"]) params.delete(key);
    history.replaceState(null, "", url);
    if (!flow || state !== flow.state || !code) throw new Error("Вход не завершён.");
    result = await post("/auth/website", { code, verifier: flow.verifier });
  } else {
    const token = sessionStorage.getItem(sessionKey);
    if (!token) return null;
    try {
      return await request("/me", { headers: { Authorization: "Bearer " + token } });
    } catch (error) {
      if (error.status !== 401) throw error;
      sessionStorage.removeItem(sessionKey);
      return null;
    }
  }
  sessionStorage.setItem(sessionKey, result.token);
  return result.user;
}
