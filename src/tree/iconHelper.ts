/**
 * NoteToTask - Icon Helper
 * Shared icon logic for tree items to avoid duplication.
 */
import * as vscode from "vscode";

/**
 * Returns the appropriate VS Code ThemeIcon for the given tag type.
 * Used by TodoTreeItem, TagTreeItem, and any future tree items.
 *
 * @param tag - The tag value: UX, DEV, or null
 * @returns A ThemeIcon with the appropriate icon and color
 */
export function getIconForTag(tag: "UX" | "DEV" | null): vscode.ThemeIcon {
  switch (tag) {
    case "UX":
      return new vscode.ThemeIcon(
        "paintcan",
        new vscode.ThemeColor("charts.purple"),
      );
    case "DEV":
      return new vscode.ThemeIcon("code", new vscode.ThemeColor("charts.blue"));
    default:
      return new vscode.ThemeIcon(
        "circle-outline",
        new vscode.ThemeColor("charts.yellow"),
      );
  }
}
