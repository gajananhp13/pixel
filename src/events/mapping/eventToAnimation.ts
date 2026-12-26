/**
 * Mapping layer: normalized DevEvent -> AnimationInstruction (pure data).
 *
 * This is the single place that decides how a development event looks in the
 * world. It never touches rendering code and never sees provider payloads.
 */
import type { AnimationInstruction, ScriptStep, WorldEffect, WorldTarget } from "@/animation/types";
import type { Developer } from "@/data/types";
import type { DevEvent } from "../types";

export interface MappingContext {
  team: Developer[];
}

const trim = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function opsResponder(ctx: MappingContext, excludeId: string): Developer | undefined {
  const ops = ctx.team.filter((d) => /devops|platform|sre/i.test(d.role) && d.id !== excludeId);
  if (ops[0]) return ops[0];
  // real teams have no roles from GitHub: the lead maintainer answers, else any colleague
  return ctx.team.find((d) => /lead|maintainer/i.test(d.role) && d.id !== excludeId) ?? ctx.team.find((d) => d.id !== excludeId && !d.isBot && !d.isPlayer && d.deskId);
}

export function mapEventToAnimation(event: DevEvent, ctx: MappingContext): AnimationInstruction {
  const actor = event.actorId;
  const num = event.ref?.number ?? 0;
  const branch = event.branch ?? "main";
  const effects: WorldEffect[] = [];
  const scripts: AnimationInstruction["scripts"] = [];
  let focus: WorldTarget = { kind: "actor", actorId: actor };

  const push = (text: string, tone: "info" | "success" | "warning" | "error") =>
    effects.push({ type: "activity.push", eventId: event.id, text, tone, actorId: actor });

  switch (event.type) {
    case "commit_pushed": {
      const sha = event.ref?.id ?? "";
      push(`${sha.slice(0, 7)} ${event.title}`, "info");
      focus = { kind: "poi", id: "branchBoard" };
      scripts.push({
        actorId: actor,
        steps: [
          { op: "walk", to: { kind: "poi", id: "branchBoard" }, status: `Updating ${branch}` },
          { op: "pose", pose: "present", ms: 900, face: "up", status: `Saving work on ${branch}` },
          { op: "effect", effect: { type: "branch.commit", repoId: event.repoId, branch, sha, message: event.title, actorId: actor } },
          { op: "say", text: `“${trim(event.title, 34)}”`, ms: 3200 },
          { op: "pose", pose: "present", ms: 1600, face: "up" },
          { op: "emote", icon: "check", ms: 1400 },
          { op: "pose", pose: "idle", ms: 500, face: "down" },
          { op: "returnToDesk" },
        ],
      });
      break;
    }

    case "pr_opened": {
      push(`Request #${num}: ${event.title}`, "info");
      focus = { kind: "room", id: "review" };
      scripts.push({
        actorId: actor,
        steps: [
          { op: "walk", to: { kind: "poi", id: "reviewScreen" }, status: `Raising request #${num}` },
          { op: "effect", effect: { type: "review.show", repoId: event.repoId, prNumber: num, title: event.title, state: "open", actorId: actor } },
          { op: "pose", pose: "present", ms: 1800, face: "up", status: `Presenting request #${num}` },
          { op: "say", text: `Req #${num}: ${trim(event.title.replace(/^Approval: /, ""), 28)}`, ms: 3000 },
          { op: "walk", to: { kind: "poi", id: "reviewTable", slot: 0 }, status: `Waiting for approval on #${num}` },
          { op: "pose", pose: "talk", ms: 2600, status: `Discussing request #${num}` },
          { op: "say", text: "Sir, approval please!", ms: 2200 },
          { op: "returnToDesk" },
        ],
      });
      break;
    }

    case "pr_approved": {
      const author = event.relatedActorIds?.[0];
      push(`Request #${num} approved`, "success");
      focus = { kind: "room", id: "review" };
      scripts.push({
        actorId: actor,
        steps: [
          { op: "walk", to: { kind: "poi", id: "reviewScreen", slot: 1 }, status: `Checking request #${num}` },
          { op: "pose", pose: "think", ms: 1800, face: "up", status: `Reading the fine print of #${num}` },
          { op: "emote", icon: "dots", ms: 1600 },
          { op: "effect", effect: { type: "review.show", repoId: event.repoId, prNumber: num, title: event.title, state: "approved", actorId: actor } },
          { op: "pose", pose: "approve", ms: 2200, face: "down", status: `Stamped request #${num}` },
          { op: "say", text: "Theek hai, approved ✓", ms: 2400, tone: "success" },
          { op: "emote", icon: "check", ms: 1800 },
          { op: "returnToDesk" },
        ],
      });
      if (author && author !== actor) {
        scripts.push({
          actorId: author,
          steps: [
            { op: "wait", ms: 3800 },
            { op: "emote", icon: "heart", ms: 2000 },
            { op: "say", text: "Thank you sir!", ms: 2400 },
          ],
        });
      }
      break;
    }

    case "pr_merged": {
      const reviewer = event.relatedActorIds?.[0];
      push(`Request #${num} delivered to client`, "success");
      focus = { kind: "poi", id: "branchBoard" };
      scripts.push({
        actorId: actor,
        steps: [
          { op: "walk", to: { kind: "poi", id: "branchBoard", slot: 1 }, status: `Delivering request #${num}` },
          { op: "pose", pose: "present", ms: 900, face: "up" },
          { op: "effect", effect: { type: "branch.merge", repoId: event.repoId, branch, prNumber: num, actorId: actor } },
          { op: "effect", effect: { type: "review.show", repoId: event.repoId, prNumber: num, title: event.title, state: "merged", actorId: actor } },
          { op: "effect", effect: { type: "confetti", at: { kind: "poi", id: "branchBoard" } } },
          { op: "effect", effect: { type: "crowd", pose: "cheer", count: 3, ms: 2600, excludeIds: [actor], near: { kind: "poi", id: "branchBoard" } } },
          { op: "pose", pose: "cheer", ms: 2800, face: "down", status: `Celebrating delivery of #${num}` },
          { op: "say", text: `Delivered #${num} to client!`, ms: 2600, tone: "success" },
          { op: "emote", icon: "star", ms: 1800 },
          { op: "returnToDesk" },
        ],
      });
      if (reviewer && reviewer !== actor) {
        scripts.push({
          actorId: reviewer,
          steps: [
            { op: "wait", ms: 1800 },
            { op: "pose", pose: "cheer", ms: 2400, face: "down", status: "Celebrating a delivery" },
            { op: "emote", icon: "star", ms: 1600 },
          ],
        });
      }
      break;
    }

    case "merge_conflict": {
      const file = String(event.metadata?.conflictingFile ?? "a shared file");
      push(`Scope clash on #${num} (${file})`, "error");
      focus = { kind: "actor", actorId: actor };
      effects.push(
        { type: "alert", at: { kind: "actor", actorId: actor }, text: "SCOPE CLASH", tone: "error", ms: 6500 },
        { type: "branch.conflict", repoId: event.repoId, branch, prNumber: num },
        { type: "review.show", repoId: event.repoId, prNumber: num, title: event.title, state: "conflict", actorId: actor },
        { type: "crowd", emote: "alert", count: 3, ms: 1800, excludeIds: [actor], near: { kind: "actor", actorId: actor } },
      );
      scripts.push({
        actorId: actor,
        steps: [
          { op: "pose", pose: "alert", ms: 1600, face: "down", status: `Hit a scope clash on #${num}` },
          { op: "emote", icon: "alert", ms: 2000 },
          { op: "say", text: `Clash over ${trim(file, 24)}!`, ms: 2800, tone: "error" },
          { op: "walk", to: { kind: "poi", id: "branchBoard", slot: 2 }, status: `Untangling the clash on #${num}` },
          { op: "pose", pose: "investigate", ms: 3200, face: "up", status: `Arguing about ${file}` },
          { op: "pose", pose: "think", ms: 1500, face: "down" },
          { op: "emote", icon: "idea", ms: 1500 },
          { op: "returnToDesk", status: `Redoing #${num}` },
        ],
      });
      break;
    }

    case "issue_created": {
      push(`Notice #${num}: ${event.title}`, "warning");
      focus = { kind: "poi", id: "issueBoard" };
      scripts.push({
        actorId: actor,
        steps: [
          { op: "walk", to: { kind: "poi", id: "issueBoard" }, status: `Pinning notice #${num}` },
          { op: "pose", pose: "present", ms: 900, face: "up" },
          { op: "effect", effect: { type: "issues.add", repoId: event.repoId, number: num, title: event.title } },
          { op: "say", text: `#${num} ${trim(event.title, 28)}`, ms: 3000 },
          { op: "pose", pose: "present", ms: 1400, face: "up" },
          { op: "returnToDesk" },
        ],
      });
      break;
    }

    case "issue_closed": {
      push(`Notice #${num} resolved`, "success");
      focus = { kind: "poi", id: "issueBoard" };
      scripts.push({
        actorId: actor,
        steps: [
          { op: "walk", to: { kind: "poi", id: "issueBoard", slot: 1 }, status: `Taking down notice #${num}` },
          { op: "pose", pose: "present", ms: 900, face: "up" },
          { op: "effect", effect: { type: "issues.remove", repoId: event.repoId, number: num } },
          { op: "emote", icon: "check", ms: 1800 },
          { op: "say", text: `Notice #${num} resolved ✓`, ms: 2200, tone: "success" },
          { op: "returnToDesk" },
        ],
      });
      break;
    }

    case "ci_failure": {
      const reason = String(event.metadata?.reason ?? "nobody knows why");
      push(`${event.title} down: ${reason}`, "error");
      focus = { kind: "room", id: "server" };
      effects.push(
        { type: "server.status", status: "failure", label: event.title },
        { type: "alert", at: { kind: "room", id: "server" }, text: "SYSTEMS DOWN", tone: "error", ms: 7000 },
        { type: "highlight", at: { kind: "room", id: "server" }, tone: "error", ms: 6000 },
        { type: "crowd", emote: "alert", count: 2, ms: 1800, excludeIds: [actor], near: { kind: "actor", actorId: actor } },
      );
      scripts.push({
        actorId: actor,
        steps: [
          { op: "monitor", state: "error" },
          { op: "pose", pose: "alert", ms: 1800, face: "down", status: `${event.title} is down!` },
          { op: "emote", icon: "alert", ms: 2000 },
          { op: "say", text: trim(reason, 34), ms: 3000, tone: "error" },
          { op: "pose", pose: "investigate", ms: 3000, status: "Blaming the vendor" },
          { op: "returnToDesk", status: "Restarting everything" },
        ],
      });
      const ops = opsResponder(ctx, actor);
      if (ops) {
        scripts.push({
          actorId: ops.id,
          steps: [
            { op: "emote", icon: "alert", ms: 1400 },
            { op: "walk", to: { kind: "poi", id: "serverConsole" }, status: "Running to the IT room" },
            { op: "pose", pose: "investigate", ms: 3600, face: "up", status: `Shouting at ${event.title}` },
            { op: "say", text: "Have you tried restarting?", ms: 2600 },
            { op: "walk", to: { kind: "poi", id: "serverRacks" }, status: "Checking the plugs" },
            { op: "pose", pose: "investigate", ms: 2600, face: "up" },
            { op: "returnToDesk" },
          ],
        });
      }
      break;
    }

    case "ci_success": {
      push(`${event.title} back up`, "success");
      focus = { kind: "room", id: "server" };
      effects.push(
        { type: "server.status", status: "success", label: event.title },
        { type: "highlight", at: { kind: "room", id: "server" }, tone: "success", ms: 3500 },
      );
      scripts.push({
        actorId: actor,
        steps: [
          { op: "monitor", state: "normal" },
          { op: "emote", icon: "check", ms: 1800 },
          { op: "say", text: `${trim(event.title, 22)} is back ✓`, ms: 2600, tone: "success" },
        ],
      });
      break;
    }
  }

  return { eventId: event.id, eventType: event.type, effects, scripts, focus };
}

/** Where a feed item should take the camera when clicked. */
export function focusTargetForEvent(event: DevEvent): WorldTarget {
  return mapEventToAnimation(event, { team: [] }).focus;
}

export type { ScriptStep };
