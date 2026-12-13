# Agent files

The three kinds of run the director starts. Each file is a Claude Code agent definition: the standing
rules as the agent's own instructions, no tool for starting further agents, and for cards a smaller
context window.

| File | Used for | Window |
|---|---|---|
| `studio-lead.md` | survey, cut and review runs | inherits the chat's (200K) |
| `studio-core.md` | core work orders | inherits the chat's (200K) |
| `studio-card.md` | content cards | 100K |

Installed by copying into the shared folder, where every director chat starts:

    mkdir -p /Users/yaoderek/conductor/workspaces/littlecity/prague/.claude/agents
    cp docs/studio/agents/studio-*.md /Users/yaoderek/conductor/workspaces/littlecity/prague/.claude/agents/

The copies are untracked there and listed in the repository's `.git/info/exclude`. Edit the files here,
then copy again. Start a run with `subagent_type: studio-core` (or `-lead`, `-card`) and the model the
order names; the model given at the call wins.

What was found (Claude Code 2.1.332, 2026-12-13):
- An agent file's `autoCompactWindow` (100000 at least) only lowers the window a sub-agent would inherit.
  It does nothing for the main chat.
- The main chat's window comes from settings. A project setting in the shared folder would raise it for
  every chat there, and `/autocompact <tokens>` saves it per model for every project. Nothing raises it
  for one chat only, so the director stays at the global 200K and keeps its state in `BOARD.md`.
- Agent files are read when a chat starts. A chat that was already open when they were installed does not
  see them (tried 2026-12-13: "Agent type 'studio-card' not found"). Until the director chat is restarted,
  start runs as `general-purpose` and paste the rules from the file's body into the brief; a new director
  chat opened in `prague` gets the three types. Check with a one-line run before relying on them.
