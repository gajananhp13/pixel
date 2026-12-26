"use client";
/**
 * Map editor UI state. The engine owns the gestures; this store mirrors the
 * tool choice for React and receives the engine's selection.
 */
import { create } from "zustand";
import type { EditorSelection, EditorState, EditorTool } from "@/engine/core/WorldEngine";
import { getWorldEngine } from "@/engine/worldRef";
import { updateControl } from "@/game/runtime";

interface EditorStore extends EditorState {
  selection: EditorSelection;
  /** Bumped on every map change so panels re-read the layout. */
  revision: number;
}

export const useEditor = create<EditorStore>(() => ({
  active: false,
  tool: "select",
  sprite: null,
  floor: "floor.wood-light",
  selection: null,
  revision: 0,
}));

function push(patch: Partial<EditorState>) {
  useEditor.setState(patch);
  getWorldEngine()?.setEditor(patch);
}

export function setEditorActive(active: boolean) {
  push({ active });
  if (!active) {
    useEditor.setState({ selection: null });
    updateControl();
  }
}

export function setTool(tool: EditorTool) {
  push({ tool });
}

export function pickSprite(sprite: string) {
  push({ sprite, tool: "place" });
}

export function pickFloor(floor: string) {
  push({ floor, tool: "floor" });
}

export function selectInEditor(sel: EditorSelection) {
  getWorldEngine()?.setEditSelection(sel);
}
