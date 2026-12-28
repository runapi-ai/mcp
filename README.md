<h1 align="center">RunAPI MCP Server</h1>

<p align="center">
  <strong>AI image generation, video generation, music creation, text-to-speech, prompt search, and model discovery — 160+ executable models across 4 modalities in one MCP server.</strong>
</p>

<p align="center">
  <sub>Works with Claude Code, Codex, Cursor, Windsurf, VS Code, Roo Code, and any MCP-compatible host.</sub>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@runapi.ai/mcp"><img src="https://img.shields.io/npm/v/%40runapi.ai/mcp?style=flat-square&color=blue" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-blue?style=flat-square" alt="Apache-2.0 license"></a>
  <img src="https://img.shields.io/badge/Type-MCP_Server-blue?style=flat-square" alt="MCP Server">
  <img src="https://img.shields.io/badge/Models-160+-green?style=flat-square" alt="160+ models">
  <a href="https://www.tensorblock.co/mcp/servers/github-runapi-ai-mcp-953c7c77"><img src="https://mcp-index.tensorblock.co/v1/servers/github-runapi-ai-mcp-953c7c77/badge.svg" alt="Indexed on TensorBlock MCP Index" /></a>
</p>

<p align="center">
  <a href="#quick-start">Quick Start</a> |
  <a href="#tools">Tools</a> |
  <a href="#examples">Examples</a> |
  <a href="#catalog-coverage">Catalog</a> |
  <a href="#platform-setup">Platforms</a>
</p>

---

## What Is This?

RunAPI MCP Server connects MCP-compatible coding tools to RunAPI.
It lets an assistant browse the RunAPI catalog, inspect model inputs, check current runtime pricing, create media tasks, poll task status, and check account balance.

The discovery tools work without an API key because they use the embedded build-time catalog.
Authenticated operations use the `login` tool, `runapi login`, `RUNAPI_API_KEY`, or shared RunAPI config.

This package is a pure client.
It does not run a local generation backend and only needs RunAPI sign-in for authenticated tools.

---

## Hosted MCP

Remote MCP clients can connect directly to:

```text
https://mcp.runapi.ai/mcp
```

