/**
 * NoteToTask - Icon Helper
 * Shared icon logic for tree items, dynamically resolved from configuration.
 */
import * as vscode from "vscode";
import { getCustomTags } from "../config";

/**
 * Returns the appropriate VS Code ThemeIcon for the given tag.
 * Looks up the tag in the configured tags to get icon and color.
 * Falls back to a default icon for unknown or null tags.
 *
 * @param tag - The tag value (e.g. "UX", "DEV", "BUG") or null
 * @returns A ThemeIcon with the appropriate icon and color
 */
export function getIconForTag(tag: string | null): vscode.ThemeIcon {
  if (!tag) {
    return new vscode.ThemeIcon(
      "circle-outline",
      new vscode.ThemeColor("charts.yellow"),
    );
  }

  const tags = getCustomTags();
  const tagConfig = tags.find(
    (t) => t.name.toUpperCase() === tag.toUpperCase(),
  );

  if (tagConfig) {
    return new vscode.ThemeIcon(
      tagConfig.icon,
      new vscode.ThemeColor(tagConfig.color),
    );
  }

  // Fallback for unknown tags
  return new vscode.ThemeIcon(
    "tag",
    new vscode.ThemeColor("charts.foreground"),
  );
}
