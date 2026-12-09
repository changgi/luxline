import { describe, it, expect } from "vitest";
import {
  analyze, parseCsvLine, parseTable, parseNumber, parseDate, groupOf, limitsFor,
  uvKind, caseKind, airKind, cadenceDays, hasText, classify, rowVerdict,
  gradeOf, bandOf, toCsv, AXES, GROUPS, VERSION, RULE_DATE, STATUTORY_LUX,
} from "../assets/luxline.js";
import { SAMPLE_BAD_KO, SAMPLE_CLEAN_KO, SAMPLE_BAD_EN, SAMPLE_CLEAN_EN } from "../data/samples.js";

const AS = "2026-12-10";
const run = (t, asOf = AS) => analyze(t, { asOf });
const row = (t, i = 0) => parseTable(t).rows[i];
const codes = (r) => r.findings.map((f) => f.code);
const finding = (r, code) => r.findings.find((f) => f.code === code);
const HEAD = "전시ID,전시품명,전시실,전시명,자료유형,조도,하루노출시간,전시일수,온도,습도,공기질,자외선차단,진열장,측정일,점검주기,담당자,점검일지";
const line = (over = {}) => {
  const base = {
    id: "L-1", title: "지도", room: "제1전시실", show: "전시", material: "지류", lux: "45",
    hours: "6", days: "60", temp: "20.4", rh: "52", air: "적합", uv: "예", kase: "밀폐",
    measured: "2026-12-01", cadence: "주 1회", staff: "박", log: "있음",
  };
  const v = { ...base, ...over };
  return [v.id, v.title, v.room, v.show, v.material, v.lux, v.hours, v.days, v.temp, v.rh,
    v.air, v.uv, v.kase, v.measured, v.cadence, v.staff, v.log].join(",");
};
const one = (over) => run(`${HEAD}\n${line(over)}`);

describe("CSV 읽기", () => {
  it("쉼표와 따옴표를 읽는다", () => {
    expect(parseCsvLine('"지도, 고문서",L-01,지류', ",")).toEqual(["지도, 고문서", "L-01", "지류"]);
  });
  it("탭도 읽는다", () => {
    expect(parseCsvLine("L-01\t지도\t지류", "\t")).toEqual(["L-01", "지도", "지류"]);
  });
  it("머리글 이름이 조금 달라도 알아본다", () => {
    const t = parseTable("유물번호,유물명,재질,럭스\nL-1,지도,지류,45");
    expect(t.ok).toBe(true);
    expect(t.rows[0].title).toBe("지도");
    expect(t.rows[0].luxRaw).toBe("45");
  });
  it("머리글에 ID도 이름도 없으면 header", () => {
    expect(parseTable("가,나,다\n1,2,3").error).toBe("header");
  });
  it("빈 표는 empty", () => {
    expect(parseTable("").error).toBe("empty");
    expect(parseTable(`${HEAD}\n`).error).toBe("empty");
  });
  it("행 번호는 1부터, 줄 번호는 머리글 다음부터 센다", () => {
    const t = parseTable(`${HEAD}\n${line()}\n${line({ id: "L-2" })}`);
    expect(t.rows.map((r) => [r.i, r.line])).toEqual([[1, 2], [2, 3]]);
  });
  it("열 순서가 바뀌어도 이름으로 찾는다", () => {
    const t = parseTable("조도,전시ID,전시품명,자료유형\n85,L-9,지도,지류");
    expect(t.rows[0]).toMatchObject({ id: "L-9", title: "지도", luxRaw: "85", materialRaw: "지류" });
  });
});

