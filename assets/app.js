/*!
 * app.js — Luxline 화면. 셈은 luxline.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import {
  analyze, toCsv, AXES, classify, rowVerdict, parseAsOf,
} from "./luxline.js";
import { sample } from "../data/samples.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");

let state = null;
let filter = "all";
let codeFilter = "all";

const d1 = (v) => Number(v).toFixed(1);
const n0 = (v) => (v == null ? "—" : NF.format(Math.round(v)));

const T = {
  ko: {
    ready: (s) => `전시품 ${NF.format(s.stats.rows)}건 · 민감 재질 ${NF.format(s.stats.sensitive)} · 조도 초과 ${NF.format(s.stats.overLux)} · 적산 초과 ${NF.format(s.stats.overDose)} · 기준 ${s.ruleDate}`,
    empty: "전시 대장을 기다리는 중입니다.",
    noDoc: "판정할 대장이 없습니다.",
    badHeader: "머리글에서 전시ID(또는 전시품명) 열을 찾지 못했습니다. 첫 줄에 열 이름을 적어 주세요.",
    emptyTable: "대장에 읽을 행이 없습니다.",
    scoreNote: (v, a) => `규칙 ${v} · 기준일 ${a}`,
    axesNote: (p) => `${p} / 8 신호`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "지적한 자리가 없습니다. 남은 것은 전시 조건을 현장에서 다시 재 보는 몫입니다.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.ko }), {}),
    code: {
      id_missing: { title: () => "전시ID가 없습니다", text: (d) => `${NF.format(d.n)}건에 전시ID가 없습니다. 지적과 전시 허가 문서를 맞추려면 번호가 필요합니다.` },
      title_missing: { title: () => "전시품명이 없습니다", text: (d) => `${NF.format(d.n)}건에 전시품명이 없습니다. 무엇을 전시하는지 남지 않으면 재질도 한도도 정할 수 없습니다.` },
      room_missing: { title: () => "전시실이 없습니다", text: (d) => `${NF.format(d.n)}건에 전시실이 없습니다. 어느 공간의 측정값인지 모르면 이상이 생겼을 때 그 방을 찾을 수 없습니다.` },
      dup_item: { title: () => "같은 전시품이 같은 전시실에 두 줄", text: (d) => `${NF.format(d.n)}건은 전시품명과 전시실이 같습니다. 한 건을 두 번 적었는지, 실제로 두 자리에 나누어 걸었는지 확인해 주세요.` },
      material_missing: { title: () => "자료유형을 읽지 못했습니다", text: (d) => `${NF.format(d.n)}건의 자료유형이 비었거나 재질을 알아볼 수 없습니다. 재질을 모르면 어느 조도·적산조도 한도를 적용할지 정할 수 없습니다(CIE 157:2004의 네 무리).` },
      lux_missing: { title: () => "조도를 재지 않았습니다", text: (d) => `${NF.format(d.n)}건에 조도 측정값이 없습니다. [별표 6]은 전시관의 원본전시 기준을 50~200럭스로 두고, 재질에 따라 그보다 낮은 값이 필요합니다.` },
      lux_over: { title: () => "재질 한도를 넘는 조도입니다", text: (d) => `${NF.format(d.n)}건은 측정 조도가 그 재질의 한도를 넘습니다. 가장 심한 행은 한도의 ${d1((d.worst || 0) * 100)}%입니다. 밝기를 낮추거나 노출 시간을 줄이세요 — 빛에 의한 손상은 되돌릴 수 없습니다.` },
      dose_missing: { title: () => "적산조도를 셀 수 없습니다", text: (d) => `${NF.format(d.n)}건은 하루 노출시간이나 전시일수가 비어 있습니다. 조도만으로는 위험을 알 수 없고, 조도 × 시간의 누적이 손상을 만듭니다.` },
      dose_over: { title: () => "연간 한도를 넘는 적산조도입니다", text: (d) => `${NF.format(d.n)}건은 전시 기간을 1년으로 환산한 적산조도가 그 재질의 연간 한도를 넘습니다. 가장 심한 행은 한도의 ${d1((d.worst || 0) * 100)}%입니다. 원본을 교체하거나 조명 시간을 줄이세요.` },
      dose_near: { title: () => "연간 한도에 가깝습니다", text: (d) => `${NF.format(d.n)}건은 환산 적산조도가 연간 한도의 75%를 넘습니다(가장 높은 행 ${d1((d.worst || 0) * 100)}%). 남은 기간에 노출을 늘리면 한도를 넘습니다.` },
      climate_missing: { title: () => "온도·습도가 비었습니다", text: (d) => `${NF.format(d.n)}건에 온도나 습도가 없습니다. [별표 6]은 20±2℃, 50±5%를 기준으로 두고, 같은 법 제60조 제2항은 그 준수 여부를 매년 5월 31일까지 통보하도록 합니다.` },
      temp_over: { title: () => "온도가 기준을 벗어났습니다", text: (d) => `${NF.format(d.n)}건의 온도가 20±2℃를 벗어났습니다(가장 큰 편차 ${d1(d.worst || 0)}℃). 온도가 오르면 열화가 빨라지고, 진열장 안의 습도도 함께 흔들립니다.` },
      rh_over: { title: () => "습도가 기준을 벗어났습니다", text: (d) => `${NF.format(d.n)}건의 습도가 50±5%를 벗어났습니다(가장 큰 편차 ${d1(d.worst || 0)}%p). 습도가 높으면 곰팡이와 금속 부식, 낮으면 종이의 갈라짐이 옵니다.` },
      air_missing: { title: () => "공기질을 재지 않았습니다", text: (d) => `${NF.format(d.n)}건에 공기질 측정값이 없습니다. [별표 6]은 미세먼지(PM-10) 50㎍/㎥, 이산화황·산화질소 0.05ppm 이하, 포름알데히드 120㎍/㎥, 휘발성유기화합물 400㎍/㎥를 기준으로 둡니다.` },
      air_over: { title: () => "공기질 측정값이 기준을 넘습니다", text: (d) => `${NF.format(d.n)}건에 기준을 넘는 값이 있습니다(“${d.sample || "—"}”). 전시장 마감재와 페인트에서 나오는 가스는 종이와 금속을 함께 상하게 합니다.` },
      uv_missing: { title: () => "자외선 차단 여부가 비었습니다", text: (d) => `${NF.format(d.n)}건에 자외선 차단 여부가 없습니다. [별표 6]은 보존서고에 자외선 차단등 설치를 요구하고, 전시관도 같은 이유로 차단이 필요합니다.` },
      uv_absent: { title: () => "자외선을 차단하지 않습니다", text: (d) => `${NF.format(d.n)}건은 자외선 차단이 없다고 적혀 있습니다. 자외선은 같은 럭스에서도 손상을 키우므로, 필터가 없으면 조도를 맞춰도 부족합니다.` },
      case_open: { title: () => "진열장이 열려 있습니다", text: (d) => `${NF.format(d.n)}건은 진열장이 개방·미사용입니다. 먼지와 해충, 관람객의 접촉, 국소 조명의 열이 그대로 전시품에 닿습니다.` },
      measured_missing: { title: () => "측정일이 없습니다", text: (d) => `${NF.format(d.n)}건에 측정일이 없습니다. 언제 잰 값인지 모르면 지금도 그 값인지 아무도 답할 수 없습니다.` },
      measured_stale: { title: () => "측정이 한 해를 넘겼습니다", text: (d) => `${NF.format(d.n)}건은 마지막 측정일이 ${NF.format(d.days || 0)}일 전입니다. 전시 도중 조건은 바뀌므로 한 해에 한 번은 다시 재야 합니다.` },
      cadence_missing: { title: () => "점검 주기가 없습니다", text: (d) => `${NF.format(d.n)}건에 점검 주기가 없습니다. 전시 중에는 조도·온습도를 주 1회 이상 재는 것이 권고 수준입니다.` },
      cadence_thin: { title: () => "점검 주기가 길습니다", text: (d) => `${NF.format(d.n)}건은 점검 주기가 ${NF.format(d.days || 0)}일에 한 번입니다. 이상은 주 단위로 생깁니다 — 조명이 바뀌고, 문이 열리고, 제습기가 멈춥니다.` },
      cadence_far: { title: () => "점검이 분기보다 뜸합니다", text: (d) => `${NF.format(d.n)}건은 점검 주기가 ${NF.format(d.days || 0)}일에 한 번입니다. 두 번의 점검 사이에 한 철이 통째로 지나갑니다.` },
      staff_missing: { title: () => "담당자가 없습니다", text: (d) => `${NF.format(d.n)}건에 측정 담당자가 없습니다. 값이 이상할 때 누가 다시 재고 누구에게 보고할지 정해져 있어야 합니다.` },
      log_missing: { title: () => "점검일지가 없습니다", text: (d) => `${NF.format(d.n)}건에 점검일지가 없습니다. 측정값이 숫자로만 남고 판단이 남지 않으면, 다음 담당자는 같은 자리에서 다시 헤맵니다.` },
    },
    fixLost: (v) => `−${d1(v)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 전시 조건을 현장에서 다시 재 보는 몫입니다.",
    fixNote: (n) => `${NF.format(n)}건 확인`,
    next: {
      identify: "전시ID·전시품명·전시실을 먼저 채웁니다. 이 셋이 없으면 나머지 측정값이 어느 자리의 것인지 남지 않습니다.",
      material: "자료유형을 재질로 적습니다(지류·직물·목재·금속·도자·사진 등). 재질이 한도와 연간 적산조도를 정합니다.",
      lux: "전시품 위치에서 조도를 잽니다. 지류·직물·사진은 50럭스, 목재·칠기는 200럭스, 금속·도자는 [별표 6]의 200럭스가 상한입니다.",
      dose: "하루 노출시간과 전시일수를 적어 연간 적산조도를 셉니다. 넘으면 원본 교체 주기를 앞당기거나 조명 시간을 줄입니다.",
      climate: "온도 20±2℃, 습도 50±5%를 맞추고, 진열장 안쪽 값을 잽니다. 항온·항습 설비가 있어도 문이 열리면 흔들립니다.",
      air: "미세먼지·이산화황·산화질소·포름알데히드·휘발성유기화합물을 재서 기준과 견줍니다. 마감 공사 뒤에는 특히 다시 잽니다.",
      case: "자외선 차단 필름이나 차단등을 설치하고, 진열장은 먼지와 접촉을 막도록 닫습니다.",
      record: "측정일·담당자·점검일지를 남기고, 전시 중에는 주 1회 이상 잽니다. 5월 31일 통보 자료도 여기서 나옵니다.",
    },
    report: (r) => [
      `전시품 ${NF.format(r.stats.rows)}건을 식별·전시실, 재질·한도, 조도, 적산조도, 온·습도, 공기질, 차단·진열장, 측정·기록의 여덟 신호에 견주었습니다(규칙 ${r.ruleDate}, 기준일 ${r.asOf}).`,
      `빛에 민감한 재질(CIE 3·4무리)은 ${NF.format(r.stats.sensitive)}건이고, 조도가 재질 한도를 넘은 것은 ${NF.format(r.stats.overLux)}건, 전시 기간을 1년으로 환산한 적산조도가 연간 한도를 넘은 것은 ${NF.format(r.stats.overDose)}건입니다. 온·습도가 [별표 6] 기준을 벗어난 전시품은 ${NF.format(r.stats.climateOut)}건, 공기질 측정값이 기준을 넘은 것은 ${NF.format(r.stats.airOut)}건입니다.`,
      `자외선 차단이 확인되지 않은 전시품은 ${NF.format(r.stats.noUv)}건, 측정 기록이 없는 것은 ${NF.format(r.stats.noMeasure)}건입니다. 지적은 모두 ${NF.format(r.stats.findings)}가지(높음 ${NF.format(r.stats.highCount)}·보통 ${NF.format(r.stats.medCount)}·낮음 ${NF.format(r.stats.lowCount)})이고, 행 평균은 ${d1(r.stats.avgRow)}점입니다.`,
      `판정은 ${r.score.toFixed(1)} ${r.grade}입니다: ${AXES.map((s) => `${s.ko} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      `이 도구는 대장에 적힌 측정값만 셉니다. 전시품이 실제로 손상되었는지, 기관이 법을 지켰는지는 판단하지 않습니다. 기준은 「공공기록물 관리에 관한 법률 시행령」 제60조와 [별표 6](온도 20±2℃·습도 50±5%·전시관 50~200럭스·공기질 5종), CIE 157:2004의 재질별 조도·연간 적산조도입니다. 제60조 제2항의 매년 5월 31일 통보는 이 도구가 대신하지 않습니다. 이 페이지는 감사나 법률 자문이 아닙니다.`,
    ],
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 골라 직접 복사해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    fileBig: "파일이 2MB를 넘습니다. 필요한 부분만 붙여넣어 주세요.",
    fileOk: (n) => `${NF.format(n)}행을 읽었습니다.`,
    fileError: "파일을 읽지 못했습니다.",
    mapNote: (a) => `${NF.format(a)}행`,
    identNote: (n) => `${NF.format(n)}행`,
    identEmpty: "조건에 맞는 행이 없습니다.",
    identHint: (n) => (n ? `${NF.format(n)}행을 보여 줍니다. “빛 한도”는 재질·조도·적산조도 가운데 흠이 있는 행, “온습도·공기”는 온도·습도·공기질이 기준을 벗어난 행, “차단·기록”은 자외선 차단·진열장·측정 기록이 빠진 행입니다.` : "—"),
    band: {
      ready: "그대로 두어도 되는 대장 — 남은 것은 현장 재측정",
      partial: "위험이 섞인 대장 — 빛 한도부터",
      poor: "먼저 조명을 낮춰야 할 전시품이 있는 대장",
    },
    headers: { who: "전시품", material: "재질", lux: "조도", dose: "적산", verdict: "판정" },
    verdict: { grade: "재질·조도 미비", light: "빛 한도 초과", dose: "적산자료 없음", case: "자외선 차단 없음", climate: "온습도 이탈", air: "공기질 초과", record: "기록 미비", clear: "정상" },
    noDate: "—",
  },
  en: {
    ready: (s) => `${NF.format(s.stats.rows)} items · light-sensitive ${NF.format(s.stats.sensitive)} · over lux ${NF.format(s.stats.overLux)} · over dose ${NF.format(s.stats.overDose)} · rules ${s.ruleDate}`,
    empty: "Waiting for a display register.",
    noDoc: "No register to check.",
    badHeader: "No item ID (or item) column was found in the header. Put the column names on the first line.",
    emptyTable: "The register has no readable row.",
    scoreNote: (v, a) => `rules ${v} · as of ${a}`,
    axesNote: (p) => `${p} / 8 signals`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing was flagged. What remains is measuring the display conditions again on site.",
    axes: AXES.reduce((o, s) => ({ ...o, [s.key]: s.en }), {}),
    code: {
      id_missing: { title: () => "No item ID", text: (d) => `${NF.format(d.n)} rows have no item ID. A number is needed to line a finding up with the display authorisation.` },
      title_missing: { title: () => "No item name", text: (d) => `${NF.format(d.n)} rows name no item. Without knowing what is shown, neither material nor limit can be set.` },
      room_missing: { title: () => "No room", text: (d) => `${NF.format(d.n)} rows name no room. Without knowing which space the reading came from, that room cannot be found when something goes wrong.` },
      dup_item: { title: () => "Same item twice in one room", text: (d) => `${NF.format(d.n)} rows share an item name and a room. Check whether one line was entered twice or two places really are in use.` },
      material_missing: { title: () => "Material cannot be read", text: (d) => `${NF.format(d.n)} rows leave the material empty or unrecognisable. Without the material there is no way to choose a lux or dose limit (the four CIE 157:2004 groups).` },
      lux_missing: { title: () => "Illuminance not measured", text: (d) => `${NF.format(d.n)} rows give no illuminance. Annex 6 of the Enforcement Decree sets original-material display at 50–200 lux, and some materials need less.` },
      lux_over: { title: () => "Illuminance over the material limit", text: (d) => `${NF.format(d.n)} rows measure above the limit for that material; the worst is at ${d1((d.worst || 0) * 100)}% of it. Lower the light or cut the hours — light damage cannot be undone.` },
      dose_missing: { title: () => "Light dose cannot be counted", text: (d) => `${NF.format(d.n)} rows leave hours per day or display days empty. Illuminance alone does not show the risk; the dose — lux times time — is what damages.` },
      dose_over: { title: () => "Light dose over the yearly limit", text: (d) => `${NF.format(d.n)} rows exceed the yearly dose for their material once the display period is scaled to a year; the worst is at ${d1((d.worst || 0) * 100)}% of the limit. Rotate the original or shorten the lit hours.` },
      dose_near: { title: () => "Close to the yearly dose limit", text: (d) => `${NF.format(d.n)} rows are above 75% of the yearly dose (the highest at ${d1((d.worst || 0) * 100)}%). More exposure in the remaining period will cross the limit.` },
      climate_missing: { title: () => "Temperature or RH missing", text: (d) => `${NF.format(d.n)} rows give no temperature or RH. Annex 6 sets 20±2 ℃ and 50±5%, and Article 60(2) requires compliance to be reported to the central archives by 31 May each year.` },
      temp_over: { title: () => "Temperature out of range", text: (d) => `${NF.format(d.n)} rows fall outside 20±2 ℃ (largest deviation ${d1(d.worst || 0)} ℃). Warmer air speeds decay and swings the humidity inside the case.` },
      rh_over: { title: () => "Humidity out of range", text: (d) => `${NF.format(d.n)} rows fall outside 50±5% (largest deviation ${d1(d.worst || 0)} points). High humidity brings mould and corrosion; low humidity cracks paper.` },
      air_missing: { title: () => "Air quality not measured", text: (d) => `${NF.format(d.n)} rows give no air reading. Annex 6 sets PM-10 at 50 ㎍/㎥, sulphur dioxide and nitrogen oxides at or below 0.05 ppm, formaldehyde at 120 ㎍/㎥ and VOCs at 400 ㎍/㎥.` },
      air_over: { title: () => "Air reading over the limit", text: (d) => `${NF.format(d.n)} rows carry a value over the limit (“${d.sample || "—"}”). Gases from finishes and paint damage paper and metal alike.` },
      uv_missing: { title: () => "UV filtering not recorded", text: (d) => `${NF.format(d.n)} rows leave UV filtering empty. Annex 6 requires UV-filtering lamps in the stack area, and a gallery needs the same for the same reason.` },
      uv_absent: { title: () => "No UV filtering", text: (d) => `${NF.format(d.n)} rows record no UV filtering. Ultraviolet raises damage at the same lux, so matching the lux alone is not enough without a filter.` },
      case_open: { title: () => "Display case left open", text: (d) => `${NF.format(d.n)} rows are open or without a case. Dust, pests, visitors' hands and the heat of spotlights reach the item directly.` },
      measured_missing: { title: () => "No date of measurement", text: (d) => `${NF.format(d.n)} rows give no date. Without knowing when the reading was taken, no one can say it still holds.` },
      measured_stale: { title: () => "Measurement older than a year", text: (d) => `${NF.format(d.n)} rows were last measured ${NF.format(d.days || 0)} days ago. Conditions move during a display; measure again at least once a year.` },
      cadence_missing: { title: () => "No check cycle", text: (d) => `${NF.format(d.n)} rows give no check cycle. During a display, lux and climate should be read at least weekly.` },
      cadence_thin: { title: () => "Check cycle too long", text: (d) => `${NF.format(d.n)} rows are checked once every ${NF.format(d.days || 0)} days. Problems appear by the week — a lamp is swapped, a door is opened, a dehumidifier stops.` },
      cadence_far: { title: () => "Checked less than quarterly", text: (d) => `${NF.format(d.n)} rows are checked once every ${NF.format(d.days || 0)} days. A whole season passes between two readings.` },
      staff_missing: { title: () => "No one named", text: (d) => `${NF.format(d.n)} rows name no one who measured. Someone has to be named to measure again and report when a value looks wrong.` },
      log_missing: { title: () => "No check log", text: (d) => `${NF.format(d.n)} rows keep no log. Numbers without a recorded judgement leave the next person to work it out again from the same place.` },
    },
    fixLost: (v) => `−${d1(v)} pts`,
    fixEmpty: "No points lost. What remains is measuring the display conditions again on site.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      identify: "Fill in item ID, name and room first. Without these three, no reading is tied to a place.",
      material: "Write the material (paper, textile, wood, metal, ceramic, photograph). The material sets the limit and the yearly dose.",
      lux: "Measure at the item. Paper, textile and photographs take 50 lux; wood and lacquer 200 lux; metal and ceramic are capped at 200 lux by Annex 6.",
      dose: "Record hours per day and display days to get the yearly dose. If it is over, rotate the original sooner or shorten the lit hours.",
      climate: "Hold 20±2 ℃ and 50±5%, measured inside the case. HVAC does not keep the case steady once the door opens.",
      air: "Measure PM-10, sulphur dioxide, nitrogen oxides, formaldehyde and VOCs against the limits — again after any finishing work.",
      case: "Fit UV-filtering film or lamps, and close the case against dust and touch.",
      record: "Keep the date, the person and a log, and measure at least weekly during a display. The 31 May report comes from this record.",
    },
    report: (r) => [
      `${NF.format(r.stats.rows)} display items were judged on identity and room, material and limit, illuminance, light dose, temperature and RH, air quality, UV filtering and case, and measurement and record (rules ${r.ruleDate}, as of ${r.asOf}).`,
      `${NF.format(r.stats.sensitive)} items are light-sensitive (CIE groups 3 and 4), ${NF.format(r.stats.overLux)} measure above their material's lux limit, and ${NF.format(r.stats.overDose)} exceed the yearly dose once the display period is scaled to a year. ${NF.format(r.stats.climateOut)} items fall outside the Annex 6 climate range and ${NF.format(r.stats.airOut)} carry an air reading over the limit.`,
      `${NF.format(r.stats.noUv)} items have no confirmed UV filtering and ${NF.format(r.stats.noMeasure)} have no measurement on record. ${NF.format(r.stats.findings)} kinds of finding were raised (${NF.format(r.stats.highCount)} high, ${NF.format(r.stats.medCount)} medium, ${NF.format(r.stats.lowCount)} low); the average row scores ${d1(r.stats.avgRow)}.`,
      `The verdict is ${r.score.toFixed(1)} ${r.grade}: ${AXES.map((s) => `${s.en} ${d1(r.axes[s.key])}/${s.max}`).join(" · ")}.`,
      `This tool counts the readings the register holds. It does not judge whether an item was damaged or whether the institution obeyed the law. The basis is Article 60 and Annex 6 of the Enforcement Decree of the Public Records Management Act (20±2 ℃, 50±5%, 50–200 lux for original material, five air limits) and the material limits and yearly doses of CIE 157:2004. The 31 May report under Article 60(2) is not made by this page. This page is not an audit or legal advice.`,
    ],
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedCsv: "CSV saved.",
    fileBig: "The file is over 2 MB. Paste only the part you need.",
    fileOk: (n) => `Read ${NF.format(n)} rows.`,
    fileError: "Could not read the file.",
    mapNote: (a) => `${NF.format(a)} rows`,
    identNote: (n) => `${NF.format(n)} rows`,
    identEmpty: "No row matches the filter.",
    identHint: (n) => (n ? `${NF.format(n)} rows shown. “Light limit” means a row with a problem in material, lux or dose; “climate or air” means temperature, RH or air out of range; “filter or record” means UV filtering, case or measurement record missing.` : "—"),
    band: {
      ready: "A register fit to leave as it is — what remains is measuring again on site",
      partial: "A register with risk in it — start with the light limits",
      poor: "A register with items whose light must come down first",
    },
    headers: { who: "Item", material: "Material", lux: "Lux", dose: "Dose", verdict: "Verdict" },
    verdict: { grade: "material or lux missing", light: "over the light limit", dose: "no dose data", case: "no UV filter", climate: "climate out", air: "air out", record: "record thin", clear: "clear" },
    noDate: "—",
  },
};

const t = T[EN ? "en" : "ko"];
const signalName = (key) => t.axes[key] || key;

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low", "#k-rows"]) $(id).textContent = "0";
  for (const id of ["#k-avg", "#k-worst", "#k-flagged"]) $(id).textContent = "—";
  for (const id of ["#axis-bars", "#findings", "#row-chart", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#ident-table tbody").innerHTML = "";
  $("#map-note").textContent = "—";
  $("#ident-note").textContent = "—";
  $("#ident-hint").textContent = "—";
}

function run() {
  state = analyze($("#doc-text").value);
  render();
}

function render() {
  const r = state;
  if (!r || r.ok === false) {
    if (r && r.error === "header") $("#input-status").textContent = t.badHeader;
    else if (r && r.error === "empty") $("#input-status").textContent = t.emptyTable;
    renderEmpty();
    return;
  }
  $("#input-status").textContent = t.ready(r);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#grade").dataset.grade = r.grade;
  $("#score-note").textContent = t.scoreNote(r.ruleDate, r.asOf);
  const full = AXES.filter((s) => r.axes[s.key] >= s.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(full);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#c-high").textContent = String(r.stats.highCount);
  $("#c-med").textContent = String(r.stats.medCount);
  $("#c-low").textContent = String(r.stats.lowCount);

  renderAxes(r);
  renderFindings(r);
  renderRowChart(r);
  renderIdentTable(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const s of AXES) {
    const v = r.axes[s.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= s.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = signalName(s.key);
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / s.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${s.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function findingText(f) {
  const c = t.code[f.code] || { title: () => f.code, text: () => "" };
  const data = { ...f.data, n: f.rows.length || f.data.n || 0 };
  return { title: c.title(data), text: c.text(data) };
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = title;
    head.appendChild(h);
    if (f.rows.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = EN
        ? `row ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` +${f.rows.length - 8}` : ""}`
        : `행 ${f.rows.slice(0, 8).join(", ")}${f.rows.length > 8 ? ` 외 ${f.rows.length - 8}` : ""}`;
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = text;
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function renderRowChart(r) {
  const box = $("#row-chart");
  box.innerHTML = "";
  $("#map-note").textContent = t.mapNote(r.stats.rows);
  for (const row of r.rowScore) {
    const el = document.createElement("div");
    el.className = "srow";
    el.dataset.status = row.score >= 90 ? "ok" : row.score >= 75 ? "watch" : "tight";
    el.title = `${row.i}. ${row.title}`;
    const name = document.createElement("span");
    name.className = "srow__name";
    name.textContent = String(row.i).padStart(2, "0");
    const track = document.createElement("span");
    track.className = "srow__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, row.score))}%`;
    track.appendChild(fill);
    const mark = document.createElement("b");
    mark.className = "srow__cap";
    mark.style.left = "90%";
    track.appendChild(mark);
    const val = document.createElement("span");
    val.className = "srow__val";
    val.textContent = d1(row.score);
    el.append(name, track, val);
    box.appendChild(el);
  }
  $("#k-rows").textContent = NF.format(r.stats.rows);
  $("#k-avg").textContent = d1(r.stats.avgRow);
  const worst = r.stats.worst;
  $("#k-worst").textContent = worst ? `${d1(worst.score)}` : "—";
  $("#k-worst").title = worst ? `${worst.i}. ${worst.title}` : "";
  $("#k-flagged").textContent = NF.format(r.rowScore.filter((x) => x.score < 90).length);
}

function flagsOf(row) {
  const c = classify(row, parseAsOf(state && state.asOf));
  return {
    light: c.materialMissing || c.luxMissing || c.luxOver || c.doseOver || c.doseMissing,
    space: c.climateMissing || c.tempOver || c.rhOver || c.airOver || c.airMissing,
    guard: c.uvAbsent || c.uvMissing || c.caseOpen || c.measuredMissing || c.cadenceMissing || c.cadenceThin || c.logMissing,
  };
}

function doseCell(row) {
  const c = classify(row, parseAsOf(state && state.asOf));
  if (c.limits.dose === null) return EN ? "no limit" : "한도 없음";
  if (c.annual === null) return t.noDate;
  return `${n0(c.annual)} / ${n0(c.limits.dose)}`;
}

function renderIdentTable(r) {
  const tb = $("#ident-table tbody");
  tb.innerHTML = "";
  const rows = r.rows.filter((row) => (codeFilter === "all" ? true : flagsOf(row)[codeFilter]));
  $("#ident-note").textContent = t.identNote(rows.length);
  $("#ident-hint").textContent = t.identHint(rows.length);
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.textContent = t.identEmpty;
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  for (const row of rows) {
    const verdict = rowVerdict(row, { asOf: r.asOf });
    const who = row.title ? (row.title.length > 22 ? row.title.slice(0, 22) + "…" : row.title) : (row.id || "—");
    const whoText = row.room ? `${who} · ${row.room}` : who;
    const f = flagsOf(row);
    const cells = [
      [whoText, ""],
      [row.materialRaw || t.noDate, f.light ? "bad" : ""],
      [row.luxRaw || t.noDate, f.light ? "bad" : ""],
      [doseCell(row), f.light ? "bad" : ""],
      [t.verdict[verdict] || verdict, verdict === "clear" ? "ok" : "bad"],
    ];
    const tr = document.createElement("tr");
    for (const [text, cls] of cells) {
      const td = document.createElement("td");
      td.textContent = String(text);
      if (cls) td.dataset.k = cls;
      tr.appendChild(td);
    }
    tb.appendChild(tr);
  }
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((s) => ({ s, lost: Math.round((s.max - r.axes[s.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ s, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = signalName(s.key);
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[s.key];
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const { title, text } = findingText(f);
    const li = document.createElement("li");
    li.textContent = `${title} — ${text}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function reportText() {
  if (!state || state.ok === false) return "";
  return t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n");
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

function useSample(kind, focus = true) {
  $("#doc-text").value = sample(kind, EN ? "en" : "ko");
  run();
  if (focus) $("#doc-text").focus({ preventScroll: true });
}

function wire() {
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
    $("#doc-text").focus();
  });
  $("#sample-bad").addEventListener("click", () => useSample("bad"));
  $("#sample-bad-2").addEventListener("click", () => useSample("bad"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));

  $("#file-input").addEventListener("change", async (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      $("#input-status").textContent = t.fileBig;
      return;
    }
    try {
      const text = await file.text();
      $("#doc-text").value = text;
      $("#input-status").textContent = t.fileOk(text.split(/\r?\n/).filter((l) => l.trim()).length - 1);
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderFindings(state);
    });
  });

  $$(".seg2[data-code]").forEach((b) => {
    b.addEventListener("click", () => {
      codeFilter = b.dataset.code;
      $$(".seg2[data-code]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state && state.ok !== false) renderIdentTable(state);
    });
  });

  $("#copy-report").addEventListener("click", () => copyText(reportText(), $("#report-status")));
  $("#export-md").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    const md = `# ${EN ? "Display conditions register — Luxline" : "전시환경 대장 — Luxline"}\n\n` + t.report(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("luxline-report.md", md, "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  $("#export-csv").addEventListener("click", () => {
    if (!state || state.ok === false) return;
    download("luxline-register.csv", toCsv(state, EN ? "en" : "ko"), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("bad", false);
