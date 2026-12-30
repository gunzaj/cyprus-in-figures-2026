import { useState, useMemo } from "react";
import {
  BuriedPocketBookStories,
  HousingDistrictsChapter,
  LongTermPopulationSection,
  TouristStayAndLongTermArrivalsSection,
  WagesAndInflationSection,
} from "./components/CystatEnrichments";
import type { CSSProperties, ChangeEvent, ReactNode } from "react";
import { useGrokTheme, Image, ThemeToggle } from "./kitShim";

type V = number | null;
type Row = { label: string; v: V[]; note?: string };

const cy = (n: number, d = 1) =>
  n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/,/g, "X").replace(/\./g, ",").replace(/X/g, ".");
const cell = (n: V, d = 1, suffix = "") => (n === null ? "…" : cy(n, d) + suffix);
const num = (n: V) => (n === null ? 0 : n);

// ---------- Temperature (p.5) ----------
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const STATIONS = ["Lefkosia-Athalassa", "Lemesos-Public Garden", "Larnaka-Airport", "Pafos-Airport", "Prodromos"];
const STATION_MAX: number[][] = [
  [18.4, 14.8, 24.0, 24.8, 32.1, 36.8, 38.9, 38.8, 35.3, 28.8, 26.5, 18.1],
  [19.3, 16.1, 21.5, 22.1, 26.3, 30.2, 32.3, 32.4, 30.7, 27.2, 26.3, 20.7],
  [19.9, 16.7, 22.9, 23.9, 27.8, 32.0, 34.2, 34.8, 32.5, 28.7, 26.5, 20.6],
  [19.9, 16.7, 21.6, 21.1, 25.5, 29.4, 31.5, 31.6, 30.3, 26.3, 25.5, 20.4],
  [9.4, 5.4, 14.4, 15.5, 22.2, 27.7, 31.0, 30.7, 26.3, 20.4, 17.5, 8.9],
];
const STATION_MIN: number[][] = [
  [6.2, 3.9, 8.6, 11.0, 15.1, 20.7, 24.1, 23.2, 20.1, 15.4, 12.7, 8.6],
  [8.5, 5.7, 10.2, 11.9, 16.2, 19.4, 22.0, 22.5, 19.6, 16.5, 14.2, 10.3],
  [10.0, 6.2, 11.7, 13.2, 16.7, 21.0, 24.3, 24.4, 21.8, 18.0, 16.6, 11.6],
  [9.7, 6.8, 11.5, 14.2, 16.8, 19.7, 23.4, 23.9, 21.6, 18.0, 16.2, 12.2],
  [2.6, -2.1, 5.4, 5.9, 11.5, 16.9, 20.1, 19.6, 16.2, 10.3, 9.6, 3.1],
];
const STATION_MEAN = [[28.1, 14.2], [25.4, 14.8], [26.8, 16.4], [25.0, 16.2], [19.1, 9.9]];
const REF_MAX = { actual: [17.4, 14.0, 21.4, 21.9, 27.3, 32.2, 34.5, 34.4, 31.6, 26.6, 24.8, 17.4, 25.3], normal: [14.2, 14.5, 17.3, 21.5, 25.8, 29.9, 32.6, 32.7, 30.1, 26.1, 20.4, 16.1, 23.4], diff: [3.2, -0.5, 4.1, 0.4, 1.5, 2.3, 1.9, 1.7, 1.5, 0.5, 4.4, 1.3, 1.9] };
const REF_MIN = { actual: [6.9, 3.6, 9.0, 10.4, 14.8, 19.2, 22.0, 22.0, 19.1, 14.8, 13.2, 8.6, 13.6], normal: [5.7, 5.5, 7.1, 10.3, 14.1, 18.0, 20.7, 20.8, 18.2, 14.9, 10.5, 7.3, 12.8], diff: [1.2, -1.9, 1.9, 0.1, 0.7, 1.2, 1.3, 1.2, 0.9, -0.1, 2.7, 1.3, 0.8] };

// ---------- Demography (p.6-8) ----------
const DY = ["2020", "2023", "2024", "2025 p"];
const POP: Row[] = [
  { label: "Total population (000's)", v: [914.5, 966.4, 983.0, 997.4] },
  { label: "Males (000's)", v: [447.6, 475.6, 484.2, 490.2] },
  { label: "Females (000's)", v: [466.9, 490.8, 498.8, 507.2] },
  { label: "0-14 years (%)", v: [15.6, 15.3, 15.2, 15.0] },
  { label: "15-64 years (%)", v: [67.5, 67.0, 66.6, 66.2] },
  { label: "65 years and over (%)", v: [16.9, 17.7, 18.3, 18.9] },
  { label: "Dependency (0-14)/(15-64)", v: [23.1, 22.8, 22.8, 22.6] },
  { label: "Dependency (65+)/(15-64)", v: [25.0, 26.5, 27.4, 28.5] },
  { label: "Dependency total", v: [48.0, 49.3, 50.2, 51.1] },
  { label: "Share of urban population (%)", v: [66.7, 66.7, 66.6, 66.5] },
  { label: "Households (000's)", v: [348.9, 380.4, 387.0, 393.4] },
  { label: "Average household size", v: [2.6, 2.5, 2.5, 2.5] },
];
const DISTRICTS = ["Lefkosia", "Ammochostos", "Larnaka", "Lemesos", "Pafos"];
const DIST_POP = [[347.6, 364.3, 369.4, 373.8], [53.5, 57.6, 58.9, 60.2], [154.4, 162.8, 165.5, 167.8], [259.3, 275.1, 280.3, 284.7], [99.7, 106.6, 108.9, 110.9]];
const DIST_HH = [[134.7, 145.8, 148.0, 150.1], [19.7, 22.1, 22.7, 23.3], [57.7, 63.1, 64.2, 65.3], [98.2, 107.2, 109.1, 111.0], [38.6, 42.2, 43.0, 43.7]];
const POPCHANGE: Row[] = [
  { label: "Annual mid-year population growth rate (%)", v: [1.3, 2.1, 1.8, 1.5] },
  { label: "Natural increase rate (per 1.000 population)", v: [3.7, 3.7, 3.1, 2.5] },
  { label: "Net migration (number)", v: [8650, 13782, 13588, 11966] },
];
const FERT: Row[] = [
  { label: "Live births (number)", v: [9930, 10241, 9766, 9257] },
  { label: "Crude birth rate (per 1.000 population)", v: [10.9, 10.7, 10.0, 9.4] },
  { label: "Total fertility rate", v: [1.4, 1.4, 1.4, 1.3] },
  { label: "Deaths (number)", v: [6533, 6742, 6753, 6828] },
  { label: "Crude death rate (per 1.000 population)", v: [7.2, 7.0, 6.9, 6.9] },
  { label: "Infant mortality rate (per 1.000 live births)", v: [2.1, 4.5, 3.0, 3.0] },
  { label: "Marriages (number)", v: [4028, 11766, 10334, null] },
  { label: "of which marriages of residents of Cyprus", v: [2936, 6431, 5709, null] },
  { label: "Divorces (number)", v: [1869, 2134, 2107, 1926] },
];

// ---------- Poverty (p.9) ----------
const POV: Row[] = [
  { label: "Poverty threshold, 1 person household (€)", v: [10212, 11548, 12400, 13240] },
  { label: "Poverty threshold, 2 adults + 2 children <14 (€)", v: [21446, 24250, 26039, 27803] },
  { label: "AROPE total (%)", v: [18.2, 17.4, 17.1, 17.1] },
  { label: "AROPE males (%)", v: [17.0, 15.7, 15.6, 15.5] },
  { label: "AROPE females (%)", v: [19.3, 19.0, 18.5, 18.7] },
  { label: "Risk-of-poverty total (%)", v: [14.8, 14.9, 14.6, 14.9] },
  { label: "Risk-of-poverty males (%)", v: [13.5, 13.4, 13.1, 13.3] },
  { label: "Risk-of-poverty females (%)", v: [16.0, 16.3, 16.0, 16.5] },
  { label: "Severe material and social deprivation total (%)", v: [3.3, 2.4, 2.5, 2.2] },
  { label: "Severe material and social deprivation males (%)", v: [3.4, 2.3, 2.5, 2.5] },
  { label: "Severe material and social deprivation females (%)", v: [3.2, 2.5, 2.4, 2.0] },
  { label: "Very low work intensity (0-64) total (%)", v: [5.7, 4.5, 4.2, 4.2] },
  { label: "Very low work intensity (0-64) males (%)", v: [5.4, 4.0, 4.2, 4.1] },
  { label: "Very low work intensity (0-64) females (%)", v: [6.0, 5.0, 4.2, 4.3] },
  { label: "Arrears on mortgage/rent, utility bills or hire purchase (%)", v: [15.4, 13.9, 12.5, 12.0] },
  { label: "Gini coefficient", v: [29.3, 29.3, 30.1, 31.2] },
];

// ---------- Crime (p.10) ----------
const CRIME: Row[] = [
  { label: "Serious offences reported to the police (true cases)", v: [4302, 5652, 6014, 6212] },
  { label: "Volume of crime (serious offences per 100.000 population)", v: [474, 590, 617, 627] },
  { label: "Offenders involved in serious offences (natural persons)", v: [5812, 6758, 7308, 7147] },
  { label: "Offenders per 100.000 population aged 14+", v: [750, 824, 874, 840] },
  { label: "Convictions: against public order", v: [388, 411, 351, 412] },
  { label: "Convictions: against property", v: [935, 1356, 1448, 940] },
  { label: "Convictions: against the person", v: [335, 489, 468, 463] },
  { label: "Convictions: sexual", v: [46, 62, 67, 51] },
  { label: "Convictions: motoring", v: [24982, 20275, 20956, 23336] },
  { label: "Persons convicted by the courts", v: [35541, 38168, 32683, 33061] },
  { label: "Convicted adults", v: [35206, 37991, 32507, 32871] },
  { label: "Convicted juveniles", v: [335, 177, 176, 190] },
  { label: "Convicted males", v: [27879, 27579, 23537, 24961] },
  { label: "Convicted females", v: [7662, 10589, 9146, 8100] },
  { label: "Prison admissions", v: [773, 1027, 917, 1063] },
  { label: "Prison releases", v: [863, 1102, 907, 1099] },
  { label: "Prison population on 1 September", v: [632, 1001, 995, 1167] },
  { label: "Prisoners per 100.000 population", v: [71, 105, 102, 118] },
];

// ---------- Health (p.11) ----------
const HY = ["2021", "2022", "2023", "2024"];
const HEALTH: Row[] = [
  { label: "Persons per doctor", v: [208, 198, 187, 182] },
  { label: "Persons per dentist", v: [930, 873, 767, 781] },
  { label: "Persons per nurse", v: [185, 184, 178, 179] },
  { label: "Persons per hospital bed", v: [329, 328, 313, 304] },
  { label: "Hospital beds per nurse", v: [0.6, 0.6, 0.6, 0.6] },
  { label: "Hospital beds (number)", v: [2802, 2857, 3062, 3211] },
  { label: "GHS-contracted hospitals: inpatient discharges", v: [89357, 94654, 106808, 116485] },
  { label: "Average length of patient stay (days)", v: [4.8, 5.0, 5.0, 5.0] },
  { label: "Day-case discharges", v: [231109, 278059, 319684, 355619] },
  { label: "Bed occupancy: General and Rural Hospitals, SHSO (%)", v: [null, null, 76.3, 73.8] },
  { label: "Bed occupancy: Athalassa Mental Hospital, SHSO (%)", v: [71.1, 78.4, 90.0, 82.7] },
  { label: "Bed occupancy: private medical institutions (%)", v: [41.9, 41.0, 44.6, 45.5] },
  { label: "Medical personnel (number)", v: [4433, 4750, 5137, 5378] },
  { label: "Dentists (number)", v: [990, 1075, 1249, 1249] },
  { label: "Nursing personnel (number)", v: [5176, 5415, 5721, 5773] },
  { label: "Total expenditure on health services (€mn)", v: [2365.9, 2478.7, 2650.4, 2938.9] },
  { label: "Public sector (€mn)", v: [1836.1, 1899.1, 2007.3, 2278.1] },
  { label: "Private sector (€mn)", v: [529.8, 579.6, 643.1, 660.8] },
  { label: "Health expenditure as % of G.D.P.", v: [9.2, 8.3, 8.0, 8.1] },
];

// ---------- Education (p.12-13) ----------
const EY = ["2020/21", "2022/23", "2023/24", "2024/25"];
const EDU: Row[] = [
  { label: "Gross enrolment ratio, primary (%)", v: [100, 100, 100, 100] },
  { label: "Gross enrolment ratio, secondary (%)", v: [100, 100, 100, 100] },
  { label: "Net enrolment, tertiary in Cyprus, ages 20-24 (%)", v: [33, 34, 38, 45] },
  { label: "Net enrolment, tertiary in Cyprus, ages 25-29 (%)", v: [17, 16, 17, 18] },
  { label: "Pupil/teacher ratio, pre-school and pre-primary", v: [12.2, 13.2, 12.9, 12.6] },
  { label: "Pupil/teacher ratio, primary", v: [12.2, 12.2, 11.7, 11.3] },
  { label: "Pupil/teacher ratio, secondary", v: [8.8, 8.7, 8.6, 8.3] },
  { label: "Schools: pre-school and pre-primary", v: [734, 764, 778, 816] },
  { label: "Schools: primary", v: [360, 358, 361, 367] },
  { label: "Schools: secondary", v: [168, 171, 170, 172] },
  { label: "Schools: tertiary in Cyprus", v: [55, 58, 59, 59] },
];
const PARTICIPATION = [
  ["18-24", 75.0, 78.0, 76.6], ["25-34", 72.4, 40.7, 56.1], ["35-54", 56.8, 38.4, 47.1], ["55-69", 19.2, 21.6, 20.5], ["Total", 53.9, 40.3, 46.9],
] as [string, number, number, number][];
const ATTAIN: Row[] = [
  { label: "Not attended / completed primary", v: [4, 3, 3, 3] },
  { label: "Primary", v: [12, 11, 11, 11] },
  { label: "Secondary", v: [46, 43, 43, 43] },
  { label: "Tertiary", v: [38, 43, 43, 43] },
];
const LITERACY: Row[] = [
  { label: "Total", v: [94.4, 96.8, 98.7, 99.5] },
  { label: "Males", v: [97.8, 98.6, 99.3, 99.6] },
  { label: "Females", v: [91.0, 95.1, 98.1, 99.3] },
];
const EDU_SPEND: Row[] = [
  { label: "Public expenditure on education (€mn)", v: [1306.5, 1445.9, 1599.2, 1783.3] },
  { label: "as % of G.D.P.", v: [5.9, 4.9, 4.9, 4.9] },
  { label: "as % of Government Budget", v: [13.4, 12.9, 12.1, 13.4] },
];

// ---------- Employment (p.14-15) ----------
const EMP: Row[] = [
  { label: "Labour force (000's)", v: [464.8, 513.3, 516.3, 527.6] },
  { label: "% of the total household population", v: [53.0, 55.1, 54.4, 55.1] },
  { label: "Employed (000's)", v: [429.7, 483.8, 491.5, 504.6] },
  { label: "Males (%)", v: [53.3, 52.2, 52.7, 53.0] },
  { label: "Females (%)", v: [46.7, 47.8, 47.3, 47.0] },
  { label: "Part-time employment (%)", v: [11.0, 9.3, 8.9, 8.9] },
  { label: "Self-employed (%)", v: [14.1, 10.8, 10.0, 9.8] },
];
const EMP_ACT: Row[] = [
  { label: "Agriculture, forestry and fishing", v: [2.9, 2.5, 2.2, 2.2] },
  { label: "Mining and quarrying", v: [0.2, 0.1, 0.1, 0.2] },
  { label: "Manufacturing", v: [7.6, 6.2, 6.1, 6.0] },
  { label: "Electricity, gas, steam and air conditioning supply", v: [0.4, 0.6, 0.5, 0.4] },
  { label: "Water supply; sewerage, waste management", v: [0.8, 0.8, 0.6, 0.5] },
  { label: "Construction", v: [10.5, 8.3, 9.0, 9.5] },
  { label: "Wholesale and retail trade, repair of motor vehicles", v: [16.4, 16.1, 16.0, 15.2] },
  { label: "Transportation and storage", v: [4.2, 4.0, 4.6, 4.4] },
  { label: "Accommodation and food service activities", v: [6.8, 8.2, 8.4, 8.2] },
  { label: "Information and communication", v: [3.0, 5.8, 5.4, 5.1] },
  { label: "Financial and insurance activities", v: [5.4, 6.0, 5.4, 5.5] },
  { label: "Real estate activities", v: [0.6, 0.7, 0.7, 0.9] },
  { label: "Professional, scientific and technical activities", v: [8.2, 8.0, 8.0, 8.4] },
  { label: "Administrative and support service activities", v: [2.9, 3.2, 2.9, 3.2] },
  { label: "Public administration and defence", v: [8.0, 7.8, 7.5, 7.2] },
  { label: "Education", v: [7.8, 7.2, 7.4, 7.3] },
  { label: "Human health and social work activities", v: [5.3, 5.7, 5.8, 5.8] },
  { label: "Arts, entertainment and recreation", v: [1.7, 1.6, 1.9, 2.1] },
  { label: "Other service activities", v: [2.7, 2.8, 2.8, 3.0] },
  { label: "Activities of households as employers", v: [4.2, 4.0, 4.4, 4.7] },
  { label: "Extra-territorial organizations and bodies", v: [0.4, 0.3, 0.4, 0.4] },
];
const EMP_NAT = [[76.9, 74.5, 73.3, 72.4], [11.7, 11.3, 10.9, 11.4], [11.4, 14.2, 15.8, 16.1]];
const UNEMP: Row[] = [
  { label: "Unemployed (000's)", v: [35.2, 29.5, 24.7, 23.0] },
  { label: "Unemployment rate (%)", v: [7.6, 5.7, 4.8, 4.4] },
  { label: "Males (%)", v: [7.6, 5.7, 4.5, 4.0] },
  { label: "Females (%)", v: [7.5, 5.8, 5.1, 4.8] },
  { label: "Young (15-24) (%)", v: [17.6, 16.5, 13.0, 13.5] },
  { label: "Long-term unemployment (%)", v: [2.2, 1.8, 1.3, 0.9] },
  { label: "Growth in earnings, money terms (%)", v: [1.2, 7.3, 5.1, 4.3] },
  { label: "Growth in earnings, real terms (%)", v: [1.8, 3.7, 3.2, 4.2] },
];

