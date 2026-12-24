// The one type tools/ needs from Claude Code's `claude-code` module (shared/theme.tsx imports
// it). The module's types ship inside Claude Code, not as files, so tools/typecheck.sh uses
// this copy of the declaration, kept as Claude Code declares it.
declare module 'claude-code' {
  export type PluginOptions = Readonly<Record<string, string | number | boolean | readonly string[]>>
}
