/* 표본 — 모두 가상 기관(한빛기록관)의 가상 전시 대장입니다. 실존 유물·전시와 관계가 없습니다.
   전시 이름과 유물 이름은 표본을 위해 지어낸 값입니다.
   표본의 측정일은 2026년 11~12월, 기준일은 2026-12-10입니다. */

const BAD_KO = `전시ID,전시품명,전시실,전시명,자료유형,조도,하루노출시간,전시일수,온도,습도,공기질,자외선차단,진열장,측정일,점검주기,담당자,점검일지
E-01,한강을 그린 지도,제1전시실,기록으로 보는 도시,지도·고문서,85,8,90,21.4,52,적합,예,밀폐,2026-11-28,주 1회,박지훈,있음
E-02,조선 왕실 복식,제1전시실,기록으로 보는 도시,직물,120,8,90,24.8,55,적합,아니오,개방,2025-10-02,월 1회,이수민,없음
E-03,의궤,제2전시실,기록으로 보는 도시,고문서,48,6,90,20.5,49,"PM10 62, SO2 0.02",예,밀폐,2026-12-01,주 2회,최영자,있음
E-04,신문 창간호,제2전시실,기록으로 보는 도시,신문,50,8,90,20.9,51,적합,예,밀폐,2026-11-30,주 1회,정민철,있음
E-05,청동 향로,제3전시실,기록으로 보는 도시,금속,180,10,90,22.5,56.5,통과,아니오,밀폐,2026-06-15,주 1회,한지훈,있음
E-06,목판 인쇄판,제3전시실,기록으로 보는 도시,목재,210,10,90,20.2,50,적합,예,없음,2026-12-05,매일,오세라,있음
E-07,영정 사진,제3전시실,기록으로 보는 도시,사진,50,,90,20.0,48,적합,예,밀폐,2026-11-20,주 1회,서지호,있음
E-08,수채화 풍경,제2전시실,기록으로 보는 도시,수채화,160,8,45,23.0,58,적합,예,밀폐,2026-12-02,격주,문가영,있음
E-09,견직 자수 병풍,제1전시실,기록으로 보는 도시,견직물,95,8,120,21.0,52,적합,아니오,개방,2026-11-10,월 1회,,있음
E-10,마이크로필름 사본,제2전시실,기록으로 보는 도시,마이크로필름,40,8,90,19.5,45,적합,예,밀폐,2026-12-08,상시,윤서아,있음
E-11,도자 항아리,제3전시실,기록으로 보는 도시,도자,,,,,,,,,,,,
E-12,한강을 그린 지도,제1전시실,기록으로 보는 도시,지도·고문서,85,8,90,21.4,52,적합,예,밀폐,2026-11-28,주 1회,박지훈,있음`;

const CLEAN_KO = `전시ID,전시품명,전시실,전시명,자료유형,조도,하루노출시간,전시일수,온도,습도,공기질,자외선차단,진열장,측정일,점검주기,담당자,점검일지
C-01,한강을 그린 지도,제1전시실,기록으로 보는 도시,지도·고문서,45,6,60,20.4,52,적합,예,밀폐,2026-12-01,주 1회,박지훈,있음
C-02,의궤,제2전시실,기록으로 보는 도시,고문서,48,6,60,19.8,48,"PM10 42, SO2 0.02",예,밀폐,2026-12-01,주 1회,최영자,있음
C-03,청동 향로,제3전시실,기록으로 보는 도시,금속,190,10,60,21.0,53,"PM10 38, VOC 260",예,밀폐,2026-12-02,주 1회,한지훈,있음
C-04,목판 인쇄판,제3전시실,기록으로 보는 도시,목재,120,8,60,20.6,50,적합,예,밀폐,2026-12-02,매일,오세라,있음
C-05,조선 왕실 복식,제1전시실,기록으로 보는 도시,직물,45,4,60,20.2,51,적합,예,밀폐,2026-12-03,주 2회,이수민,있음
C-06,영정 사진,제3전시실,기록으로 보는 도시,사진,50,6,60,19.9,49,적합,예,밀폐,2026-12-03,주 1회,서지호,있음
C-07,신문 창간호,제2전시실,기록으로 보는 도시,신문,50,0.5,60,20.3,50,"PM10 44, HCHO 90",예,밀폐,2026-12-04,상시,정민철,있음
C-08,도자 항아리,제3전시실,기록으로 보는 도시,도자,180,10,60,20.8,52,적합,예,밀폐,2026-12-04,주 1회,윤서아,있음`;

