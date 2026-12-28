<h1 align="center">RunAPI MCP Server</h1>

<p align="center">
  <strong>一个 MCP Server，把 160+ 个可执行模型、4 种模态的模型发现、价格查询、媒体任务和账户状态接入 AI 编程工具。</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@runapi.ai/mcp"><img src="https://img.shields.io/npm/v/%40runapi.ai/mcp?style=flat-square&color=blue" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-lightgrey?style=flat-square" alt="Apache-2.0 license"></a>
  <img src="https://img.shields.io/badge/Type-MCP_Server-blue?style=flat-square" alt="MCP Server">
  <a href="https://www.tensorblock.co/mcp/servers/github-runapi-ai-mcp-953c7c77"><img src="https://mcp-index.tensorblock.co/v1/servers/github-runapi-ai-mcp-953c7c77/badge.svg" alt="Indexed on TensorBlock MCP Index" /></a>
</p>

---

## 这是什么？

RunAPI MCP Server 让 Claude Code、Cursor、VS Code、Windsurf、Roo 等 MCP Host 可以直接使用 RunAPI。
它支持浏览模型目录、查看模型输入参数、查询价格快照、创建媒体任务、轮询任务状态和查询账户余额。

目录发现工具不需要 API Key，因为它们使用包内嵌的构建时目录数据。
认证工具可以使用 `login` tool、`runapi login`、`RUNAPI_API_KEY` 或共享的 RunAPI config。

---

## Hosted MCP

远程 MCP Client 可以直接连接：

```text
https://mcp.runapi.ai/mcp
```

