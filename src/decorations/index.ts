/**
 * NoteToTask - Decoration Manager
 * Handles TODO comment highlighting in the editor.
 */
import * as vscode from "vscode";
import { TODO_REGEX_GLOBAL } from "../types/constants";

/**
 * Creates the decoration types for TODO highlighting.
 */
function createDecorationTypes() {
  // Decoration type for [DEV] TODOs - Blue
  const dev = vscode.window.createTextEditorDecorationType({
    backgroundColor: "rgba(59, 130, 246, 0.2)",
    borderRadius: "3px",
    overviewRulerColor: "rgba(59, 130, 246, 0.8)",
    overviewRulerLane: vscode.OverviewRulerLane.Right,
    light: { color: "#1d4ed8" },
    dark: { color: "#93c5fd" },
  });

  // Decoration type for [UX] TODOs - Purple
  const ux = vscode.window.createTextEditorDecorationType({
    backgroundColor: "rgba(168, 85, 247, 0.2)",
    borderRadius: "3px",
    overviewRulerColor: "rgba(168, 85, 247, 0.8)",
    overviewRulerLane: vscode.OverviewRulerLane.Right,
    light: { color: "#7c3aed" },
    dark: { color: "#c4b5fd" },
  });

  // Decoration type for untagged TODOs - Yellow/Orange
  const defaultType = vscode.window.createTextEditorDecorationType({
    backgroundColor: "rgba(245, 158, 11, 0.2)",
    borderRadius: "3px",
    overviewRulerColor: "rgba(245, 158, 11, 0.8)",
    overviewRulerLane: vscode.OverviewRulerLane.Right,
    light: { color: "#b45309" },
    dark: { color: "#fcd34d" },
  });

  return { dev, ux, defaultType };
}

/**
 * Updates the TODO decorations in the given text editor.
 */
function updateEditorDecorations(
  editor: vscode.TextEditor,
  decorationTypes: ReturnType<typeof createDecorationTypes>,
): void {
  const text = editor.document.getText();
  const devDecorations: vscode.DecorationOptions[] = [];
  const uxDecorations: vscode.DecorationOptions[] = [];
  const defaultDecorations: vscode.DecorationOptions[] = [];

  // Use a fresh regex instance per call to avoid global flag state issues
  const todoPattern = new RegExp(TODO_REGEX_GLOBAL.source, "gi");

  let match;
  while ((match = todoPattern.exec(text)) !== null) {
    const startPos = editor.document.positionAt(match.index);
    const endPos = editor.document.positionAt(match.index + match[0].length);
    const range = new vscode.Range(startPos, endPos);

    const tag = match[1]?.toUpperCase();
    const decoration: vscode.DecorationOptions = { range };

    if (tag === "DEV") {
      devDecorations.push(decoration);
    } else if (tag === "UX") {
      uxDecorations.push(decoration);
    } else {
      defaultDecorations.push(decoration);
    }
  }

  editor.setDecorations(decorationTypes.dev, devDecorations);
  editor.setDecorations(decorationTypes.ux, uxDecorations);
  editor.setDecorations(decorationTypes.defaultType, defaultDecorations);
}

/**
 * Creates and returns a decoration manager that handles TODO highlighting.
 * Returns a Disposable that cleans up all decoration types.
 *
 * @param debouncedRefresh - A debounced function to trigger provider refresh
 * @returns An object with update/dispose methods and the disposable decoration types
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
  return vscode.Disposable.from(
    onSave,
    onEditorChange,
    onTextChange,
    decorationTypes.dev,
    decorationTypes.ux,
    decorationTypes.defaultType,
  );
}