// ---------- GDP (p.16-17) ----------
const GDP_ACT: Row[] = [
  { label: "Agriculture, forestry and fishing", v: [408.4, 380.3, 450.8, 456.7] },
  { label: "Mining and quarrying", v: [25.4, 45.7, 42.5, 49.0] },
  { label: "Manufacturing", v: [1260.0, 1523.8, 1658.8, 1715.3] },
  { label: "Electricity, gas, steam and air conditioning supply", v: [218.0, 430.7, 453.1, 441.8] },
  { label: "Water supply; sewerage, waste management", v: [136.7, 181.6, 189.1, 195.0] },
  { label: "Construction", v: [1229.1, 1618.1, 1747.1, 1885.6] },
  { label: "Wholesale and retail trade, repair of motor vehicles", v: [2160.5, 3422.7, 3739.0, 3950.7] },
  { label: "Transportation and storage", v: [1112.1, 1561.1, 1792.7, 1844.2] },
  { label: "Accommodation and food service activities", v: [444.2, 1867.2, 2073.3, 2321.4] },
  { label: "Information and communication", v: [1730.9, 3363.9, 4000.9, 4637.9] },
  { label: "Financial and insurance activities", v: [2047.7, 2885.4, 3182.2, 3103.7] },
  { label: "Real estate activities", v: [2147.8, 2922.4, 3035.0, 3227.7] },
  { label: "Professional, scientific and technical activities", v: [1801.2, 2265.3, 2442.8, 2557.5] },
  { label: "Administrative and support service activities", v: [436.8, 781.1, 848.5, 876.8] },
  { label: "Public administration and defence", v: [1865.4, 2398.4, 2468.7, 2597.6] },
  { label: "Education", v: [1310.9, 1617.5, 1796.1, 1900.8] },
  { label: "Human health and social work activities", v: [945.4, 1226.8, 1331.3, 1384.2] },
  { label: "Arts, entertainment and recreation", v: [248.9, 385.7, 460.3, 486.5] },
  { label: "Other service activities", v: [245.7, 380.8, 397.7, 419.4] },
  { label: "Activities of households as employers", v: [183.6, 223.6, 283.0, 284.1] },
];
const GDP_TOTALS: Row[] = [
  { label: "Total gross value added", v: [19958.6, 29482.1, 32392.8, 34335.9] },
  { label: "Plus: taxes on products", v: [2495.5, 3816.5, 4051.9, 4085.8] },
  { label: "Less: subsidies on products", v: [80.5, 154.3, 146.6, 107.6] },
  { label: "G.D.P. at current prices", v: [22373.6, 33144.3, 36298.1, 38314.1] },
  { label: "% annual change, current prices", v: [-4.4, 11.6, 9.5, 5.6] },
  { label: "% annual change, real terms", v: [-3.2, 6.0, 6.6, 4.8] },
];
const GDP_EXP: Row[] = [
  { label: "Government final consumption", v: [4296.5, 5982.3, 6388.5, 6667.7] },
  { label: "Private final consumption", v: [13765.6, 19194.1, 20378.5, 21364.9] },
  { label: "Gross fixed capital formation", v: [4657.8, 7065.7, 6193.7, 7521.0] },
  { label: "Changes in inventories (incl. valuables)", v: [-38.8, 240.9, -75.5, 44.3] },
  { label: "Exports of goods and services", v: [17820.0, 31268.1, 37024.9, 38063.3] },
  { label: "Less: imports of goods and services", v: [18127.4, 30606.7, 33612.0, 35347.2] },
  { label: "G.D.P. at current prices", v: [22373.6, 33144.3, 36298.1, 38314.1] },
  { label: "Plus: net factor income from the rest of the world", v: [-1501.7, -3395.9, -4930.8, -5476.2] },
  { label: "G.N.I. at current prices", v: [20872.0, 29748.5, 31367.3, 32837.8] },
  { label: "Less: consumption of fixed capital", v: [2805.2, 3687.4, 3913.8, 4168.0] },
  { label: "National income", v: [18066.8, 26061.1, 27453.6, 28669.9] },
  { label: "Per capita G.N.I. at current prices (€)", v: [22975, 31062, 32183, 33167] },
  { label: "% annual change of per capita G.N.I.", v: [-7.0, 8.7, 3.6, 3.1] },
  { label: "Per capita final private consumption expenditure (€)", v: [15153, 20041, 20908, 21579] },
];

// ---------- Government (p.18) ----------
const GOV: Row[] = [
  { label: "Total general government revenue", v: [9030.7, 13738.2, 14755.4, 15895.2] },
  { label: "Total current resources", v: [8921.4, 13441.5, 14418.5, 15532.6] },
  { label: "Capital transfers, received", v: [109.3, 296.7, 336.9, 362.6] },
  { label: "Total general government expenditure", v: [10278.4, 13185.5, 13310.4, 14535.0] },
  { label: "Total current expenditure", v: [9462.7, 11607.3, 12107.5, 12773.8] },
  { label: "Gross capital formation", v: [688.9, 1018.1, 963.6, 1214.9] },
  { label: "Other capital expenditure, net", v: [126.8, 560.1, 239.3, 546.3] },
  { label: "Fiscal deficit/surplus", v: [-1247.7, 552.7, 1445.0, 1360.2] },
  { label: "General government gross debt", v: [25417.3, 23056.3, 21813.6, 20053.2] },
  { label: "Fiscal deficit/surplus as % of GDP", v: [-5.6, 1.7, 4.0, 3.6] },
  { label: "General government gross debt as % of GDP", v: [113.6, 69.6, 60.1, 52.3] },
];

// ---------- Balance of payments (p.19) ----------
const BOP: Row[] = [
  { label: "Current account", v: [-2169.7, -3159.1, -1912.3, -3206.7] },
  { label: "Goods", v: [-4211.3, -7372.5, -5932.3, -7288.2] },
  { label: "General merchandise on a BoP basis", v: [-4787.7, -8217.0, -7283.8, -8294.7] },
  { label: "Net exports of goods under merchanting", v: [569.7, 850.3, 1352.9, 1001.0] },
  { label: "Non-monetary gold", v: [6.7, -5.8, -1.4, 5.4] },
  { label: "Services", v: [3904.0, 8033.9, 9345.2, 10004.3] },
  { label: "Manufacturing services on physical inputs owned by others", v: [null, -88.3, -215.3, -45.3] },
  { label: "Maintenance and repair services n.e.c.", v: [null, 46.6, 82.8, 61.7] },
  { label: "Transport", v: [1357.4, 1357.1, 1155.5, 808.0] },
  { label: "Travel", v: [-23.1, 1680.1, 1837.9, 2060.2] },
  { label: "Construction services", v: [2.4, 13.1, -54.4, -132.5] },
  { label: "Insurance and pension services", v: [-106.7, -140.2, -87.0, -122.5] },
  { label: "Financial services", v: [1779.4, 1907.9, 2329.8, 2341.2] },
  { label: "Charges for the use of intellectual property n.e.c.", v: [261.0, 1128.4, 1972.6, 2005.4] },
  { label: "Telecommunications, computer and information services", v: [1107.6, 2841.3, 3034.0, 3781.2] },
  { label: "Other business services", v: [-514.3, -883.3, -1032.1, -990.0] },
  { label: "Personal, cultural and recreational services", v: [49.0, 91.3, 213.0, 107.1] },
  { label: "Government goods and services n.e.c.", v: [86.3, 79.9, 108.3, 129.9] },
  { label: "Services not allocated", v: [0.0, 0.0, 0.0, 0.0] },
  { label: "Primary income", v: [-1501.7, -3395.9, -4930.8, -5476.2] },
  { label: "Secondary income", v: [-360.7, -424.7, -394.4, -446.6] },
  { label: "Capital account", v: [-20.7, 28.3, -123.7, -19.6] },
  { label: "Financial account", v: [-1390.2, -2449.3, -2356.2, -2791.2] },
  { label: "Net errors and omissions", v: [800.2, 681.5, -320.3, 435.1] },
];
const FX: Row[] = [
  { label: "Pound sterling", v: [0.8897, 0.8698, 0.8466, 0.8568] },
  { label: "US dollar", v: [1.1422, 1.0813, 1.0824, 1.13] },
  { label: "Swiss franc", v: [1.0705, 0.9718, 0.9526, 0.937] },
];

// ---------- Prices (p.20-21) ----------
const CPI_CATS = ["General index", "Food and non-alcoholic beverages", "Alcoholic beverages and tobacco", "Clothing and footwear", "Housing, water, electricity, gas and other fuels", "Furnishings, household equipment and maintenance", "Health", "Transport", "Information and communication", "Recreation, sport and culture", "Education", "Restaurants and hotels", "Insurance and financial services", "Miscellaneous goods and services"];
const CPI: number[][] = [
  [85.33, 98.11, 99.87, 100], [83.14, 97.17, 100.41, 100], [94.22, 97.10, 99.10, 100], [101.55, 107.23, 106.94, 100], [73.14, 99.47, 100.66, 100], [91.38, 101.19, 100.69, 100], [94.40, 97.28, 98.48, 100], [82.26, 101.89, 101.39, 100], [100.49, 99.24, 99.23, 100], [82.96, 93.67, 96.73, 100], [90.90, 93.85, 96.48, 100], [78.61, 90.57, 95.50, 100], [91.24, 96.45, 99.69, 100], [87.35, 95.88, 98.44, 100],
];
const HICP: number[][] = [
  [84.42, 96.99, 99.18, 100], [81.47, 96.62, 99.75, 100], [94.48, 98.35, 100.08, 100], [100.93, 107.38, 106.79, 100], [74.20, 101.20, 101.92, 100], [91.61, 101.25, 100.78, 100], [94.79, 97.58, 98.68, 100], [83.31, 101.63, 101.33, 100], [105.03, 103.02, 102.17, 100], [77.68, 87.38, 92.98, 100], [91.06, 93.98, 96.56, 100], [78.00, 90.13, 95.08, 100], [91.35, 96.39, 99.70, 100], [89.10, 97.31, 99.46, 100],
];
const HICP_CHG: number[][] = [
  [-1.1, 3.9, 2.3, 0.8], [1.3, 8.0, 3.2, 0.2], [-0.6, 3.1, 1.8, -0.1], [-0.7, 2.5, -0.6, -6.4], [-3.8, 4.8, 0.7, -1.9], [-0.6, 4.6, -0.5, -0.8], [0.5, 1.5, 1.1, 1.3], [-4.9, -1.4, -0.3, -1.3], [0.6, -1.9, -0.8, -2.1], [2.1, 5.3, 6.4, 7.5], [1.1, 2.0, 2.7, 3.6], [-1.9, 6.4, 5.5, 5.2], [1.8, 2.9, 3.4, 0.3], [-0.6, 4.7, 2.2, 0.5],
];
const OTHER_PRICES: Row[] = [
  { label: "Rate of inflation (%)", v: [-0.6, 3.5, 1.8, 0.1] },
  { label: "Industrial output prices index (2021=100)", v: [93.2, 125.2, 122.8, 122.4] },
  { label: "Local market", v: [92.8, 128.0, 125.1, 124.5] },
  { label: "Export market", v: [94.9, 111.0, 111.0, 111.6] },
  { label: "Price index of agricultural production (2020=100)", v: [100.0, 119.1, 123.4, 122.6] },
];

// ---------- External trade (p.22-24) ----------
type Partner = { name: string; group: string; imp: number[]; exp: number[] };
const PARTNERS: Partner[] = [
  { name: "Total", group: "Total", imp: [7642.1, 13208.0, 12607.1, 14025.1], exp: [2746.6, 4730.2, 5187.5, 5580.3] },
  { name: "EU countries", group: "EU", imp: [4403.0, 7438.4, 7362.8, 7945.0], exp: [866.7, 904.3, 1087.7, 1347.4] },
  { name: "Belgium", group: "EU", imp: [235.0, 280.1, 220.1, 251.5], exp: [12.3, 16.8, 22.7, 27.3] },
  { name: "France", group: "EU", imp: [151.0, 261.6, 267.2, 295.2], exp: [115.2, 58.9, 82.0, 190.1] },
  { name: "Germany", group: "EU", imp: [501.4, 753.8, 729.8, 805.0], exp: [62.9, 68.1, 96.4, 111.3] },
  { name: "Greece", group: "EU", imp: [1654.1, 2899.1, 2992.1, 2997.9], exp: [231.7, 293.5, 339.2, 348.7] },
  { name: "Italy", group: "EU", imp: [628.7, 1030.1, 968.5, 1010.1], exp: [31.7, 45.0, 43.6, 50.5] },
  { name: "Netherlands", group: "EU", imp: [367.4, 475.9, 535.0, 599.9], exp: [147.1, 49.6, 59.5, 42.0] },
  { name: "Poland", group: "EU", imp: [59.8, 104.7, 103.6, 331.6], exp: [13.1, 21.5, 26.1, 28.4] },
  { name: "Romania", group: "EU", imp: [83.5, 168.4, 79.9, 126.5], exp: [21.7, 43.1, 46.0, 69.7] },
  { name: "Spain", group: "EU", imp: [239.7, 653.6, 614.6, 610.5], exp: [16.2, 59.6, 30.6, 57.5] },
  { name: "Sweden", group: "EU", imp: [51.9, 121.9, 118.7, 62.8], exp: [41.9, 40.2, 66.2, 197.0] },
  { name: "Non-EU countries", group: "Non-EU", imp: [3061.1, 5063.2, 4252.8, 4784.8], exp: [1674.3, 3333.6, 3673.0, 3833.0] },
  { name: "China", group: "Non-EU", imp: [449.8, 773.6, 975.2, 962.0], exp: [87.3, 25.5, 31.3, 26.9] },
  { name: "Egypt", group: "Non-EU", imp: [25.3, 88.8, 105.8, 116.6], exp: [8.7, 10.1, 122.0, 190.6] },
  { name: "Hong Kong SAR, China", group: "Non-EU", imp: [14.2, 29.0, 63.7, 31.8], exp: [52.8, 169.4, 47.0, 88.1] },
  { name: "India", group: "Non-EU", imp: [76.1, 106.4, 92.5, 90.4], exp: [21.7, 30.1, 30.0, 34.9] },
  { name: "Israel", group: "Non-EU", imp: [270.0, 589.5, 560.1, 355.4], exp: [91.3, 76.1, 109.1, 257.3] },
  { name: "Japan", group: "Non-EU", imp: [84.9, 303.7, 228.2, 322.3], exp: [1.3, 1.9, 3.1, 2.8] },
  { name: "Lebanon", group: "Non-EU", imp: [22.0, 29.9, 30.0, 36.8], exp: [87.6, 444.9, 316.4, 368.4] },
  { name: "Libya", group: "Non-EU", imp: [0.0, 11.9, 92.6, 91.8], exp: [162.5, 717.0, 786.7, 1376.0] },
  { name: "Marshall Islands", group: "Non-EU", imp: [29.9, 73.5, 69.0, 83.6], exp: [155.8, 271.5, 106.2, 111.9] },
  { name: "Morocco", group: "Non-EU", imp: [2.0, 8.7, 6.9, 6.6], exp: [1.0, 2.4, 2.2, 93.6] },
  { name: "Saudi Arabia", group: "Non-EU", imp: [9.8, 65.4, 115.1, 674.2], exp: [18.2, 27.1, 24.9, 57.1] },
  { name: "Switzerland", group: "Non-EU", imp: [49.9, 86.5, 85.8, 95.1], exp: [13.7, 13.6, 7.9, 8.4] },
  { name: "Turkey", group: "Non-EU", imp: [46.7, 174.1, 165.4, 202.4], exp: [3.5, 2.4, 2.4, 0.2] },
  { name: "Ukraine", group: "Non-EU", imp: [22.7, 100.0, 105.0, 118.2], exp: [14.7, 5.4, 1.3, 61.2] },
  { name: "United Kingdom", group: "Non-EU", imp: [644.8, 1335.4, 378.7, 424.9], exp: [178.5, 220.0, 1130.1, 269.8] },
  { name: "United States", group: "Non-EU", imp: [64.0, 139.0, 251.5, 171.3], exp: [77.5, 136.7, 96.9, 81.5] },
  { name: "Countries and territories not specified", group: "Other", imp: [178.0, 706.4, 991.5, 1295.3], exp: [40.5, 98.2, 39.8, 18.0] },
  { name: "Stores and provisions", group: "Other", imp: [0.0, 0.0, 0.0, 0.0], exp: [165.2, 394.1, 387.0, 381.9] },
];
const TRADE_YEARS = ["2020", "2023 r", "2024 r", "2025"];
const IMPORTS: Row[] = [
  { label: "Total imports (€mn)", v: [7642.1, 13208.0, 12607.1, 14025.1] },
  { label: "Consumer goods (%)", v: [28.9, 26.7, 30.1, 29.9] },
  { label: "Intermediate inputs (%)", v: [24.0, 20.7, 24.0, 23.2] },
  { label: "Capital goods (%)", v: [6.7, 6.4, 6.5, 6.5] },
  { label: "Transport equipment (%)", v: [26.8, 23.4, 18.0, 15.2] },
  { label: "Fuels and lubricants (%)", v: [12.4, 21.6, 19.9, 23.8] },
  { label: "Unclassified (%)", v: [1.2, 1.2, 1.5, 1.4] },
  { label: "Total imports destined for home use (€mn)", v: [7002.5, 11304.7, 10739.3, 11138.0] },
  { label: "Home use: consumer goods (%)", v: [29.9, 30.1, 33.9, 35.6] },
  { label: "Home use: intermediate inputs (%)", v: [25.8, 22.9, 26.5, 26.9] },
  { label: "Home use: capital goods (%)", v: [6.9, 7.2, 7.4, 7.9] },
  { label: "Home use: transport equipment (%)", v: [28.5, 26.7, 20.9, 18.9] },
  { label: "Home use: fuels and lubricants (%)", v: [7.6, 11.7, 9.6, 8.9] },
  { label: "Home use: unclassified (%)", v: [1.3, 1.4, 1.7, 1.8] },
];
const EXPORTS: Row[] = [
  { label: "Total exports (€mn)", v: [2746.6, 4730.2, 5187.5, 5580.3] },
  { label: "Foreign produced goods (re-exports) (€mn)", v: [1482.9, 2355.5, 2752.5, 1876.2] },
  { label: "Domestically produced goods (€mn)", v: [1263.7, 2374.7, 2435.0, 3704.1] },
  { label: "Domestic exports excl. mineral fuels, oils, stores (€mn)", v: [1007.1, 1212.0, 1238.9, 1360.1] },
  { label: "Agricultural products (%)", v: [8.0, 7.2, 9.1, 8.4] },
  { label: "Minerals (%)", v: [0.4, 0.6, 0.6, 0.5] },
  { label: "Industrial products of agricultural origin (%)", v: [32.5, 33.7, 33.8, 33.3] },
  { label: "Industrial products of mineral origin (%)", v: [4.7, 5.1, 2.7, 2.9] },
  { label: "Industrial products of manufacturing origin (%)", v: [52.6, 53.4, 53.8, 54.9] },
  { label: "Unclassified (%)", v: [1.8, 0.0, 0.0, 0.0] },
];

