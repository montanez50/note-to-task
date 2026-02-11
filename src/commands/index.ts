/**
 * NoteToTask - Command Registrations
 * Factory function that registers all extension commands.
 */
import * as vscode from "vscode";
import { TodoTreeDataProvider } from "../tree/TodoTreeDataProvider";
import { TodoTask, ViewMode } from "../types";
import { generateTrelloCsv } from "../export/trelloCsvExporter";

/**
 * Registers all NoteToTask commands and returns their disposables.
 *
 * @param todoProvider - The TreeDataProvider instance
 * @returns Array of Disposables for all registered commands
 */
export function registerAllCommands(
  todoProvider: TodoTreeDataProvider,
): vscode.Disposable[] {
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
              : "Agrupa TODOs por etiqueta [DEV], [UX], [BUG]...",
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

  // Command: Focus the NoteToTask panel (used by status bar click)
  const focusPanelCommand = vscode.commands.registerCommand(
    "notetotask.focusPanel",
    () => {
      vscode.commands.executeCommand("notetotask-list.focus");
    },
  );

  return [
    refreshCommand,
    goToTodoCommand,
    setViewModeCommand,
    exportCommand,
    focusPanelCommand,
  ];
}
