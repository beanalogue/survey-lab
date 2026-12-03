import React, { useEffect, useMemo, useState } from "react";
import { ADMIN_KEY_STORAGE, api, backendUrl, setBackendUrl } from "./api.js";

const TEMPLATE = {
  title: "새 설문",
  description: "",
  showTitle: false,
  showProgressBar: "top",
  progressBarType: "pages",
  completeText: "응답 제출",
  pages: [
    {
      name: "page1",
      title: "설문",
      elements: [
        { type: "text", name: "name", title: "이름", isRequired: true },
        {
          type: "radiogroup",
          name: "q1",
          title: "첫 번째 문항",
          colCount: 1,
          choices: ["보기 1", "보기 2", "보기 3"],
        },
      ],
    },
  ],
};

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
  } finally {
    document.body.removeChild(ta);
  }
  return Promise.resolve();
}

function csvCell(v) {
  if (v === null || v === undefined) return "";
  let s = Array.isArray(v) ? v.join("; ") : typeof v === "object" ? JSON.stringify(v) : String(v);
  if (/[",\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function toCsv(rows) {
  const fixed = ["receivedAt", "responseId", "slug", "formTitle", "durationSec"];
  const keys = [];
  rows.forEach((r) => {
    Object.keys(r.answers || {}).forEach((k) => {
      if (!fixed.includes(k) && !keys.includes(k)) keys.push(k);
    });
  });
  const head = ["접수시각", "접수번호", "설문슬러그", "설문제목", "소요시간(초)", ...keys];
  const lines = [head.join(",")];
  rows.forEach((r) => {
    const a = r.answers || {};
    lines.push(
      [
        r.receivedAt,
        r.responseId,
        r.slug,
        r.formTitle,
        r.durationSec,
        ...keys.map((k) => a[k]),
      ]
        .map(csvCell)
        .join(",")
    );
  });
  return "\ufeff" + lines.join("\r\n");
}

function download(name, text) {
  const blob = new Blob([text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function AdminPanel({ forms, onClose, onRefresh }) {
  const [key, setKey] = useState(() => {
    try {
      return localStorage.getItem(ADMIN_KEY_STORAGE) || "";
    } catch (e) {
      return "";
    }
  });
  const [keyInput, setKeyInput] = useState("");
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(!!key);
  const [gateError, setGateError] = useState("");
  const [info, setInfo] = useState(null);
  const [mode, setMode] = useState("list");
  const [edit, setEdit] = useState(null);
  const [resp, setResp] = useState(null);
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [apiInput, setApiInput] = useState(backendUrl());
  const effective = backendUrl();

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!key) {
      setChecking(false);
      return;
    }
    let alive = true;
    api("auth", { key })
      .then((res) => {
        if (!alive) return;
        setAuthed(true);
        setInfo(res);
      })
      .catch(() => {
        if (!alive) return;
        setAuthed(false);
      })
      .finally(() => alive && setChecking(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submitGate = async (e) => {
    e.preventDefault();
    const k = keyInput.trim();
    if (!k) return;
    setGateError("");
    setBusy("gate");
    try {
      const res = await api("auth", { key: k });
      try {
        localStorage.setItem(ADMIN_KEY_STORAGE, k);
      } catch (err) {}
      setKey(k);
      setAuthed(true);
      setInfo(res);
    } catch (err) {
      setGateError("열쇠가 맞지 않거나 응답 서버에 연결하지 못했습니다.");
    } finally {
      setBusy("");
    }
  };

  const logout = () => {
    try {
      localStorage.removeItem(ADMIN_KEY_STORAGE);
    } catch (e) {}
    setKey("");
    setAuthed(false);
    setInfo(null);
    setMode("list");
  };

  const shareLink = async (slug) => {
    const url = `${location.origin}${location.pathname}?form=${encodeURIComponent(slug)}`;
    await copyText(url);
    flash("공유 링크를 복사했습니다.");
  };

  const startNew = () => {
    setEdit({
      isNew: true,
      slug: "",
      title: "",
      description: "",
      jsonText: JSON.stringify(TEMPLATE, null, 2),
    });
    setMode("edit");
  };

  const startEdit = async (form) => {
    setBusy("load");
    try {
      let json = form.json;
      if (!json) {
        const res = await api("form", { slug: form.slug });
        json = res.form.json;
      }
      const obj = typeof json === "string" ? JSON.parse(json) : json;
      setEdit({
        isNew: false,
        slug: form.slug,
        title: form.title,
        description: form.description || "",
        jsonText: JSON.stringify(obj, null, 2),
      });
      setMode("edit");
    } catch (err) {
      flash("설문을 불러오지 못했습니다.");
    } finally {
      setBusy("");
    }
  };

  const saveForm = async () => {
    if (!edit) return;
    const slug = (edit.slug || "").trim();
    const title = (edit.title || "").trim();
    if (!/^[a-z0-9][a-z0-9-_]{1,49}$/.test(slug)) {
      flash("슬러그는 영문 소문자·숫자·- _ 로 2~50자입니다.");
      return;
    }
    let obj;
    try {
      obj = JSON.parse(edit.jsonText);
    } catch (err) {
      flash("JSON 형식이 올바르지 않습니다: " + err.message);
      return;
    }
    if (!obj || !Array.isArray(obj.pages) || obj.pages.length === 0) {
      flash("설문 JSON에 pages 배열이 있어야 합니다.");
      return;
    }
    setBusy("save");
    try {
      await api("saveForm", {
        key,
        slug,
        title: title || obj.title || slug,
        description: edit.description || obj.description || "",
        json: JSON.stringify(obj),
      });
      onRefresh();
      setMode("list");
      flash("저장했습니다.");
    } catch (err) {
      flash(err.message || "저장하지 못했습니다.");
    } finally {
      setBusy("");
    }
  };

  const startResponses = async (form) => {
    setBusy("resp");
    try {
      const res = await api("responses", { key, slug: form.slug });
      setResp({ slug: form.slug, title: form.title, rows: res.rows || [] });
      setMode("responses");
    } catch (err) {
      flash(err.message || "응답을 불러오지 못했습니다.");
    } finally {
      setBusy("");
    }
  };

  const sheetUrl = info && info.sheetUrl;

  const body = useMemo(() => {
    if (!authed) {
      return (
        <div className="sr-panel">
          <h3>관리자 열쇠</h3>
          <p className="sr-meta" style={{ marginBottom: 12 }}>
            연구실 관리자에게 받은 열쇠를 입력해 주세요. 이 브라우저에만 저장됩니다.
          </p>
          <form onSubmit={submitGate}>
            <div className="sr-field">
              <label htmlFor="admin-key">관리자 열쇠</label>
              <input
                id="admin-key"
                className="sr-input"
                type="password"
                autoComplete="current-password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder="관리자 열쇠"
              />
            </div>
            {gateError && (
              <p className="sr-meta" style={{ color: "#8c3a29", marginBottom: 10 }}>
                {gateError}
              </p>
            )}
            <button className="sr-btn primary" type="submit" disabled={busy === "gate"}>
              {busy === "gate" ? "확인 중…" : "열기"}
            </button>
          </form>
        </div>
      );
    }

    if (checking) {
      return <p className="sr-empty">확인 중…</p>;
    }

    if (mode === "edit" && edit) {
      return (
        <>
          <button className="sr-back" onClick={() => setMode("list")}>
            ← 목록
          </button>
          <div className="sr-panel">
            <h3>{edit.isNew ? "새 설문" : "설문 편집"}</h3>
            <div className="sr-form-row">
              <div className="sr-field">
                <label>슬러그 (주소에 쓰임)</label>
                <input
                  className="sr-input"
                  value={edit.slug}
                  disabled={!edit.isNew}
                  placeholder="예: delphi-2027"
                  onChange={(e) => setEdit({ ...edit, slug: e.target.value })}
                />
              </div>
            </div>
            <div className="sr-field">
              <label>설문 제목</label>
              <input
                className="sr-input"
                value={edit.title}
                onChange={(e) => setEdit({ ...edit, title: e.target.value })}
              />
            </div>
            <div className="sr-field">
              <label>한 줄 설명</label>
              <input
                className="sr-input"
                value={edit.description}
                onChange={(e) => setEdit({ ...edit, description: e.target.value })}
              />
            </div>
            <div className="sr-field">
              <label>SurveyJS JSON</label>
              <textarea
                className="sr-textarea"
                value={edit.jsonText}
                onChange={(e) => setEdit({ ...edit, jsonText: e.target.value })}
                spellCheck={false}
              />
            </div>
            <div className="sr-admin-actions">
              <button
                className="sr-btn primary"
                onClick={saveForm}
                disabled={busy === "save"}
              >
                {busy === "save" ? "저장 중…" : "저장"}
              </button>
              <button className="sr-btn" onClick={() => setMode("list")}>
                취소
              </button>
              {edit.isNew && (
                <button
                  className="sr-btn"
                  onClick={() =>
                    setEdit({ ...edit, jsonText: JSON.stringify(TEMPLATE, null, 2) })
                  }
                >
                  템플릿 넣기
                </button>
              )}
            </div>
          </div>
        </>
      );
    }

    if (mode === "responses" && resp) {
      const rows = resp.rows;
      return (
        <>
          <button className="sr-back" onClick={() => setMode("list")}>
            ← 목록
          </button>
          <div className="sr-panel">
            <h3>{resp.title}</h3>
            <p className="sr-meta">
              응답 {rows.length}건
              {rows.length >= 200 ? " (최근 200건)" : ""}
            </p>
            <div className="sr-admin-actions">
              <button
                className="sr-btn small"
                onClick={() =>
                  download(
                    `S&R_설문응답_${resp.slug}_${new Date().toISOString().slice(0, 10)}.csv`,
                    toCsv(rows)
                  )
                }
                disabled={!rows.length}
              >
                CSV 내려받기
              </button>
              {sheetUrl && (
                <a className="sr-btn small" href={sheetUrl} target="_blank" rel="noreferrer">
                  응답 시트 열기
                </a>
              )}
            </div>
            {rows.length === 0 && <p className="sr-empty">아직 응답이 없습니다.</p>}
            {rows.map((r) => (
              <div className="sr-resp" key={r.responseId}>
                <div>
                  <b>{r.responseId}</b> · {r.receivedAt}
                  <span className="sr-tag" style={{ marginLeft: 6 }}>
                    {r.durationSec}초
                  </span>
                </div>
                <pre>{JSON.stringify(r.answers, null, 1)}</pre>
              </div>
            ))}
          </div>
        </>
      );
    }

    return (
      <>
        <div className="sr-panel">
          <h3>응답 서버</h3>
          <p className="sr-meta">
            {effective ? (
              <>
                연결됨 · v{info && info.version ? info.version : "—"} · 응답{" "}
                {info && typeof info.responsesCount === "number" ? info.responsesCount : "—"}건
              </>
            ) : (
              "주소가 설정되지 않았습니다."
            )}
          </p>
          <div className="sr-admin-actions">
            {sheetUrl && (
              <a className="sr-btn small" href={sheetUrl} target="_blank" rel="noreferrer">
                응답 시트 열기
              </a>
            )}
            <button className="sr-btn small" onClick={onRefresh}>
              새로 고침
            </button>
            <button
              className="sr-btn small"
              onClick={() => setShowAdvanced((v) => !v)}
            >
              서버 주소
            </button>
          </div>
          {showAdvanced && (
            <div style={{ marginTop: 12 }}>
              <div className="sr-field">
                <label>웹앱 /exec 주소 (이 브라우저에만 적용)</label>
                <input
                  className="sr-input"
                  value={apiInput}
                  onChange={(e) => setApiInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                />
              </div>
              <div className="sr-admin-actions" style={{ marginTop: 0 }}>
                <button
                  className="sr-btn small primary"
                  onClick={() => {
                    setBackendUrl(apiInput.trim());
                    flash("서버 주소를 저장했습니다. 새로 고칩니다.");
                    setTimeout(() => location.reload(), 700);
                  }}
                >
                  저장
                </button>
                <button
                  className="sr-btn small"
                  onClick={() => {
                    setBackendUrl("");
                    setApiInput(backendUrl());
                    flash("기본 주소로 되돌렸습니다.");
                  }}
                >
                  기본값
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="sr-panel">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h3 style={{ flex: 1 }}>설문 목록</h3>
            <button className="sr-btn small primary" onClick={startNew}>
              + 새 설문
            </button>
          </div>
          {forms.length === 0 && <p className="sr-empty">설문이 없습니다.</p>}
          {forms.map((form) => (
            <div className="sr-admin-row" key={form.slug}>
              <div className="grow">
                <div className="title">{form.title}</div>
                <div>
                  <span className="sr-tag">{form.slug}</span>
                  {typeof form.responseCount === "number" && (
                    <span className="sr-tag">응답 {form.responseCount}</span>
                  )}
                  {form.updatedAt && <span className="sr-tag">{form.updatedAt.slice(0, 10)}</span>}
                </div>
                <div className="sr-admin-actions">
                  <button className="sr-btn small" onClick={() => shareLink(form.slug)}>
                    링크 복사
                  </button>
                  <button className="sr-btn small" onClick={() => startResponses(form)}>
                    응답 보기
                  </button>
                  <button className="sr-btn small" onClick={() => startEdit(form)}>
                    편집
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="sr-admin-actions" style={{ justifyContent: "flex-end" }}>
          <button className="sr-btn small" onClick={logout}>
            관리자 열쇠 잊기
          </button>
        </div>
      </>
    );
  }, [authed, checking, mode, edit, resp, busy, gateError, keyInput, info, forms, sheetUrl, effective, showAdvanced, apiInput]);

  return (
    <>
      <div className="sr-overlay" onClick={onClose} />
      <aside className="sr-drawer" role="dialog" aria-label="관리자">
        <div className="sr-drawer-head">
          <div style={{ flex: 1 }}>
            <h2>관리자</h2>
            <div className="sr-meta">S&amp;R Lab 설문 · eCRF 포털</div>
          </div>
          <button className="sr-icon-btn" onClick={onClose} aria-label="닫기">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="sr-drawer-body">
          {checking && !authed ? <p className="sr-empty">확인 중…</p> : body}
        </div>
      </aside>
      {toast && (
        <div
          style={{
            position: "fixed",
            left: "50%",
            bottom: 26,
            transform: "translateX(-50%)",
            background: "#133c3c",
            color: "#fff",
            padding: "10px 16px",
            borderRadius: 10,
            fontSize: 13.5,
            zIndex: 70,
          }}
        >
          {toast}
        </div>
      )}
    </>
  );
}
