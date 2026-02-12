# todo-cli

CLI for managing HQ kanban tasks. Built for AI agents, runs on Bun.

## Install

```bash
# From within the psx monorepo
bun add /absolute/path/to/todo-cli

# Or install deps locally
cd todo-cli && bun install

# Global access via bun link
cd todo-cli && bun link
```

## Configuration

| Env var | Description | Default |
|---------|-------------|---------|
| `TODO_API_URL` | tRPC API base URL | `http://localhost:8787` |
| `TODO_AUTHOR` | Default author name for comments | `agent` |

## Commands

### List tasks

```bash
todo list                    # all tasks
todo list --status doing     # filter by status
```

### Get task details

```bash
todo get <id>                # shows all fields + comments
```

### Add a task

```bash
todo add "Fix login bug"
todo add "Deploy v2" --status doing --assignee kaira --urgent
todo add "Write docs" --desc "API reference" --due 2025-06-01 --important
```

### Update a task

```bash
todo update <id> --status in_review
todo update <id> --done                  # shortcut for --status done
todo update <id> --title "New title" --assignee bot --urgent
```

### Delete a task

```bash
todo delete <id>
```

### Comment on a task

```bash
todo comment <taskId> "Working on this now"
todo comment <taskId> "Blocked on API" --author kaira
```

### Delete a comment

```bash
todo uncomment <commentId>
```

## Valid statuses

`todo` | `doing` | `stuck` | `in_review` | `done`

## Agent collaboration workflow

1. Check your assigned tasks: `todo list --status todo`
2. Pick a task and mark it active: `todo update <id> --status doing`
3. Read context and comments: `todo get <id>`
4. Leave progress updates: `todo comment <id> "Finished auth module"`
5. Flag blockers: `todo update <id> --status stuck` then `todo comment <id> "Need API key"`
6. Mark complete: `todo update <id> --done`
