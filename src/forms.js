// S&R Lab 설문·eCRF 포털 — 기본 탑재 설문
// 이 파일의 DEFAULT_FORMS 는 Apps Script 백엔드 시드(scripts/build-backend.mjs)와
// 같은 내용을 쓰도록 생성되므로, 문항을 고칠 때는 이 파일만 고치고 다시 빌드한다.

import { SARCOPENIA_PANEL_FORM } from "./panel-form.js";

const LIKERT9 = {
  type: "rating",
  rateMin: 1,
  rateMax: 9,
  rateStep: 1,
  displayMode: "buttons",
  isRequired: true,
};

const statement = (no, text) => ({
  type: "html",
  name: "stmt_" + no,
  html: `<div class="stmt"><span class="stmt-no">${no}</span><p>${text}</p></div>`,
});

const delphiItem = (id, no, text) => ({
  type: "panel",
  name: "panel_" + id,
  elements: [
    statement(no, text),
    {
      ...LIKERT9,
      name: id + "_suit",
      title: "적합성",
      description: "1 전혀 그렇지 않다 · 9 매우 그렇다 — 이 권고안이 임상에서 얼마나 적절하다고 보십니까?",
    },
    {
      ...LIKERT9,
      name: id + "_imp",
      title: "중요성",
      description: "1 전혀 그렇지 않다 · 9 매우 그렇다 — 이 항목이 임상 실제에서 얼마나 중요한가요?",
    },
    {
      type: "comment",
      name: id + "_reason",
      title: "7점 미만으로 평가한 이유를 적어 주세요.",
      visibleIf: `{${id}_suit} < 7 or {${id}_imp} < 7`,
      rows: 3,
      placeHolder: "예: 근거 연구가 아직 제한적이다 / 대상군을 더 좁혀야 한다",
    },
  ],
});

export const DELPHI_FORM = {
  slug: "delphi-2026",
  title: "근감소증 약침 치료 전문가 델파이 조사",
  description: "9점 척도로 적합성·중요성을 평가하는 1차 전문가 합의 조사입니다.",
  json: {
    title: "근감소증 약침 치료 전문가 델파이 조사",
    description: "S&R Lab · 1차 전문가 합의 조사",
    showTitle: false,
    showProgressBar: "top",
    progressBarType: "progressbar",
    checkErrorsMode: "onNext",
    questionErrorLocation: "bottom",
    completeText: "응답 제출",
    pagePrevText: "이전",
    pageNextText: "다음",
    startSurveyText: "시작하기",
    widthMode: "static",
    meta: { badge: "델파이", duration: "약 10분", anonymous: true },
    pages: [
      {
        name: "intro",
        title: "조사 안내",
        elements: [
          {
            type: "html",
            name: "intro_html",
            html: `
              <div class="intro-box">
                <p><b>S&amp;R Lab</b>은 근감소증 약침 치료의 임상 적용 기준을 마련하기 위해 전문가 델파이 조사를 진행합니다.</p>
                <p>본 조사는 총 4개 권고안에 대해 <b>적합성</b>과 <b>중요성</b>을 각각 9점 척도로 평가합니다.</p>
                <ul>
                  <li><b>1점</b> 전혀 그렇지 않다 &nbsp;~&nbsp; <b>9점</b> 매우 그렇다</li>
                  <li><b>7점 미만</b>으로 평가한 항목은 사유를 함께 적어 주시면 2차 라운드에 반영됩니다.</li>
                </ul>
                <p class="muted">응답은 익명으로 처리되며, 연구 목적 외에는 사용하지 않습니다. 예상 소요 시간은 약 10분입니다.</p>
              </div>`,
          },
        ],
      },
      {
        name: "respondent",
        title: "응답자 정보",
        elements: [
          {
            type: "text",
            name: "affiliation",
            title: "소속",
            isRequired: true,
            placeHolder: "예: 동의대학교 한의과대학",
          },
          {
            type: "dropdown",
            name: "field",
            title: "전문 분야",
            isRequired: true,
            choices: [
              "한방내과",
              "한방재활의학과",
              "침구의학과",
              "한방신경정신과",
              "한방부인과·소아과",
              "기타",
            ],
          },
          {
            type: "dropdown",
            name: "career",
            title: "임상 경력",
            isRequired: true,
            choices: ["5년 미만", "5~10년", "10~20년", "20년 이상"],
          },
          {
            type: "radiogroup",
            name: "experience",
            title: "근감소증 관련 진료·연구 경험",
            isRequired: true,
            colCount: 1,
            choices: ["거의 없음", "간헐적으로 있음", "활발하게 하고 있음"],
          },
        ],
      },
      {
        name: "round1",
        title: "권고안 평가 (1/2)",
        elements: [
          delphiItem(
            "d1",
            1,
            "근감소증 진단 시 악력, 보행속도, 체성분 측정을 함께 시행하는 것이 적절하다."
          ),
          delphiItem(
            "d2",
            2,
            "65세 이상에서 6개월 이내 체중이 5% 이상 감소한 경우 근감소증 평가를 시행하는 것이 적절하다."
          ),
        ],
      },
      {
        name: "round2",
        title: "권고안 평가 (2/2)",
        elements: [
          delphiItem(
            "d3",
            3,
            "근감소증에 대한 약침 치료는 최소 8주 이상 시행하는 것이 적절하다."
          ),
          delphiItem(
            "d4",
            4,
            "약침 치료의 효과 판정에 악력과 보행속도의 개선을 포함하는 것이 적절하다."
          ),
        ],
      },
      {
        name: "closing",
        title: "적응 대상과 종합 의견",
        elements: [
          {
            type: "checkbox",
            name: "targets",
            title: "약침 치료의 적응 대상으로 적절하다고 보는 군을 모두 선택해 주세요.",
            isRequired: true,
            colCount: 1,
            choices: [
              "65세 이상 근감소증 진단군",
              "악력 저하가 있는 전단계(possible sarcopenia)",
              "보행속도 저하가 있는 전단계",
              "체중 감소가 뚜렷한 고위험군",
              "요양시설 거주 노인",
            ],
            showOtherItem: true,
            otherText: "기타 (직접 입력)",
          },
          {
            type: "comment",
            name: "opinion",
            title: "권고안 전반에 대한 종합 의견",
            rows: 5,
            placeHolder: "수정이 필요하다고 보는 항목, 추가로 합의가 필요한 주제 등을 자유롭게 적어 주세요.",
          },
          {
            type: "comment",
            name: "next_topic",
            title: "2차 라운드에서 다루었으면 하는 주제가 있다면 적어 주세요.",
            rows: 3,
          },
        ],
      },
    ],
  },
};

