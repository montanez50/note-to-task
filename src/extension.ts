/**
 * NoteToTask - VS Code Extension Entry Point
 * Main extension module that registers all commands, views, and event handlers.
 */
import * as vscode from "vscode";
import { TodoTreeDataProvider } from "./todoProvider";
import { TodoTask, ViewMode } from "./types";
import { debounce, generateTrelloCsv } from "./todoScanner";

// TODO This is a test TODO without a tag
// TODO [UX] This is a test UX task - improve user interface
// TODO [DEV] This is a test DEV task - refactor code

/**
 * Debounce delay in milliseconds for workspace scanning.
 * Prevents excessive scanning during rapid file changes.
 */
const SCAN_DEBOUNCE_DELAY = 500;

/**
 * Activates the NoteToTask extension.
 * Called by VS Code when the extension is first activated.
 *
 * @param context - Extension context for registering subscriptions
 */
export function activate(context: vscode.ExtensionContext): void {
  console.log("NoteToTask: Extension is now active!");

  // Create the TreeDataProvider for the TODO list
  const todoProvider = new TodoTreeDataProvider();

  // Register the TreeView with VS Code
  const treeView = vscode.window.createTreeView("notetotask-list", {
    treeDataProvider: todoProvider,
    showCollapseAll: true,
  });

  // ============================================
  // TODO Highlighting Decorations
  // ============================================

  // Decoration type for [DEV] TODOs - Blue
  const devDecorationType = vscode.window.createTextEditorDecorationType({
    backgroundColor: "rgba(59, 130, 246, 0.2)",
    borderRadius: "3px",
    overviewRulerColor: "rgba(59, 130, 246, 0.8)",
    overviewRulerLane: vscode.OverviewRulerLane.Right,
    light: {
      color: "#1d4ed8",
    },
    dark: {
      color: "#93c5fd",
    },
  });

  // Decoration type for [UX] TODOs - Purple
  const uxDecorationType = vscode.window.createTextEditorDecorationType({
    backgroundColor: "rgba(168, 85, 247, 0.2)",
    borderRadius: "3px",
    overviewRulerColor: "rgba(168, 85, 247, 0.8)",
    overviewRulerLane: vscode.OverviewRulerLane.Right,
    light: {
      color: "#7c3aed",
    },
    dark: {
      color: "#c4b5fd",
    },
  });

  // Decoration type for untagged TODOs - Yellow/Orange
  const defaultDecorationType = vscode.window.createTextEditorDecorationType({
    backgroundColor: "rgba(245, 158, 11, 0.2)",
    borderRadius: "3px",
    overviewRulerColor: "rgba(245, 158, 11, 0.8)",
    overviewRulerLane: vscode.OverviewRulerLane.Right,
    light: {
      color: "#b45309",
    },
    dark: {
      color: "#fcd34d",
    },
  });

  /**
   * Updates the TODO decorations in the active text editor.
   */
  function updateDecorations(editor: vscode.TextEditor | undefined): void {
    if (!editor) {
      return;
    }

    const text = editor.document.getText();
    const devDecorations: vscode.DecorationOptions[] = [];
    const uxDecorations: vscode.DecorationOptions[] = [];
    const defaultDecorations: vscode.DecorationOptions[] = [];

    // Regex to match TODO comments with optional tags
    const todoPattern = /\/\/\s*TODO:?\s*(?:\[(UX|DEV)\])?\s*.*/gi;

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

    editor.setDecorations(devDecorationType, devDecorations);
    editor.setDecorations(uxDecorationType, uxDecorations);
    editor.setDecorations(defaultDecorationType, defaultDecorations);
  }

  // Create a debounced refresh function to avoid excessive scanning
  const debouncedRefresh = debounce(() => {
    todoProvider.refresh();
  }, SCAN_DEBOUNCE_DELAY);

  // Debounced decoration update
  const debouncedUpdateDecorations = debounce(() => {
    updateDecorations(vscode.window.activeTextEditor);
  }, 100);

  // ============================================
  // Event Handlers for automatic refresh
  // ============================================

  // Refresh on file save
  const onSaveDisposable = vscode.workspace.onDidSaveTextDocument(() => {
    debouncedRefresh();
    debouncedUpdateDecorations();
  });

  // Refresh when active editor changes
  const onEditorChangeDisposable = vscode.window.onDidChangeActiveTextEditor(
    (editor) => {
      debouncedRefresh();
      updateDecorations(editor);
    },
  );

  // Update decorations when document text changes
  const onTextChangeDisposable = vscode.workspace.onDidChangeTextDocument(
    (event) => {
      if (
        vscode.window.activeTextEditor &&
        event.document === vscode.window.activeTextEditor.document
      ) {
        debouncedUpdateDecorations();
      }
    },
  );

  // Initial decoration update
  updateDecorations(vscode.window.activeTextEditor);

  // ============================================
  // Commands
  // ============================================

  // Command: Manual refresh of the TODO list
  const refreshCommand = vscode.commands.registerCommand(
    "notetotask.refresh",
    () => {
      todoProvider.refresh();
      vscode.window.showInformationMessage(
        "NoteToTask: Refreshing TODO list...",
      );
    },
  );

  // Command: Navigate to a specific TODO in the editor
  const goToTodoCommand = vscode.commands.registerCommand(
    "notetotask.goToTodo",
    async (task: TodoTask) => {
      try {
        // Open the file
        const document = await vscode.workspace.openTextDocument(task.filePath);

        // Create a range for the line (0-based line index)
        const lineIndex = task.lineNumber - 1;
        const line = document.lineAt(lineIndex);
        const range = new vscode.Range(
          lineIndex,
          0,
          lineIndex,
          line.text.length,
        );

        // Show the document and reveal the range
        await vscode.window.showTextDocument(document, {
          selection: range,
          preserveFocus: false,
        });
      } catch (error) {
        console.error("NoteToTask: Error navigating to TODO:", error);
        vscode.window.showErrorMessage(
          `NoteToTask: Could not open ${task.filePath}`,
        );
      }
    },
  );

  // Command: Change view mode
  const setViewModeCommand = vscode.commands.registerCommand(
    "notetotask.setViewMode",
    async () => {
      const currentMode = todoProvider.getViewMode();

      const options: Array<{
        label: string;
        description: string;
        mode: ViewMode;
      }> = [
        {
          label: "$(file-code) Por Archivo",
          description:
            currentMode === "file"
              ? "$(check) Actual"
              : "Agrupa TODOs por archivo",
          mode: "file",
        },
        {
          label: "$(tag) Por Categoría",
          description:
            currentMode === "tag"
              ? "$(check) Actual"
              : "Agrupa TODOs por etiqueta [DEV], [UX]",
          mode: "tag",
        },
        {
          label: "$(list-tree) Híbrido",
          description:
            currentMode === "hybrid"
              ? "$(check) Actual"
              : "Categoría → Archivo → TODOs",
          mode: "hybrid",
        },
      ];

      const selected = await vscode.window.showQuickPick(options, {
        placeHolder: "Selecciona el modo de visualización",
        title: "NoteToTask: Modo de Vista",
      });

      if (selected) {
        todoProvider.setViewMode(selected.mode);
      }
    },
  );

  // Command: Export TODOs to Trello-compatible CSV
  const exportCommand = vscode.commands.registerCommand(
    "notetotask.exportToTrello",
    async () => {
      const tasks = todoProvider.getTasks();

      if (tasks.length === 0) {
        vscode.window.showWarningMessage(
          "NoteToTask: No TODOs found to export.",
        );
        return;
      }

      // Get workspace folder for saving the CSV
      const workspaceFolders = vscode.workspace.workspaceFolders;
      if (!workspaceFolders || workspaceFolders.length === 0) {
        vscode.window.showErrorMessage("NoteToTask: No workspace folder open.");
        return;
      }

      const workspaceRoot = workspaceFolders[0].uri;
      const csvUri = vscode.Uri.joinPath(workspaceRoot, "todo_export.csv");

      try {
        // Generate CSV content
        const csvContent = generateTrelloCsv(tasks);

        // Write to file
        const encoder = new TextEncoder();
        await vscode.workspace.fs.writeFile(csvUri, encoder.encode(csvContent));

        // Show success message with option to open the file
        const openAction = "Open File";
        const result = await vscode.window.showInformationMessage(
          `NoteToTask: Exported ${tasks.length} TODOs to todo_export.csv`,
          openAction,
        );

        if (result === openAction) {
          const doc = await vscode.workspace.openTextDocument(csvUri);
          await vscode.window.showTextDocument(doc);
        }
      } catch (error) {
        console.error("NoteToTask: Error exporting to CSV:", error);
        vscode.window.showErrorMessage(
          "NoteToTask: Failed to export TODOs to CSV.",
        );
      }
    },
  );

  // ============================================
  // Register all disposables
  // ============================================

  context.subscriptions.push(
    treeView,
    todoProvider,
    onSaveDisposable,
    onEditorChangeDisposable,
    onTextChangeDisposable,
    refreshCommand,
    goToTodoCommand,
    setViewModeCommand,
    exportCommand,
    devDecorationType,
    uxDecorationType,
    defaultDecorationType,
  );

  console.log("NoteToTask: All components registered successfully.");
}

/**
 * Deactivates the NoteToTask extension.
 * Called by VS Code when the extension is deactivated.
 */
export function deactivate(): void {
  console.log("NoteToTask: Extension deactivated.");
}