无需安装 Node.js。Client 支持远程 MCP 授权时使用 OAuth，也可以把 RunAPI API Key 配置为 bearer credential。Cursor、Claude Desktop、VS Code 和 Windsurf 的配置见 [Hosted MCP 设置页面](https://runapi.ai/mcp)。

Hosted MCP 提供下文列出的 9 个 Business Tools。Local Login 只保留在 Local MCP package 中。

---

## 快速开始

通过 stdio 使用 Local MCP 时，推荐使用 Claude Code 的 MCP 命令安装：

```bash
claude mcp add runapi -s user -- npx -y @runapi.ai/mcp
```

scope 参数决定 MCP Server 配置保存在哪里：

- `-s user`：全局配置，对当前用户的所有项目可用。
- `-s project`：团队共享配置，写入当前仓库的 `.mcp.json`，可以提交到 repo。

如果希望团队共享同一份配置，使用 project scope：

```bash
claude mcp add runapi -s project -- npx -y @runapi.ai/mcp
```

非 Claude Code 平台或手动 JSON 配置的兼容 fallback：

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

如果你的 MCP Host 需要生成平台专用配置文件，可以把旧的 `init` 命令作为 fallback：

```bash
npx @runapi.ai/mcp init claude
npx @runapi.ai/mcp init cursor
npx @runapi.ai/mcp init vscode
npx @runapi.ai/mcp init windsurf
npx @runapi.ai/mcp init roo
```

目录工具（含免费限流的 `search_prompts`）登录前即可使用。
创建任务、查询任务和查询余额时，让助手调用 `login` tool。它会打开浏览器登录，并把凭据保存到 `~/.config/runapi/config.json`，也就是 `runapi login` 使用的同一个文件。
无浏览器或 CI 环境仍然可以在启动 MCP Host 前设置 `RUNAPI_API_KEY`。

---

## 工具

| Tool | 认证 | 用途 |
|---|---|---|
| `list_models` | 否 | 从内嵌目录列出 RunAPI 模型，支持 `modality`、`service`、`action` 过滤。 |
| `get_model_info` | 否 | 返回某个模型 slug 的 service、action、modality、输入约束和价格快照。模型出现在多个 endpoint 时，带上 `service` + `action` 精确查询。 |
| `list_actions` | 否 | 按 modality 分组列出 endpoint action 名称。 |
| `check_pricing` | 否 | 查询 `service` + `action` + `model` 组合的价格快照。 |
| `search_prompts` | 可选 | 按自然语言 `q`（支持跨语言语义与全文相关度排序，默认 `sort: "relevance"`，可选 `sort: "newest"`）、`modality`、`category`（词表 slug 或已弃用的旧值）、`tags`、`has_image`、`runnable_by`（兼容别名 `model`）和分页搜索可复用 prompt 示例。每条结果返回填好默认变量的 `prompt`、原始 `template`、按出现顺序排列的 `variables`（含 `name` 和 `default`）、分组的 `categories`（`use`、`style`、`subject`）、按来源顺序排列的审核通过示例图片和视频 `media` 以及附带可直接调用 `request_example` 的 `endpoints`。不返回参考图；视频使用绑定审核通过 SHA-256 的永久 `cdn.runapi.ai` 地址。免费按额度限流：无 key 每天 20 次（每次最多 10 条），带 API key 每天 200 次（每次最多 50 条），已充值账户每天 10,000 次（每次最多 100 条）。 |
| `login` | 否 | 打开浏览器登录，并把 RunAPI 凭据保存到共享本地配置。 |
| `create_task` | 是 | 使用调用方生成的必填 `idempotency_key` 创建媒体任务；默认等待完成，也可用 `wait: false` 立即返回。 |
| `get_task` | 是 | 查询已有媒体任务的状态和最新 payload。 |
| `check_balance` | 是 | 查询账户余额和消费指标。 |
| `report_bug` | 是 | 通过 RunAPI 提交问题反馈，必须提供 `idempotency_key`。 |

---

## 示例

你可以用自然语言让助手调用工具。
助手应该通过工具发现当前模型 slug 和价格，而不是依赖记忆里的模型名。

### 浏览目录

```text
RunAPI 有哪些图片模型？
```

预期行为：

1. 调用 `list_models`，传入 `modality: "image"`。
2. 总结返回的 model slug、service、action 和 required fields。
3. 除非调用 `check_pricing`，否则不直接报价。

### 搜索 Prompt 示例

```text
找一些 logo 图片 prompt 示例。
```

预期行为：

1. 调用 `search_prompts`，传入 `modality: "image"`、`q: "logo"`、`has_image: true` 以及可选的 `runnable_by`。
2. 总结返回的 title、已填默认值的 prompt text、可编辑的 template 和 variables、categories、tags、示例图片地址及 `endpoints[].request_example`。
3. 可直接将选中的 `endpoints[].request_example` 传入 `create_task`（或先替换 `variables` 再生成）。

### 查看模型参数

```text
查看这个模型 slug 的必填参数：<model-slug>
```

预期行为：

1. 调用 `get_model_info`。
2. 如果返回 ambiguous，从 matches 里选择相关 service/action，并带上 `service` 和 `action` 再调用一次 `get_model_info`。
3. 展示 required fields、enum、range、条件输入规则、支持的 action 和价格快照。
4. 如果 slug 不存在，提示先用 `list_models` 选择有效 slug。

### 创建媒体任务

```text
用 RunAPI 生成一张方形产品图，帮我选合适的图片模型。
```

预期行为：

1. 调用 `list_models` 选择兼容的图片模型。
2. 带上选定的 service/action/model 调用 `get_model_info` 验证参数和条件输入规则。
3. 如果请求昂贵、耗时或批量，先确认。
4. 为这个逻辑任务生成一个 opaque `idempotency_key`，再调用 `create_task`。
5. 返回 task ID、status、output URLs 和可用的 cost 字段。

### 等待任务完成

Hosted MCP 对异步 `create_task(wait: true)` 使用 request-scoped SSE，最长等待 300 秒。它约每 5 秒轮询一次、约每 15 秒发送一次 SSE heartbeat；只有 MCP 客户端提供 `progressToken` 时才发送标准 `notifications/progress`。terminal JSON-RPC response 会在同一 stream 中返回，随后关闭 stream。

terminal tool result 的 `structuredContent` 与 text content 语义一致，包含 `task_id`、最终 `status`、`completed: true` 和 RunAPI `result`。参数示例见 [`examples/create-task-and-wait.arguments.json`](examples/create-task-and-wait.arguments.json)。

### 只提交不等待

```text
创建任务，但不要等待完成。
```

预期行为：

1. 生成一个 opaque `idempotency_key`，再调用 `create_task` 并传入 `wait: false`。
2. 返回 task ID。
3. 之后可以用 `get_task` 查询状态。

### 安全重放任务创建

`create_task` 要求 1 到 512 个字符的 opaque `idempotency_key`。每个逻辑任务生成一个新 key，并把它与该任务的 `service`、`action`、`model` 和 `params` 一起保留。

如果连接中断或超时导致创建结果未知，不要自动创建另一个任务。只有在确实需要重试时，才对相同输入复用原 key；对不同输入复用同一个 key 会返回 conflict。不要从 JSON-RPC request ID 或 `X-Client-Request-Id` 推导这个 key。

Completion Wait 达到 deadline 时，task 创建仍然成功。这个非错误结果会在 structured 与 text content 中一致返回 `task_id`、最新 `status`、`completed: false`、`wait_deadline_reached: true` 和 `next_action: "get_task"`。继续使用 `get_task` 查询，不要创建替代 task。

如果 task 创建后 polling 失败或连接中断，task 仍可能继续处理。继续使用 `get_task` 查询，不要创建替代 task。

只提交不等待的参数结构见 [`examples/create-task.arguments.json`](examples/create-task.arguments.json)。

### 查询余额

```text
查询我的 RunAPI 余额。
```

预期行为：

1. 调用 `check_balance`。
2. 如果没有配置 key，调用 `login` 进行浏览器登录；无浏览器环境则说明如何设置 `RUNAPI_API_KEY`。

## Catalog Coverage

MCP Embedded Catalog 来自 RunAPI 的 contract 快照。
它只包含当前 server 版本可执行的模型，共 160+ 个模型、4 种模态。

| Modality | 使用方式 |
|---|---|
| Image | `list_models` with `modality: "image"` |
| Video | `list_models` with `modality: "video"` |
| Audio and music | `list_models` with `modality: "audio"` |
| Utility | `list_models` with `modality: "utility"` |

目录内容会随着版本变化。
请用 `list_models` 获取当前 service/action/model slugs，用 `get_model_info` 查看当前约束。

---

## Pricing

[MiniMax H3 价格](https://runapi.ai/zh-CN/models/minimax-h3#family-pricing)

价格通过 `check_pricing` 工具和公开 pricing 页面查询。
不要依赖 README 示例里的固定数字。

推荐流程：

1. 调用 `list_models` 找候选模型。
2. 调用 `check_pricing`，传入 `service`、`action` 和 `model`。
3. 展示返回的价格快照，或链接到 [runapi.ai/pricing](https://runapi.ai/pricing)。

目录工具不会创建任务；`search_prompts` 免费按额度限流（无 key 每天 20 次、带 API key 每天 200 次、已充值账户每天 10,000 次）。Hosted MCP 使用账户凭据，享受对应档位的免费日额。

---

## 平台配置

### Claude Code、Cursor、Windsurf 和 VS Code

运行：

```bash
claude mcp add runapi -s user -- npx -y @runapi.ai/mcp
```

`-s user` 表示全局安装，对所有项目可用。
`-s project` 表示让 Claude Code 在仓库里写入 `.mcp.json`，用于团队共享配置。

修改 MCP 配置后，重启或重新加载你的 MCP Host。

### 兼容 Fallback：生成配置文件

只有当 Host 需要平台专用 JSON 文件，或无法使用 Claude Code MCP 命令时，才使用 `init`。

Claude Code fallback：

```bash
npx @runapi.ai/mcp init claude
```

会在当前目录写入 `.mcp.json`。

Cursor fallback：

```bash
npx @runapi.ai/mcp init cursor
```

会写入 `.cursor/mcp.json`。

VS Code fallback：

```bash
npx @runapi.ai/mcp init vscode
```

会写入 `.vscode/mcp.json`。
VS Code 生成配置使用顶层 `servers` 和 `type: "stdio"`。

Windsurf fallback：

```bash
npx @runapi.ai/mcp init windsurf
```

### Roo Code

```bash
npx @runapi.ai/mcp init roo
```

会写入 `.roo/mcp.json`。

---

## 配置

Server 按以下顺序读取配置：

1. `RUNAPI_API_KEY` 环境变量，适合无浏览器和 CI 环境
2. `~/.config/runapi/config.json`，由 MCP `login` tool 或 `runapi login` 创建
3. 无 key，仍可使用目录工具和小额匿名 prompt 搜索额度

配置文件通常由登录流程管理。无浏览器环境预置配置时可以使用：

```json
{
  "apiKey": "your_runapi_key"
}
```

不要提交真实 API Key。

---

## Data Sync

包内包含构建时数据：

- `data/contract.json`：目录、action、model slug 和输入约束

发布前刷新 contract 数据：

```bash
npm run sync:data
```

---

## 开发

```bash
npm install
npm run typecheck
npm test
npm pack --dry-run
```

本地启动：

```bash
npm run dev
```

---

## Package Contents

npm 包包含：

- 编译后的 `dist/`
- 内嵌 `data/`
- 平台示例
- eval scenarios
- README、CHANGELOG、LICENSE、package metadata

不包含 `node_modules`、`.env`、本地配置文件或 API Key。

---


## 问题反馈

aggregate stdio 和 Hosted MCP 的 `report_bug` 要求有效 RunAPI 凭据。输入包括最多 10,000 字符的 `description`、必填 `idempotency_key`，以及可选的 `task_id`、`request_id` 和扁平标量对象 `context`。key 长度为 1 到 128，只允许字母、数字、句点、下划线、冒号和连字符。

```json
{"description":"无法读取任务结果。","idempotency_key":"report-2026-10-29-1","context":{"os":"linux"}}
```

成功回执包含 `bug_report.report_id` 和 `bug_report.reference`。重试时保留相同 key 和原始输入。失败设置 `isError: true`，结果未知时不返回成功回执，应使用相同 key 重试。RunAPI 负责重试。

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
