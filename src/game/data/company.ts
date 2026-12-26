/** MOCK DATA — the fictional company and the player's starting profile. */
import type { Company, PlayerEmployee, Stats } from "../types";
import { BRAND, PLAYER_ID } from "../copy";

export const COMPANY: Company = {
  companyId: "lala-tech",
  name: BRAND.company,
  tagline: "We are a family, but deadlines are non-negotiable.",
  founderName: "Lala Sir",
  officeHours: { start: 9 * 60 + 30, end: 18 * 60 + 30 },
  salaryDay: 3,
  cultureTraits: ["Founder knows best", "Weekend is a mindset", "Chai is a meeting", "Appraisal next year"],
  currentDay: 1,
};

export const DAY_START_MINUTE = 9 * 60 + 30;
/** Leaving before this time counts as "half day" in Lala Sir's eyes. */
export const PROPER_LEAVING_MINUTE = 19 * 60;
/** The office closes; the day ends automatically. */
export const HARD_STOP_MINUTE = 22 * 60;

export const STARTING_STATS: Stats = {
  mentalHealth: 70,
  energy: 80,
  productivity: 40,
  bossReputation: 50,
  salarySatisfaction: 45,
};

export function newPlayer(name: string): PlayerEmployee {
  return {
    employeeId: PLAYER_ID,
    name: name.trim() || "New Joinee",
    designation: "Junior Developer",
    joiningDay: 1,
    salary: 18000,
    stats: { ...STARTING_STATS },
    currentMissionId: "m_first_day",
  };
}

export const STAT_LABELS: Record<keyof Stats, string> = {
  energy: "Energy",
  mentalHealth: "Mental health",
  productivity: "Productivity",
  bossReputation: "Boss reputation",
  salarySatisfaction: "Salary satisfaction",
};
