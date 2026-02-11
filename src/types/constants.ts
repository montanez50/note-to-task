/**
 * NoteToTask - Constants
 * Shared constants used across the extension.
 */

/**
 * Regex pattern to match TODO comments with optional category tags.
 * Captures:
 *   - Group 1: Optional tag (UX or DEV)
 *   - Group 2: The TODO content/description (optional)
 *
 * Examples matched:
 *   // TODO Simple task
 *   // TODO: Task with colon
 *   // TODO [UX] Design the button
 *   // TODO [DEV] Refactor this function
 *   // TODO
 */
export const TODO_REGEX_GLOBAL = /\/\/\s*TODO:?\s*(?:\[(UX|DEV)\])?\s*(.*)/gi;
export const TODO_REGEX_SINGLE = /\/\/\s*TODO:?\s*(?:\[(UX|DEV)\])?\s*(.*)/i;

/**
 * Debounce delay in milliseconds for workspace scanning.
 * Prevents excessive scanning during rapid file changes.
 */
export const SCAN_DEBOUNCE_DELAY = 500;

/**
 * Debounce delay in milliseconds for decoration updates.
 */
export const DECORATION_DEBOUNCE_DELAY = 100;

/**
 * Default folders/patterns to exclude from scanning.
 * These are always excluded regardless of user settings.
 */
export const DEFAULT_EXCLUDES = [
  "**/node_modules/**",
  "**/vendor/**",
  "**/dist/**",
  "**/build/**",
  "**/out/**",
  "**/.git/**",
  "**/.vscode/**",
  "**/.next/**",
  "**/.nuxt/**",
  "**/coverage/**",
  "**/__pycache__/**",
  "**/venv/**",
  "**/.env/**",
  "**/target/**",
  "**/bin/**",
  "**/obj/**",
  "**/public/**",
];

/**
 * Glob pattern for supported source code file extensions.
 */
export const INCLUDE_PATTERN =
  "**/*.{ts,tsx,js,jsx,vue,svelte,py,rb,java,go,rs,c,cpp,h,hpp,cs,php,swift,kt,scala,dart,astro}";