describe("값 해석", () => {
  it("숫자를 읽고 단위는 버린다", () => {
    expect(parseNumber("85")).toBe(85);
    expect(parseNumber("85 lux")).toBe(85);
    expect(parseNumber("1,200")).toBe(1200);
    expect(parseNumber("0.5시간")).toBe(0.5);
    expect(parseNumber("19.8℃")).toBe(19.8);
  });
  it("미측정·빈 값은 null", () => {
    expect(parseNumber("미측정")).toBeNull();
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("—")).toBeNull();
  });
  it("날짜를 읽고 없는 날짜는 버린다", () => {
    expect(parseDate("2026-12-01").toISOString().slice(0, 10)).toBe("2026-12-01");
    expect(parseDate("2026년 12월 1일").toISOString().slice(0, 10)).toBe("2026-12-01");
    expect(parseDate("2026-02-30")).toBeNull();
    expect(parseDate("미정")).toBeNull();
  });
  it("재질을 CIE 네 무리로 나눈다", () => {
    expect(groupOf("지도·고문서").key).toBe("medium");
    expect(groupOf("견직물").key).toBe("high");
    expect(groupOf("목재").key).toBe("low");
    expect(groupOf("청동 금속").key).toBe("insensitive");
    expect(groupOf("Paper document").key).toBe("medium");
    expect(groupOf("Newsprint").key).toBe("high");
    expect(groupOf("Wood").key).toBe("low");
    expect(groupOf("Ceramic").key).toBe("insensitive");
    expect(groupOf("")).toBeNull();
    expect(groupOf("모름")).toBeNull();
  });
  it("한도는 법정 상한과 재질 한도 가운데 낮은 쪽", () => {
    expect(limitsFor(groupOf("금속"))).toEqual({ lux: STATUTORY_LUX, dose: null });
    expect(limitsFor(groupOf("목재"))).toEqual({ lux: 200, dose: 600000 });
    expect(limitsFor(groupOf("직물"))).toEqual({ lux: 50, dose: 150000 });
    expect(limitsFor(groupOf("신문"))).toEqual({ lux: 50, dose: 15000 });
    expect(limitsFor(null)).toEqual({ lux: null, dose: null });
  });
  it("자외선 차단 여부를 읽는다", () => {
    expect(uvKind("예")).toBe(true);
    expect(uvKind("차단 필름")).toBe(true);
    expect(uvKind("Yes")).toBe(true);
    expect(uvKind("아니오")).toBe(false);
    expect(uvKind("없음")).toBe(false);
    expect(uvKind("No")).toBe(false);
    expect(uvKind("")).toBeNull();
  });
  it("진열장 상태를 읽는다", () => {
    expect(caseKind("밀폐")).toBe("closed");
    expect(caseKind("유리문")).toBe("closed");
    expect(caseKind("Sealed")).toBe("closed");
    expect(caseKind("개방")).toBe("open");
    expect(caseKind("없음")).toBe("open");
    expect(caseKind("Open")).toBe("open");
    expect(caseKind("")).toBeNull();
  });
  it("공기질은 오염물질 이름 뒤의 값을 읽는다", () => {
    expect(airKind("적합")).toMatchObject({ state: "ok" });
    expect(airKind("PM10 42, SO2 0.02")).toMatchObject({ state: "ok" });
    expect(airKind("PM10 62")).toMatchObject({ state: "over" });
    expect(airKind("VOC 480")).toMatchObject({ state: "over" });
    expect(airKind("HCHO 130")).toMatchObject({ state: "over" });
    expect(airKind("HCHO 90")).toMatchObject({ state: "ok" });
    expect(airKind("미측정").state).toBeNull();
    expect(airKind("").state).toBeNull();
  });
  it("점검 주기를 일수로 바꾼다", () => {
    expect(cadenceDays("매일")).toBe(1);
    expect(cadenceDays("상시")).toBe(1);
    expect(cadenceDays("주 2회")).toBe(4);
    expect(cadenceDays("주 1회")).toBe(7);
    expect(cadenceDays("Twice a week")).toBe(4);
    expect(cadenceDays("격주")).toBe(14);
    expect(cadenceDays("월 1회")).toBe(30);
    expect(cadenceDays("분기")).toBe(91);
    expect(cadenceDays("")).toBeNull();
  });
  it("hasText는 해당없음을 빈 값으로 본다", () => {
    expect(hasText("해당없음")).toBe(false);
    expect(hasText("박지훈")).toBe(true);
  });
});