const BAD_EN = `Item ID,Item,Room,Exhibition,Material,Illuminance,Hours/day,Display days,Temperature,RH,Air quality,UV filter,Display case,Measured on,Check cycle,Staff,Log
E-01,Map of the Han River, Room 1,City in records,Paper document,85,8,90,21.4,52,OK,Yes,Sealed,2026-11-28,Weekly,J. Park,Kept
E-02,Royal court costume, Room 1,City in records,Textile,120,8,90,24.8,55,OK,No,Open,2025-10-02,Monthly,S. Lee,None
E-03,Uigwe court record, Room 2,City in records,Document,48,6,90,20.5,49,"PM10 62, SO2 0.02",Yes,Sealed,2026-12-01,Twice a week,Y. Choi,Kept
E-04,First issue of a newspaper, Room 2,City in records,Newsprint,50,8,90,20.9,51,OK,Yes,Sealed,2026-11-30,Weekly,M. Jung,Kept
E-05,Bronze incense burner, Room 3,City in records,Metal,180,10,90,22.5,56.5,Pass,No,Sealed,2026-06-15,Weekly,J. Han,Kept
E-06,Woodblock printing plate, Room 3,City in records,Wood,210,10,90,20.2,50,OK,Yes,None,2026-12-05,Daily,S. Oh,Kept
E-07,Portrait photograph, Room 3,City in records,Photograph,50,,90,20.0,48,OK,Yes,Sealed,2026-11-20,Weekly,J. Seo,Kept
E-08,Watercolour landscape, Room 2,City in records,Watercolour,160,8,45,23.0,58,OK,Yes,Sealed,2026-12-02,Every two weeks,G. Moon,Kept
E-09,Silk embroidered screen, Room 1,City in records,Silk,95,8,120,21.0,52,OK,No,Open,2026-11-10,Monthly,,Kept
E-10,Microfilm copy, Room 2,City in records,Microfilm,40,8,90,19.5,45,OK,Yes,Sealed,2026-12-08,Continuous,S. Yoon,Kept
E-11,Ceramic jar, Room 3,City in records,Ceramic,,,,,,,,,,,,
E-12,Map of the Han River, Room 1,City in records,Paper document,85,8,90,21.4,52,OK,Yes,Sealed,2026-11-28,Weekly,J. Park,Kept`;

const CLEAN_EN = `Item ID,Item,Room,Exhibition,Material,Illuminance,Hours/day,Display days,Temperature,RH,Air quality,UV filter,Display case,Measured on,Check cycle,Staff,Log
C-01,Map of the Han River, Room 1,City in records,Paper document,45,6,60,20.4,52,OK,Yes,Sealed,2026-12-01,Weekly,J. Park,Kept
C-02,Uigwe court record, Room 2,City in records,Document,48,6,60,19.8,48,"PM10 42, SO2 0.02",Yes,Sealed,2026-12-01,Weekly,Y. Choi,Kept
C-03,Bronze incense burner, Room 3,City in records,Metal,190,10,60,21.0,53,"PM10 38, VOC 260",Yes,Sealed,2026-12-02,Weekly,J. Han,Kept
C-04,Woodblock printing plate, Room 3,City in records,Wood,120,8,60,20.6,50,OK,Yes,Sealed,2026-12-02,Daily,S. Oh,Kept
C-05,Royal court costume, Room 1,City in records,Textile,45,4,60,20.2,51,OK,Yes,Sealed,2026-12-03,Twice a week,S. Lee,Kept
C-06,Portrait photograph, Room 3,City in records,Photograph,50,6,60,19.9,49,OK,Yes,Sealed,2026-12-03,Weekly,J. Seo,Kept
C-07,First issue of a newspaper, Room 2,City in records,Newsprint,50,0.5,60,20.3,50,"PM10 44, HCHO 90",Yes,Sealed,2026-12-04,Continuous,M. Jung,Kept
C-08,Ceramic jar, Room 3,City in records,Ceramic,180,10,60,20.8,52,OK,Yes,Sealed,2026-12-04,Weekly,S. Yoon,Kept`;

export const SAMPLE_BAD_KO = BAD_KO;
export const SAMPLE_CLEAN_KO = CLEAN_KO;
export const SAMPLE_BAD_EN = BAD_EN;
export const SAMPLE_CLEAN_EN = CLEAN_EN;

export function sample(kind, lang = "ko") {
  const en = lang === "en";
  if (kind === "clean") return en ? CLEAN_EN : CLEAN_KO;
  return en ? BAD_EN : BAD_KO;
}
