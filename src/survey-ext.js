// SurveyJS 확장: 설문 JSON 의 설정만으로 켜는 동작들
//  - matrix.uniqueColumns : 열(예: 1·2·3순위)마다 한 행만 고를 수 있음. 다른 행에서 같은 열을
//                           고르면 앞의 선택이 그 행으로 옮겨 간다. 순위는 1순위부터 차례로.
//  - matrix.allowCellToggle: 이미 고른 칸을 한 번 더 누르면 그 행의 선택이 취소됨.
//  - meta.rankLabel        : 순위 행렬에서 특정 순위로 고른 항목의 이름을 변수에 넣어 제목에 표시.
//  - meta.questionFeedback : 문항 제목 오른쪽 '수정 의견' 버튼으로 fb_<문항> 칸을 열고 닫음.

import { QuestionMatrixModel, Serializer } from "survey-core";

let registered = false;
export function registerSurveyExtensions() {
  if (registered) return;
  registered = true;
  Serializer.addProperty("matrix", { name: "uniqueColumns:boolean", default: false });
  Serializer.addProperty("matrix", { name: "allowCellToggle:boolean", default: false });
  Serializer.addProperty("radiogroup", { name: "allowUncheck:boolean", default: false });

  const proto = QuestionMatrixModel.prototype;
  const origCellClick = proto.cellClick;
  proto.cellClick = function (row, column) {
    if (
      this.uniqueColumns &&
      !this.isMultiSelect &&
      !this.isReadOnly &&
      !this.isDisabledAttr
    ) {
      const next = Object.assign({}, this.value || {});
      Object.keys(next).forEach((k) => {
        if (k !== String(row.name) && next[k] == column.value) delete next[k];
      });
      next[row.name] = column.value;
      this.value = next;
      return;
    }
    return origCellClick.call(this, row, column);
  };
}
registerSurveyExtensions();

// 행렬에서 한 행의 선택을 지운다.
export function clearMatrixRow(question, rowName) {
  const cur = Object.assign({}, question.value || {});
  if (!(rowName in cur)) return;
  delete cur[rowName];
  question.value = Object.keys(cur).length ? cur : undefined;
}

// 이미 선택된 라디오(행렬 칸)를 다시 누르면 취소. 라디오는 이미 선택된 상태에서 누르면
// change 이벤트가 없으므로, 누르기 직전의 선택 상태를 기억했다가 click 에서 처리한다.
export function attachMatrixToggle(root, model) {
  if (!root) return () => {};
  let armed = null;
  const inputOf = (target) => {
    if (!(target instanceof Element)) return null;
    if (target.matches("input[type=radio]")) return target;
    const label = target.closest("label");
    return label ? label.querySelector("input[type=radio]") : null;
  };
  const matrixOf = (input) => {
    const host = input.closest("[data-name]");
    if (!host) return null;
    const q = model.getQuestionByName(host.getAttribute("data-name"));
    if (!q) return null;
    if (q.getType() === "matrix" && q.allowCellToggle) return q;
    if (q.getType() === "radiogroup" && q.allowUncheck) return q;
    return null;
  };
  const onDown = (e) => {
    const input = inputOf(e.target);
    armed = input && input.checked && matrixOf(input) ? input : null;
  };
  const onClick = (e) => {
    const input = inputOf(e.target);
    if (!input || input !== armed) return;
    armed = null;
    const q = matrixOf(input);
    if (!q) return;
    if (q.getType() === "radiogroup") {
      setTimeout(() => q.clearValue(), 0);
      return;
    }
    const row = (q.visibleRows || []).find((r) => r.fullName === input.name);
    if (!row) return;
    // React 의 처리 뒤에 지운다.
    setTimeout(() => clearMatrixRow(q, row.name), 0);
  };
  root.addEventListener("pointerdown", onDown, true);
  root.addEventListener("click", onClick, true);
  return () => {
    root.removeEventListener("pointerdown", onDown, true);
    root.removeEventListener("click", onClick, true);
  };
}

// 순위 행렬: 순위는 1순위부터 차례로(2순위만 고르거나 1·3순위만 고르는 것은 오류).
export function rankGapError(question) {
  if (!question || question.getType() !== "matrix" || !question.uniqueColumns) return "";
  const val = question.value || {};
  const used = new Set(Object.values(val).map(Number));
  if (!used.size) return "";
  const cols = question.columns.map((c) => Number(c.value)).sort((a, b) => a - b);
  for (let i = 0; i < cols.length; i++) {
    if (!used.has(cols[i]) && cols.slice(i + 1).some((c) => used.has(c))) {
      return `${question.columns[i].text}부터 차례로 선택해 주세요.`;
    }
  }
  return "";
}

// meta.rankLabel 설정대로 변수 값을 만든다.
export function rankLabelText(model, cfg) {
  const q = model.getQuestionByName(cfg.question);
  const val = (q && q.value) || {};
  const rowName = Object.keys(val).find((k) => Number(val[k]) === Number(cfg.rank));
  if (!rowName) return cfg.prefix;
  let name = "";
  const otherQ = cfg.otherText && cfg.otherText[rowName];
  if (otherQ) name = String(model.getValue(otherQ) || "").trim() || rowName;
  if (!name) {
    const item = (q.rows || []).find((r) => String(r.value) === rowName);
    name = item ? item.text : rowName;
  }
  return `${cfg.prefix}: ${name}`;
}

export function applyRankLabel(model, cfg) {
  if (!cfg) return null;
  const update = () => model.setVariable(cfg.variable, rankLabelText(model, cfg));
  update();
  const watched = new Set([cfg.question, ...Object.values(cfg.otherText || {})]);
  model.onValueChanged.add((_, o) => {
    if (watched.has(o.name)) update();
  });
  return update;
}

// 문항 제목 오른쪽 '수정 의견' 버튼
export function applyQuestionFeedback(model) {
  model.onGetQuestionTitleActions.add((sender, options) => {
    const q = options.question;
    const fb = sender.getQuestionByName("fb_" + q.name);
    if (!fb) return;
    const key = "fbopen_" + q.name;
    (options.actions || options.titleActions).push({
      id: "fb-toggle",
      title: "수정 의견",
      tooltip: `${q.name} 문항에 수정 의견 남기기`,
      showTitle: true,
      // 제목이 길어도 '더보기' 메뉴로 숨지 않게
      disableHide: true,
      disableShrink: true,
      innerCss: "sr-fb-btn",
      action: () => {
        const open = sender.getVariable(key) === true;
        if (open && !fb.isEmpty()) {
          fb.focus();
          return;
        }
        sender.setVariable(key, !open);
        if (!open) setTimeout(() => fb.focus(), 0);
      },
    });
  });
}
