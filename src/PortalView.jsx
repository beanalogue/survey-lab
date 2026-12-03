import React from "react";

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
    <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function metaOf(form) {
  return (form.json && form.json.meta) || {};
}

export default function PortalView({ forms, source, onOpen, onAdmin }) {
  return (
    <>
      <section className="sr-hero">
        <h1>S&amp;R Lab 설문 · eCRF 포털</h1>
        <p>
          연구실에서 진행하는 설문과 전자증례기록(eCRF)을 한곳에서 작성합니다.
          진행 중인 설문을 선택해 주세요.
        </p>
      </section>

      {source === "local" && (
        <div className="sr-notice">
          <span>⚠️</span>
          <span>
            응답 서버에 연결하지 못했습니다. 기본 내장 설문은 볼 수 있지만, 응답 저장은
            서버가 연결된 뒤에 가능합니다. 잠시 뒤 새로 고쳐 주세요.
          </span>
        </div>
      )}

      {forms.length === 0 ? (
        <div className="sr-panel">
          <p className="sr-empty">아직 공개된 설문이 없습니다.</p>
        </div>
      ) : (
        <div className="sr-list">
          {forms.map((form) => {
            const meta = metaOf(form);
            return (
              <button
                key={form.slug}
                className="sr-card-link"
                onClick={() => onOpen(form.slug)}
              >
                <div className="sr-card-top">
                  {meta.badge && <span className="sr-badge">{meta.badge}</span>}
                  <span className="sr-meta">
                    {meta.duration || "약 5분"} · {meta.anonymous ? "익명 응답" : "기명 응답"}
                  </span>
                </div>
                <h2>{form.title}</h2>
                {form.description && <p>{form.description}</p>}
                <div className="sr-card-foot">
                  설문 시작하기 <Arrow />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="sr-foot">
        <div>S&amp;R Lab · 동의대학교 한의과대학</div>
        <div>
          응답은 연구 목적으로만 사용되며, 설문별 안내에 따라 익명 또는 기명으로 처리됩니다.
        </div>
        <div style={{ marginTop: 8 }}>
          <button
            className="sr-btn small"
            style={{ height: 28, padding: "0 10px", fontSize: 12 }}
            onClick={onAdmin}
          >
            관리자
          </button>
        </div>
      </div>
    </>
  );
}
