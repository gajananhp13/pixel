/**
 * MOCK DATA — the office bots (fictional), plus the founder's own avatar.
 * Profiles and dialogue live in src/game/data.
 */
import type { Developer } from "../types";
import { OFFICE_STAFF, playerDeveloper } from "@/game/data/bots";

export const MOCK_TEAM: Developer[] = [...OFFICE_STAFF, { ...playerDeveloper("You"), role: "Visitor" }];

export const TEAM_BY_ID: Record<string, Developer> = Object.fromEntries(
  MOCK_TEAM.map((d) => [d.id, d]),
);