// ---------- Agriculture, industry, construction ----------
const AGRI: Row[] = [
  { label: "Production index (2020=100)", v: [100.0, 99.9, 99.1, 97.3] },
  { label: "Gross output at current prices (€mn)", v: [757.9, 904.3, 929.2, 906.7] },
  { label: "Crop production (€mn)", v: [227.2, 277.5, 275.7, 259.8] },
  { label: "Livestock production (€mn)", v: [437.3, 520.3, 544.7, 556.4] },
  { label: "Other (€mn)", v: [93.4, 106.5, 108.8, 90.4] },
  { label: "Agricultural land (000's hectares)", v: [139.8, 141.0, 140.1, 135.4] },
  { label: "Temporary crops", v: [85.4, 85.9, 86.0, 82.4] },
  { label: "Permanent crops", v: [25.9, 27.0, 26.4, 26.3] },
  { label: "Fallow land", v: [14.1, 10.1, 9.6, 8.7] },
  { label: "Grazing land", v: [2.3, 2.1, 2.0, 1.9] },
  { label: "Uncultivated and scrap", v: [12.2, 16.0, 16.0, 16.0] },
  { label: "Cattle (000's)", v: [83.0, 82.3, 81.4, 83.2] },
  { label: "Sheep and lambs (000's)", v: [328.1, 353.5, 379.1, 394.4] },
  { label: "Goats and kids (000's)", v: [260.8, 233.9, 239.3, 235.0] },
  { label: "Pigs (000's)", v: [359.1, 309.6, 309.7, 361.4] },
  { label: "Employment (000's)", v: [20.6, 20.1, 20.3, 20.5] },
  { label: "% of gainfully employed population", v: [4.8, 4.2, 4.1, 4.1] },
  { label: "Cereals (000's tonnes)", v: [61.0, 48.5, 28.0, 22.5] },
  { label: "Potatoes (000's tonnes)", v: [91.9, 80.1, 78.3, 80.0] },
  { label: "Grapes (000's tonnes)", v: [23.0, 19.4, 13.7, 13.5] },
  { label: "Citrus fruit (000's tonnes)", v: [58.4, 48.3, 45.9, 47.3] },
  { label: "Olives (000's tonnes)", v: [22.0, 21.3, 20.8, 18.6] },
  { label: "Domestic exports of raw agricultural products (€mn)", v: [80.2, 86.7, 112.7, 114.5] },
  { label: "Exports: potatoes (€mn)", v: [36.6, 45.1, 48.7, 49.5] },
  { label: "Exports: citrus fruit (€mn)", v: [13.4, 12.4, 10.7, 10.8] },
  { label: "Exports: grapes (€mn)", v: [0.3, 0.7, 0.2, 0.8] },
  { label: "Exports: vegetables (€mn)", v: [1.2, 1.2, 1.7, 1.3] },
];
const IND: Row[] = [
  { label: "Production index (2021=100)", v: [93.5, 105.2, 108.1, 113.3] },
  { label: "Employment (000's)", v: [39.1, 42.6, 42.8, 43.1] },
  { label: "Production value (€mn)", v: [4719.2, 6942.3, 6951.4, null] },
  { label: "Turnover (€mn)", v: [4991.9, 7351.4, 7405.8, 7686.3] },
  { label: "Mining and quarrying", v: [65.8, 167.6, 133.7, 126.1] },
  { label: "Manufacturing", v: [3914.6, 5312.1, 5527.6, 5994.0] },
  { label: "Food products and beverages", v: [1686.1, 2278.6, 2384.0, 2492.6] },
  { label: "Textiles, wearing apparel and leather", v: [40.7, 58.7, 57.7, 56.7] },
  { label: "Wood and wood products", v: [148.8, 220.1, 225.1, 243.5] },
  { label: "Paper products and printing", v: [110.5, 129.0, 121.1, 118.1] },
  { label: "Chemical, pharmaceutical, rubber and plastic products", v: [559.9, 654.9, 676.7, 698.6] },
  { label: "Non-metallic mineral products", v: [445.9, 656.8, 656.2, 748.1] },
  { label: "Basic metals and metal products", v: [455.2, 662.8, 708.6, 802.4] },
  { label: "Electronic and electric products, machinery and transport equipment", v: [168.5, 227.1, 264.9, 283.2] },
  { label: "Other manufacturing", v: [299.0, 424.1, 433.4, 550.9] },
  { label: "Electricity supply", v: [688.6, 1395.1, 1339.8, 1262.2] },
  { label: "Water supply, sewerage, waste management", v: [322.9, 476.7, 404.7, 303.9] },
  { label: "Domestic exports (€mn)", v: [895.6, 1085.5, 1088.2, 1207.4] },
  { label: "Dairy products", v: [271.4, 325.1, 332.3, 368.5] },
  { label: "Canned fruit, vegetables and juices", v: [28.6, 46.8, 51.0, 46.5] },
  { label: "Pharmaceutical products and preparations", v: [353.4, 355.5, 349.5, 356.0] },
  { label: "Plastic products", v: [21.0, 27.3, 30.7, 35.1] },
  { label: "Communication equipment", v: [11.4, 31.5, 38.4, 44.9] },
  { label: "Machinery and equipment", v: [32.4, 41.4, 49.4, 54.9] },
  { label: "Recycling products", v: [40.9, 74.9, 90.0, 90.0] },
  { label: "Exports to EU countries (%)", v: [40.2, 42.0, 44.9, 46.4] },
  { label: "Exports to non-EU countries (%)", v: [59.8, 58.0, 55.1, 53.6] },
];
const CONSTR: Row[] = [
  { label: "Production value (€mn)", v: [4294.6, 6232.6, 6696.5, null] },
  { label: "Turnover (€mn)", v: [4249.1, 6335.6, 6923.5, 7372.9] },
  { label: "Value added at current prices (€mn)", v: [1119.6, 1578.7, 1747.5, null] },
  { label: "New construction (€mn)", v: [2467.5, 3592.6, 3823.8, null] },
  { label: "Residential buildings (€mn)", v: [1570.6, 2373.1, 2576.2, null] },
  { label: "Non-residential buildings (€mn)", v: [561.9, 693.4, 711.2, null] },
  { label: "Civil engineering projects (€mn)", v: [335.0, 526.1, 536.4, null] },
  { label: "Price index of construction materials (2021=100)", v: [91.7, 118.2, 117.3, 118.8] },
  { label: "Local sales of cement (000's tonnes)", v: [988, 1179, 1256, null] },
  { label: "Dwelling stock (000's)", v: [487, 508, 517, null] },
  { label: "New dwellings completed (number)", v: [6351, 8173, 8692, null] },
  { label: "Average area per new dwelling completed (m2)", v: [184, 182, 175, null] },
  { label: "Average cost per m2 of new private dwellings (€)", v: [1024, 1145, 1204, null] },
  { label: "Building permits authorized (number)", v: [7023, 7170, 6827, 8159] },
  { label: "Value of permits (€mn)", v: [2710, 2906, 2907, 4007] },
  { label: "Area of permits (000's m2)", v: [2261, 2295, 2322, 3274] },
  { label: "Dwelling units in permits", v: [9292, 11041, 11329, 16171] },
];

// ---------- Energy, environment ----------
const ENERGY: Row[] = [
  { label: "Imports of petroleum products (€mn)", v: [1041.6, 2768.6, 2773.1, 3549.4] },
  { label: "as % of total imports", v: [13.6, 21.0, 22.0, 25.6] },
  { label: "Consumption of petroleum products (tonnes)", v: [2138592, 2363220, 2424836, 2475387] },
  { label: "Unleaded motor gasoline", v: [284481, 324591, 334770, 346494] },
  { label: "Kerosene", v: [15241, 10057, 9339, 9910] },
  { label: "Aviation kerosene", v: [93077, 294569, 305158, 344885] },
  { label: "Road diesel", v: [346995, 365899, 371677, 382412] },
  { label: "Gasoil", v: [556882, 462133, 487038, 564200] },
  { label: "Light & heavy fuel oil", v: [787209, 850837, 861642, 770247] },
  { label: "Liquefied petroleum gases", v: [54707, 55134, 55212, 57239] },
  { label: "Electricity from conventional fuels (000's kWh)", v: [4252554, 4236348, 4395950, 4292821] },
  { label: "Electricity from renewable sources (000's kWh)", v: [596647, 1092872, 1366422, 1600061] },
  { label: "Solar photovoltaic", v: [295608, 830522, 1108457, 1333667] },
  { label: "Wind", v: [240407, 208477, 202649, 208185] },
  { label: "Biomass", v: [60632, 53873, 55316, 58209] },
  { label: "Electricity consumption (000's kWh)", v: [4272518, 4200396, 4211188, 4065670] },
  { label: "Domestic", v: [1723002, 1540787, 1586719, 1507409] },
  { label: "Commercial", v: [1572008, 1697104, 1644949, 1591178] },
  { label: "Industrial", v: [761327, 762597, 771256, 756178] },
  { label: "Agriculture", v: [147670, 150881, 158868, 163535] },
  { label: "Public lighting", v: [68511, 49027, 49396, 47370] },
  { label: "Electricity consumption per capita (kWh)", v: [4710, 4386, 4319, 4107] },
  { label: "Average price of electricity (€cents per kWh)", v: [14.42, 28.46, 25.90, 24.80] },
  { label: "Heat production from renewables (TJ)", v: [8250, 9844, 9789, 10226] },
  { label: "Energy intensity of the economy (kgoe/€000's)", v: [116.2, 103.4, 102.4, null] },
  { label: "Final energy consumption per capita (kgoe)", v: [1987, 1944, 1951, null] },
  { label: "Share of energy from renewable sources (%)", v: [16.88, 20.21, 20.84, 21.54] },
];
const ENV_Y = ["2020", "2022", "2023", "2024"];
const ENV: Row[] = [
  { label: "Greenhouse gas emissions (000's tonnes CO2 eq.)", v: [8328.6, 8580.9, 8612.4, 8658.8] },
  { label: "Sulphur dioxide SO2 (000's tonnes)", v: [12.45, 11.98, 10.59, 11.19] },
  { label: "Nitrogen oxides NOx (000's tonnes)", v: [14.60, 13.33, 13.07, 14.24] },
  { label: "Carbon monoxide CO (000's tonnes)", v: [11.01, 11.44, 11.92, 10.68] },
  { label: "Non-methane volatile organic compounds (000's tonnes)", v: [10.36, 9.26, 9.51, 9.64] },
  { label: "Ammonia NH3 (000's tonnes)", v: [7.92, 7.35, 7.30, 7.43] },
  { label: "Particulate matter PM10 (000's tonnes)", v: [2.43, 2.50, 2.47, 2.51] },
  { label: "Municipal waste generated (000's tonnes)", v: [557.73, 614.62, 633.29, 669.06] },
  { label: "Waste generated per capita (kg)", v: [615, 655, 661, 686] },
  { label: "Waste treated (000's tonnes)", v: [467.36, 468.99, 504.23, 566.72] },
  { label: "Disposed to landfills", v: [364.14, 363.34, 388.83, 444.26] },
  { label: "Used for recycling", v: [89.61, 80.82, 82.34, 80.91] },
  { label: "Used for composting", v: [5.77, 10.14, 17.42, 25.38] },
  { label: "Used for energy recovery", v: [7.83, 14.69, 15.65, 16.16] },
  { label: "Sewage sludge from wastewater treatment (000's tonnes)", v: [8.22, 8.12, 8.56, 10.22] },
  { label: "Fresh surface water abstraction (mn m3)", v: [96.4, 87.9, 89.7, 71.4] },
  { label: "Fresh ground water abstraction (mn m3)", v: [135.0, 135.0, 135.0, 135.0] },
  { label: "Desalinated water (mn m3)", v: [29.8, 53.1, 60.2, 77.2] },
  { label: "Environmental tax revenue as % of G.D.P.", v: [2.60, 2.13, 2.07, 2.06] },
  { label: "Circular material use rate (%)", v: [3.8, 8.3, 5.4, 5.5] },
  { label: "Environmental protection expenditure, industry (€000's)", v: [33615, 66932, 33410, 40896] },
  { label: "Environmental protection expenditure, public sector (€000's)", v: [121959, 201520, 220000, 195626] },
];

// ---------- Transport, tourism ----------
const TRANS: Row[] = [
  { label: "Vehicles licensed", v: [759268, 819081, 844642, 867552] },
  { label: "Passenger cars (saloon)", v: [578158, 625625, 647327, 667841] },
  { label: "Private", v: [555271, 593603, 613052, 630046] },
  { label: "Taxis", v: [1720, 1750, 1780, 1843] },
  { label: "Rental cars", v: [16274, 24957, 27073, 30444] },
  { label: "Learners' vehicles", v: [644, 647, 649, 646] },
  { label: "Invalid carriages", v: [4249, 4668, 4773, 4862] },
  { label: "Motor coaches and buses", v: [2655, 3099, 3144, 3286] },
  { label: "Private buses", v: [455, 399, 379, 402] },
  { label: "Public buses", v: [2200, 2700, 2765, 2884] },
  { label: "Goods conveyance vehicles", v: [116280, 124292, 127428, 130959] },
  { label: "Heavy", v: [11220, 12188, 12553, 12938] },
  { label: "Light", v: [102951, 107478, 109932, 112858] },
  { label: "Rental vehicles", v: [null, 2458, 2716, 2871] },
  { label: "Road tractors (units of trailers)", v: [2109, 2168, 2227, 2292] },
  { label: "Mechanised cycles", v: [40351, 43187, 43379, 41493] },
  { label: "Autocycles", v: [27208, 30613, 31529, 31394] },
  { label: "Motor tricycles", v: [1240, 1322, 1327, 1139] },
  { label: "Motorcycles", v: [10521, 9020, 8025, 6211] },
  { label: "Rental motorcycles", v: [1382, 2232, 2498, 2749] },
  { label: "Tractors", v: [18065, 18635, 18912, 19199] },
  { label: "Agricultural tractors", v: [16418, 16859, 17068, 17274] },
  { label: "Non-agricultural tractors", v: [1647, 1776, 1844, 1925] },
  { label: "Other vehicles", v: [3759, 4243, 4452, 4774] },
  { label: "Road rollers", v: [240, 283, 304, 317] },
  { label: "Mobile motor cranes", v: [90, 96, 104, 101] },
  { label: "Heavy locomotives", v: [1407, 1582, 1665, 1736] },
  { label: "Other", v: [2022, 2282, 2379, 2620] },
  { label: "Registrations of motor vehicles", v: [39367, 45494, 49616, 52508] },
  { label: "Persons per passenger saloon car (licensed)", v: [1.57, 1.53, 1.51, 1.48] },
  { label: "Deaths in road accidents per 100.000 population", v: [5.3, 3.6, 4.2, 4.5] },
  { label: "Aircraft landings", v: [15591, 43202, 46745, 50686] },
];
const TOUR: Row[] = [
  { label: "Traveller arrivals (000's)", v: [1164.9, 6107.7, 6285.4, 7102.2] },
  { label: "Traveller departures (000's)", v: [1167.9, 6105.6, 6270.8, 7076.5] },
  { label: "Tourist arrivals (000's)", v: [631.6, 3845.7, 4040.2, 4534.1] },
  { label: "Austria", v: [11.2, 79.8, 75.3, 92.6] },
  { label: "France", v: [7.7, 80.1, 92.8, 85.6] },
  { label: "Germany", v: [60.4, 211.2, 228.4, 277.9] },
  { label: "Greece", v: [62.8, 187.9, 183.8, 176.5] },
  { label: "Israel", v: [27.3, 410.6, 425.6, 588.8] },
  { label: "Nordic countries", v: [27.3, 306.5, 325.6, 331.4] },
  { label: "Poland", v: [28.8, 273.9, 337.1, 373.8] },
  { label: "Romania", v: [7.2, 80.7, 95.3, 119.5] },
  { label: "Russia", v: [27.7, 65.8, 48.7, 63.8] },
  { label: "Switzerland (incl. Liechtenstein)", v: [16.1, 73.1, 73.9, 72.9] },
  { label: "United Kingdom", v: [228.0, 1302.1, 1373.6, 1440.0] },
  { label: "Revenue from tourism (€mn)", v: [392, 2991, 3209, 3696] },
  { label: "Return of residents from a trip abroad (000's)", v: [485.8, 1680.3, 1754.9, 1963.6] },
  { label: "Residents returning from Greece", v: [172.3, 578.4, 609.7, 640.4] },
  { label: "Residents returning from Italy", v: [6.4, 81.2, 90.8, 107.0] },
  { label: "Residents returning from Russia", v: [20.2, 42.4, 54.2, 73.7] },
  { label: "Residents returning from the United Kingdom", v: [70.0, 178.6, 183.7, 175.6] },
];

// ---------- R&D, innovation, ICT ----------
const RDY = ["2020", "2022", "2023", "2024"];
const RD: Row[] = [
  { label: "R&D expenditure (€000's)", v: [184764, 207015, 213565, 221912] },
  { label: "as % of G.D.P.", v: [0.83, 0.70, 0.64, 0.61] },
  { label: "Performed by government", v: [11373, 11988, 16008, 13454] },
  { label: "Performed by business enterprises", v: [81868, 86479, 89601, 100045] },
  { label: "Performed by higher education", v: [66634, 77521, 76881, 77522] },
  { label: "Performed by private non-profit", v: [24889, 31027, 31075, 30891] },
  { label: "Natural sciences", v: [82220, 92847, 94521, 101017] },
  { label: "Engineering and technology", v: [60043, 65268, 66049, 69406] },
  { label: "Medical sciences", v: [9593, 10244, 10482, 11173] },
  { label: "Agricultural sciences", v: [7356, 8915, 12648, 10019] },
  { label: "Social sciences", v: [19034, 22134, 22342, 22730] },
  { label: "Humanities", v: [6518, 7607, 7523, 7567] },
  { label: "Funded by direct government sector", v: [42505, 45832, 50222, 48487] },
  { label: "Funded by government university funds", v: [23015, 27204, 26999, 26875] },
  { label: "Funded by business enterprises", v: [70198, 75146, 77682, 85067] },
  { label: "Funded by higher education", v: [6514, 6917, 6831, 7217] },
  { label: "Funded by private non-profit", v: [3602, 6735, 6732, 6687] },
  { label: "Funded from abroad", v: [38930, 45181, 45099, 47579] },
];
const RD_FUNDS_2024 = [
  { label: "Business enterprises", value: 38.3 }, { label: "Direct government sector", value: 21.9 }, { label: "Abroad", value: 21.4 },
  { label: "Government university funds", value: 12.1 }, { label: "Higher education", value: 3.3 }, { label: "Private non-profit", value: 3.0 },
];
const RD_PERS: Row[] = [
  { label: "R&D personnel (head count)", v: [4196, 4241, 4257, 4321] },
  { label: "R&D personnel (full-time equivalent)", v: [2231, 2262, 2308, 2341] },
  { label: "Government (FTE)", v: [224, 197, 225, 218] },
  { label: "Business enterprises (FTE)", v: [799, 798, 823, 857] },
  { label: "Higher education (FTE)", v: [851, 888, 880, 890] },
  { label: "Private non-profit (FTE)", v: [357, 379, 380, 377] },
  { label: "Men (FTE)", v: [1354, 1372, 1398, 1418] },
  { label: "Women (FTE)", v: [877, 890, 909, 924] },
  { label: "Researchers", v: [1545, 1569, 1601, 1655] },
  { label: "Technicians", v: [406, 415, 433, 422] },
  { label: "Other supporting staff", v: [280, 278, 274, 264] },
  { label: "PhD degree holders", v: [729, 747, 768, 789] },
  { label: "Post-graduate degree holders", v: [731, 762, 772, 779] },
  { label: "University degree holders", v: [502, 498, 507, 523] },
  { label: "Other post-secondary diplomas", v: [149, 145, 151, 150] },
  { label: "Secondary education graduates", v: [108, 95, 93, 87] },
  { label: "Primary education graduates", v: [13, 15, 16, 14] },
  { label: "Natural sciences", v: [981, 986, 995, 1024] },
  { label: "Engineering and technology", v: [600, 619, 623, 629] },
  { label: "Medical sciences", v: [113, 111, 114, 115] },
  { label: "Agricultural sciences", v: [153, 148, 178, 170] },
  { label: "Social sciences", v: [278, 288, 291, 295] },
  { label: "Humanities", v: [106, 110, 107, 109] },
];
const RD_SECTOR_SHARE = {
  years: ["2005", "2010", "2015", "2020", "2024"],
  gov: [31.6, 21.1, 18.3, 10.0, 9.3],
  bus: [22.6, 23.0, 20.5, 35.8, 36.6],
  he: [38.4, 45.2, 47.2, 38.2, 38.0],
  pnp: [7.4, 10.7, 14.0, 16.0, 16.1],
};
type Innov = { sector: string; metric: string; a: number[]; b: number[] };
const INNOV: Innov[] = [
  { sector: "Total", metric: "Innovation activities", a: [36.61, 54.02, 64.89, 39.71], b: [67.23, 76.20, 87.04, 68.92] },
  { sector: "Total", metric: "Product and/or process innovation", a: [36.36, 54.02, 64.89, 39.51], b: [63.76, 74.52, 85.19, 65.74] },
  { sector: "Total", metric: "Organisational and/or marketing innovation only", a: [0.25, 0.0, 0.0, 0.20], b: [3.47, 1.68, 1.85, 3.18] },
  { sector: "Total", metric: "No innovation activities", a: [63.39, 45.98, 35.11, 60.29], b: [32.77, 23.80, 12.96, 31.08] },
  { sector: "Industry", metric: "Innovation activities", a: [39.18, 55.10, 70.00, 41.90], b: [65.48, 77.96, 83.33, 67.34] },
  { sector: "Industry", metric: "Product and/or process innovation", a: [39.01, 55.10, 70.00, 41.76], b: [63.14, 76.92, 83.33, 65.19] },
  { sector: "Industry", metric: "Organisational and/or marketing innovation only", a: [0.17, 0.0, 0.0, 0.14], b: [2.34, 1.04, 0.0, 2.15] },
  { sector: "Industry", metric: "No innovation activities", a: [60.82, 44.90, 30.00, 58.10], b: [34.52, 22.04, 16.67, 32.66] },
  { sector: "Services", metric: "Innovation activities", a: [35.41, 53.53, 63.49, 38.70], b: [67.98, 75.58, 88.09, 69.58] },
  { sector: "Services", metric: "Product and/or process innovation", a: [35.13, 53.53, 63.49, 38.47], b: [64.02, 73.67, 85.71, 65.96] },
  { sector: "Services", metric: "Organisational and/or marketing innovation only", a: [0.28, 0.0, 0.0, 0.23], b: [3.96, 1.91, 2.38, 3.62] },
  { sector: "Services", metric: "No innovation activities", a: [64.59, 46.47, 36.51, 61.30], b: [32.02, 24.42, 11.91, 30.42] },
];
const ICT: Row[] = [
  { label: "Mobile subscriptions per 1.000 inhabitants", v: [1356, 1483, 1536, 1574] },
  { label: "ISP subscriptions for internet access per 1.000 inhabitants", v: [363, 369, 369, 374] },
  { label: "Households with internet access (%)", v: [92.8, 92.3, 94.9, 95.6] },
  { label: "Urban areas (%)", v: [94.1, 93.6, 96.2, 95.9] },
  { label: "Rural areas (%)", v: [89.6, 89.7, 92.0, 95.2] },
  { label: "Households with download speed >= 100 Mbit/s (%)", v: [0.5, 27.2, 59.9, 85.1] },
  { label: "Regular internet usage, individuals 16-74 (%)", v: [90.5, 91.2, 94.4, 93.6] },
  { label: "Males (%)", v: [90.2, 90.6, 94.8, 93.6] },
  { label: "Females (%)", v: [90.9, 91.8, 94.1, 93.6] },
  { label: "Using instant messaging (%)", v: [92.4, 95.9, 97.3, 96.2] },
  { label: "Telephoning over the internet (%)", v: [94.0, 95.4, 97.2, 96.4] },
  { label: "Finding information about goods and services (%)", v: [86.2, 89.1, 94.3, 88.2] },
  { label: "Participation in social networks (%)", v: [86.1, 90.5, 91.8, 92.3] },
  { label: "Taking an online course (%)", v: [20.6, 13.3, 10.0, 17.8] },
  { label: "Accessing information stored about them by public authorities (%)", v: [null, 47.4, 56.1, 55.5] },
  { label: "Accessing information from public databases or registers (%)", v: [null, 27.3, 23.6, 34.0] },
  { label: "Obtaining information from public authorities (%)", v: [null, 54.9, 73.8, 66.8] },
  { label: "Ordering goods or services online (% of internet users)", v: [51.8, 62.1, 68.1, 67.6] },
  { label: "Enterprises 10+: download speed >= 1 Gbit/s (%)", v: [6.7, 16.1, 20.7, 26.2] },
  { label: "Enterprises 10+: with website (%)", v: [66.6, 68.8, null, 70.7] },
  { label: "Enterprises 10+: with web sales (%)", v: [15.2, 22.4, 22.7, 23.0] },
  { label: "Enterprises 10+: paying to advertise on the internet (%)", v: [null, 43.5, 49.4, null] },
  { label: "Enterprises 10+: using social media (%)", v: [null, 79.9, null, 79.9] },
  { label: "Enterprises 10+: conducting remote meetings (%)", v: [null, null, 59.1, null] },
  { label: "Enterprises 10+: using paid cloud computing (%)", v: [34.6, 52.9, null, 51.4] },
  { label: "Enterprises 10+: using AI technologies (%)", v: [null, 4.7, 7.9, 9.3] },
  { label: "Enterprises 10+: employing ICT specialists (%)", v: [24.9, null, 27.5, null] },
  { label: "Employed persons using internet-connected computers (%)", v: [46.2, 55.1, 54.7, 58.0] },
  { label: "Employed persons with portable devices for business (%)", v: [17.5, null, 28.7, null] },
];
const ICT_PROFILE: { group: string; label: string; v: number }[] = [
  { group: "All", label: "Total", v: 93.6 },
  { group: "Sex", label: "Males", v: 93.6 }, { group: "Sex", label: "Females", v: 93.6 },
  { group: "Age", label: "16-24", v: 98.5 }, { group: "Age", label: "25-54", v: 98.9 }, { group: "Age", label: "55-74", v: 81.5 },
  { group: "Education", label: "Low", v: 75.9 }, { group: "Education", label: "Medium", v: 95.0 }, { group: "Education", label: "High", v: 98.9 },
  { group: "Occupation", label: "Students", v: 99.3 }, { group: "Occupation", label: "Employees", v: 98.2 }, { group: "Occupation", label: "Unemployed", v: 90.9 }, { group: "Occupation", label: "Retired / inactive", v: 76.8 },
];
const ECOM_WEB = [{ label: "2020", value: 15.2 }, { label: "2021", value: 18.3 }, { label: "2022", value: 21.2 }, { label: "2023", value: 22.4 }, { label: "2024", value: 22.7 }, { label: "2025", value: 23.0 }];
const ECOM_EDI = [{ label: "2020", value: 3.1 }, { label: "2021", value: 1.4 }, { label: "2022", value: 3.3 }, { label: "2023", value: 3.6 }, { label: "2024", value: 2.5 }, { label: "2025", value: 1.9 }];