No Node.js installation is required. Use OAuth when the client supports remote MCP authorization, or configure a RunAPI API key as the bearer credential. See the [Hosted MCP setup page](https://runapi.ai/mcp) for Cursor, Claude Desktop, VS Code, and Windsurf configurations.

Hosted MCP exposes the nine Business Tools documented below. Local Login remains available only in the Local MCP package.

---

## Quick Start

For Local MCP over stdio, install RunAPI with Claude Code's MCP command:

```bash
claude mcp add runapi -s user -- npx -y @runapi.ai/mcp
```

The scope flag controls where the MCP server is stored:

- `-s user`: global, available in all projects for your user.
- `-s project`: team-shared, written to `.mcp.json` in the current repo so it can be committed.

Use project scope when you want the whole team to share the same server config:

```bash
claude mcp add runapi -s project -- npx -y @runapi.ai/mcp
```

Compatibility fallback for non-Claude Code platforms or manual JSON config:

```json
{
  "mcpServers": {
    "runapi": {
      "command": "npx",
      "args": ["-y", "@runapi.ai/mcp"]
    }
  }
}
```

If your host needs a generated config file, use the legacy `init` command as a fallback:

```bash
npx @runapi.ai/mcp init claude
npx @runapi.ai/mcp init cursor
npx @runapi.ai/mcp init vscode
npx @runapi.ai/mcp init windsurf
npx @runapi.ai/mcp init roo
```

Catalog tools (including `search_prompts`, free with rate limits) work before sign-in.
For task creation, task status, and balance checks, ask your assistant to call the `login` tool. It opens a browser login and saves credentials to `~/.config/runapi/config.json`, the same file used by `runapi login`.
Headless and CI hosts can still set `RUNAPI_API_KEY` before starting the MCP host.

---

## Tools

| Tool | Auth | Purpose |
|---|---|---|
| `list_models` | No | List RunAPI models from the embedded catalog. Supports `modality`, `service`, and `action` filters. |
| `get_model_info` | No | Return service, action, modality, input constraints, and current runtime pricing for a model slug. Use `service` + `action` when a model appears in multiple endpoints. |
| `list_actions` | No | Group endpoint action names by modality. |
| `check_pricing` | No | Return current runtime pricing for a `service` + `action` + `model` combination. |
| `search_prompts` | Optional | Search reusable prompt examples by natural-language `q` (cross-language semantic and full-text relevance by default, or `sort: "newest"`), `modality`, `category` (a vocabulary slug or deprecated legacy value), `tags`, `has_image`, `runnable_by` (or compatibility alias `model`), and pagination. Each result returns `prompt` with default argument values filled in, the original `template`, ordered `variables` with `name` and `default`, grouped `categories` (`use`, `style`, `subject`), `media` with approved example images and videos in source order, and `endpoints` with ready-to-call `request_example` bodies. Reference images are not returned; videos use permanent `cdn.runapi.ai` URLs bound to their approved SHA-256. Free with rate limits: 20 requests/day without a key (up to 10 per call), 200 requests/day with an API key (up to 50 per call), and 10,000 requests/day for topped-up accounts (up to 100 per call). |
| `login` | No | Start browser login and save RunAPI credentials to shared local config. |
| `create_task` | Yes | Create a media task with a required caller-generated `idempotency_key`; wait for completion by default or return immediately with `wait: false`. |
| `get_task` | Yes | Fetch status and latest payload for an existing media task. |
| `check_balance` | Yes | Return account balance and spending metrics. |
| `report_bug` | Yes | Submit a bug report through RunAPI with an explicit `idempotency_key`. |

The catalog, pricing, and prompt search tools are designed for funnel-top discovery inside coding tools. `search_prompts` is free with rate limits across anonymous, registered, and topped-up accounts.
The task and balance tools are designed for authenticated workflows.

---

## Examples

Ask your assistant natural-language questions.
The assistant should use the tools to discover current model slugs and pricing instead of relying on memorized names.

### Browse The Catalog

```text
What RunAPI image models are available?
```

Expected behavior:

1. The assistant calls `list_models` with `modality: "image"`.
2. It summarizes the returned model slugs, services, actions, and required fields.
3. It avoids quoting stale prices unless it calls `check_pricing`.

### Search Prompt Examples

```text
Find image prompt examples for a logo.
```

Expected behavior:

1. The assistant calls `search_prompts` with `modality: "image"`, `q: "logo"`, `has_image: true`, and optional `runnable_by`.
2. It summarizes returned titles, resolved prompt text, editable templates and variables, categories, tags, example image URLs, and runnable `endpoints[].request_example` payloads.
3. It can pass a selected `endpoints[].request_example` directly to `create_task` (or customize `variables` first).

### Inspect A Model

```text
Show me the required parameters for this model slug: <model-slug>
```

Expected behavior:

1. The assistant calls `get_model_info`.
2. If the response is ambiguous, it chooses the relevant service/action from the returned matches and calls `get_model_info` again with `service` and `action`.
3. It shows required fields, enum constraints, range constraints, conditional input rules, supported action, and current runtime pricing if available.
4. It tells you to choose another slug with `list_models` if the slug is not found.

### Create A Media Task

```text
Generate a square product image with RunAPI. Pick a suitable image model.
```

Expected behavior:

1. The assistant calls `list_models` to choose a compatible image model.
2. It calls `get_model_info` with the selected service/action/model to read the parameter descriptions.
3. It asks for confirmation if the request is expensive, long-running, or a batch.
4. It generates one opaque `idempotency_key` for this logical task and calls `create_task`.
5. It returns task ID, status, output URLs, and cost fields when available.

### Wait For Completion

Hosted MCP keeps an asynchronous `create_task` call with `wait: true` open as request-scoped SSE for up to 300 seconds. It polls about every 5 seconds, sends an SSE heartbeat about every 15 seconds, and sends standard `notifications/progress` only when the MCP client supplied a `progressToken`. The terminal JSON-RPC response arrives in that same stream and then closes it.

The terminal tool result includes matching `structuredContent` and text content with `task_id`, final `status`, `completed: true`, and the RunAPI `result`. See [`examples/create-task-and-wait.arguments.json`](examples/create-task-and-wait.arguments.json).

### Submit Without Waiting

```text
Create the task but do not wait for completion.
```

Expected behavior:

1. The assistant generates one opaque `idempotency_key` and calls `create_task` with `wait: false`.
2. It returns the task ID.
3. You can later ask for status with `get_task`.

### Replay A Task Creation Safely

`create_task` requires an opaque `idempotency_key` from 1 to 512 characters. Generate one new key for each logical task and retain it with the exact `service`, `action`, `model`, and `params` used for that task.

If the create result is unknown because the connection closed or timed out, do not automatically create another task. Retry only when intended, using the same key with the same input. Reusing the key with different input returns a conflict. Do not derive the key from a JSON-RPC request ID or `X-Client-Request-Id`.

When Completion Wait reaches its deadline, task creation remains successful. The non-error result has matching structured and text content with `task_id`, latest `status`, `completed: false`, `wait_deadline_reached: true`, and `next_action: "get_task"`. Continue with `get_task`; do not create a replacement task.

If polling fails or the connection closes after task creation, the task may still be processing. Continue with `get_task`; do not create a replacement task.

See [`examples/create-task.arguments.json`](examples/create-task.arguments.json) for submit-only arguments.

### Check Account Balance

```text
Check my RunAPI balance.
```

Expected behavior:

1. The assistant calls `check_balance`.
2. If no key is configured, it calls `login` for browser login, or explains `RUNAPI_API_KEY` for headless hosts.

## Catalog Coverage

The MCP Embedded Catalog is generated from RunAPI's contract snapshot.
It includes only models executable by this server release.

| Modality | What To Use |
|---|---|
| Image | `list_models` with `modality: "image"` |
| Video | `list_models` with `modality: "video"` |
| Audio and music | `list_models` with `modality: "audio"` |
| Utility | `list_models` with `modality: "utility"` |

Catalog contents can change between releases.
Use `list_models` for current service/action/model slugs and `get_model_info` for each model's current constraints.

---

## Pricing

[MiniMax H3 pricing](https://runapi.ai/models/minimax-h3#family-pricing)

RunAPI pricing is exposed through the `check_pricing` tool and the public pricing page.
Do not rely on examples in README files for exact prices.

Useful flows:

1. Call `list_models` to find a candidate model.
2. Call `check_pricing` with `service`, `action`, and `model`.
3. Show the returned current price or link to [runapi.ai/pricing](https://runapi.ai/pricing).

Catalog tools do not create tasks. Prompt search is free with rate limits (20 requests/day anonymous, 200/day with a free API key, 10,000/day for topped-up accounts).

---

## Platform Setup

### Claude Code, Cursor, Windsurf, And VS Code

Run:

```bash
claude mcp add runapi -s user -- npx -y @runapi.ai/mcp
```

Use `-s user` for a global install available in all projects.
Use `-s project` when you want Claude Code to write `.mcp.json` in the repo for team-shared config.

Restart or reload your MCP host after changing MCP configuration.

### Compatibility Fallback: Generated Config

Use `init` only when a host needs a platform-specific JSON file or cannot use the Claude Code MCP command.

Claude Code fallback:

```bash
npx @runapi.ai/mcp init claude
```

This writes `.mcp.json` in the current directory.

Cursor fallback:

```bash
npx @runapi.ai/mcp init cursor
```

This writes `.cursor/mcp.json`.
Open Cursor settings to verify the MCP server is enabled.

VS Code fallback:

```bash
npx @runapi.ai/mcp init vscode
```

This writes `.vscode/mcp.json`.
VS Code uses a top-level `servers` key and `type: "stdio"` in generated config.

Windsurf fallback:

```bash
npx @runapi.ai/mcp init windsurf
```

This writes the generated config for the Windsurf target used by the init command.

### Roo Code

Run:

```bash
npx @runapi.ai/mcp init roo
```

This writes `.roo/mcp.json`.

### Manual Configuration

Use the example files in `examples/` as starting points.
Each platform has slightly different wrapper keys and file paths, but all run the same command:

```bash
npx -y @runapi.ai/mcp
```

---

## Configuration

The server reads configuration in this order:

1. `RUNAPI_API_KEY` environment variable, useful for headless and CI hosts
2. `~/.config/runapi/config.json`, created by the MCP `login` tool or `runapi login`
3. No key, which still allows catalog tools and a small anonymous prompt-search quota

The config file is normally managed by login. A pre-provisioned headless config can use:

```json
{
  "apiKey": "your_runapi_key"
}
```

You can also set a custom base URL for local testing:

```json
{
  "apiKey": "your_runapi_key",
  "baseUrl": "https://runapi.ai"
}
```

Do not commit real API keys.

---

## Data Sync

This package ships build-time contract data:

- `data/contract.json`: catalog, actions, model slugs, and input constraints

Refresh data from the RunAPI source tree before a release:

```bash
npm run sync:data
```

Contract updates require a new package release. Pricing is queried from the RunAPI runtime API and does not use a package snapshot.

---

## Development

```bash
npm install
npm run typecheck
npm test
npm pack --dry-run
```

Run the server locally:

```bash
npm run dev
```

Manual initialize smoke test:

```bash
printf '%s\n' '{"jsonrpc":"2.0","method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"test","version":"0.1.0"}},"id":1}' | npx tsx src/index.ts
```

---

## Package Contents

The npm package includes:

- compiled `dist/` files
- embedded `data/` files
- platform examples
- eval scenarios, when generated by this repo
- README, changelog, license, and package metadata

It does not include `node_modules`, `.env`, local config files, or API keys.

---

## Also Available Via CLI

RunAPI also has a separate command-line client for terminal workflows.
Use this MCP server when you want RunAPI available inside an MCP host.
Use the CLI when you want direct shell commands, scripts, or CI integration.

---


## Bug reports

`report_bug` is available in aggregate stdio and Hosted MCP with a valid RunAPI credential. It accepts `description` up to 10,000 characters, a required `idempotency_key` of 1 to 128 letters, digits, periods, underscores, colons or hyphens, and optional `task_id`, `request_id` and flat scalar `context`.

```json
{"description":"The task result could not be retrieved.","idempotency_key":"report-2026-10-29-1","context":{"os":"linux"}}
```

The response contains `bug_report.report_id` and `bug_report.reference`. Retain the key and exact input for retries. Failures set `isError: true`; an unknown outcome is not a receipt. Retry an unknown outcome with the same key. RunAPI handles retries.

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