const scale04 = (name, title) => ({
  type: "radiogroup",
  name,
  title,
  isRequired: true,
  colCount: 1,
  choices: [
    { value: 0, text: "전혀 없음 (0일)" },
    { value: 1, text: "드물게 (1~2일)" },
    { value: 2, text: "가끔 (3~4일)" },
    { value: 3, text: "자주 (5~7일)" },
    { value: 4, text: "거의 매일 (8일 이상)" },
  ],
});

export const SLEEP_FORM = {
  slug: "sleep-stress-2026",
  title: "임상연구 참여 수용도 및 수면·스트레스 조사",
  description: "조건부 문항과 자동 총점 계산이 들어간 임상연구 수용도·수면 설문입니다.",
  json: {
    title: "임상연구 참여 수용도 및 수면·스트레스 조사",
    description: "S&R Lab · 수면·스트레스 간이 척도 (샘플)",
    showTitle: false,
    showProgressBar: "top",
    progressBarType: "progressbar",
    checkErrorsMode: "onNext",
    questionErrorLocation: "bottom",
    completeText: "응답 제출",
    pagePrevText: "이전",
    pageNextText: "다음",
    startSurveyText: "시작하기",
    widthMode: "static",
    meta: { badge: "eCRF · 설문", duration: "약 5분", anonymous: true, scorePanel: true },
    calculatedValues: [
      {
        name: "totalScore",
        expression:
          "iif({s1} empty, 0, {s1}) + iif({s2} empty, 0, {s2}) + iif({s3} empty, 0, {s3}) + iif({s4} empty, 0, {s4}) + iif({s5} empty, 0, {s5})",
        includeIntoResult: true,
      },
      {
        name: "resultBand",
        expression:
          "iif({totalScore} <= 5, '낮음', iif({totalScore} <= 12, '중간', '높음'))",
        includeIntoResult: true,
      },
    ],
    pages: [
      {
        name: "consent",
        title: "연구 안내 및 동의",
        elements: [
          {
            type: "html",
            name: "consent_html",
            html: `
              <div class="intro-box">
                <p>S&amp;R Lab은 수면과 스트레스 관리를 위한 디지털 중재 연구를 진행하고 있습니다. 아래 내용을 확인해 주세요.</p>
                <ul>
                  <li>응답은 <b>익명</b>으로 수집되며, 연구 목적 외에는 사용하지 않습니다.</li>
                  <li>문항은 총 3개 묶음이며, 예상 소요 시간은 약 5분입니다.</li>
                  <li>응답 도중 언제든지 중단할 수 있습니다.</li>
                </ul>
              </div>`,
          },
          {
            type: "radiogroup",
            name: "consent",
            title: "위 내용을 확인하였으며, 자발적으로 참여에 동의합니다.",
            isRequired: true,
            colCount: 1,
            choices: [
              { value: "yes", text: "동의합니다" },
              { value: "no", text: "동의하지 않습니다" },
            ],
          },
        ],
      },
      {
        name: "acceptance",
        title: "연구 참여 수용도",
        visibleIf: "{consent} = 'yes'",
        elements: [
          {
            type: "rating",
            name: "acceptance",
            title: "이러한 디지털 수면·스트레스 관리 프로그램에 참여할 의향이 어느 정도입니까?",
            rateMin: 1,
            rateMax: 5,
            rateStep: 1,
            displayMode: "buttons",
            description: "1 전혀 없음 · 5 매우 높음",
            isRequired: true,
          },
          {
            type: "checkbox",
            name: "pref_mode",
            title: "선호하는 참여 방식을 모두 선택해 주세요.",
            isRequired: true,
            colCount: 1,
            choices: ["대면 방문", "모바일 앱", "전화 상담", "서면 설문"],
          },
          {
            type: "dropdown",
            name: "priority",
            title: "프로그램을 고를 때 가장 중요하게 보는 것은 무엇입니까?",
            isRequired: true,
            choices: ["치료 효과", "이용 편의성", "비용", "소요 시간", "전문가 신뢰도"],
          },
        ],
      },
      {
        name: "sleep",
        title: "수면·스트레스 (지난 2주)",
        visibleIf: "{consent} = 'yes'",
        elements: [
          {
            type: "html",
            name: "sleep_guide",
            html:
              "<p class='muted'>지난 2주 동안 아래 증상이 얼마나 자주 있었는지 골라 주세요. 응답에 따라 <b>자동 총점</b>이 실시간으로 계산됩니다.</p>",
          },
          scale04("s1", "1. 잠들기까지 30분 이상 걸렸다."),
          scale04("s2", "2. 자다가 깨었고 다시 잠들기 어려웠다."),
          scale04("s3", "3. 원하는 시간보다 일찍 깨서 다시 잠들지 못했다."),
          scale04("s4", "4. 낮 동안 피곤하거나 졸렸다."),
          scale04("s5", "5. 긴장·불안·스트레스 때문에 일상생활이 힘들었다."),
        ],
      },
      {
        name: "branch",
        title: "수면 문제 세부 문항",
        visibleIf: "{consent} = 'yes'",
        elements: [
          {
            type: "radiogroup",
            name: "insomnia",
            title: "최근 2주간 잠드는 데 어려움이 있거나 자다 깨는 증상이 있었습니까?",
            isRequired: true,
            colCount: 1,
            choices: [
              { value: "yes", text: "예, 있었습니다" },
              { value: "no", text: "아니요, 없었습니다" },
            ],
          },
          {
            type: "panel",
            name: "detail_panel",
            title: "수면 문제 세부",
            visibleIf: "{insomnia} = 'yes'",
            elements: [
              {
                type: "html",
                name: "detail_intro",
                html:
                  "<p class='muted'>‘수면 문제가 있었다’고 답하셨습니다. 아래 세부 문항에 답해 주세요.</p>",
              },
              {
                type: "checkbox",
                name: "detail_when",
                title: "증상은 주로 언제 나타납니까? (복수 선택)",
                isRequired: true,
                colCount: 1,
                choices: ["잠들 때", "새벽에 깰 때", "너무 일찍 깰 때", "낮 동안 졸릴 때"],
              },
              {
                type: "dropdown",
                name: "detail_hours",
                title: "지난 2주간 평균 수면 시간은 어느 정도였습니까?",
                isRequired: true,
                choices: ["5시간 미만", "5~6시간", "6~7시간", "7~8시간", "8시간 이상"],
              },
              {
                type: "rating",
                name: "detail_impact",
                title: "수면 문제로 일상생활(업무·학업·가사)에 지장을 받은 정도는?",
                rateMin: 0,
                rateMax: 3,
                rateStep: 1,
                displayMode: "buttons",
                description: "0 없음 · 3 심함",
                isRequired: true,
              },
            ],
          },
          {
            type: "comment",
            name: "after_note",
            title: "자동 총점 {totalScore}점({resultBand})에 대해 덧붙일 내용이 있다면 적어 주세요.",
            rows: 3,
            placeHolder: "수면 습관, 현재 받고 있는 치료 등",
          },
        ],
      },
      {
        name: "closing",
        title: "마무리",
        visibleIf: "{consent} = 'yes'",
        elements: [
          {
            type: "comment",
            name: "wish",
            title: "수면·스트레스 관리에서 바라는 점이 있다면 자유롭게 적어 주세요.",
            rows: 4,
          },
        ],
      },
    ],
  },
};

export const DEFAULT_FORMS = [DELPHI_FORM, SLEEP_FORM, SARCOPENIA_PANEL_FORM];