// ---------- EU comparison (p.38-41) ----------
type EU = { c: string; pop: number; chg: number; share: number; youth: number; lll: number; eduspend: V; unemp: number; empr: number; prod: number; net: number; ent: number };
const EU_DATA: EU[] = [
  { c: "EU-27", pop: 451285, chg: 1.6, share: 100.0, youth: 85.7, lll: 13.7, eduspend: 4.7, unemp: 6.0, empr: 76.1, prod: 100.0, net: 92.7, ent: 99.0 },
  { c: "Austria", pop: 9197, chg: 2.0, share: 2.0, youth: 84.7, lll: 16.1, eduspend: 5.2, unemp: 5.7, empr: 72.8, prod: 112.2, net: 92.1, ent: 99.7 },
  { c: "Belgium", pop: 11883, chg: 6.0, share: 2.6, youth: 87.1, lll: 18.0, eduspend: 6.2, unemp: 6.2, empr: 77.0, prod: 129.1, net: 95.6, ent: 100.0 },
  { c: "Bulgaria", pop: 6437, chg: -2.2, share: 1.4, youth: 89.3, lll: 6.1, eduspend: 4.4, unemp: 3.5, empr: 82.9, prod: 59.4, net: 86.5, ent: 96.4 },
  { c: "Croatia", pop: 3874, chg: 0.4, share: 0.9, youth: 97.6, lll: 6.5, eduspend: 3.1, unemp: 4.9, empr: 79.8, prod: 85.6, net: 85.9, ent: 99.4 },
  { c: "Cyprus", pop: 983, chg: 13.7, share: 0.2, youth: 88.8, lll: 12.0, eduspend: 4.8, unemp: 4.4, empr: 81.1, prod: 95.7, net: 93.6, ent: 99.7 },
  { c: "Czechia", pop: 10910, chg: 0.6, share: 2.4, youth: 89.8, lll: 11.1, eduspend: 4.3, unemp: 2.8, empr: 81.7, prod: 88.8, net: 93.2, ent: 96.9 },
  { c: "Denmark", pop: 5993, chg: 5.5, share: 1.3, youth: 79.4, lll: 31.0, eduspend: 6.1, unemp: 6.4, empr: 80.2, prod: 116.6, net: 98.3, ent: 100.0 },
  { c: "Estonia", pop: 1370, chg: -6.8, share: 0.3, youth: 83.3, lll: 23.8, eduspend: null, unemp: 7.5, empr: 71.0, prod: 77.5, net: 93.6, ent: 98.0 },
  { c: "Finland", pop: 5636, chg: 3.0, share: 1.3, youth: 82.3, lll: 28.1, eduspend: 6.3, unemp: 9.7, empr: 72.4, prod: 101.7, net: 96.9, ent: 100.0 },
  { c: "France", pop: 68883, chg: 3.3, share: 15.3, youth: 90.4, lll: 15.5, eduspend: 5.3, unemp: 7.7, empr: 75.4, prod: 107.1, net: 93.4, ent: 99.7 },
  { c: "Germany", pop: 83577, chg: -1.3, share: 18.5, youth: 77.5, lll: 9.3, eduspend: 4.8, unemp: 3.8, empr: 74.4, prod: 103.4, net: 93.6, ent: 99.7 },
  { c: "Greece", pop: 10372, chg: -0.6, share: 2.3, youth: 96.2, lll: 5.2, eduspend: 3.3, unemp: 8.9, empr: 67.6, prod: 66.7, net: 88.8, ent: 98.7 },
  { c: "Hungary", pop: 9540, chg: -5.4, share: 2.1, youth: 86.8, lll: 10.6, eduspend: 3.6, unemp: 4.4, empr: 81.3, prod: 73.8, net: 90.6, ent: 93.8 },
  { c: "Ireland", pop: 5440, chg: 12.8, share: 1.2, youth: 95.4, lll: 14.6, eduspend: null, unemp: 4.7, empr: 78.2, prod: 211.8, net: 99.7, ent: 97.4 },
  { c: "Italy", pop: 58943, chg: 0.0, share: 13.1, youth: 87.4, lll: 10.8, eduspend: 4.1, unemp: 6.1, empr: 80.0, prod: 103.0, net: 89.1, ent: 98.7 },
  { c: "Latvia", pop: 1861, chg: -8.3, share: 0.4, youth: 85.9, lll: 11.4, eduspend: 4.3, unemp: 6.9, empr: 73.6, prod: 70.1, net: 93.8, ent: 100.0 },
  { c: "Lithuania", pop: 2891, chg: -1.1, share: 0.6, youth: 94.3, lll: 10.4, eduspend: 4.3, unemp: 6.9, empr: 81.1, prod: 82.9, net: 88.6, ent: 100.0 },
  { c: "Luxembourg", pop: 682, chg: 13.1, share: 0.2, youth: 78.7, lll: 17.4, eduspend: 3.9, unemp: 6.5, empr: 83.6, prod: 156.3, net: 96.9, ent: 99.0 },
  { c: "Malta", pop: 574, chg: 24.1, share: 0.1, youth: 89.1, lll: 19.7, eduspend: 3.4, unemp: 3.1, empr: 83.4, prod: 92.4, net: 95.9, ent: 98.5 },
  { c: "Netherlands", pop: 18044, chg: 4.8, share: 4.0, youth: 85.5, lll: 25.9, eduspend: 5.2, unemp: 3.9, empr: 77.6, prod: 112.4, net: 99.4, ent: 100.0 },
  { c: "Poland", pop: 36497, chg: -4.5, share: 8.1, youth: 92.1, lll: 8.8, eduspend: 4.5, unemp: 3.1, empr: 78.8, prod: 84.6, net: 88.9, ent: 98.6 },
  { c: "Portugal", pop: 11387, chg: 3.2, share: 2.5, youth: 89.9, lll: 16.9, eduspend: 4.5, unemp: 6.0, empr: 79.6, prod: 79.5, net: 88.4, ent: 98.8 },
  { c: "Romania", pop: 19043, chg: -0.1, share: 4.2, youth: 82.8, lll: 10.2, eduspend: 3.0, unemp: 6.1, empr: 69.0, prod: 87.0, net: 92.4, ent: 99.6 },
  { c: "Slovakia", pop: 5419, chg: -1.9, share: 1.2, youth: 90.7, lll: 11.9, eduspend: 4.9, unemp: 5.4, empr: 78.3, prod: 82.9, net: 91.5, ent: 96.6 },
  { c: "Slovenia", pop: 2131, chg: 2.0, share: 0.5, youth: 89.1, lll: 22.8, eduspend: 4.8, unemp: 3.9, empr: 78.1, prod: 86.0, net: 90.7, ent: 98.9 },
  { c: "Spain", pop: 49128, chg: 9.4, share: 10.9, youth: 80.4, lll: 15.8, eduspend: 4.3, unemp: 10.5, empr: 76.3, prod: 96.9, net: 95.4, ent: 99.1 },
  { c: "Sweden", pop: 10588, chg: 1.7, share: 2.3, youth: 90.2, lll: 38.2, eduspend: 6.8, unemp: 8.8, empr: 81.8, prod: 106.2, net: 97.5, ent: 99.7 },
];

// ---------- helpers ----------
function decimalsFor(rows: Row[]): number {
  let d = 0;
  for (const r of rows) for (const x of r.v) if (x !== null) { const s = String(x); const i = s.indexOf("."); if (i >= 0) d = Math.max(d, s.length - i - 1); }
  return Math.min(d, 2);
}

// ---------- Cyprus Mediterranean Palette ----------
const PAL = {
  copper: "#D4742C",
  aegean: "#1B6CA8",
  teal: "#2A9D8F",
  gold: "#D4A72C",
  coral: "#C84B31",
  slate: "#7A869A",
} as const;

type ChapterId =
  | "highlights"
  | "housing"
  | "people"
  | "economy"
  | "tourism"
  | "climate"
  | "eu"
  | "tables";

const CHAPTERS: { id: ChapterId; label: string; short: string }[] = [
  { id: "highlights", label: "Highlights", short: "Highlights" },
  { id: "housing", label: "Housing & Districts", short: "Housing" },
  { id: "people", label: "People & Districts", short: "People" },
  { id: "economy", label: "Economy & Prices", short: "Economy" },
  { id: "tourism", label: "Tourism & Trade", short: "Tourism & Trade" },
  { id: "climate", label: "Climate, Energy & Sectors", short: "Climate & Sectors" },
  { id: "eu", label: "Cyprus in the EU", short: "Cyprus in EU" },
  { id: "tables", label: "All 31 Tables & Originals", short: "31 Tables" },
];

const ORIGINAL_CHARTS: { src: string; title: string; page: string; ratio: string; alt: string; caption: string }[] = [
  { src: `${import.meta.env.BASE_URL}charts/pyramid.png`, title: "Population pyramid (2025 p)", page: "p.6", ratio: "867/520", alt: "Population pyramid for Cyprus, 2025 provisional, males and females by five-year age group", caption: "Largest groups are ages 30–44; women outnumber men most clearly at 80+." },
  { src: `${import.meta.env.BASE_URL}charts/popchange.png`, title: "Net migration & natural increase (1990–2025)", page: "p.7", ratio: "867/370", alt: "Line chart of net migration and natural increase from 1990 to 2025", caption: "Net migration peaked around 2010, dipped negative in 2013–2014, and recovered after 2016." },
  { src: `${import.meta.env.BASE_URL}charts/fertility.png`, title: "Age-specific fertility rates (1974 vs 2025 p)", page: "p.8", ratio: "867/358", alt: "Line chart of age-specific fertility rates in 1974 and 2025", caption: "In 1974 births peaked at ages 20–29; by 2025 the peak shifted to 30–34 at a lower level." },
  { src: `${import.meta.env.BASE_URL}charts/causes.png`, title: "Main causes of death (2020–2024)", page: "p.11", ratio: "867/312", alt: "Grouped bar chart of main causes of death in Cyprus, 2020 to 2024", caption: "Circulatory diseases and neoplasms dominate; neoplasms overtook circulatory in 2024." },
  { src: `${import.meta.env.BASE_URL}charts/tertnat.png`, title: "Cypriot vs foreign tertiary students (1995/96–2024/25)", page: "p.12", ratio: "867/344", alt: "Stacked bar chart of the share of Cypriot and foreign tertiary students in Cyprus", caption: "Cypriots were the clear majority in 1995/96; foreign students became the majority by 2020/21." },
  { src: `${import.meta.env.BASE_URL}charts/perpupil.png`, title: "Per-pupil public expenditure (1990–2024)", page: "p.13", ratio: "867/299", alt: "Bar chart of per pupil public expenditure by level of education, 1990 to 2024", caption: "Spending per student rose across all levels, with tertiary highest in recent years." },
  { src: `${import.meta.env.BASE_URL}charts/unemp.png`, title: "Labour force, employment & unemployment (2010–2025)", page: "p.15", ratio: "867/481", alt: "Chart of labour force, employment and unemployment rate from 2010 to 2025", caption: "Unemployment peaked around 2013–2014 and declined steadily as employment expanded." },
  { src: `${import.meta.env.BASE_URL}charts/unemp_edu.png`, title: "Unemployed by education level (2015–2025)", page: "p.15", ratio: "867/364", alt: "Bar chart of unemployed people by level of education from 2015 to 2025", caption: "Tertiary and upper-secondary graduates account for most unemployed persons." },
  { src: `${import.meta.env.BASE_URL}charts/gdp.png`, title: "GDP at current vs real prices (1995–2025)", page: "p.16", ratio: "867/416", alt: "Line chart of Cyprus GDP at current prices and in real terms from 1995 to 2025", caption: "The two series cross around 2010; post-2020 current-price GDP outpaces real GDP." },
  { src: `${import.meta.env.BASE_URL}charts/gov_rev.png`, title: "General government revenue & expenditure (2010–2025)", page: "p.18", ratio: "867/306", alt: "Line chart of general government revenue and expenditure from 2010 to 2025", caption: "Revenue moved decisively above expenditure after 2021." },
  { src: `${import.meta.env.BASE_URL}charts/gov_def.png`, title: "Fiscal deficit/surplus as % of GDP (2010–2025)", page: "p.18", ratio: "867/312", alt: "Bar chart of fiscal deficit and surplus as a percentage of GDP from 2010 to 2025", caption: "Deepest deficit in 2013; sustained surpluses in 2016–2019 and from 2022 onwards." },
  { src: `${import.meta.env.BASE_URL}charts/inflation.png`, title: "Inflation rate in Cyprus (2015–2025)", page: "p.20", ratio: "867/332", alt: "Line chart of the inflation rate in Cyprus from 2015 to 2025", caption: "Inflation spiked in 2022 and cooled back near zero by 2025." },
  { src: `${import.meta.env.BASE_URL}charts/agri.png`, title: "Agriculture output, value added & GDP share (1990–2025)", page: "p.25", ratio: "867/273", alt: "Chart of gross output and value added in agriculture and agriculture's share of GDP", caption: "Agriculture's share of GDP trends downward over the long run." },
  { src: `${import.meta.env.BASE_URL}charts/industry.png`, title: "Industry turnover & employment (2008–2025)", page: "p.26", ratio: "867/286", alt: "Chart of turnover and employment in industry from 2008 to 2025", caption: "Turnover bottomed around 2014 and climbed steadily thereafter." },
  { src: `${import.meta.env.BASE_URL}charts/construction.png`, title: "Construction production & value added (2010–2024)", page: "p.27", ratio: "867/364", alt: "Line chart of production value and value added in construction from 2010 to 2024", caption: "Both series troughed in 2014–2015 before expanding strongly." },
  { src: `${import.meta.env.BASE_URL}charts/vehicles.png`, title: "Licensed vehicles by category & age (2025)", page: "p.30", ratio: "867/273", alt: "Bar chart of licensed vehicles by category and age in 2025", caption: "Goods vehicles and buses hold the oldest fleet share (20+ yrs); cars cluster at 10–20 yrs." },
  { src: `${import.meta.env.BASE_URL}charts/tourism.png`, title: "Tourist arrivals & revenue (2010–2025)", page: "p.31", ratio: "867/318", alt: "Chart of tourist arrivals and tourism revenue from 2010 to 2025", caption: "Both arrivals and revenue hit all-time peaks in 2025 after the 2020 shock." },
  { src: `${import.meta.env.BASE_URL}charts/broadband.png`, title: "Enterprise fixed broadband speeds (2020 vs 2025)", page: "p.36", ratio: "1300/517", alt: "Donut charts of enterprise broadband download speed classes in 2020 and 2025", caption: "Enterprises at 1 Gbit/s+ jumped from 6,7% (2020) to 26,2% (2025)." },
];