describe("한 행의 판단", () => {
  it("적산조도는 조도 × 하루시간 × 일수, 연 환산은 365일 기준", () => {
    const c = classify(row(`${HEAD}\n${line({ lux: "85", hours: "8", days: "90" })}`), new Date("2026-12-10T12:00:00Z"));
    expect(c.dose).toBe(61200);
    expect(c.annual).toBe(248200);
    expect(c.doseOver).toBe(true);
  });
  it("금속·도자에는 적산조도 한도가 없다", () => {
    const c = classify(row(`${HEAD}\n${line({ material: "금속" })}`), new Date("2026-12-10T12:00:00Z"));
    expect(c.limits.dose).toBeNull();
    expect(c.doseOver).toBe(false);
  });
  it("온도 편차 2℃를 넘으면 이탈, 4℃를 넘으면 더 무겁다", () => {
    const warm = classify(row(`${HEAD}\n${line({ temp: "22.5" })}`), new Date("2026-12-10T12:00:00Z"));
    const hot = classify(row(`${HEAD}\n${line({ temp: "24.8" })}`), new Date("2026-12-10T12:00:00Z"));
    expect([warm.tempOver, warm.tempFar]).toEqual([true, false]);
    expect([hot.tempOver, hot.tempFar]).toEqual([true, true]);
  });
  it("습도 편차 5%p를 넘으면 이탈", () => {
    expect(classify(row(`${HEAD}\n${line({ rh: "55" })}`), new Date("2026-12-10T12:00:00Z")).rhOver).toBe(false);
    expect(classify(row(`${HEAD}\n${line({ rh: "56.5" })}`), new Date("2026-12-10T12:00:00Z")).rhOver).toBe(true);
  });
  it("측정일이 한 해를 넘으면 오래된 기록", () => {
    const c = classify(row(`${HEAD}\n${line({ measured: "2025-10-02" })}`), new Date("2026-12-10T12:00:00Z"));
    expect(c.measuredStale).toBe(true);
  });
});

describe("표본 판정", () => {
  const bad = run(SAMPLE_BAD_KO);
  const clean = run(SAMPLE_CLEAN_KO);

  it("위험이 섞인 표본은 61.1 C", () => {
    expect(bad.ok).toBe(true);
    expect(bad.score).toBe(61.1);
    expect(bad.grade).toBe("C");
    expect(bad.band).toBe("poor");
  });
  it("표본 행 수와 신호별 점수", () => {
    expect(bad.stats.rows).toBe(12);
    expect(bad.axes).toEqual({ identify: 6.7, material: 14, lux: 6.7, dose: 1.4, climate: 9.3, air: 6.7, case: 7, record: 9.3 });
  });
  it("지적은 20가지, 심각도 6·11·3", () => {
    expect(bad.findings.length).toBe(20);
    expect([bad.stats.highCount, bad.stats.medCount, bad.stats.lowCount]).toEqual([6, 11, 3]);
  });
  it("조도 초과 6건, 적산 초과 7건, 자외선 없음 3건", () => {
    expect(bad.stats.overLux).toBe(6);
    expect(bad.stats.overDose).toBe(7);
    expect(bad.stats.noUv).toBe(3);
    expect(bad.stats.airOut).toBe(1);
  });
  it("가장 낮은 행은 2번(조선 왕실 복식) 47점", () => {
    expect(bad.stats.worst.i).toBe(2);
    expect(bad.stats.worst.score).toBe(47);
    expect(bad.stats.avgRow).toBe(75.5);
  });
  it("빛이 지나친 행을 행 번호로 짚는다", () => {
    expect(finding(bad, "lux_over").rows).toEqual([1, 2, 6, 8, 9, 12]);
    expect(finding(bad, "dose_over").rows).toEqual([1, 2, 4, 6, 8, 9, 12]);
  });
  it("가장 심한 적산조도는 견직 자수 병풍 — 연간 한도의 열여덟 배", () => {
    const f = finding(bad, "dose_over");
    expect(f.data.worst).toBeCloseTo(277400 / 15000, 5);
    expect(f.rows).toContain(9);
  });
  it("자외선이 없다고 적힌 행과 비어 있는 행을 나눈다", () => {
    expect(finding(bad, "uv_absent").rows).toEqual([2, 5, 9]);
    expect(finding(bad, "uv_missing").rows).toEqual([11]);
  });
  it("같은 전시품이 같은 전시실에 두 줄이면 알린다", () => {
    expect(finding(bad, "dup_item").rows).toEqual([1, 12]);
  });
  it("한도에 가까운 행은 따로 센다", () => {
    expect(finding(bad, "dose_near").rows).toEqual([10]);
  });
  it("조건을 갖춘 표본은 100.0 A+", () => {
    expect(clean.score).toBe(100);
    expect(clean.grade).toBe("A+");
    expect(clean.band).toBe("ready");
    expect(clean.findings.length).toBe(0);
    expect(AXES.every((a) => clean.axes[a.key] === a.max)).toBe(true);
  });
  it("영문 표본도 같은 점수를 낸다", () => {
    const en = run(SAMPLE_BAD_EN);
    const enClean = run(SAMPLE_CLEAN_EN);
    expect(en.score).toBe(bad.score);
    expect(en.findings.length).toBe(bad.findings.length);
    expect(enClean.score).toBe(100);
  });
  it("판정은 신호 가운데 가장 무거운 것 하나를 고른다", () => {
    expect(rowVerdict(bad.rows[1], { asOf: AS })).toBe("light");
    expect(rowVerdict(bad.rows[10], { asOf: AS })).toBe("grade");
    expect(rowVerdict(clean.rows[0], { asOf: AS })).toBe("clear");
  });
});

