/**
 * AnimationManager: performs AnimationInstructions produced by the mapping
 * layer. It queues character scripts on the CharacterManager and applies
 * world effects (boards, server room, alerts, confetti, crowd reactions).
 */
import type { AnimationInstruction, WorldEffect } from "@/animation/types";
import type { CharacterManager } from "../characters/CharacterManager";
import type { Effects } from "../render/Effects";
import type { WorldProps } from "../world/WorldProps";
import { devFor, repoLabel } from "@/data/workspace";

export class AnimationManager {
  private now = 0;
  played = 0;

  constructor(
    private chars: CharacterManager,
    private props: WorldProps,
    private fx: Effects,
  ) {}

  setTime(now: number) {
    this.now = now;
  }

  play(instruction: AnimationInstruction) {
    this.played++;
    for (const effect of instruction.effects) this.apply(effect);
    for (const script of instruction.scripts) {
      if (this.chars.get(script.actorId)) {
        this.chars.enqueue(script.actorId, script.steps, (e) => this.apply(e));
      } else {
        // nobody at a desk for this person (a bot, or someone outside the seated team):
        // the world still changes, there is just no one to walk there
        for (const step of script.steps) if (step.op === "effect") this.apply(step.effect);
      }
    }
  }

  apply(effect: WorldEffect) {
    const now = this.now;
    const color = (id: string) => devFor(id)?.color ?? "#a78bfa";
    switch (effect.type) {
      case "branch.commit":
        this.props.boardRepoLabel = repoLabel(effect.repoId);
        this.props.addCommit(effect.branch, effect.sha, color(effect.actorId), now);
        {
          const p = this.chars.pointOf({ kind: "poi", id: "branchBoard" });
          if (p) this.fx.sparks(p.x, p.y - 10, color(effect.actorId), 14);
        }
        break;
      case "branch.merge":
        this.props.boardRepoLabel = repoLabel(effect.repoId);
        this.props.merge(effect.branch, effect.prNumber, color(effect.actorId), now);
        break;
      case "branch.conflict":
        this.props.conflict(effect.branch, effect.prNumber, "#f87171", now);
        break;
      case "review.show":
        this.props.review = {
          prNumber: effect.prNumber,
          title: effect.title,
          state: effect.state,
          authorColor: color(effect.actorId),
          repoId: effect.repoId,
          at: now,
        };
        break;
      case "issues.add":
        this.props.addNote(effect.repoId, effect.number, effect.title, now);
        break;
      case "issues.remove":
        this.props.removeNote(effect.repoId, effect.number, now);
        break;
      case "server.status":
        this.props.server = { status: effect.status, label: effect.label, since: now };
        break;
      case "alert":
        this.fx.alert(effect.at, effect.text, effect.tone, now, effect.ms);
        this.fx.highlight(effect.at, effect.tone, now, effect.ms);
        break;
      case "highlight":
        this.fx.highlight(effect.at, effect.tone, now, effect.ms);
        break;
      case "confetti": {
        const p = this.chars.pointOf(effect.at);
        if (p) this.fx.confetti(p.x, p.y + 20);
        break;
      }
      case "crowd": {
        const near = effect.near ? this.chars.pointOf(effect.near) ?? undefined : undefined;
        this.chars.crowd({ pose: effect.pose, emote: effect.emote, count: effect.count, ms: effect.ms, excludeIds: effect.excludeIds, near });
        break;
      }
      case "activity.push":
        this.props.pushActivity({ id: effect.eventId, text: effect.text, tone: effect.tone, color: color(effect.actorId), at: now });
        break;
    }
  }
}
