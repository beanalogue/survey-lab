import React, { useEffect, useMemo, useRef, useState } from "react";
import { Model } from "survey-core";
import { Survey } from "survey-react-ui";
import { api } from "./api.js";
import {
  applyQuestionFeedback,
  applyRankLabel,
  attachMatrixToggle,
  rankGapError,
} from "./survey-ext.js";

function bandOf(total) {
  if (total <= 5) return "낮음";
  if (total <= 12) return "중간";
  return "높음";
}

function doneHtml(form, data, receipt) {
  const meta = form.json.meta || {};
  const declined = data && data.consent === "no";
  const score =
    meta.scorePanel && data && typeof data.totalScore !== "undefined"
      ? Number(data.totalScore)
      : null;
  const band = score === null ? "" : data.resultBand || bandOf(score);
  const receiptBlock = receipt
    ? `<div class="sr-receipt">접수번호 ${receipt}</div>`
    : "";
  const icon = `<div class="sr-done-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M20 6L9 17l-5-5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`;

  if (declined) {
    return `<div class="sr-done">
      ${icon}
      <h2>설문을 종료했습니다</h2>
      <p>참여에 동의하지 않으셨으므로 응답은 저장되지 않았습니다.</p>
      <p class="muted">시간을 내어 확인해 주셔서 감사합니다.</p>
      <div class="sr-done-actions"><a class="sr-btn" href="./">설문 목록으로</a></div>
    </div>`;
  }

  const scoreBlock =
    score === null
      ? ""
      : `<div class="sr-receipt" style="background:#eef5f2;border-color:#d7e5df;color:#0f4c4c">
           수면·스트레스 자동 총점 <b>${score} / 20</b> · ${band}
         </div>`;

  return `<div class="sr-done">
    ${icon}
    <h2>응답이 접수되었습니다</h2>
    <p>${form.title}에 응답해 주셔서 감사합니다.</p>
    ${scoreBlock}
    ${receiptBlock}
    <p class="muted" style="margin-top:12px">이 접수번호는 문의가 있을 때 사용할 수 있습니다.</p>
    <div class="sr-done-actions">
      <a class="sr-btn" href="./">설문 목록으로</a>
      <a class="sr-btn primary" href="?form=${encodeURIComponent(form.slug)}">다시 작성</a>
    </div>
  </div>`;
}

export default function SurveyView({ form, onHome }) {
  const [, setTick] = useState(0);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const startedAt = useRef(Date.now());
  const submitting = useRef(false);

  const surveyRoot = useRef(null);

  const model = useMemo(() => {
    const m = new Model(form.json);
    const fmeta = form.json.meta || {};
    m.showTitle = false;
    m.showProgressBar = "off";
    if (fmeta.rankLabel) applyRankLabel(m, fmeta.rankLabel);
    if (fmeta.questionFeedback) applyQuestionFeedback(m);
    m.onValidateQuestion.add((_, options) => {
      const msg = rankGapError(options.question);
      if (msg) options.error = msg;
    });
    m.onValueChanged.add(() => setTick((t) => t + 1));
    m.onCurrentPageChanged.add(() => setTick((t) => t + 1));
    m.onComplete.add(() => setTick((t) => t + 1));
    return m;
  }, [form.slug, form.json]);

  useEffect(() => {
    startedAt.current = Date.now();
  }, [form.slug]);

  useEffect(() => attachMatrixToggle(surveyRoot.current, model), [model]);

  useEffect(() => {
    const handler = async (sender, options) => {
      // 동의하지 않음: 저장하지 않고 바로 마무리
      if (sender.getValue("consent") === "no") {
        sender.completedHtml = doneHtml(form, sender.data, null);
        return;
      }
      options.allow = false;
      if (submitting.current) return;
      submitting.current = true;
      setStatus("submitting");
      setError("");
      try {
        const res = await api("submit", {
          slug: form.slug,
          answers: sender.data,
          meta: {
            durationSec: Math.round((Date.now() - startedAt.current) / 1000),
            startedAt: new Date(startedAt.current).toISOString(),
            userAgent: String(navigator.userAgent || "").slice(0, 180),
          },
        });
        sender.completedHtml = doneHtml(form, sender.data, res.responseId);
        setStatus("idle");
        options.allow = true;
        sender.doComplete();
      } catch (err) {
        setStatus("error");
        setError(
          (err && err.message) ||
            "응답을 저장하지 못했습니다. 잠시 뒤 완료 버튼을 다시 눌러 주세요."
        );
      } finally {
        submitting.current = false;
      }
    };
    model.onCompleting.add(handler);
    return () => model.onCompleting.remove(handler);
  }, [model, form]);

  const meta = form.json.meta || {};
  const data = model.data || {};
  const pageCount = model.pageCount || 1;
  const pageNo = Math.min(model.currentPageNo + 1, pageCount);
  const pct = pageCount > 1 ? Math.round((pageNo / pageCount) * 100) : 0;
  const showProgress = model.state === "running" && pageCount > 1;
  const answered = ["s1", "s2", "s3", "s4", "s5"].filter(
    (k) => typeof data[k] === "number"
  );
  const showScore = !!meta.scorePanel && answered.length > 0 && model.state !== "completed";
  const total = answered.reduce((sum, k) => sum + Number(data[k]), 0);

  return (
    <>
      <div className="sr-survey-head">
        <button className="sr-back" onClick={onHome}>
          ← 설문 목록
        </button>
        <h1>{form.title}</h1>
        <div className="sr-survey-sub">
          <span>{meta.duration || "약 5분"}</span>
          <span>{meta.anonymous ? "익명 응답" : "기명 응답"}</span>
          <span>S&amp;R Lab</span>
        </div>
        {showProgress && (
          <div className="sr-progress">
            <div className="sr-progress-top">
              <span>
                {pageNo} / {pageCount} 페이지
              </span>
              <span>{pct}%</span>
            </div>
            <div className="sr-progress-bar">
              <span style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </div>

      {showScore && (
        <div className="sr-score">
          <div className="sr-score-top">
            <span className="sr-score-label">수면·스트레스 자동 총점</span>
            <span className="sr-score-value">
              {total}
              <small> / 20</small>
            </span>
          </div>
          <div className="sr-score-bar">
            <span style={{ width: `${Math.min(100, (total / 20) * 100)}%` }} />
          </div>
          <div className="sr-score-meta">
            <span>
              {answered.length}/5 문항 응답 · <b className="sr-score-band">{bandOf(total)}</b>
            </span>
            <span>실시간 자동 계산</span>
          </div>
        </div>
      )}

      {status === "submitting" && (
        <div className="sr-notice">
          <span className="sr-spinner" />
          <span>응답을 연구실 응답 DB에 저장하는 중입니다. 잠시만 기다려 주세요.</span>
        </div>
      )}

      {status === "error" && (
        <div className="sr-notice sr-error">
          <span>⚠️</span>
          <span>
            {error} <br />
            완료 버튼을 다시 누르면 저장을 재시도합니다.
          </span>
        </div>
      )}

      <div className="sr-survey-card">
        <div className="sr-survey" ref={surveyRoot}>
          <Survey model={model} />
        </div>
      </div>

      <div className="sr-foot">
        <div>S&amp;R Lab · 동의대학교 한의과대학</div>
        <div>응답은 암호화된 연결로 연구실 Google Sheets 응답 DB에 저장됩니다.</div>
      </div>
    </>
  );
}
