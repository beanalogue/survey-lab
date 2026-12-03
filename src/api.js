// 백엔드(Apps Script 웹앱) 호출 클라이언트
// 빌드할 때 esbuild define 으로 실제 배포 URL 이 들어간다.
export const DEFAULT_BACKEND_URL =
  typeof __BACKEND_URL__ !== "undefined" ? __BACKEND_URL__ : "";

const OVERRIDE_KEY = "snrlab.survey.backend";

export function backendUrl() {
  try {
    const saved = localStorage.getItem(OVERRIDE_KEY);
    if (saved) return saved;
  } catch (e) {}
  return DEFAULT_BACKEND_URL || "";
}

export function setBackendUrl(url) {
  try {
    if (url) localStorage.setItem(OVERRIDE_KEY, url);
    else localStorage.removeItem(OVERRIDE_KEY);
  } catch (e) {}
}

export class ApiError extends Error {
  constructor(code, message) {
    super(message || code);
    this.code = code;
  }
}

export async function api(action, payload = {}, { timeoutMs = 20000 } = {}) {
  const url = backendUrl();
  if (!url) throw new ApiError("NO_BACKEND", "백엔드 주소가 설정되지 않았습니다.");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, ...payload }),
      redirect: "follow",
      signal: ctrl.signal,
    });
  } catch (err) {
    throw new ApiError(
      err && err.name === "AbortError" ? "TIMEOUT" : "NETWORK",
      "응답 서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요."
    );
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new ApiError(
      "BAD_RESPONSE",
      "응답 서버가 예상한 형식으로 답하지 않았습니다. (HTTP " + res.status + ")"
    );
  }
  if (!data || data.ok !== true) {
    throw new ApiError(
      (data && data.code) || "SERVER_ERROR",
      (data && data.message) || "요청을 처리하지 못했습니다."
    );
  }
  return data;
}

export const ADMIN_KEY_STORAGE = "snrlab.survey.adminKey";