// ---------- Shared Micro-Components ----------
function Card({
  title,
  subtitle,
  right,
  children,
  accent,
  style,
}: {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  children: ReactNode;
  accent?: string;
  style?: CSSProperties;
}) {
  const theme = useGrokTheme();
  return (
    <div
      style={{
        background: theme.bg.elevated,
        border: `1px solid ${theme.border.default}`,
        borderTop: accent ? `3px solid ${accent}` : `1px solid ${theme.border.default}`,
        borderRadius: 14,
        padding: "18px 20px",
        display: "flex",
        flexDirection: "column",
        gap: 14,
        ...style,
      }}
    >
      {(title || right) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
          <div style={{ minWidth: 0 }}>
            {title && (
              <div style={{ fontSize: 16, fontWeight: 600, color: theme.text.primary, letterSpacing: "-0.01em", lineHeight: 1.3 }}>
                {title}
              </div>
            )}
            {subtitle && (
              <div style={{ fontSize: 12.5, color: theme.text.secondary, marginTop: 2, lineHeight: 1.4 }}>
                {subtitle}
              </div>
            )}
          </div>
          {right && <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>{right}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

function PillGroup<T extends string>({
  options,
  value,
  onChange,
  accent = PAL.copper,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  accent?: string;
}) {
  const theme = useGrokTheme();
  return (
    <div
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        gap: 4,
        padding: 3,
        borderRadius: 10,
        background: theme.fill.secondary,
        border: `1px solid ${theme.border.subtle}`,
      }}
    >
      {options.map((opt) => {
        const active = opt === value;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            style={{
              border: "none",
              cursor: "pointer",
              padding: "5px 11px",
              borderRadius: 7,
              fontSize: 12.5,
              fontWeight: active ? 600 : 500,
              background: active ? accent : "transparent",
              color: active ? "#FFFFFF" : theme.text.secondary,
              transition: `all ${theme.motion.hover} ${theme.motion.easing}`,
              whiteSpace: "nowrap",
            }}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function Badge({ text, color }: { text: string; color: string }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "2px 8px",
        borderRadius: 999,
        fontSize: 11.5,
        fontWeight: 600,
        fontVariantNumeric: "tabular-nums",
        background: `${color}1F`,
        color,
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </span>
  );
}

function Sparkline({
  values,
  color,
  width = 128,
  height = 38,
}: {
  values: number[];
  color: string;
  width?: number;
  height?: number;
}) {
  const pad = 4;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = pad + (i / Math.max(1, values.length - 1)) * (width - pad * 2);
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return { x, y };
  });
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1].x.toFixed(1)},${height - 1} L${pts[0].x.toFixed(1)},${height - 1} Z`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: "block", overflow: "visible" }}>
      <path d={area} fill={`${color}24`} />
      <path d={line} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={i === pts.length - 1 ? 3.5 : 2.1}
          fill={i === pts.length - 1 ? color : "#FFFFFF"}
          stroke={color}
          strokeWidth={1.6}
        />
      ))}
    </svg>
  );
}

function DataTable({
  columns,
  rows,
  highlightRow,
  maxHeight,
}: {
  columns: string[];
  rows: (string | number)[][];
  highlightRow?: number;
  maxHeight?: number;
}) {
  const theme = useGrokTheme();
  return (
    <div
      style={{
        overflowX: "auto",
        maxHeight,
        overflowY: maxHeight ? "auto" : undefined,
        borderRadius: 10,
        border: `1px solid ${theme.border.weak}`,
      }}
    >
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, fontVariantNumeric: "tabular-nums" }}>
        <thead>
          <tr style={{ background: theme.bg.subtle, borderBottom: `1px solid ${theme.border.default}` }}>
            {columns.map((c, ci) => (
              <th
                key={ci}
                style={{
                  textAlign: ci === 0 ? "left" : "right",
                  padding: "9px 12px",
                  fontWeight: 600,
                  fontSize: 11.5,
                  textTransform: "uppercase",
                  letterSpacing: "0.03em",
                  color: theme.text.secondary,
                  whiteSpace: "nowrap",
                  position: maxHeight ? "sticky" : undefined,
                  top: 0,
                  background: theme.bg.subtle,
                }}
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => {
            const isHi = highlightRow === ri;
            return (
              <tr
                key={ri}
                style={{
                  borderBottom: ri === rows.length - 1 ? "none" : `1px solid ${theme.border.subtle}`,
                  background: isHi ? `${PAL.copper}1A` : ri % 2 === 1 ? theme.bg.subtle : "transparent",
                }}
              >
                {r.map((val, ci) => (
                  <td
                    key={ci}
                    style={{
                      textAlign: ci === 0 ? "left" : "right",
                      padding: "8px 12px",
                      color: isHi && ci === 0 ? PAL.copper : ci === 0 ? theme.text.primary : theme.text.secondary,
                      fontWeight: isHi ? 650 : ci === 0 ? 500 : 400,
                      whiteSpace: ci === 0 ? "normal" : "nowrap",
                    }}
                  >
                    {val}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function InteractiveBarList({
  items,
  color = PAL.aegean,
  highlightLabel,
  unit = "",
  decimals = 1,
  showShare = false,
  totalForShare,
}: {
  items: { label: string; value: number; sub?: string }[];
  color?: string;
  highlightLabel?: string;
  unit?: string;
  decimals?: number;
  showShare?: boolean;
  totalForShare?: number;
}) {
  const theme = useGrokTheme();
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(...items.map((i) => Math.abs(i.value)), 1);
  const sum = totalForShare ?? items.reduce((a, b) => a + Math.max(0, b.value), 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      {items.map((item, idx) => {
        const pct = Math.min(100, (Math.abs(item.value) / maxVal) * 100);
        const isHi = highlightLabel === item.label;
        const isHov = hovered === idx;
        const barColor = isHi ? PAL.copper : item.value < 0 ? PAL.coral : color;
        const share = sum > 0 ? (item.value / sum) * 100 : 0;
        return (
          <div
            key={item.label}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
            style={{
              padding: "6px 10px",
              borderRadius: 9,
              background: isHov ? theme.fill.hover : isHi ? `${PAL.copper}14` : "transparent",
              border: `1px solid ${isHov ? theme.border.default : isHi ? `${PAL.copper}44` : "transparent"}`,
              transition: `all ${theme.motion.hover} ${theme.motion.easing}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, marginBottom: 5 }}>
              <div style={{ fontSize: 13, fontWeight: isHi || isHov ? 600 : 500, color: isHi ? PAL.copper : theme.text.primary, minWidth: 0 }}>
                {item.label}
                {item.sub && <span style={{ fontSize: 11.5, color: theme.text.tertiary, marginLeft: 6, fontWeight: 400 }}>{item.sub}</span>}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums", color: theme.text.primary, whiteSpace: "nowrap" }}>
                {cy(item.value, decimals)}{unit}
                {showShare && (
                  <span style={{ fontSize: 11.5, fontWeight: 500, color: theme.text.tertiary, marginLeft: 6 }}>
                    ({cy(share, 1)}%)
                  </span>
                )}
              </div>
            </div>
            <div style={{ height: 7, borderRadius: 99, background: theme.fill.secondary, overflow: "hidden" }}>
              <div
                style={{
                  width: `${Math.max(1.5, pct)}%`,
                  height: "100%",
                  borderRadius: 99,
                  background: barColor,
                  opacity: hovered !== null && !isHov && !isHi ? 0.45 : 1,
                  transition: "width 240ms ease, opacity 160ms ease",
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StackedStrip({
  segments,
  height = 24,
  unit = "%",
  decimals = 1,
}: {
  segments: { label: string; value: number; color: string }[];
  height?: number;
  unit?: string;
  decimals?: number;
}) {
  const theme = useGrokTheme();
  const [hov, setHov] = useState<number | null>(null);
  const total = segments.reduce((a, b) => a + b.value, 0) || 1;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div
        style={{
          display: "flex",
          width: "100%",
          height,
          borderRadius: 8,
          overflow: "hidden",
          gap: 2,
          background: theme.fill.secondary,
        }}
      >
        {segments.map((seg, i) => {
          const pct = (seg.value / total) * 100;
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHov(i)}
              onMouseLeave={() => setHov(null)}
              style={{
                width: `${pct}%`,
                background: seg.color,
                opacity: hov !== null && hov !== i ? 0.45 : 1,
                transition: "opacity 150ms ease",
                cursor: "pointer",
              }}
              title={`${seg.label}: ${cy(seg.value, decimals)}${unit} (${cy(pct, 1)}%)`}
            />
          );
        })}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px" }}>
        {segments.map((seg, i) => {
          const pct = (seg.value / total) * 100;
          const active = hov === i;
          return (
            <div
              key={seg.label}
              onMouseEnter={() => setHov(i)}
              onMouseLeave={() => setHov(null)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 12.5,
                cursor: "pointer",
                padding: "2px 6px",
                borderRadius: 6,
                background: active ? theme.fill.hover : "transparent",
              }}
            >
              <span style={{ width: 9, height: 9, borderRadius: 3, background: seg.color, flexShrink: 0 }} />
              <span style={{ color: theme.text.secondary, fontWeight: active ? 600 : 400 }}>{seg.label}</span>
              <span style={{ color: theme.text.primary, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                {cy(seg.value, decimals)}{unit}
              </span>
              {unit !== "%" && (
                <span style={{ color: theme.text.tertiary, fontSize: 11.5, fontVariantNumeric: "tabular-nums" }}>
                  ({cy(pct, 1)}%)
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Custom SVG: Cyprus Districts Interactive Map Visual ----------
const DIST_GEO = [
  { name: "Pafos", x: 108, y: 158, desc: "Western coast & Akamas", color: PAL.gold },
  { name: "Lemesos", x: 248, y: 196, desc: "Maritime hub & southern coast", color: PAL.aegean },
  { name: "Lefkosia", x: 312, y: 108, desc: "Capital & largest district", color: PAL.copper },
  { name: "Larnaka", x: 396, y: 170, desc: "Aviation gateway & salt lake", color: PAL.teal },
  { name: "Ammochostos", x: 500, y: 142, desc: "Eastern coast (gov.-controlled)", color: PAL.coral },
];

function CyprusDistrictExplorer() {
  const theme = useGrokTheme();
  const [selected, setSelected] = useState<number>(0); // 0 = Lefkosia in DISTRICTS
  const totalPop25 = DIST_POP.reduce((a, b) => a + b[3], 0);
  const selName = DISTRICTS[selected];
  const selPop = DIST_POP[selected];
  const selHh = DIST_HH[selected];
  const growthPct = ((selPop[3] - selPop[0]) / selPop[0]) * 100;
  const sharePct = (selPop[3] / totalPop25) * 100;
  const geoFor = (name: string) => DIST_GEO.find((g) => g.name === name) ?? DIST_GEO[0];

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, alignItems: "stretch" }}>
      <div
        style={{
          background: theme.bg.subtle,
          borderRadius: 12,
          border: `1px solid ${theme.border.weak}`,
          padding: 14,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ fontSize: 12, color: theme.text.tertiary, marginBottom: 6 }}>
          Click or hover a district node; bubble area scales with 2025 provisional population
        </div>
        <svg viewBox="0 0 600 265" style={{ width: "100%", height: "auto", display: "block" }}>
          {/* Stylized Cyprus island silhouette */}
          <path
            d="M66,148 C82,118 134,104 188,100 C252,95 316,74 390,74 C448,74 500,52 558,36 C568,34 574,40 564,49 C532,76 508,94 494,116 C514,132 536,154 530,168 C516,180 480,170 442,186 C400,204 358,200 318,214 C272,230 232,236 184,218 C132,198 78,190 62,166 Z"
            fill={theme.kind === "dark" ? "#FFFFFF09" : "#1B6CA80D"}
            stroke={theme.border.default}
            strokeWidth={1.6}
          />
          {DISTRICTS.map((dName, idx) => {
            const g = geoFor(dName);
            const pop = DIST_POP[idx][3];
            const r = 16 + Math.sqrt(pop) * 2.15;
            const isSel = selected === idx;
            return (
              <g
                key={dName}
                onClick={() => setSelected(idx)}
                onMouseEnter={() => setSelected(idx)}
                style={{ cursor: "pointer" }}
              >
                {isSel && (
                  <circle cx={g.x} cy={g.y} r={r + 8} fill={`${g.color}22`} stroke={g.color} strokeWidth={1.5} strokeDasharray="3 3" />
                )}
                <circle
                  cx={g.x}
                  cy={g.y}
                  r={r}
                  fill={`${g.color}${isSel ? "E6" : "9E"}`}
                  stroke={isSel ? "#FFFFFF" : g.color}
                  strokeWidth={isSel ? 2.4 : 1.5}
                />
                <text
                  x={g.x}
                  y={g.y - 3}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize={11.5}
                  fontWeight={700}
                >
                  {dName}
                </text>
                <text
                  x={g.x}
                  y={g.y + 12}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize={11}
                  fontWeight={500}
                >
                  {cy(pop, 1)}k
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div
        style={{
          background: theme.bg.subtle,
          borderRadius: 12,
          border: `1px solid ${theme.border.weak}`,
          padding: 16,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <div>
              <div style={{ fontSize: 11.5, textTransform: "uppercase", letterSpacing: "0.06em", color: geoFor(selName).color, fontWeight: 700 }}>
                Selected District
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: theme.text.primary, marginTop: 2 }}>{selName}</div>
              <div style={{ fontSize: 12.5, color: theme.text.secondary }}>{geoFor(selName).desc}</div>
            </div>
            <Badge text={`${cy(sharePct, 1)}% of Cyprus`} color={geoFor(selName).color} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 14 }}>
            <div style={{ padding: "10px 12px", borderRadius: 10, background: theme.bg.elevated, border: `1px solid ${theme.border.subtle}` }}>
              <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>2025 p Population</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>{cy(selPop[3], 1)}k</div>
              <div style={{ fontSize: 11.5, color: PAL.teal, fontWeight: 600 }}>▲ +{cy(growthPct, 1)}% since 2020</div>
            </div>
            <div style={{ padding: "10px 12px", borderRadius: 10, background: theme.bg.elevated, border: `1px solid ${theme.border.subtle}` }}>
              <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>2025 p Households</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>{cy(selHh[3], 1)}k</div>
              <div style={{ fontSize: 11.5, color: theme.text.secondary }}>~{cy(selPop[3] / selHh[3], 2)} persons / hh</div>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 10, background: theme.bg.elevated, border: `1px solid ${theme.border.subtle}` }}>
          <div>
            <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>2020 → 2025 Trajectory (000's)</div>
            <div style={{ fontSize: 12.5, color: theme.text.primary, fontVariantNumeric: "tabular-nums", marginTop: 3 }}>
              {DY.map((y, i) => `${y.replace(" p", "")}: ${cy(selPop[i], 1)}`).join(" · ")}
            </div>
          </div>
          <Sparkline values={selPop} color={geoFor(selName).color} width={96} height={32} />
        </div>
      </div>
    </div>
  );
}

// ---------- Custom SVG: Life Expectancy Slope / Dumbbell Chart ----------
function LifeExpectancyChart() {
  const theme = useGrokTheme();
  const [hov, setHov] = useState<number | null>(null);
  const series = [
    { label: "Females", y2005: 80.7, y2025: 85.9, color: PAL.copper },
    { label: "Males", y2005: 76.4, y2025: 82.1, color: PAL.aegean },
  ];
  const minX = 74;
  const maxX = 88;
  const mapX = (v: number) => 96 + ((v - minX) / (maxX - minX)) * 390;

  return (
    <svg viewBox="0 0 540 132" style={{ width: "100%", height: "auto", display: "block" }}>
      {[76, 78, 80, 82, 84, 86].map((tick) => {
        const x = mapX(tick);
        return (
          <g key={tick}>
            <line x1={x} y1={14} x2={x} y2={104} stroke={theme.border.subtle} strokeDasharray="3 3" />
            <text x={x} y={122} textAnchor="middle" fontSize={11} fill={theme.text.tertiary}>
              {tick} yrs
            </text>
          </g>
        );
      })}
      {series.map((s, i) => {
        const y = i === 0 ? 40 : 82;
        const x1 = mapX(s.y2005);
        const x2 = mapX(s.y2025);
        const isHov = hov === i;
        return (
          <g key={s.label} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} style={{ cursor: "pointer" }}>
            <text x={84} y={y + 4} textAnchor="end" fontSize={13} fontWeight={600} fill={theme.text.primary}>
              {s.label}
            </text>
            <line x1={x1} y1={y} x2={x2} y2={y} stroke={s.color} strokeWidth={isHov ? 5 : 3.5} strokeLinecap="round" opacity={0.85} />
            <circle cx={x1} cy={y} r={isHov ? 6.5 : 5} fill={theme.bg.elevated} stroke={s.color} strokeWidth={2.5} />
            <circle cx={x2} cy={y} r={isHov ? 7.5 : 6} fill={s.color} />
            <text x={x1} y={y - 11} textAnchor="middle" fontSize={11} fill={theme.text.secondary} fontWeight={500}>
              2005: {cy(s.y2005, 1)}
            </text>
            <text x={x2} y={y - 11} textAnchor="middle" fontSize={11.5} fill={s.color} fontWeight={700}>
              2025 p: {cy(s.y2025, 1)} (+{cy(s.y2025 - s.y2005, 1)})
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ---------- Custom SVG: 2025 Temperature Ribbon Chart ----------
function TemperatureRibbonChart({ stationIdx }: { stationIdx: number }) {
  const theme = useGrokTheme();
  const [hovMonth, setHovMonth] = useState<number>(6); // default Jul
  const maxArr = STATION_MAX[stationIdx];
  const minArr = STATION_MIN[stationIdx];
  const W = 680;
  const H = 260;
  const padL = 44;
  const padR = 18;
  const padT = 20;
  const padB = 34;
  const minT = -5;
  const maxT = 42;
  const xOf = (m: number) => padL + (m / 11) * (W - padL - padR);
  const yOf = (t: number) => padT + ((maxT - t) / (maxT - minT)) * (H - padT - padB);

  const upperPath = maxArr.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
  const lowerPath = minArr.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
  const ribbonPath =
    maxArr.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ") +
    " " +
    [...minArr].reverse().map((v, i) => `L${xOf(11 - i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ") +
    " Z";

  const normMaxPath = REF_MAX.normal.slice(0, 12).map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");

  const mMax = maxArr[hovMonth];
  const mMin = minArr[hovMonth];
  const refDiffMax = REF_MAX.diff[hovMonth];
  const refDiffMin = REF_MIN.diff[hovMonth];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 14,
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 14px",
          borderRadius: 10,
          background: theme.bg.subtle,
          border: `1px solid ${theme.border.weak}`,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div style={{ fontSize: 13.5, fontWeight: 700, color: theme.text.primary }}>
          {MONTHS[hovMonth]} 2025 · {STATIONS[stationIdx]}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 13 }}>
          <span>
            <span style={{ color: PAL.copper, fontWeight: 700 }}>Max {cy(mMax, 1)}°C</span>
          </span>
          <span>
            <span style={{ color: PAL.aegean, fontWeight: 700 }}>Min {cy(mMin, 1)}°C</span>
          </span>
          <span style={{ color: theme.text.secondary }}>Swing {cy(mMax - mMin, 1)}°C</span>
          <span style={{ color: theme.text.tertiary }}>
            21-stn anomaly: {refDiffMax >= 0 ? "+" : ""}{cy(refDiffMax, 1)}° max / {refDiffMin >= 0 ? "+" : ""}{cy(refDiffMin, 1)}° min
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
        <defs>
          <linearGradient id="tempRibbonGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PAL.copper} stopOpacity={0.42} />
            <stop offset="100%" stopColor={PAL.aegean} stopOpacity={0.22} />
          </linearGradient>
        </defs>
        {[0, 10, 20, 30, 40].map((t) => {
          const y = yOf(t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke={theme.border.subtle} strokeDasharray={t === 0 ? undefined : "3 3"} />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize={11} fill={theme.text.tertiary}>
                {t}°
              </text>
            </g>
          );
        })}

        {/* Ribbon fill */}
        <path d={ribbonPath} fill="url(#tempRibbonGrad)" />
        {/* 1961-2010 reference normal max (dashed) */}
        <path d={normMaxPath} fill="none" stroke={theme.text.tertiary} strokeWidth={1.3} strokeDasharray="4 4" opacity={0.75} />
        {/* Station max & min lines */}
        <path d={upperPath} fill="none" stroke={PAL.copper} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
        <path d={lowerPath} fill="none" stroke={PAL.aegean} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />

        {/* Active month hairline */}
        <line
          x1={xOf(hovMonth)}
          y1={padT}
          x2={xOf(hovMonth)}
          y2={H - padB}
          stroke={PAL.copper}
          strokeWidth={1.4}
          strokeDasharray="3 3"
          opacity={0.7}
        />

        {/* Month points & invisible hit targets */}
        {MONTHS.map((m, i) => {
          const x = xOf(i);
          const isAct = i === hovMonth;
          return (
            <g key={m} onMouseEnter={() => setHovMonth(i)} style={{ cursor: "pointer" }}>
              <rect x={x - 24} y={padT} width={48} height={H - padT - padB + 26} fill="transparent" />
              <circle cx={x} cy={yOf(maxArr[i])} r={isAct ? 5.5 : 3.2} fill={PAL.copper} stroke={theme.bg.elevated} strokeWidth={1.5} />
              <circle cx={x} cy={yOf(minArr[i])} r={isAct ? 5.5 : 3.2} fill={PAL.aegean} stroke={theme.bg.elevated} strokeWidth={1.5} />
              <text
                x={x}
                y={H - 10}
                textAnchor="middle"
                fontSize={11.5}
                fontWeight={isAct ? 700 : 500}
                fill={isAct ? PAL.copper : theme.text.secondary}
              >
                {m}
              </text>
            </g>
          );
        })}
      </svg>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 12, color: theme.text.tertiary }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 14, height: 3, background: PAL.copper, borderRadius: 2 }} /> Mean daily max (2025)
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 14, height: 3, background: PAL.aegean, borderRadius: 2 }} /> Mean daily min (2025)
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 14, height: 0, borderTop: `2px dashed ${theme.text.tertiary}` }} /> 21-station 1961–2010 normal max
        </span>
      </div>
    </div>
  );
}

// ---------- Custom Interactive Inflation Heatmap ----------
function InflationHeatmap({ mode }: { mode: "HICP annual change" | "CPI index" | "HICP index" }) {
  const theme = useGrokTheme();
  const [hov, setHov] = useState<{ r: number; c: number } | null>(null);
  const years = ["2020", "2023", "2024", "2025"];
  const matrix = mode === "HICP annual change" ? HICP_CHG : mode === "CPI index" ? CPI : HICP;

  const colorFor = (v: number): { bg: string; fg: string } => {
    if (mode !== "HICP annual change") {
      const intensity = Math.min(1, Math.max(0, (v - 75) / 33));
      const alpha = Math.round(14 + intensity * 38).toString(16).padStart(2, "0");
      return { bg: `${PAL.aegean}${alpha}`, fg: theme.text.primary };
    }
    if (v <= -3) return { bg: `${PAL.teal}4D`, fg: theme.text.primary };
    if (v < 0) return { bg: `${PAL.teal}26`, fg: theme.text.primary };
    if (v < 1.5) return { bg: theme.fill.secondary, fg: theme.text.primary };
    if (v < 4) return { bg: `${PAL.gold}38`, fg: theme.text.primary };
    if (v < 6) return { bg: `${PAL.copper}4A`, fg: theme.text.primary };
    return { bg: `${PAL.coral}66`, fg: theme.text.primary };
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div
        style={{
          padding: "9px 14px",
          borderRadius: 10,
          background: theme.bg.subtle,
          border: `1px solid ${theme.border.weak}`,
          fontSize: 13,
          color: theme.text.secondary,
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {hov ? (
          <>
            <span>
              <strong style={{ color: theme.text.primary }}>{CPI_CATS[hov.r]}</strong> · {years[hov.c]}
            </span>
            <span>
              HICP YoY:{" "}
              <strong style={{ color: HICP_CHG[hov.r][hov.c] > 3 ? PAL.coral : HICP_CHG[hov.r][hov.c] < 0 ? PAL.teal : theme.text.primary }}>
                {HICP_CHG[hov.r][hov.c] > 0 ? "+" : ""}{cy(HICP_CHG[hov.r][hov.c], 1)}%
              </strong>
              {" · "}CPI: <strong>{cy(CPI[hov.r][hov.c], 2)}</strong>
              {" · "}HICP: <strong>{cy(HICP[hov.r][hov.c], 2)}</strong>
            </span>
          </>
        ) : (
          <span>Hover any cell to inspect exact HICP annual change, CPI index, and HICP index (2025 = 100).</span>
        )}
      </div>

      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: "4px 4px", fontSize: 12.5, fontVariantNumeric: "tabular-nums" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "left", padding: "6px 8px", color: theme.text.tertiary, fontWeight: 600, fontSize: 11.5 }}>COICOP Category</th>
              {years.map((y, ci) => (
                <th
                  key={y}
                  style={{
                    textAlign: "center",
                    padding: "6px 10px",
                    color: hov?.c === ci ? PAL.copper : theme.text.secondary,
                    fontWeight: 700,
                    fontSize: 12,
                    minWidth: 74,
                  }}
                >
                  {y}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {CPI_CATS.map((cat, ri) => (
              <tr key={cat}>
                <td
                  style={{
                    padding: "6px 8px",
                    color: hov?.r === ri ? PAL.copper : ri === 0 ? theme.text.primary : theme.text.secondary,
                    fontWeight: ri === 0 || hov?.r === ri ? 650 : 400,
                    maxWidth: 280,
                  }}
                >
                  {cat}
                </td>
                {matrix[ri].map((val, ci) => {
                  const styleObj = colorFor(val);
                  const isAct = hov?.r === ri && hov?.c === ci;
                  return (
                    <td
                      key={ci}
                      onMouseEnter={() => setHov({ r: ri, c: ci })}
                      onMouseLeave={() => setHov(null)}
                      style={{
                        textAlign: "center",
                        padding: "7px 8px",
                        borderRadius: 7,
                        background: styleObj.bg,
                        color: styleObj.fg,
                        fontWeight: isAct || ri === 0 ? 700 : 500,
                        outline: isAct ? `2px solid ${PAL.copper}` : "none",
                        cursor: "pointer",
                        transition: "outline 100ms ease",
                      }}
                    >
                      {mode === "HICP annual change" ? `${val > 0 ? "+" : ""}${cy(val, 1)}%` : cy(val, 1)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Custom SVG: 27-Country EU Lollipop / Dot-Plot Ranking ----------
function EuLollipopPlot({
  rows,
  euAvg,
  getValue,
  unit,
  decimals,
}: {
  rows: EU[];
  euAvg: number | null;
  getValue: (e: EU) => V;
  unit: string;
  decimals: number;
}) {
  const theme = useGrokTheme();
  const [hov, setHov] = useState<string | null>(null);
  const vals = rows.map((r) => num(getValue(r)));
  if (euAvg !== null) vals.push(euAvg);
  const rawMin = Math.min(...vals, 0);
  const rawMax = Math.max(...vals, 1);
  const padMin = rawMin < 0 ? rawMin * 1.12 : 0;
  const padMax = rawMax * 1.08;
  const span = padMax - padMin || 1;

  const W = 760;
  const rowH = 26;
  const padL = 136;
  const padR = 76;
  const padT = 26;
  const H = padT + rows.length * rowH + 14;
  const xOf = (v: number) => padL + ((v - padMin) / span) * (W - padL - padR);
  const zeroX = xOf(0);
  const avgX = euAvg !== null ? xOf(euAvg) : null;

  const cyprusRow = rows.find((r) => r.c === "Cyprus");
  const cyVal = cyprusRow ? num(getValue(cyprusRow)) : null;
  const hovRow = hov ? rows.find((r) => r.c === hov) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div
        style={{
          padding: "9px 14px",
          borderRadius: 10,
          background: theme.bg.subtle,
          border: `1px solid ${theme.border.weak}`,
          fontSize: 13,
          display: "flex",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {hovRow ? (
          <>
            <span>
              <strong style={{ color: hovRow.c === "Cyprus" ? PAL.copper : theme.text.primary }}>{hovRow.c}</strong>
              {" : "}
              <strong>{cy(num(getValue(hovRow)), decimals)}</strong> <span style={{ color: theme.text.tertiary }}>{unit}</span>
            </span>
            <span style={{ color: theme.text.secondary }}>
              {euAvg !== null && (
                <>
                  vs EU-27 ({cy(euAvg, decimals)}):{" "}
                  <strong>
                    {num(getValue(hovRow)) - euAvg >= 0 ? "+" : ""}
                    {cy(num(getValue(hovRow)) - euAvg, decimals)}
                  </strong>
                </>
              )}
              {cyVal !== null && hovRow.c !== "Cyprus" && (
                <>
                  {" · "}vs Cyprus:{" "}
                  <strong>
                    {num(getValue(hovRow)) - cyVal >= 0 ? "+" : ""}
                    {cy(num(getValue(hovRow)) - cyVal, decimals)}
                  </strong>
                </>
              )}
            </span>
          </>
        ) : (
          <span style={{ color: theme.text.secondary }}>
            Hover any EU member state to compare against <strong style={{ color: PAL.copper }}>Cyprus</strong> and the dashed <strong>EU-27 average</strong> line.
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {/* Zero line */}
        <line x1={zeroX} y1={padT - 8} x2={zeroX} y2={H - 8} stroke={theme.border.default} strokeWidth={1.2} />

        {/* EU-27 average reference line */}
        {avgX !== null && euAvg !== null && (
          <g>
            <line x1={avgX} y1={padT - 8} x2={avgX} y2={H - 8} stroke={PAL.aegean} strokeWidth={1.6} strokeDasharray="4 4" />
            <text x={avgX} y={13} textAnchor="middle" fontSize={11} fontWeight={700} fill={PAL.aegean}>
              EU-27: {cy(euAvg, decimals)}
            </text>
          </g>
        )}

        {rows.map((r, i) => {
          const val = num(getValue(r));
          const y = padT + i * rowH + rowH / 2;
          const x = xOf(val);
          const isCy = r.c === "Cyprus";
          const isHov = hov === r.c;
          const dotColor = isCy ? PAL.copper : val < 0 ? PAL.coral : PAL.aegean;

          return (
            <g
              key={r.c}
              onMouseEnter={() => setHov(r.c)}
              onMouseLeave={() => setHov(null)}
              style={{ cursor: "pointer" }}
            >
              {(isCy || isHov) && (
                <rect
                  x={4}
                  y={y - rowH / 2 + 1}
                  width={W - 8}
                  height={rowH - 2}
                  rx={6}
                  fill={isCy ? `${PAL.copper}1A` : theme.fill.hover}
                />
              )}
              <text
                x={padL - 12}
                y={y + 4}
                textAnchor="end"
                fontSize={12.5}
                fontWeight={isCy ? 750 : isHov ? 650 : 450}
                fill={isCy ? PAL.copper : theme.text.primary}
              >
                {r.c}
              </text>
              <line
                x1={zeroX}
                y1={y}
                x2={x}
                y2={y}
                stroke={dotColor}
                strokeWidth={isCy ? 3.2 : isHov ? 2.4 : 1.8}
                opacity={isCy || isHov ? 1 : 0.65}
              />
              {isCy && <circle cx={x} cy={y} r={10} fill={`${PAL.copper}30`} />}
              <circle
                cx={x}
                cy={y}
                r={isCy ? 6 : isHov ? 5.2 : 4}
                fill={dotColor}
                stroke={theme.bg.elevated}
                strokeWidth={1.4}
              />
              <text
                x={val >= 0 ? x + 11 : x - 11}
                y={y + 4}
                textAnchor={val >= 0 ? "start" : "end"}
                fontSize={11.5}
                fontWeight={isCy || isHov ? 700 : 500}
                fill={isCy ? PAL.copper : theme.text.secondary}
              >
                {cy(val, decimals)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ---------- Main Application ----------
export default function App() {
  const theme = useGrokTheme();
  const [chapter, setChapter] = useState<ChapterId>("highlights");
  const [socTab, setSocTab] = useState<"Poverty" | "Crime" | "Health" | "Education">("Poverty");
  const [povSex, setPovSex] = useState<"Total" | "Males" | "Females">("Total");
  const [gdpTab, setGdpTab] = useState<"By activity" | "By expenditure">("By activity");
  const [priceTab, setPriceTab] = useState<"HICP annual change" | "CPI index" | "HICP index">("HICP annual change");
  const [tourYearIdx, setTourYearIdx] = useState<number>(3); // 2025
  const [tradeYearIdx, setTradeYearIdx] = useState<number>(3); // 2025
  const [tradeFlow, setTradeFlow] = useState<"Imports" | "Exports">("Imports");
  const [tradeRegion, setTradeRegion] = useState<"All" | "EU" | "Non-EU" | "Other">("All");
  const [tradeQuery, setTradeQuery] = useState<string>("");
  const [stationIdx, setStationIdx] = useState<number>(0);
  const [sectorTab, setSectorTab] = useState<"Agriculture" | "Industry" | "Construction" | "Transport" | "R&D & Digital">("Agriculture");
  const [euMetric, setEuMetric] = useState<string>("Population change");
  const [euSort, setEuSort] = useState<"Highest first" | "Lowest first" | "Alphabetical">("Highest first");
  const [tableQuery, setTableQuery] = useState<string>("");
  const [tableTopic, setTableTopic] = useState<string>("All");
  const [openTable, setOpenTable] = useState<string | null>("Population and households");
  const [hovGovYear, setHovGovYear] = useState<number | null>(null);

  const euMetrics: Record<string, { get: (e: EU) => V; unit: string; d: number }> = {
    "Population change": { get: (e) => e.chg, unit: "per 1.000 inhabitants (2025/2024)", d: 1 },
    "Population": { get: (e) => e.pop, unit: "thousands (1.1.2025)", d: 0 },
    "Youth educational attainment": { get: (e) => e.youth, unit: "% of ages 20–24 (2025)", d: 1 },
    "Lifelong learning": { get: (e) => e.lll, unit: "% of ages 25–64 (2025)", d: 1 },
    "Public expenditure on education": { get: (e) => e.eduspend, unit: "% of GDP (2023)", d: 1 },
    "Unemployment rate": { get: (e) => e.unemp, unit: "% of ages 15+ (2025)", d: 1 },
    "Employment rate": { get: (e) => e.empr, unit: "% of ages 20–64 (2025)", d: 1 },
    "Labour productivity": { get: (e) => e.prod, unit: "EU-27 = 100 (2025 p)", d: 1 },
    "Individuals regularly using the internet": { get: (e) => e.net, unit: "% (2025)", d: 1 },
    "Enterprises with internet access": { get: (e) => e.ent, unit: "% of 10+ employee firms (2025)", d: 1 },
  };
  const activeEu = euMetrics[euMetric] ?? euMetrics["Population change"];

  const euRows = useMemo(() => {
    const list = EU_DATA.filter((e) => e.c !== "EU-27" && activeEu.get(e) !== null);
    if (euSort === "Highest first") return [...list].sort((a, b) => num(activeEu.get(b)) - num(activeEu.get(a)));
    if (euSort === "Lowest first") return [...list].sort((a, b) => num(activeEu.get(a)) - num(activeEu.get(b)));
    return [...list].sort((a, b) => a.c.localeCompare(b.c));
  }, [euMetric, euSort]);

  const cyRank = useMemo(() => {
    const sorted = EU_DATA.filter((e) => e.c !== "EU-27" && activeEu.get(e) !== null).sort(
      (a, b) => num(activeEu.get(b)) - num(activeEu.get(a))
    );
    return { rank: sorted.findIndex((e) => e.c === "Cyprus") + 1, total: sorted.length };
  }, [euMetric]);

  const eu27Row = EU_DATA.find((e) => e.c === "EU-27");
  const eu27Val = eu27Row ? activeEu.get(eu27Row) : null;
  const cyRow = EU_DATA.find((e) => e.c === "Cyprus");
  const cyVal = cyRow ? activeEu.get(cyRow) : null;

  const filteredPartners = useMemo(() => {
    const q = tradeQuery.trim().toLowerCase();
    return PARTNERS.filter((p) => p.group !== "Total" && p.name !== "EU countries" && p.name !== "Non-EU countries")
      .filter((p) => tradeRegion === "All" || p.group === tradeRegion)
      .filter((p) => q === "" || p.name.toLowerCase().includes(q))
      .sort((a, b) => (tradeFlow === "Imports" ? b.imp[tradeYearIdx] - a.imp[tradeYearIdx] : b.exp[tradeYearIdx] - a.exp[tradeYearIdx]));
  }, [tradeQuery, tradeRegion, tradeFlow, tradeYearIdx]);

  const allTables: { topic: string; name: string; years: string[]; rows: Row[]; page: string }[] = useMemo(
    () => [
      { topic: "Demography", name: "Population and households", years: DY, rows: POP, page: "p.6" },
      { topic: "Demography", name: "Population change", years: DY, rows: POPCHANGE, page: "p.7" },
      { topic: "Demography", name: "Fertility, mortality, marriages", years: DY, rows: FERT, page: "p.8" },
      { topic: "Society", name: "Poverty and social exclusion", years: DY, rows: POV, page: "p.9" },
      { topic: "Society", name: "Crime", years: DY, rows: CRIME, page: "p.10" },
      { topic: "Society", name: "Health", years: HY, rows: HEALTH, page: "p.11" },
      { topic: "Education", name: "Education", years: EY, rows: EDU, page: "p.12" },
      { topic: "Education", name: "Attainment (ages 20+)", years: ["2020", "2023", "2024", "2025"], rows: ATTAIN, page: "p.13" },
      { topic: "Education", name: "Literacy at census years", years: ["1992", "2001", "2011", "2021"], rows: LITERACY, page: "p.13" },
      { topic: "Education", name: "Public expenditure on education", years: ["2020", "2022", "2023", "2024 p"], rows: EDU_SPEND, page: "p.13" },
      { topic: "Labour", name: "Employment", years: DY, rows: EMP, page: "p.14" },
      { topic: "Labour", name: "Employment by activity (%)", years: DY, rows: EMP_ACT, page: "p.14" },
      { topic: "Labour", name: "Unemployment and earnings", years: DY, rows: UNEMP, page: "p.15" },
      { topic: "Economy", name: "G.D.P. by economic activity (€mn)", years: DY, rows: [...GDP_ACT, ...GDP_TOTALS], page: "p.16" },
      { topic: "Economy", name: "G.D.P. by expenditure (€mn)", years: DY, rows: GDP_EXP, page: "p.17" },
      { topic: "Economy", name: "General government (€mn)", years: DY, rows: GOV, page: "p.18" },
      { topic: "Economy", name: "Balance of payments (€mn)", years: DY, rows: BOP, page: "p.19" },
      { topic: "Economy", name: "Exchange rates", years: DY, rows: FX, page: "p.19" },
      { topic: "Economy", name: "Inflation and other price indices", years: DY, rows: OTHER_PRICES, page: "p.20" },
      { topic: "Trade", name: "Imports by category", years: TRADE_YEARS, rows: IMPORTS, page: "p.24" },
      { topic: "Trade", name: "Exports by category", years: TRADE_YEARS, rows: EXPORTS, page: "p.24" },
      { topic: "Sectors", name: "Agriculture", years: DY, rows: AGRI, page: "p.25" },
      { topic: "Sectors", name: "Industry", years: DY, rows: IND, page: "p.26" },
      { topic: "Sectors", name: "Construction", years: DY, rows: CONSTR, page: "p.27" },
      { topic: "Sectors", name: "Energy", years: DY, rows: ENERGY, page: "p.28" },
      { topic: "Sectors", name: "Environment", years: ENV_Y, rows: ENV, page: "p.29" },
      { topic: "Sectors", name: "Transport", years: DY, rows: TRANS, page: "p.30" },
      { topic: "Tourism", name: "Tourism", years: DY, rows: TOUR, page: "p.31" },
      { topic: "Digital & R&D", name: "R&D expenditure", years: RDY, rows: RD, page: "p.32" },
      { topic: "Digital & R&D", name: "R&D personnel", years: RDY, rows: RD_PERS, page: "p.33" },
      { topic: "Digital & R&D", name: "Information society", years: DY, rows: ICT, page: "p.36" },
    ],
    []
  );

  const tableTopics = ["All", "Demography", "Society", "Education", "Labour", "Economy", "Trade", "Sectors", "Tourism", "Digital & R&D"];
  const searchHits = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    if (!q) return [];
    return allTables.flatMap((t) =>
      t.rows
        .filter((r) => r.label.toLowerCase().includes(q) || t.name.toLowerCase().includes(q))
        .map((r) => ({ table: t, row: r }))
    );
  }, [tableQuery, allTables]);

  // Hero 4 KPI sparkline cards (all computed from verified constants)
  const kpis: {
    id: string;
    label: string;
    value: string;
    sub: string;
    delta: string;
    deltaColor: string;
    spark: number[];
    color: string;
    target: ChapterId;
  }[] = [
    {
      id: "pop",
      label: "Population (2025 p)",
      value: "997,4k",
      sub: "393,4k households · 66,5% urban",
      delta: `▲ +${cy(((997.4 - 914.5) / 914.5) * 100, 1)}% vs 2020`,
      deltaColor: PAL.teal,
      spark: POP[0].v.map(num),
      color: PAL.copper,
      target: "people",
    },
    {
      id: "gdp",
      label: "GDP at Current Prices",
      value: "€38,3B",
      sub: "+4,8% real growth · Debt 52,3%",
      delta: `▲ +${cy(((38314.1 - 22373.6) / 22373.6) * 100, 1)}% vs 2020`,
      deltaColor: PAL.teal,
      spark: GDP_TOTALS[3].v.map(num),
      color: PAL.aegean,
      target: "economy",
    },
    {
      id: "unemp",
      label: "Unemployment Rate",
      value: "4,4%",
      sub: "504,6k employed · Real pay +4,2%",
      delta: `▼ −${cy(7.6 - 4.4, 1)} pp vs 2020`,
      deltaColor: PAL.teal,
      spark: UNEMP[1].v.map(num),
      color: PAL.teal,
      target: "economy",
    },
    {
      id: "tour",
      label: "Tourist Arrivals",
      value: "4,53M",
      sub: "€3,70B revenue · UK 31,8% share",
      delta: `▲ +${cy(((4534.1 - 631.6) / 631.6) * 100, 0)}% vs 2020`,
      deltaColor: PAL.gold,
      spark: TOUR[2].v.map(num),
      color: PAL.gold,
      target: "tourism",
    },
  ];

  // Tourism origin countries (TOUR rows 3..13)
  const tourOrigins = TOUR.slice(3, 14)
    .map((r) => ({ label: r.label, value: num(r.v[tourYearIdx]) }))
    .sort((a, b) => b.value - a.value);
  const tourTotalForYear = num(TOUR[2].v[tourYearIdx]);

  // Top GDP activities sorted by 2025
  const gdpActivitiesSorted = [...GDP_ACT]
    .map((r) => ({ label: r.label, value: num(r.v[3]), prev: num(r.v[0]) }))
    .sort((a, b) => b.value - a.value);

  const totalPartnerRow = PARTNERS.find((p) => p.group === "Total");

  return (
    <div
      style={{
        minHeight: "100vh",
        background: theme.bg.base,
        color: theme.text.primary,
        fontFamily: theme.font.family,
        padding: "20px 20px 56px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: 1240, margin: "0 auto", display: "flex", flexDirection: "column", gap: 20 }}>
        {/* ---------- EDITORIAL MASTHEAD ---------- */}
        <header
          style={{
            background: theme.bg.elevated,
            border: `1px solid ${theme.border.default}`,
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          {/* Cyprus Mediterranean 4-hue accent strip */}
          <div style={{ display: "flex", height: 4 }}>
            <div style={{ flex: 2.2, background: PAL.copper }} />
            <div style={{ flex: 1.5, background: PAL.aegean }} />
            <div style={{ flex: 1.1, background: PAL.teal }} />
            <div style={{ flex: 0.9, background: PAL.gold }} />
          </div>

          <div style={{ padding: "22px 24px 20px", display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 14 }}>
              <div>
                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    color: PAL.copper,
                    marginBottom: 4,
                  }}
                >
                  Statistical Service of Cyprus (CYSTAT) · 48-Page Edition
                </div>
                <h1
                  style={{
                    margin: 0,
                    fontSize: 30,
                    fontWeight: 750,
                    letterSpacing: "-0.025em",
                    lineHeight: 1.15,
                    color: theme.text.primary,
                  }}
                >
                  Cyprus in Figures 2026
                </h1>
                <div style={{ fontSize: 14, color: theme.text.secondary, marginTop: 5 }}>
                  Interactive national data studio: demographics, housing, economy, trade, tourism, climate, energy & EU-27 benchmarking.
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Badge text="31 Verified Tables" color={PAL.aegean} />
                <Badge text="18 Report Originals" color={PAL.copper} />
                <Badge text="27 EU Peers" color={PAL.teal} />
                <Badge text="9 CYSTAT-DB Series" color={PAL.gold} />
                <ThemeToggle />
              </div>
            </div>

            {/* 4-Card Interactive KPI Sparkline Strip */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 12 }}>
              {kpis.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setChapter(k.target)}
                  style={{
                    textAlign: "left",
                    cursor: "pointer",
                    background: theme.bg.subtle,
                    border: `1px solid ${theme.border.weak}`,
                    borderLeft: `3.5px solid ${k.color}`,
                    borderRadius: 12,
                    padding: "13px 15px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    transition: `border-color ${theme.motion.hover} ${theme.motion.easing}`,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: theme.text.secondary }}>{k.label}</span>
                    <span style={{ fontSize: 11, color: k.color, fontWeight: 600 }}>Explore →</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 26, fontWeight: 750, letterSpacing: "-0.02em", color: theme.text.primary, fontVariantNumeric: "tabular-nums", lineHeight: 1.05 }}>
                        {k.value}
                      </div>
                      <div style={{ marginTop: 5 }}>
                        <Badge text={k.delta} color={k.deltaColor} />
                      </div>
                    </div>
                    <Sparkline values={k.spark} color={k.color} width={92} height={34} />
                  </div>
                  <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>{k.sub}</div>
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* ---------- 7-CHAPTER NAVIGATION BAR ---------- */}
        <nav
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 6,
            padding: 6,
            background: theme.bg.elevated,
            border: `1px solid ${theme.border.default}`,
            borderRadius: 13,
          }}
        >
          {CHAPTERS.map((ch) => {
            const active = chapter === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChapter(ch.id)}
                style={{
                  border: "none",
                  cursor: "pointer",
                  padding: "9px 14px",
                  borderRadius: 9,
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  background: active ? PAL.copper : "transparent",
                  color: active ? "#FFFFFF" : theme.text.secondary,
                  transition: `all ${theme.motion.hover} ${theme.motion.easing}`,
                  flex: "1 1 auto",
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {ch.label}
              </button>
            );
          })}
        </nav>

        {/* ============================================================ */}
        {/* CHAPTER 1: HIGHLIGHTS                                        */}
        {/* ============================================================ */}
        {chapter === "highlights" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {/* 2x2 Visual Callout Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
              <Card
                title="Fiscal Turnaround: Debt Cut in Half"
                subtitle="General government gross debt fell from 113,6% of GDP (2020) to 52,3% (2025 p)"
                accent={PAL.aegean}
                right={<Badge text="+3,6% Surplus" color={PAL.teal} />}
              >
                <InteractiveBarList
                  items={DY.map((y, i) => ({
                    label: y,
                    value: num(GOV[10].v[i]),
                    sub: `€${cy(num(GOV[8].v[i]) / 1000, 1)}B gross debt`,
                  }))}
                  color={PAL.aegean}
                  highlightLabel="2025 p"
                  unit="% of GDP"
                />
              </Card>

              <Card
                title="Solar PV Surged 4,5× Since 2020"
                subtitle="Renewable electricity hit 1.600 GWh in 2025, lifting total RES share to 21,54%"
                accent={PAL.teal}
                right={<Badge text="21,54% RES" color={PAL.teal} />}
              >
                <InteractiveBarList
                  items={DY.map((y, i) => ({
                    label: y,
                    value: num(ENERGY[12].v[i]) / 1000,
                    sub: `Total RES: ${cy(num(ENERGY[11].v[i]) / 1000, 0)} GWh`,
                  }))}
                  color={PAL.teal}
                  highlightLabel="2025 p"
                  unit=" GWh"
                  decimals={0}
                />
              </Card>

              <Card
                title="Tourism Revenue Reached €3,70 Billion"
                subtitle="All-time high arrivals (4,53M) and revenue after the 2020 pandemic trough"
                accent={PAL.gold}
                right={<Badge text="€3.696m" color={PAL.gold} />}
              >
                <InteractiveBarList
                  items={DY.map((y, i) => ({
                    label: y,
                    value: num(TOUR[14].v[i]),
                    sub: `${cy(num(TOUR[2].v[i]) / 1000, 2)}M arrivals`,
                  }))}
                  color={PAL.gold}
                  highlightLabel="2025 p"
                  unit=" €mn"
                  decimals={0}
                />
              </Card>

              <Card
                title="ICT Leads Cyprus GDP Growth"
                subtitle="Information & communication grew 2,7× since 2020 to €4,64B, now the #1 sector"
                accent={PAL.copper}
                right={<Badge text="€4.638m" color={PAL.copper} />}
              >
                <InteractiveBarList
                  items={DY.map((y, i) => ({
                    label: y,
                    value: num(GDP_ACT[9].v[i]),
                    sub: `${cy((num(GDP_ACT[9].v[i]) / num(GDP_TOTALS[0].v[i])) * 100, 1)}% of GVA`,
                  }))}
                  color={PAL.copper}
                  highlightLabel="2025 p"
                  unit=" €mn"
                  decimals={0}
                />
              </Card>
            </div>

            {/* What Changed Editorial Narrative Grid */}
            <Card title="What Changed Between 2020 and 2025" subtitle="Six defining shifts across the 48-page Statistical Service report">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 12 }}>
                {[
                  { pg: "p.6–8", title: "Near 1 million residents, driven by migration", body: "Population rose +82,9k (+9,1%) to 997,4k. Net migration stayed near 12k/year while total fertility edged down to 1,3.", color: PAL.copper, to: "people" as ChapterId },
                  { pg: "p.15", title: "Tightest labour market & real wage gains", body: "Unemployment dropped from 7,6% to 4,4% (long-term down to 0,9%). Real earnings grew +4,2% in 2025.", color: PAL.teal, to: "economy" as ChapterId },
                  { pg: "p.20", title: "Inflation cooled back to 0,1%", body: "Headline inflation fell from 3,5% in 2023 to 0,1% in 2025, though Recreation (+7,5%) and Restaurants (+5,2%) rose.", color: PAL.coral, to: "economy" as ChapterId },
                  { pg: "p.22–24", title: "Trade expanded sharply with a goods deficit", body: "2025 imports reached €14,03B vs €5,58B exports. Greece (€3,00B) is the top import partner; Lebanon (€603m) leads exports.", color: PAL.aegean, to: "tourism" as ChapterId },
                  { pg: "p.5 & 29", title: "Warmer climate & rising desalination", body: "2025 ran +1,9°C above 1961–2010 normal maxima. Desalinated water more than doubled (29,8 → 77,2 mn m³).", color: PAL.gold, to: "climate" as ChapterId },
                  { pg: "p.35–36", title: "Enterprise innovation & gigabit leap", body: "Innovative firms jumped from 39,71% (2020–22) to 68,92% (2022–24); gigabit broadband quadrupled to 26,2%.", color: PAL.teal, to: "climate" as ChapterId },
                ].map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setChapter(item.to)}
                    style={{
                      textAlign: "left",
                      cursor: "pointer",
                      padding: "14px 16px",
                      borderRadius: 11,
                      background: theme.bg.subtle,
                      border: `1px solid ${theme.border.weak}`,
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Badge text={item.pg} color={item.color} />
                      <span style={{ fontSize: 11.5, color: item.color, fontWeight: 600 }}>Open →</span>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 650, color: theme.text.primary, lineHeight: 1.3 }}>{item.title}</div>
                    <div style={{ fontSize: 12.5, color: theme.text.secondary, lineHeight: 1.45 }}>{item.body}</div>
                  </button>
                ))}
              </div>
            </Card>

            <BuriedPocketBookStories onNavigate={(ch) => setChapter(ch)} />

            {/* Country Quick Facts */}
            <Card title="Cyprus at a Glance" subtitle="Geography & institutions (Report p.3–4)">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: 10 }}>
                {[
                  { k: "Area", v: "9.251 sq km", s: "240 km E–W · 100 km N–S" },
                  { k: "Capital", v: "Lefkosia", s: "272,8k urban pop. (2025)" },
                  { k: "Highest Peak", v: "Mt. Olympus", s: "1.953 m (Troodos)" },
                  { k: "EU & Euro", v: "2004 / 2008", s: "Euro (€) · GMT+2" },
                  { k: "Independence", v: "16 Aug 1960", s: "Presidential republic" },
                  { k: "Languages", v: "Greek & Turkish", s: "Metric system" },
                ].map((f) => (
                  <div key={f.k} style={{ padding: "11px 13px", borderRadius: 10, background: theme.bg.subtle, border: `1px solid ${theme.border.subtle}` }}>
                    <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", color: theme.text.tertiary, fontWeight: 600 }}>{f.k}</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: theme.text.primary, marginTop: 2 }}>{f.v}</div>
                    <div style={{ fontSize: 11.5, color: theme.text.secondary, marginTop: 2 }}>{f.s}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {/* ============================================================ */}
        {/* CHAPTER 1B: HOUSING & DISTRICTS (CYSTAT-DB)                 */}
        {/* ============================================================ */}
        {chapter === "housing" && <HousingDistrictsChapter />}

        {/* ============================================================ */}
        {/* CHAPTER 2: PEOPLE & DISTRICTS                                */}
        {/* ============================================================ */}
        {chapter === "people" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Card
              title="Cyprus Districts: Population & Households (2020–2025 p)"
              subtitle="Lefkosia (37,5%) and Lemesos (28,5%) together hold two thirds of residents"
              accent={PAL.copper}
            >
              <CyprusDistrictExplorer />
            </Card>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
              <Card
                title="Life Expectancy at Birth (2005 → 2025 p)"
                subtitle="Both women (+5,2 yrs) and men (+5,7 yrs) gained over five years in two decades"
                accent={PAL.aegean}
              >
                <LifeExpectancyChart />
                <div style={{ fontSize: 12.5, color: theme.text.secondary, lineHeight: 1.45 }}>
                  In 2025 p, live births stood at <strong>9.257</strong> (crude birth rate 9,4‰; total fertility rate <strong>1,3</strong>) against <strong>6.828</strong> deaths, while net migration added <strong>+11.966</strong> residents.
                </div>
              </Card>

              <Card
                title="Age Structure & Dependency Shift (2025 p)"
                subtitle="65+ share climbed from 16,9% (2020) to 18,9% (2025 p); total dependency reached 51,1"
                accent={PAL.teal}
              >
                <StackedStrip
                  segments={[
                    { label: "0–14 years", value: num(POP[3].v[3]), color: PAL.gold },
                    { label: "15–64 years", value: num(POP[4].v[3]), color: PAL.aegean },
                    { label: "65+ years", value: num(POP[5].v[3]), color: PAL.copper },
                  ]}
                  height={28}
                />
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 4 }}>
                  {[
                    { k: "Males (2025 p)", v: "490,2k" },
                    { k: "Females (2025 p)", v: "507,2k" },
                    { k: "Avg. Household", v: "2,5 ppl" },
                  ].map((m) => (
                    <div key={m.k} style={{ padding: "9px 10px", borderRadius: 9, background: theme.bg.subtle, border: `1px solid ${theme.border.subtle}` }}>
                      <div style={{ fontSize: 11, color: theme.text.tertiary }}>{m.k}</div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>{m.v}</div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <Card
              title="Society Explorer: Poverty, Crime, Health & Education"
              subtitle="Switch domain to inspect visual breakdowns and full verified tables"
              right={
                <PillGroup
                  options={["Poverty", "Crime", "Health", "Education"] as const}
                  value={socTab}
                  onChange={setSocTab}
                />
              }
            >
              {socTab === "Poverty" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                    <div style={{ fontSize: 13, color: theme.text.secondary }}>
                      1-person poverty threshold rose to <strong>€13.240</strong> (2025 p); Gini coefficient <strong>31,2</strong>.
                    </div>
                    <PillGroup options={["Total", "Males", "Females"] as const} value={povSex} onChange={setPovSex} accent={PAL.aegean} />
                  </div>
                  <InteractiveBarList
                    items={[
                      {
                        label: "At-risk-of-poverty or social exclusion (AROPE)",
                        value: num(POV[povSex === "Total" ? 2 : povSex === "Males" ? 3 : 4].v[3]),
                      },
                      {
                        label: "At-risk-of-poverty rate",
                        value: num(POV[povSex === "Total" ? 5 : povSex === "Males" ? 6 : 7].v[3]),
                      },
                      {
                        label: "Arrears on mortgage/rent or utilities (total)",
                        value: num(POV[14].v[3]),
                      },
                      {
                        label: "Very low work intensity (0–64)",
                        value: num(POV[povSex === "Total" ? 11 : povSex === "Males" ? 12 : 13].v[3]),
                      },
                      {
                        label: "Severe material & social deprivation",
                        value: num(POV[povSex === "Total" ? 8 : povSex === "Males" ? 9 : 10].v[3]),
                      },
                    ]}
                    color={PAL.coral}
                    unit="%"
                  />
                  <DataTable
                    columns={["Indicator", ...DY]}
                    rows={POV.map((r) => [r.label, ...r.v.map((x) => cell(x, decimalsFor([r])))])}
                    maxHeight={280}
                  />
                </div>
              )}

              {socTab === "Crime" && (
                <DataTable
                  columns={["Indicator (p.10)", ...DY]}
                  rows={CRIME.map((r) => [r.label, ...r.v.map((x) => cell(x, decimalsFor([r])))])}
                  maxHeight={340}
                />
              )}

              {socTab === "Health" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                    {[
                      { k: "Health Spending (2024)", v: "€2,94B", s: "8,1% of GDP · 77,5% public" },
                      { k: "Persons per Doctor", v: "182", s: "Down from 208 in 2021" },
                      { k: "Hospital Beds", v: "3.211", s: "304 persons per bed" },
                      { k: "Day-case Discharges", v: "355,6k", s: "+53,9% since 2021" },
                    ].map((h) => (
                      <div key={h.k} style={{ padding: "10px 12px", borderRadius: 10, background: theme.bg.subtle, border: `1px solid ${theme.border.subtle}` }}>
                        <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>{h.k}</div>
                        <div style={{ fontSize: 19, fontWeight: 700, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>{h.v}</div>
                        <div style={{ fontSize: 11.5, color: theme.text.secondary }}>{h.s}</div>
                      </div>
                    ))}
                  </div>
                  <DataTable
                    columns={["Indicator (p.11)", ...HY]}
                    rows={HEALTH.map((r) => [r.label, ...r.v.map((x) => cell(x, decimalsFor([r])))])}
                    maxHeight={300}
                  />
                </div>
              )}

              {socTab === "Education" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: theme.text.primary }}>Educational Attainment (Ages 20+, 2025)</div>
                  <StackedStrip
                    segments={[
                      { label: "Tertiary", value: num(ATTAIN[3].v[3]), color: PAL.aegean },
                      { label: "Secondary", value: num(ATTAIN[2].v[3]), color: PAL.teal },
                      { label: "Primary", value: num(ATTAIN[1].v[3]), color: PAL.gold },
                      { label: "Not completed", value: num(ATTAIN[0].v[3]), color: PAL.slate },
                    ]}
                    decimals={0}
                  />
                  <DataTable
                    columns={["Indicator (p.12)", ...EY]}
                    rows={EDU.map((r) => [r.label, ...r.v.map((x) => cell(x, decimalsFor([r])))])}
                    maxHeight={280}
                  />
                </div>
              )}
            </Card>
            <LongTermPopulationSection />
          </div>
        )}

        {/* ============================================================ */}
        {/* CHAPTER 3: ECONOMY & PRICES                                  */}
        {/* ============================================================ */}
        {chapter === "economy" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Card
              title="Gross Domestic Product (€38.314,1m in 2025 p)"
              subtitle="Real GDP grew +4,8% in 2025 p (+6,6% in 2024); per-capita GNI reached €33.167"
              accent={PAL.aegean}
              right={<PillGroup options={["By activity", "By expenditure"] as const} value={gdpTab} onChange={setGdpTab} accent={PAL.aegean} />}
            >
              {gdpTab === "By activity" ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <StackedStrip
                    segments={[
                      { label: "ICT", value: num(GDP_ACT[9].v[3]), color: PAL.copper },
                      { label: "Trade", value: num(GDP_ACT[6].v[3]), color: PAL.aegean },
                      { label: "Real estate", value: num(GDP_ACT[11].v[3]), color: PAL.teal },
                      { label: "Finance", value: num(GDP_ACT[10].v[3]), color: PAL.gold },
                      { label: "Public admin", value: num(GDP_ACT[14].v[3]), color: PAL.coral },
                      { label: "Other 15 sectors", value: num(GDP_TOTALS[0].v[3]) - (num(GDP_ACT[9].v[3]) + num(GDP_ACT[6].v[3]) + num(GDP_ACT[11].v[3]) + num(GDP_ACT[10].v[3]) + num(GDP_ACT[14].v[3])), color: PAL.slate },
                    ]}
                    unit=" €mn"
                    decimals={0}
                  />
                  <InteractiveBarList
                    items={gdpActivitiesSorted.slice(0, 12).map((s) => ({
                      label: s.label,
                      value: s.value,
                      sub: `+${cy(((s.value - s.prev) / s.prev) * 100, 0)}% vs 2020`,
                    }))}
                    color={PAL.aegean}
                    highlightLabel="Information and communication"
                    unit=" €mn"
                    decimals={1}
                    showShare
                    totalForShare={num(GDP_TOTALS[0].v[3])}
                  />
                </div>
              ) : (
                <InteractiveBarList
                  items={GDP_EXP.slice(0, 7).map((r) => ({ label: r.label, value: num(r.v[3]) }))}
                  color={PAL.teal}
                  highlightLabel="G.D.P. at current prices"
                  unit=" €mn"
                  decimals={1}
                />
              )}
            </Card>

            {/* Public Finances Revenue vs Expenditure + Labour */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
              <Card
                title="Public Finances: Revenue vs Expenditure (€mn)"
                subtitle="Sustained fiscal surpluses since 2023 (+€1.360,2m in 2025 p)"
                accent={PAL.teal}
              >
                <svg viewBox="0 0 460 195" style={{ width: "100%", height: "auto", display: "block" }}>
                  {[0, 5000, 10000, 15000].map((v) => {
                    const y = 160 - (v / 17000) * 136;
                    return (
                      <g key={v}>
                        <line x1={48} y1={y} x2={444} y2={y} stroke={theme.border.subtle} strokeDasharray="3 3" />
                        <text x={42} y={y + 4} textAnchor="end" fontSize={10.5} fill={theme.text.tertiary}>
                          {v / 1000}B
                        </text>
                      </g>
                    );
                  })}
                  {DY.map((yr, i) => {
                    const rev = num(GOV[0].v[i]);
                    const exp = num(GOV[3].v[i]);
                    const bal = num(GOV[9].v[i]);
                    const gx = 78 + i * 96;
                    const hRev = (rev / 17000) * 136;
                    const hExp = (exp / 17000) * 136;
                    const isHov = hovGovYear === i;
                    return (
                      <g key={yr} onMouseEnter={() => setHovGovYear(i)} onMouseLeave={() => setHovGovYear(null)} style={{ cursor: "pointer" }}>
                        <rect x={gx - 28} y={160 - hRev} width={24} height={hRev} rx={4} fill={PAL.teal} opacity={hovGovYear !== null && !isHov ? 0.5 : 1} />
                        <rect x={gx + 2} y={160 - hExp} width={24} height={hExp} rx={4} fill={PAL.aegean} opacity={hovGovYear !== null && !isHov ? 0.5 : 0.85} />
                        <text x={gx - 1} y={176} textAnchor="middle" fontSize={11.5} fontWeight={isHov ? 700 : 500} fill={theme.text.primary}>
                          {yr}
                        </text>
                        <text x={gx - 1} y={191} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={bal >= 0 ? PAL.teal : PAL.coral}>
                          {bal >= 0 ? "+" : ""}{cy(bal, 1)}% GDP
                        </text>
                      </g>
                    );
                  })}
                </svg>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: theme.text.secondary, flexWrap: "wrap", gap: 8 }}>
                  <span><strong style={{ color: PAL.teal }}>■ Revenue</strong> · <strong style={{ color: PAL.aegean }}>■ Expenditure</strong></span>
                  {hovGovYear !== null && (
                    <span style={{ fontVariantNumeric: "tabular-nums" }}>
                      {DY[hovGovYear]}: Rev €{cy(num(GOV[0].v[hovGovYear]), 0)}m vs Exp €{cy(num(GOV[3].v[hovGovYear]), 0)}m
                    </span>
                  )}
                </div>
              </Card>

              <Card
                title="Labour Market & Workforce Composition (2025 p)"
                subtitle="504,6k employed (+17,4% vs 2020) · Non-EU nationals grew to 16,1% of workforce"
                accent={PAL.copper}
              >
                <StackedStrip
                  segments={[
                    { label: "Cypriots", value: EMP_NAT[0][3], color: PAL.aegean },
                    { label: "EU nationals", value: EMP_NAT[1][3], color: PAL.teal },
                    { label: "Non-EU nationals", value: EMP_NAT[2][3], color: PAL.copper },
                  ]}
                  height={24}
                />
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {[
                    { k: "Unemployment Rate", v: "4,4%", s: "Males 4,0% · Females 4,8%" },
                    { k: "Youth (15–24)", v: "13,5%", s: "Down from 17,6% (2020)" },
                    { k: "Long-term Unemp.", v: "0,9%", s: "Down from 2,2% (2020)" },
                    { k: "Real Earnings", v: "+4,2%", s: "+4,3% money terms (2025)" },
                  ].map((l) => (
                    <div key={l.k} style={{ padding: "10px 12px", borderRadius: 10, background: theme.bg.subtle, border: `1px solid ${theme.border.subtle}` }}>
                      <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>{l.k}</div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>{l.v}</div>
                      <div style={{ fontSize: 11.5, color: theme.text.secondary }}>{l.s}</div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Interactive Inflation Heatmap */}
            <Card
              title="Price Dynamics & Inflation Heatmap (14 COICOP Categories)"
              subtitle="Hover any cell for exact HICP annual change, CPI index, and HICP index"
              accent={PAL.coral}
              right={
                <PillGroup
                  options={["HICP annual change", "CPI index", "HICP index"] as const}
                  value={priceTab}
                  onChange={setPriceTab}
                  accent={PAL.coral}
                />
              }
            >
              <InflationHeatmap mode={priceTab} />
            </Card>
            <WagesAndInflationSection />
          </div>
        )}

        {/* ============================================================ */}
        {/* CHAPTER 4: TOURISM & TRADE                                   */}
        {/* ============================================================ */}
        {chapter === "tourism" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Card
              title="Tourist Arrivals by Origin Country (000's)"
              subtitle={`Total arrivals in ${DY[tourYearIdx]}: ${cy(tourTotalForYear, 1)}k · Revenue: €${cy(num(TOUR[14].v[tourYearIdx]), 0)}m`}
              accent={PAL.gold}
              right={
                <PillGroup
                  options={DY}
                  value={DY[tourYearIdx]}
                  onChange={(v: string) => setTourYearIdx(Math.max(0, DY.indexOf(v)))}
                  accent={PAL.gold}
                />
              }
            >
              <InteractiveBarList
                items={tourOrigins}
                color={PAL.gold}
                highlightLabel="United Kingdom"
                unit="k"
                decimals={1}
                showShare
                totalForShare={tourTotalForYear}
              />
            </Card>

            <Card
              title="External Trade Partner Explorer (€mn)"
              subtitle="Filter by year, trade flow, region, or search any partner country"
              accent={PAL.aegean}
              right={
                <>
                  <PillGroup options={["Imports", "Exports"] as const} value={tradeFlow} onChange={setTradeFlow} accent={PAL.aegean} />
                  <PillGroup
                    options={TRADE_YEARS}
                    value={TRADE_YEARS[tradeYearIdx]}
                    onChange={(v: string) => setTradeYearIdx(Math.max(0, TRADE_YEARS.indexOf(v)))}
                    accent={PAL.copper}
                  />
                </>
              }
            >
              {totalPartnerRow && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10 }}>
                  <div style={{ padding: "11px 14px", borderRadius: 10, background: theme.bg.subtle, border: `1px solid ${theme.border.subtle}` }}>
                    <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>Total Imports ({TRADE_YEARS[tradeYearIdx]})</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: theme.text.primary, fontVariantNumeric: "tabular-nums" }}>
                      €{cy(totalPartnerRow.imp[tradeYearIdx], 1)}m
                    </div>
                  </div>
                  <div style={{ padding: "11px 14px", borderRadius: 10, background: theme.bg.subtle, border: `1px solid ${theme.border.subtle}` }}>
                    <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>Total Exports ({TRADE_YEARS[tradeYearIdx]})</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: PAL.teal, fontVariantNumeric: "tabular-nums" }}>
                      €{cy(totalPartnerRow.exp[tradeYearIdx], 1)}m
                    </div>
                  </div>
                  <div style={{ padding: "11px 14px", borderRadius: 10, background: theme.bg.subtle, border: `1px solid ${theme.border.subtle}` }}>
                    <div style={{ fontSize: 11.5, color: theme.text.tertiary }}>Goods Trade Balance</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: PAL.coral, fontVariantNumeric: "tabular-nums" }}>
                      €{cy(totalPartnerRow.exp[tradeYearIdx] - totalPartnerRow.imp[tradeYearIdx], 1)}m
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
                <PillGroup options={["All", "EU", "Non-EU", "Other"] as const} value={tradeRegion} onChange={setTradeRegion} />
                <input
                  type="text"
                  value={tradeQuery}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setTradeQuery(e.target.value)}
                  placeholder="Search partner country..."
                  style={{
                    padding: "7px 12px",
                    borderRadius: 9,
                    border: `1px solid ${theme.border.default}`,
                    background: theme.bg.subtle,
                    color: theme.text.primary,
                    fontSize: 13,
                    minWidth: 210,
                    outline: "none",
                  }}
                />
              </div>

              {filteredPartners.length > 0 && (
                <InteractiveBarList
                  items={filteredPartners.slice(0, 10).map((p) => ({
                    label: p.name,
                    sub: p.group,
                    value: tradeFlow === "Imports" ? p.imp[tradeYearIdx] : p.exp[tradeYearIdx],
                  }))}
                  color={tradeFlow === "Imports" ? PAL.aegean : PAL.teal}
                  unit=" €mn"
                  decimals={1}
                />
              )}

              <DataTable
                columns={["Partner", "Group", "Imports (€mn)", "Exports (€mn)", "Balance (€mn)"]}
                rows={filteredPartners.map((p) => [
                  p.name,
                  p.group,
                  cy(p.imp[tradeYearIdx], 1),
                  cy(p.exp[tradeYearIdx], 1),
                  cy(p.exp[tradeYearIdx] - p.imp[tradeYearIdx], 1),
                ])}
                maxHeight={280}
              />
            </Card>
            <TouristStayAndLongTermArrivalsSection />
          </div>
        )}

        {/* ============================================================ */}
        {/* CHAPTER 5: CLIMATE, ENERGY & SECTORS                         */}
        {/* ============================================================ */}
        {chapter === "climate" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Card
              title="2025 Daily Temperature Ribbon by Weather Station"
              subtitle="Hover any month to inspect exact daily max, daily min, diurnal swing, and anomaly vs 1961–2010 normal"
              accent={PAL.copper}
              right={
                <PillGroup
                  options={STATIONS}
                  value={STATIONS[stationIdx]}
                  onChange={(v: string) => setStationIdx(Math.max(0, STATIONS.indexOf(v)))}
                  accent={PAL.copper}
                />
              }
            >
              <TemperatureRibbonChart stationIdx={stationIdx} />
            </Card>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
              <Card
                title="Electricity Generation Mix (2025 p)"
                subtitle="Renewables reached 1.600 GWh (27,2% of generation), led by 1.334 GWh solar PV"
                accent={PAL.teal}
              >
                <StackedStrip
                  segments={[
                    { label: "Conventional fuels", value: num(ENERGY[10].v[3]) / 1000, color: PAL.slate },
                    { label: "Solar PV", value: num(ENERGY[12].v[3]) / 1000, color: PAL.gold },
                    { label: "Wind", value: num(ENERGY[13].v[3]) / 1000, color: PAL.teal },
                    { label: "Biomass", value: num(ENERGY[14].v[3]) / 1000, color: PAL.copper },
                  ]}
                  unit=" GWh"
                  decimals={0}
                />
                <div style={{ fontSize: 12.5, color: theme.text.secondary }}>
                  Avg. electricity price: <strong>24,80 €c/kWh</strong> (down from 28,46 in 2023) · Per-capita consumption: <strong>4.107 kWh</strong>.
                </div>
              </Card>

              <Card
                title="Municipal Waste Treatment & Water Supply (2024)"
                subtitle="669,1k tonnes municipal waste (686 kg/capita) · Desalinated water hit 77,2 mn m³"
                accent={PAL.aegean}
              >
                <StackedStrip
                  segments={[
                    { label: "Landfill", value: num(ENV[10].v[3]), color: PAL.coral },
                    { label: "Recycling", value: num(ENV[11].v[3]), color: PAL.teal },
                    { label: "Composting", value: num(ENV[12].v[3]), color: PAL.gold },
                    { label: "Energy recovery", value: num(ENV[13].v[3]), color: PAL.aegean },
                  ]}
                  unit="k t"
                  decimals={1}
                />
                <div style={{ fontSize: 12.5, color: theme.text.secondary }}>
                  Water sources (2024): Groundwater <strong>135,0 mn m³</strong> · Desalinated <strong>77,2 mn m³</strong> · Surface <strong>71,4 mn m³</strong>.
                </div>
              </Card>
            </div>

            <Card
              title="Economic Sectors & Innovation Switcher"
              subtitle="Explore verified multi-year indicators for Agriculture, Industry, Construction, Transport, and R&D/Digital"
              right={
                <PillGroup
                  options={["Agriculture", "Industry", "Construction", "Transport", "R&D & Digital"] as const}
                  value={sectorTab}
                  onChange={setSectorTab}
                />
              }
            >
              {sectorTab === "Agriculture" && (
                <DataTable columns={["Agriculture (p.25)", ...DY]} rows={AGRI.map((r) => [r.label, ...r.v.map((x) => cell(x, decimalsFor([r])))])} maxHeight={340} />
              )}
              {sectorTab === "Industry" && (
                <DataTable columns={["Industry (p.26)", ...DY]} rows={IND.map((r) => [r.label, ...r.v.map((x) => cell(x, decimalsFor([r])))])} maxHeight={340} />
              )}
              {sectorTab === "Construction" && (
                <DataTable columns={["Construction (p.27)", ...DY]} rows={CONSTR.map((r) => [r.label, ...r.v.map((x) => cell(x, decimalsFor([r])))])} maxHeight={340} />
              )}
              {sectorTab === "Transport" && (
                <DataTable columns={["Transport (p.30)", ...DY]} rows={TRANS.map((r) => [r.label, ...r.v.map((x) => cell(x, decimalsFor([r])))])} maxHeight={340} />
              )}
              {sectorTab === "R&D & Digital" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: theme.text.primary }}>R&D Funding Sources (2024, %)</div>
                  <StackedStrip
                    segments={RD_FUNDS_2024.map((f, i) => ({
                      label: f.label,
                      value: f.value,
                      color: [PAL.copper, PAL.aegean, PAL.teal, PAL.gold, PAL.coral, PAL.slate][i % 6],
                    }))}
                  />
                  <DataTable columns={["Information Society (p.36)", ...DY]} rows={ICT.map((r) => [r.label, ...r.v.map((x) => cell(x, decimalsFor([r])))])} maxHeight={300} />
                </div>
              )}
            </Card>
          </div>
        )}

        {/* ============================================================ */}
        {/* CHAPTER 6: CYPRUS IN THE EU                                  */}
        {/* ============================================================ */}
        {chapter === "eu" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Card
              title="Cyprus Across the 27 EU Member States"
              subtitle={`${euMetric} · ${activeEu.unit} (Eurostat extraction 30/11–08/12/2025)`}
              accent={PAL.copper}
              right={
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <Badge text={`Cyprus Rank: #${cyRank.rank} of ${cyRank.total}`} color={PAL.copper} />
                  {cyVal !== null && eu27Val !== null && (
                    <Badge text={`CY ${cy(cyVal, activeEu.d)} vs EU ${cy(eu27Val, activeEu.d)}`} color={PAL.aegean} />
                  )}
                </div>
              }
            >
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between", alignItems: "center" }}>
                <select
                  value={euMetric}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setEuMetric(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 9,
                    border: `1px solid ${theme.border.default}`,
                    background: theme.bg.subtle,
                    color: theme.text.primary,
                    fontSize: 13,
                    fontWeight: 600,
                    minWidth: 260,
                    cursor: "pointer",
                  }}
                >
                  {Object.keys(euMetrics).map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
                <PillGroup options={["Highest first", "Lowest first", "Alphabetical"] as const} value={euSort} onChange={setEuSort} />
              </div>

              <EuLollipopPlot
                rows={euRows}
                euAvg={eu27Val}
                getValue={activeEu.get}
                unit={activeEu.unit}
                decimals={activeEu.d}
              />
            </Card>

            <Card title="Full EU-27 Comparison Matrix (p.38–41)" subtitle="Cyprus highlighted in copper">
              <DataTable
                columns={["Country", "Pop (000's)", "Chg /1k", "EU %", "Youth Edu %", "LLL %", "Edu % GDP", "Unemp %", "Emp %", "Prod.", "Net %", "Ent %"]}
                rows={EU_DATA.map((e) => [
                  e.c,
                  cell(e.pop, 0),
                  cell(e.chg),
                  cell(e.share),
                  cell(e.youth),
                  cell(e.lll),
                  cell(e.eduspend),
                  cell(e.unemp),
                  cell(e.empr),
                  cell(e.prod),
                  cell(e.net),
                  cell(e.ent),
                ])}
                highlightRow={EU_DATA.findIndex((e) => e.c === "Cyprus")}
                maxHeight={380}
              />
            </Card>
          </div>
        )}

        {/* ============================================================ */}
        {/* CHAPTER 7: ALL 31 TABLES & ORIGINALS                         */}
        {/* ============================================================ */}
        {chapter === "tables" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Card
              title="Search Across All 31 Verified Report Tables"
              subtitle="Type any indicator (e.g. debt, solar, tourism, births, doctors) to search every row instantaneously"
              accent={PAL.aegean}
            >
              <input
                type="text"
                value={tableQuery}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setTableQuery(e.target.value)}
                placeholder="Search indicators across all 31 tables..."
                style={{
                  padding: "10px 14px",
                  borderRadius: 10,
                  border: `1px solid ${theme.border.default}`,
                  background: theme.bg.subtle,
                  color: theme.text.primary,
                  fontSize: 14,
                  width: "100%",
                  boxSizing: "border-box",
                  outline: "none",
                }}
              />
              {tableQuery.trim() !== "" && searchHits.length > 0 && (
                <DataTable
                  columns={["Indicator", "Table", "Page", "Y1", "Y2", "Y3", "Y4"]}
                  rows={searchHits.slice(0, 60).map(({ table, row }) => [
                    row.label,
                    `${table.name} (${table.years.join(", ")})`,
                    table.page,
                    ...row.v.map((x) => cell(x, decimalsFor([row]))),
                  ])}
                  maxHeight={360}
                />
              )}
              {tableQuery.trim() !== "" && searchHits.length === 0 && (
                <div style={{ fontSize: 13, color: theme.text.secondary }}>No indicators matched “{tableQuery}”.</div>
              )}
            </Card>

            <Card
              title="Browse All 31 Datasets"
              subtitle="Filter by topic and click any table header to expand or collapse"
              right={
                <PillGroup options={tableTopics} value={tableTopic} onChange={setTableTopic} />
              }
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {allTables
                  .filter((t) => tableTopic === "All" || t.topic === tableTopic)
                  .map((t) => {
                    const isOpen = openTable === t.name;
                    return (
                      <div
                        key={t.name}
                        style={{
                          borderRadius: 11,
                          border: `1px solid ${isOpen ? PAL.copper : theme.border.weak}`,
                          background: theme.bg.subtle,
                          overflow: "hidden",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenTable(isOpen ? null : t.name)}
                          style={{
                            width: "100%",
                            textAlign: "left",
                            border: "none",
                            background: "transparent",
                            padding: "11px 15px",
                            cursor: "pointer",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                            <Badge text={t.page} color={PAL.copper} />
                            <span style={{ fontSize: 14, fontWeight: 650, color: theme.text.primary }}>{t.name}</span>
                            <span style={{ fontSize: 12, color: theme.text.tertiary }}>({t.rows.length} rows · {t.years.join(", ")})</span>
                          </div>
                          <span style={{ fontSize: 13, color: theme.text.secondary, fontWeight: 700 }}>{isOpen ? "−" : "+"}</span>
                        </button>
                        {isOpen && (
                          <div style={{ padding: "0 14px 14px" }}>
                            <DataTable
                              columns={["Indicator", ...t.years]}
                              rows={t.rows.map((r) => [r.label, ...r.v.map((x) => cell(x, decimalsFor([r])))])}
                              maxHeight={340}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </Card>

            <Card
              title="18 Original Report Charts (Unestimated Cropped Originals)"
              subtitle="Charts in the PDF that print no numeric labels are preserved here verbatim; click any chart to view full size"
              accent={PAL.copper}
            >
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
                {ORIGINAL_CHARTS.map((ch) => (
                  <div
                    key={ch.src}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: theme.bg.subtle,
                      border: `1px solid ${theme.border.weak}`,
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 13.5, fontWeight: 650, color: theme.text.primary }}>{ch.title}</span>
                      <Badge text={ch.page} color={PAL.aegean} />
                    </div>
                    <Image src={ch.src} alt={ch.alt} ratio={ch.ratio} caption={ch.caption} />
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Notes, Symbols & Official Sources" subtitle="Statistical Service of Cyprus (CYSTAT) · ISSN 1986-4965 / 1986-4973">
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12, fontSize: 13, color: theme.text.secondary, lineHeight: 1.55 }}>
                <div>
                  <strong style={{ color: theme.text.primary }}>Coverage & Rounding:</strong> Data refer to the Government-controlled area only, unless otherwise stated. Small differences between totals and sums reflect rounding.
                </div>
                <div>
                  <strong style={{ color: theme.text.primary }}>Symbols:</strong> <code>p</code> provisional · <code>r</code> revised · <code>…</code> not available · <code>n.a.</code> not applicable · <code>b</code> break in series · <code>c</code> confidential.
                </div>
                <div>
                  <strong style={{ color: theme.text.primary }}>Publisher:</strong> Statistical Service of Cyprus, Michael Karaolis Str., CY-1444 Nicosia · enquiries@cystat.mof.gov.cy · cystat.gov.cy.
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
