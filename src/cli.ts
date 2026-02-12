#!/usr/bin/env bun

import { query, mutate } from "./api.js";

// ── Arg helpers ──────────────────────────────────────────────

const args = process.argv.slice(2);
const cmd = args[0] ?? "help";

function flag(name: string): string | undefined {
  const i = args.indexOf(`--${name}`);
  if (i === -1) return undefined;
  return args[i + 1];
}

function hasFlag(name: string): boolean {
  return args.includes(`--${name}`);
}

// ── Formatters ───────────────────────────────────────────────

function badges(t: any): string {
  const parts: string[] = [];
  if (t.urgent) parts.push("URGENT");
  if (t.important) parts.push("IMPORTANT");
  return parts.join(" ");
}

function fmtDate(d: unknown): string {
  if (!d) return "";
  if (d instanceof Date) return d.toLocaleDateString();
  return String(d);
}

function printTable(tasks: any[]) {
  if (tasks.length === 0) {
    console.log("No tasks found.");
    return;
  }
  const idWidth = Math.max(4, ...tasks.map((t) => t.id.length));
  const rows = tasks.map((t) => [
    t.id.padEnd(idWidth),
    t.status.padEnd(9),
    (t.title.length > 40 ? t.title.slice(0, 37) + "..." : t.title).padEnd(40),
    (t.assignee ?? "").padEnd(10),
    badges(t),
  ]);
  console.log(
    `${"ID".padEnd(idWidth)} STATUS    TITLE${" ".repeat(35)}ASSIGNEE   FLAGS`
  );
  console.log("-".repeat(idWidth + 72));
  for (const r of rows) console.log(r.join(" "));
}

function printTask(t: any) {
  const lines = [
    `id:          ${t.id}`,
    `title:       ${t.title}`,
    `status:      ${t.status}`,
    `description: ${t.description ?? "—"}`,
    `assignor:    ${t.assignor ?? "—"}`,
    `assignee:    ${t.assignee ?? "—"}`,
    `dueDate:     ${fmtDate(t.dueDate) || "—"}`,
    `urgent:      ${t.urgent}`,
    `important:   ${t.important}`,
    `created:     ${fmtDate(t.createdAt)}`,
    `updated:     ${fmtDate(t.updatedAt)}`,
  ];
  console.log(lines.join("\n"));

  if (t.comments && t.comments.length > 0) {
    console.log(`\n── Comments (${t.comments.length}) ──`);
    for (const c of t.comments) {
      console.log(`  [${fmtDate(c.createdAt)}] ${c.author}: ${c.content}  (id: ${c.id.slice(0, 8)})`);
    }
  }
}

function printUsage() {
  console.log(`todo-cli — manage HQ kanban tasks

Usage:
  todo list [--status <status>]
  todo get <id>
  todo add <title> [--desc <text>] [--status <s>] [--assignee <name>]
           [--assignor <name>] [--due <date>] [--urgent] [--important]
  todo update <id> [--title <text>] [--status <s>] [--assignee <name>]
              [--done] [--urgent] [--important]
  todo delete <id>
  todo comment <taskId> <message> [--author <name>]
  todo uncomment <commentId>
  todo help

Statuses: todo, doing, stuck, in_review, done

Environment:
  TODO_API_URL   API base URL (default: http://localhost:8787)
  TODO_AUTHOR    Default comment author (default: "agent")`);
}

// ── Commands ─────────────────────────────────────────────────

async function list() {
  const status = flag("status");
  const input = status ? { status } : undefined;
  const tasks = await query("task.list", input);
  printTable(tasks);
}

async function get() {
  const id = args[1];
  if (!id) {
    console.error("Usage: todo get <id>");
    process.exit(1);
  }
  const task = await query("task.get", { id });
  if (!task) {
    console.error(`Task ${id} not found.`);
    process.exit(1);
  }
  printTask(task);
}

async function add() {
  const title = args[1];
  if (!title) {
    console.error("Usage: todo add <title> [options]");
    process.exit(1);
  }
  const input: any = { title };
  const desc = flag("desc");
  const status = flag("status");
  const assignee = flag("assignee");
  const assignor = flag("assignor");
  const due = flag("due");
  if (desc) input.description = desc;
  if (status) input.status = status;
  if (assignee) input.assignee = assignee;
  if (assignor) input.assignor = assignor;
  if (due) input.dueDate = new Date(due);
  if (hasFlag("urgent")) input.urgent = true;
  if (hasFlag("important")) input.important = true;
  const task = await mutate("task.create", input);
  printTask(task);
}

async function update() {
  const id = args[1];
  if (!id) {
    console.error("Usage: todo update <id> [options]");
    process.exit(1);
  }
  const input: any = { id };
  const title = flag("title");
  const status = flag("status");
  const assignee = flag("assignee");
  if (title) input.title = title;
  if (status) input.status = status;
  if (assignee) input.assignee = assignee;
  if (hasFlag("done")) input.status = "done";
  if (hasFlag("urgent")) input.urgent = true;
  if (hasFlag("important")) input.important = true;
  const task = await mutate("task.update", input);
  printTask(task);
}

async function del() {
  const id = args[1];
  if (!id) {
    console.error("Usage: todo delete <id>");
    process.exit(1);
  }
  await mutate("task.delete", { id });
  console.log(`Deleted task ${id}`);
}

async function comment() {
  const taskId = args[1];
  const content = args[2];
  if (!taskId || !content) {
    console.error("Usage: todo comment <taskId> <message> [--author <name>]");
    process.exit(1);
  }
  const author =
    flag("author") || process.env.TODO_AUTHOR || "agent";
  const c = await mutate("task.comment.add", { taskId, author, content });
  console.log(`Comment ${c.id.slice(0, 8)} added by ${c.author}`);
}

async function uncomment() {
  const id = args[1];
  if (!id) {
    console.error("Usage: todo uncomment <commentId>");
    process.exit(1);
  }
  await mutate("task.comment.delete", { id });
  console.log(`Deleted comment ${id}`);
}

// ── Dispatch ─────────────────────────────────────────────────

const commands: Record<string, () => Promise<void>> = {
  list,
  get,
  add,
  update,
  delete: del,
  comment,
  uncomment,
};

const handler = commands[cmd];
if (!handler) {
  printUsage();
  process.exit(cmd === "help" ? 0 : 1);
}

try {
  await handler();
} catch (e: any) {
  console.error(`Error: ${e.message}`);
  process.exit(1);
}
