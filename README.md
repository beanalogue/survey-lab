# S&R Lab 설문 · eCRF 포털 (survey-lab)

S&R Lab의 설문과 전자증례기록(eCRF)을 한곳에서 작성하는 정적 웹앱입니다.
[SurveyJS](https://surveyjs.io/) `survey-core`/`survey-react-ui`(MIT)로 화면을 만들고,
응답은 `beanalogue.snrlab@gmail.com` 계정의 **Google Sheets + Apps Script 웹앱**에 저장합니다.

- 응답자 주소: `https://beanalogue.github.io/survey-lab/?form=<슬러그>`
- 포털(설문 목록): `https://beanalogue.github.io/survey-lab/`
- 관리자: 우측 상단 ⚙️ → 관리자 열쇠 입력

## 기본 탑재 설문 3종

| 슬러그 | 설문 | 보여 주는 기능 |
| --- | --- | --- |
| `delphi-2026` | 근감소증 약침 치료 전문가 델파이 조사 | 9점 적합성·중요성 척도, **7점 미만일 때만 사유 입력창 노출**, 다중 선택, 종합 의견 |
| `sleep-stress-2026` | 임상연구 참여 수용도 및 수면·스트레스 조사 | 동의 후 분기, **‘증상 있음’일 때 세부 문항 패널**, 앞 문항 값 **파이핑**, 수면·스트레스 **실시간 자동 총점(0~20)**과 구간 표시 |
| `sarcopenia-panel-2026` | 근감소증 약침 한의사 설문조사 (전문가 패널 검토) | 첫 페이지에서 **성명을 패널 명단 드롭다운으로 필수 선택**하고, 설문 원안(v2.0, 29문항)을 **응답자 화면 그대로** 싣고(Q5·Q11·Q21 분기 자동, 검토용 ‘모든 문항 보기’ 선택 가능), 각 문항 제목 오른쪽 **‘수정 의견’ 버튼으로 그 자리에서 문항별 의견**(`fb_<문항번호>`)을 받으며 마지막에 전체 의견 칸을 둠. 순위 표(Q12)는 순위마다 약침 하나만, 선택한 보기를 다시 누르면 취소, ‘기타’를 고르면 내용 입력 필수 |

두 설문의 정의는 `src/forms.js` 하나에 있고, 백엔드 시드는 `scripts/build-backend.mjs`가 이 파일에서
gzip+base64로 생성합니다. 문항을 고칠 때는 `src/forms.js`만 고치고 `npm run build`를 다시 돌립니다.
(패널 검토 설문 `sarcopenia-panel-2026`은 `src/panel-form.js`에 따로 두고 `forms.js`에서 가져다 씁니다. 순위 중복 방지·다시 눌러 취소·1순위 약침 이름 표시·문항별 수정 의견 버튼은 `src/survey-ext.js`가 처리합니다. 관리자 화면에서 시트에 저장된 설문 사본이 있어도, 코드에 든 설문의 `meta.version`이 더 높으면 코드 쪽 설문을 씁니다.)

## 화면

- 상단: `S&R Lab` 엠블럼 + `설문 · eCRF 포털`, 우측 ⚙️(관리자)
- 응답자 화면: 설문 제목·예상 소요·익명 여부, 진행률(현재/전체 페이지, %), 카드형 문항. 모바일·태블릿·PC 대응
- 완료 화면: 접수번호, (수면 설문은) 자동 총점 요약, `다시 작성`·`설문 목록으로`
- 관리자(⚙️): 응답 서버 상태, 설문 목록(링크 복사·응답 보기·편집), 새 설문 JSON 추가/편집, 응답 시트 열기, CSV 내려받기
- 디자인: 딥 틸 `#0F4C4C` / `#133C3C`, 웜 아이보리 `#F4F3EE` (S&R Lab 문서실과 같은 계열)

## 백엔드 (Google Apps Script)

| 항목 | 값 |
| --- | --- |
| 소유 계정 | `beanalogue.snrlab@gmail.com` |
| 프로젝트 | `S&R_설문포털_응답DB` — https://script.google.com/home/projects/1U7bx6ro_ccOq5CAofqJb4qgfqiTqraeIOw57Nx0Cwb9Nv4q6K88Na_P_/edit |
| 웹앱 URL | https://script.google.com/macros/s/AKfycbxFub9Jxh9MvepmtlJLhwGXwn3oFy1sb_pUGHF-CNxS_WKzEVuwzGqQ_mZYwZ9A8FLwFg/exec |
| 배포 | 웹앱 · 실행 계정 “나” · 액세스 “모든 사용자” (버전 2, 2026-12-03) |
| 스프레드시트 | `S&R_설문포털_응답DB` — https://docs.google.com/spreadsheets/d/1oUl-nuaEvC2kQDQgDZFYFKB5e1zEyL2_WHxmwpHyQkc/edit |
| 관리자 열쇠 | Script Properties `SURVEY_ADMIN_KEY` (공개하지 않음 · 스파크가 별도 전달) |

- `Forms` 시트: 슬러그 / 제목 / 설명 / 설문 JSON / 공개 / 수정시각 / 수정자
- `Responses` 시트: 접수시각 / 접수번호 / 슬러그 / 설문제목 / 응답 JSON / 소요시간(초) / 접속기기
- API: `POST text/plain` 에 JSON 한 덩어리 — `ping`, `forms`, `form`, `submit`, `auth`, `responses`, `saveForm`, `deleteResponse`
- 응답 저장은 `LockService`로 직렬화하고, 접수번호는 `RyyMMdd-XXXXXX` 형식입니다.
- 열쇠를 바꾸려면 프로젝트 설정 → 스크립트 속성의 `SURVEY_ADMIN_KEY` 값을 고칩니다(또는 편집기에서 `setAdminKey('새열쇠')` 실행, 6자 이상).

백엔드 코드는 계정 정보를 다루므로 **공개 저장소에 올리지 않습니다**. 작업 사본은 `backend/`
(`Code.template.gs` → `Code.gs`, `api.mjs`)에 있으며, 고칠 때는 편집기에서 저장 → 배포 관리 → 새 버전.

## 빌드

Node 22 이상. 이 작업 공간에서는 `PATH=/workspace/work/node/bin:$PATH`.

```bash
npm install
BACKEND_URL='https://script.google.com/macros/s/.../exec' npm run build   # dist/
npm run serve                                                            # http://127.0.0.1:8517
node tests/e2e.mjs                                                       # 실제 백엔드 E2E
```

`npm run build`는 `dist/`에 정적 파일을 냅니다. 백엔드 시드 사본은 `npm run build:backend`가 `backend/Code.gs`로 만듭니다(공개 저장소에는 백엔드를 올리지 않음).
`build.mjs`는 `BACKEND_URL` 환경변수를 앱에 내장합니다. 관리자 화면의 “서버 주소”에서 브라우저별로
다른 주소를 쓸 수도 있습니다(기본값으로 되돌리기 가능).

## 배포 (GitHub Pages)

`npm run pages`가 `dist/`를 `docs/`로 복사합니다. GitHub Pages를 **main 브랜치 /docs 폴더**로 두면
소스와 배포본을 한 번에 올릴 수 있습니다.

```bash
npm run pages
git add -A && git commit -m "빌드 갱신" && git push
```

GitHub Pages 설정: `main` 브랜치 `/docs` 폴더.

## 보안·한계

- 웹앱이 “모든 사용자”라 주소를 아는 사람은 설문 목록을 읽고 응답을 제출할 수 있습니다. 응답 **조회·설문 편집**은 관리자 열쇠가 있어야 합니다.
- 응답 시트는 `beanalogue.snrlab@gmail.com` 드라이브에 있고 공유 범위는 드라이브 설정을 따릅니다(링크 공개로 바꾸지 않음).
- 검색엔진에는 노출하지 않도록 `noindex`를 넣었습니다.
- 설문 JSON은 관리자 화면에서 바로 고칠 수 있지만, 문항 구조를 크게 바꾸면 기존 응답의 키가 달라집니다. 운영 중인 설문은 새 슬러그로 복제해 쓰는 편이 안전합니다.
- 테스트 응답은 확인 후 삭제했습니다(`deleteResponse`). 2026-12-03 기준 `Responses` 시트는 비어 있습니다.
