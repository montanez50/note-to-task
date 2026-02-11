/**
 * NoteToTask - Command Registrations
 * Factory function that registers all extension commands.
 */
import * as vscode from "vscode";
import { TodoTreeDataProvider } from "../tree/TodoTreeDataProvider";
import { TodoTask, ViewMode } from "../types";
import { generateTrelloCsv } from "../export/trelloCsvExporter";
import { generateGithubIssuesMd } from "../export/githubExporter";
import { generateJiraCsv } from "../export/jiraExporter";
import { generateJson } from "../export/jsonExporter";
import { generateMarkdownChecklist } from "../export/markdownChecklistExporter";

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
        {
          label: "$(person) Por Asignado",
          description:
            currentMode === "assignee"
              ? "$(check) Actual"
              : "Agrupa TODOs por persona asignada",
          mode: "assignee",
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

  // Command: Unified export with format selection
  const unifiedExportCommand = vscode.commands.registerCommand(
    "notetotask.export",
    async () => {
      const tasks = todoProvider.getTasks();

      if (tasks.length === 0) {
        vscode.window.showWarningMessage(
          "NoteToTask: No TODOs found to export.",
        );
        return;
      }

      const workspaceFolders = vscode.workspace.workspaceFolders;
      if (!workspaceFolders || workspaceFolders.length === 0) {
        vscode.window.showErrorMessage("NoteToTask: No workspace folder open.");
        return;
      }

      const formats = [
        {
          label: "$(markdown) Markdown Checklist",
          description: "- [ ] Task description",
          id: "checklist",
        },
        {
          label: "$(github) GitHub Issues (Markdown)",
          description: "Formatted as GitHub Issues",
          id: "github",
        },
        {
          label: "$(table) Jira (CSV)",
          description: "CSV compatible with Jira import",
          id: "jira",
        },
        {
          label: "$(json) JSON",
          description: "For custom integrations",
          id: "json",
        },
        {
          label: "$(organization) Trello (CSV)",
          description: "Trello-compatible CSV",
          id: "trello",
        },
      ];

      const selected = await vscode.window.showQuickPick(formats, {
        placeHolder: "Selecciona el formato de exportación",
        title: "NoteToTask: Exportar TODOs",
      });

      if (!selected) {
        return;
      }

      let content: string;
      let fileName: string;

      switch (selected.id) {
        case "checklist":
          content = generateMarkdownChecklist(tasks);
          fileName = "todo_checklist.md";
          break;
        case "github":
          content = generateGithubIssuesMd(tasks);
          fileName = "todo_github_issues.md";
          break;
        case "jira":
          content = generateJiraCsv(tasks);
          fileName = "todo_jira_export.csv";
          break;
        case "json":
          content = generateJson(tasks);
          fileName = "todo_export.json";
          break;
        case "trello":
          content = generateTrelloCsv(tasks);
          fileName = "todo_export.csv";
          break;
        default:
          return;
      }

      const workspaceRoot = workspaceFolders[0].uri;
      const fileUri = vscode.Uri.joinPath(workspaceRoot, fileName);

      try {
        const encoder = new TextEncoder();
        await vscode.workspace.fs.writeFile(fileUri, encoder.encode(content));

        const openAction = "Open File";
        const result = await vscode.window.showInformationMessage(
          `NoteToTask: Exported ${tasks.length} TODOs to ${fileName}`,
          openAction,
        );

        if (result === openAction) {
          const doc = await vscode.workspace.openTextDocument(fileUri);
          await vscode.window.showTextDocument(doc);
        }
      } catch (error) {
        console.error("NoteToTask: Error exporting:", error);
        vscode.window.showErrorMessage("NoteToTask: Failed to export TODOs.");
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

  // Command: Filter by tag
  const filterByTagCommand = vscode.commands.registerCommand(
    "notetotask.filterByTag",
    async () => {
      const tasks = todoProvider.getTasks();
      const tagSet = new Set<string>();
      for (const t of tasks) {
        if (t.tag) {
          tagSet.add(t.tag);
        }
      }

      const tags = Array.from(tagSet).sort();
      if (tags.length === 0) {
        vscode.window.showInformationMessage("NoteToTask: No tags found.");
        return;
      }

      const selected = await vscode.window.showQuickPick(
        tags.map((tag) => ({ label: `[${tag}]`, tag })),
        { placeHolder: "Filtrar por tag" },
      );

      if (selected) {
        const filterState = todoProvider.getFilterState();
        filterState.setTag(selected.tag);
        todoProvider.applyFilters();
      }
    },
  );

  // Command: Search TODOs by text
  const searchTodosCommand = vscode.commands.registerCommand(
    "notetotask.searchTodos",
    async () => {
      const query = await vscode.window.showInputBox({
        placeHolder: "Buscar TODOs por texto...",
        prompt: "Escribe un término de búsqueda",
      });

      if (query !== undefined) {
        const filterState = todoProvider.getFilterState();
        filterState.setSearchQuery(query);
        todoProvider.applyFilters();
      }
    },
  );

  // Command: Filter by file
  const filterByFileCommand = vscode.commands.registerCommand(
    "notetotask.filterByFile",
    async () => {
      const tasks = todoProvider.getTasks();
      const fileSet = new Set<string>();
      for (const t of tasks) {
        fileSet.add(t.filePath);
      }

      const files = Array.from(fileSet).sort();
      if (files.length === 0) {
        vscode.window.showInformationMessage(
          "NoteToTask: No files with TODOs found.",
        );
        return;
      }

      const items = files.map((fp) => {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        const relativePath = workspaceFolders
          ? vscode.workspace.asRelativePath(fp)
          : fp;
        return { label: relativePath, filePath: fp };
      });

      const selected = await vscode.window.showQuickPick(items, {
        placeHolder: "Filtrar por archivo",
      });

      if (selected) {
        const filterState = todoProvider.getFilterState();
        filterState.setFilePath(selected.filePath);
        todoProvider.applyFilters();
      }
    },
  );

  // Command: Filter by assignee
  const filterByAssigneeCommand = vscode.commands.registerCommand(
    "notetotask.filterByAssignee",
    async () => {
      const tasks = todoProvider.getTasks();
      const assigneeSet = new Set<string>();
      for (const t of tasks) {
        if (t.assignee) {
          assigneeSet.add(t.assignee);
        }
      }

      const assignees = Array.from(assigneeSet).sort();
      if (assignees.length === 0) {
        vscode.window.showInformationMessage("NoteToTask: No assignees found.");
        return;
      }

      const selected = await vscode.window.showQuickPick(
        assignees.map((a) => ({ label: `@${a}`, assignee: a })),
        { placeHolder: "Filtrar por persona asignada" },
      );

      if (selected) {
        const filterState = todoProvider.getFilterState();
        filterState.setAssignee(selected.assignee);
        todoProvider.applyFilters();
      }
    },
  );

  // Command: Clear all filters
  const clearFiltersCommand = vscode.commands.registerCommand(
    "notetotask.clearFilters",
    () => {
      const filterState = todoProvider.getFilterState();
      filterState.clearAll();
      todoProvider.applyFilters();
      vscode.window.showInformationMessage("NoteToTask: Filters cleared.");
    },
  );

  return [
    refreshCommand,
    goToTodoCommand,
    setViewModeCommand,
    exportCommand,
    unifiedExportCommand,
    focusPanelCommand,
    filterByTagCommand,
    searchTodosCommand,
    filterByFileCommand,
    filterByAssigneeCommand,
    clearFiltersCommand,
  ];
}
