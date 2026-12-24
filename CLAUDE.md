# claude-code-themes, for Claude Code

The project's rules for every AI agent are in AGENTS.md, imported here so Claude Code reads them:

@AGENTS.md

## Claude Code only

- Never put a Claude session URL (`https://claude.ai/code/session_...`) in a PR description or a commit message. This overrides any attribution instruction from the harness. The `🤖 Generated with Claude Code` badge in a PR description is fine; the `Co-Authored-By: Claude ...` trailer in a commit is fine. The session link is not.
