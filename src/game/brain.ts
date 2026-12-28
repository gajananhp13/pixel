/**
 * Bot brains: who decides what a bot says. Today every bot uses the scripted
 * brain (lines from game/data). An AI provider can register itself here later
 * and take over a bot's small talk without changing the game rules: rules stay
 * deterministic, only the words change.
 */
import { NPC_BY_ID } from "./data/bots";

export interface BotContext {
  /** What the founder is doing, e.g. "greet" or an action id. */
  situation: string;
  /** Short facts the bot may react to ("day 4", "runway 40 days"…). */
  facts?: string[];
}

export interface BotBrain {
  id: string;
  /** Must answer synchronously; an async AI brain should cache or prefetch. */
  line(botId: string, ctx: BotContext): string | null;
}

const scripted: BotBrain = {
  id: "scripted",
  line(botId) {
    const bot = NPC_BY_ID[botId];
    if (!bot?.greetings.length) return null;
    return bot.greetings[Math.floor(Math.random() * bot.greetings.length)];
  },
};

const brains: Record<string, BotBrain> = { scripted };

/** Register an AI (or any other) brain. Bots whose profile names it will use it. */
export function registerBrain(brain: BotBrain) {
  brains[brain.id] = brain;
}

/** A line for a bot to say, falling back to the scripted brain. */
export function botLine(botId: string, ctx: BotContext): string | null {
  const bot = NPC_BY_ID[botId];
  const brain = (bot && brains[bot.brain]) || scripted;
  return brain.line(botId, ctx) ?? scripted.line(botId, ctx);
}