describe("점수 눈금", () => {
  it("등급 경계", () => {
    expect(gradeOf(95)).toBe("A+");
    expect(gradeOf(94.9)).toBe("A");
    expect(gradeOf(85)).toBe("A");
    expect(gradeOf(75)).toBe("B");
    expect(gradeOf(60)).toBe("C");
    expect(gradeOf(59.9)).toBe("D");
  });
  it("띠 경계", () => {
    expect(bandOf(90)).toBe("ready");
    expect(bandOf(89.9)).toBe("partial");
    expect(bandOf(70)).toBe("partial");
    expect(bandOf(69.9)).toBe("poor");
  });
  it("상수는 화면·보고서와 같다", () => {
    expect(RULE_DATE).toBe("2026-12-10");
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(AXES.length).toBe(8);
    expect(AXES.reduce((s, a) => s + a.max, 0)).toBe(100);
    expect(GROUPS.map((g) => g.cies)).toEqual([1, 2, 3, 4]);
  });
});

describe("내보내기", () => {
  it("CSV 머리글과 행 수", () => {
    const r = run(SAMPLE_BAD_KO);
    const ko = toCsv(r, "ko").trim().split("\n");
    const en = toCsv(r, "en").trim().split("\n");
    expect(ko.length).toBe(13);
    expect(en.length).toBe(13);
    expect(ko[0].startsWith("행,전시ID,전시품명")).toBe(true);
    expect(en[0].startsWith("Row,Item ID,Item")).toBe(true);
    expect(ko[1]).toContain("E-01");
  });
  it("모든 행이 스물한 칸을 채운다", () => {
    const csv = toCsv(one({}), "ko").trim().split("\n")[1];
    expect(csv.split(",").length).toBe(21);
  });
});

describe("경계", () => {
  it("재질을 모르면 등급 문제로 본다", () => {
    const r = one({ material: "" });
    expect(codes(r)).toContain("material_missing");
    expect(rowVerdict(parseTable(`${HEAD}\n${line({ material: "" })}`).rows[0], { asOf: AS })).toBe("grade");
  });
  it("조도가 비면 지적하고 셈하지 않는다", () => {
    const r = one({ lux: "" });
    expect(codes(r)).toContain("lux_missing");
    expect(r.score).toBeLessThan(100);
  });
  it("하루 노출시간이 없으면 적산조도를 셀 수 없다고 남긴다", () => {
    expect(codes(one({ hours: "" }))).toContain("dose_missing");
  });
  it("한 행만 있어도 신호 합이 100을 넘지 않는다", () => {
    const r = one({});
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.score).toBeGreaterThan(0);
  });
});
