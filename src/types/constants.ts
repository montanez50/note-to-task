/**
 * NoteToTask - Constants
 * Shared constants used across the extension.
 */
import { TagConfig, CommentStyle } from "./index";

/**
 * Default built-in tags with their display configuration.
 * Users can add more tags via settings but these are always available.
 */
export const DEFAULT_TAGS: TagConfig[] = [
  { name: "DEV", color: "charts.blue", icon: "code" },
  { name: "UX", color: "charts.purple", icon: "paintcan" },
  { name: "BUG", color: "charts.red", icon: "bug" },
  { name: "FIXME", color: "charts.orange", icon: "warning" },
  { name: "HACK", color: "charts.yellow", icon: "tools" },
  { name: "PERF", color: "charts.green", icon: "dashboard" },
];

/**
 * Default keywords that trigger TODO detection.
 * "FIXME" acts as both a keyword and an implicit tag.
 */
export const DEFAULT_KEYWORDS: string[] = ["TODO", "FIXME"];

/**
 * Default comment styles for multi-language support.
 * Each style defines a regex pattern to match the comment prefix.
 */
export const DEFAULT_COMMENT_STYLES: CommentStyle[] = [
  {
    id: "line-double-slash",
    pattern: "\\/\\/",
    label: "// (JS, TS, Java, Go, C, C++, Rust, Swift, Kotlin)",
  },
  {
    id: "line-hash",
    pattern: "#",
    label: "# (Python, Ruby, Bash, YAML)",
  },
  {
    id: "block-c-style",
    pattern: "\\/\\*+\\s?",
    label: "/* (CSS, SQL, C)",
  },
  {
    id: "block-html",
    pattern: "<!--\\s?",
    label: "<!-- (HTML, XML, SVG)",
  },
  {
    id: "line-double-dash",
    pattern: "--",
    label: "-- (Lua, SQL, Haskell)",
  },
  {
    id: "block-python-docstring",
    pattern: '"""\\s?',
    label: '""" (Python docstrings)',
  },
];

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
 * Default glob pattern for supported source code file extensions.
 * Includes extensions for all supported comment styles.
 */
export const DEFAULT_INCLUDE_PATTERN =
  "**/*.{ts,tsx,js,jsx,vue,svelte,py,rb,java,go,rs,c,cpp,h,hpp,cs,php,swift,kt,scala,dart,astro,html,xml,svg,css,scss,less,sql,lua,hs,yaml,yml,sh,bash}";
