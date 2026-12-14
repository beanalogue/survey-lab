import React, { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import { DEFAULT_FORMS } from "./forms.js";
import PortalView from "./PortalView.jsx";
import SurveyView from "./SurveyView.jsx";
import AdminPanel from "./AdminPanel.jsx";

const LOGO = "icon-192.png";

// "2.10" > "2.9" 처럼 점으로 나눈 숫자로 비교
function compareVersion(a, b) {
  const pa = String(a).split(".").map(Number);
  const pb = String(b).split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}

// 서버(응답 DB 시트)에 저장된 설문보다 이 앱에 내장된 같은 슬러그 설문의 meta.version 이
// 더 높으면 내장본을 쓴다. 코드로 고친 설문을 관리자 열쇠 없이도 바로 반영하기 위한 것.
// 두 쪽 모두 version 이 있을 때만 비교하므로 version 이 없는 설문은 서버 것을 그대로 쓴다.
function preferNewerBundled(liveForms) {
  return liveForms.map((live) => {
    const local = DEFAULT_FORMS.find((f) => f.slug === live.slug);
    const lv = live.json && live.json.meta && live.json.meta.version;
    const bv = local && local.json.meta && local.json.meta.version;
    if (!local || !lv || !bv || compareVersion(bv, lv) <= 0) return live;
    return { ...live, title: local.title, description: local.description, json: local.json };
  });
}

function slugFromUrl() {
  const s = new URLSearchParams(window.location.search).get("form");
  return s || null;
}

export default function App() {
  const [slug, setSlug] = useState(slugFromUrl);
  const [forms, setForms] = useState(
    DEFAULT_FORMS.map((f) => ({
      slug: f.slug,
      title: f.title,
      description: f.description,
      json: f.json,
      updatedAt: "",
    }))
  );
  const [source, setSource] = useState("loading");
  const [adminOpen, setAdminOpen] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;
    setSource((s) => (s === "live" ? s : "loading"));
    api("forms")
      .then((res) => {
        if (!alive) return;
        if (Array.isArray(res.forms) && res.forms.length) {
          setForms(preferNewerBundled(res.forms));
          setSource("live");
        } else {
          setSource("local");
        }
      })
      .catch(() => {
        if (alive) setSource("local");
      });
    return () => {
      alive = false;
    };
  }, [reload]);

  useEffect(() => {
    const onPop = () => setSlug(slugFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const openForm = useCallback((next) => {
    const url = next ? `?form=${encodeURIComponent(next)}` : window.location.pathname;
    window.history.pushState({}, "", url);
    setSlug(next || null);
    window.scrollTo(0, 0);
  }, []);

  const current = slug ? forms.find((f) => f.slug === slug) : null;
  const loading = source === "loading";

  return (
    <div className="sr-shell">
      <header className="sr-header">
        <div className="sr-header-inner">
          <button className="sr-brand" onClick={() => openForm(null)} aria-label="S&R Lab 설문 포털 홈">
            <img src={LOGO} alt="" />
            <span className="sr-brand-name">S&amp;R Lab</span>
            <span className="sr-brand-sub">설문 · eCRF 포털</span>
          </button>
          <div className="sr-header-spacer" />
          <button
            className="sr-icon-btn"
            onClick={() => setAdminOpen(true)}
            aria-label="관리자 설정"
            title="관리자"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9.1a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1.03z" />
            </svg>
          </button>
        </div>
      </header>

      <main className="sr-main">
        {loading && !current && <p className="sr-empty">설문 목록을 불러오는 중…</p>}

        {!loading && slug && !current && (
          <div className="sr-panel">
            <h3>설문을 찾을 수 없습니다</h3>
            <p className="sr-meta">주소가 올바른지 확인해 주세요. 삭제되었거나 공개가 끝난 설문일 수 있습니다.</p>
            <div className="sr-admin-actions">
              <button className="sr-btn" onClick={() => openForm(null)}>
                설문 목록으로
              </button>
            </div>
          </div>
        )}

        {current && (
          <SurveyView
            key={current.slug}
            form={current}
            onHome={() => openForm(null)}
          />
        )}

        {!slug && !loading && (
          <PortalView
            forms={forms}
            source={source}
            onOpen={openForm}
            onAdmin={() => setAdminOpen(true)}
          />
        )}
      </main>

      {adminOpen && (
        <AdminPanel
          forms={forms}
          onClose={() => setAdminOpen(false)}
          onRefresh={() => setReload((n) => n + 1)}
        />
      )}
    </div>
  );
}
