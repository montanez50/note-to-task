/**
 * NoteToTask - Decoration Manager
 * Handles TODO comment highlighting in the editor.
 * Dynamically creates decoration types based on configured tags.
 */
import * as vscode from "vscode";
import { getCustomTags, getKeywords } from "../config";
import { buildTodoRegex } from "../scanner/commentPatterns";
import { TagConfig } from "../types";

/**
 * Converts a ThemeColor ID to an approximate RGBA string for backgrounds.
 * Since VS Code doesn't expose theme color values, we use a curated palette.
 */
function getColorRgba(themeColorId: string): {
  bg: string;
  ruler: string;
  light: string;
  dark: string;
} {
  const palette: Record<
    string,
    { bg: string; ruler: string; light: string; dark: string }
  > = {
    "charts.blue": {
      bg: "rgba(59, 130, 246, 0.2)",
      ruler: "rgba(59, 130, 246, 0.8)",
      light: "#1d4ed8",
      dark: "#93c5fd",
    },
    "charts.purple": {
      bg: "rgba(168, 85, 247, 0.2)",
      ruler: "rgba(168, 85, 247, 0.8)",
      light: "#7c3aed",
      dark: "#c4b5fd",
    },
    "charts.red": {
      bg: "rgba(239, 68, 68, 0.2)",
      ruler: "rgba(239, 68, 68, 0.8)",
      light: "#dc2626",
      dark: "#fca5a5",
    },
    "charts.orange": {
      bg: "rgba(245, 158, 11, 0.2)",
      ruler: "rgba(245, 158, 11, 0.8)",
      light: "#b45309",
      dark: "#fcd34d",
    },
    "charts.yellow": {
      bg: "rgba(234, 179, 8, 0.2)",
      ruler: "rgba(234, 179, 8, 0.8)",
      light: "#a16207",
      dark: "#fde047",
    },
    "charts.green": {
      bg: "rgba(34, 197, 94, 0.2)",
      ruler: "rgba(34, 197, 94, 0.8)",
      light: "#15803d",
      dark: "#86efac",
    },
    "charts.foreground": {
      bg: "rgba(156, 163, 175, 0.2)",
      ruler: "rgba(156, 163, 175, 0.8)",
      light: "#4b5563",
      dark: "#d1d5db",
    },
  };

  return palette[themeColorId] || palette["charts.foreground"];
}

/**
 * Creates decoration types dynamically from the configured tags.
 * Returns a Map of tag name → decoration type, plus a "default" entry.
 */
function createDecorationTypes(): Map<string, vscode.TextEditorDecorationType> {
  const tags = getCustomTags();
  const decorations = new Map<string, vscode.TextEditorDecorationType>();

  for (const tag of tags) {
    const colors = getColorRgba(tag.color);
    decorations.set(
      tag.name.toUpperCase(),
      vscode.window.createTextEditorDecorationType({
        backgroundColor: colors.bg,
        borderRadius: "3px",
        overviewRulerColor: colors.ruler,
        overviewRulerLane: vscode.OverviewRulerLane.Right,
        light: { color: colors.light },
        dark: { color: colors.dark },
      }),
    );
  }

  // Default decoration for untagged TODOs
  const defaultColors = getColorRgba("charts.orange");
  decorations.set(
    "__default__",
    vscode.window.createTextEditorDecorationType({
      backgroundColor: defaultColors.bg,
      borderRadius: "3px",
      overviewRulerColor: defaultColors.ruler,
      overviewRulerLane: vscode.OverviewRulerLane.Right,
      light: { color: defaultColors.light },
      dark: { color: defaultColors.dark },
    }),
  );

  return decorations;
}

/**
 * Updates the TODO decorations in the given text editor.
 */
function updateEditorDecorations(
  editor: vscode.TextEditor,
  decorationTypes: Map<string, vscode.TextEditorDecorationType>,
): void {
  const text = editor.document.getText();

  // Build a map of tag → ranges
  const decorationRanges = new Map<string, vscode.DecorationOptions[]>();
  for (const key of decorationTypes.keys()) {
    decorationRanges.set(key, []);
  }

  // Use a fresh regex instance with global flag
  const todoPattern = buildTodoRegex("gi");

  let match;
  while ((match = todoPattern.exec(text)) !== null) {
    const startPos = editor.document.positionAt(match.index);
    const endPos = editor.document.positionAt(match.index + match[0].length);
    const range = new vscode.Range(startPos, endPos);
    const decoration: vscode.DecorationOptions = { range };

    const tag = match[1]?.toUpperCase();

    if (tag && decorationRanges.has(tag)) {
      decorationRanges.get(tag)!.push(decoration);
    } else if (!tag) {
      // Check if a non-TODO keyword was used (implicit tag)
      // For simplicity, check if the match contains a keyword other than TODO
      let implicitTag: string | null = null;
      const keywords = getKeywords();
      for (const kw of keywords) {
        if (kw.toUpperCase() === "TODO") {
          continue;
        }
        const kwRegex = new RegExp(`\\b${kw}\\b`, "i");
        if (kwRegex.test(match[0])) {
          implicitTag = kw.toUpperCase();
          break;
        }
      }

      if (implicitTag && decorationRanges.has(implicitTag)) {
        decorationRanges.get(implicitTag)!.push(decoration);
      } else {
        decorationRanges.get("__default__")!.push(decoration);
      }
    } else {
      // Tag exists but has no specific decoration → use default
      decorationRanges.get("__default__")!.push(decoration);
    }
  }

  // Apply all decoration types
  for (const [key, decorationType] of decorationTypes) {
    editor.setDecorations(decorationType, decorationRanges.get(key) || []);
  }
}

/**
 * Creates and returns a decoration manager that handles TODO highlighting.
 * Returns a Disposable that cleans up all decoration types.
 *
 * @param debouncedRefresh - A debounced function to trigger provider refresh
 * @returns A Disposable that manages the decoration lifecycle
 */
export function createDecorationManager(
  debouncedRefresh: () => void,
): vscode.Disposable {
  const decorationTypes = createDecorationTypes();

  /**
   * Updates decorations for the given editor (or active editor if undefined).
   */
  function updateDecorations(editor: vscode.TextEditor | undefined): void {
    if (!editor) {
      return;
    }
    updateEditorDecorations(editor, decorationTypes);
  }

  // Debounced decoration update
  let decorationTimeout: NodeJS.Timeout | undefined;
  function debouncedUpdateDecorations(): void {
    if (decorationTimeout) {
      clearTimeout(decorationTimeout);
    }
    decorationTimeout = setTimeout(() => {
      updateDecorations(vscode.window.activeTextEditor);
    }, 100);
  }

  // Event handlers
  const onSave = vscode.workspace.onDidSaveTextDocument(() => {
    debouncedRefresh();
    debouncedUpdateDecorations();
  });

  const onEditorChange = vscode.window.onDidChangeActiveTextEditor((editor) => {
    debouncedRefresh();
    updateDecorations(editor);
  });

  const onTextChange = vscode.workspace.onDidChangeTextDocument((event) => {
    if (
      vscode.window.activeTextEditor &&
      event.document === vscode.window.activeTextEditor.document
    ) {
      debouncedUpdateDecorations();
    }
  });

  // Initial decoration update
  updateDecorations(vscode.window.activeTextEditor);

  // Return a composite disposable
  const allDisposables: vscode.Disposable[] = [
    onSave,
    onEditorChange,
    onTextChange,
  ];
  for (const dt of decorationTypes.values()) {
    allDisposables.push(dt);
  }

  return vscode.Disposable.from(...allDisposables);
}
