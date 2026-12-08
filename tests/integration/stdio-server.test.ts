import fs from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

describe("stdio MCP server", () => {
  const testApiKey = ["fixture", "value"].join("-");
  let client: Client | undefined;
  let transport: StdioClientTransport | undefined;
  let tempHome: string | undefined;
  let api: Server | undefined;

  afterEach(async () => {
    await client?.close();
    await transport?.close();
    await new Promise<void>((resolve, reject) => api?.close((error) => error ? reject(error) : resolve()) ?? resolve());
    if (tempHome) {
      fs.rmSync(tempHome, { recursive: true, force: true });
    }
    client = undefined;
    transport = undefined;
    tempHome = undefined;
    api = undefined;
  });

  it("lists and calls tools through the real stdio transport", async () => {
    // tsx may live in this package's node_modules or be hoisted to the workspace root.
    const tsxPath = [
      path.resolve("node_modules/.bin/tsx"),
      path.resolve("../../node_modules/.bin/tsx")
    ].find((candidate) => fs.existsSync(candidate));
    expect(tsxPath).toBeDefined();
    tempHome = fs.mkdtempSync(path.join(os.tmpdir(), "runapi-mcp-home-"));

    api = createRuntimeApi();
    await new Promise<void>((resolve) => api!.listen(0, "127.0.0.1", resolve));
    const apiUrl = `http://127.0.0.1:${(api.address() as AddressInfo).port}`;

    client = new Client({ name: "runapi-mcp-test", version: "0.1.0" });
    transport = new StdioClientTransport({
      command: tsxPath!,
      args: ["src/index.ts"],
      cwd: process.cwd(),
      stderr: "pipe",
      env: {
        HOME: tempHome,
        PATH: process.env.PATH || "",
        RUNAPI_API_KEY: testApiKey,
        RUNAPI_BASE_URL: apiUrl
      }
    });

    await client.connect(transport);

    const tools = await client.listTools();
    expect(tools.tools.map((tool) => tool.name)).toEqual(expect.arrayContaining([
      "list_models",
      "get_model_info",
      "list_actions",
      "check_pricing",
      "search_prompts",
      "check_balance",
      "create_task",
      "report_bug",
      "get_task",
      "login"
    ]));
    expect(tools.tools).toHaveLength(10);
    expect(tools.tools.map((tool) => tool.name)).not.toContain("chat");

    const reportContract = feedbackFixture("201");
    const report = await client.callTool({name: "report_bug", arguments: {
      description: reportContract.request.description,
      context: reportContract.request.context,
      idempotency_key: "stdio-report-1"
    }});
    expect(report.isError).not.toBe(true);
    expect(JSON.parse(textContent(report))).toEqual({bug_report: {
      report_id: reportContract.response.body.feedback.id,
      reference: reportContract.response.body.feedback.reference
    }});
    const reportFailure = await client.callTool({name: "report_bug", arguments: {
      description: reportContract.request.description,
      idempotency_key: "stdio-report-conflict"
    }});
    expect(reportFailure.isError).toBe(true);
    expect(JSON.parse(textContent(reportFailure))).toEqual({error: feedbackFixture("409").response.body.error});

    const models = await client.callTool({
      name: "list_models",
      arguments: {
        modality: "image"
      }
    });
    expect(JSON.parse(textContent(models))).toMatchObject({
      source: expect.stringContaining("embedded catalog")
    });

    const pricing = await client.callTool({
      name: "check_pricing",
      arguments: {service: "flux-kontext", action: "text_to_image", model: "flux-kontext-pro"}
    });
    expect(JSON.parse(textContent(pricing))).toMatchObject({
      supported: true,
      price: {price_schedule: {unit_price_cents: 37}}
    });

    const unavailablePricing = await client.callTool({
      name: "get_model_info",
      arguments: {model: "flux-kontext-pro"}
    });
    expect(JSON.parse(textContent(unavailablePricing))).toMatchObject({
      price: {error: expect.stringContaining("https://runapi.ai/pricing")}
    });

    const task = await client.callTool({
      name: "get_task",
      arguments: {service: "flux-kontext", action: "text_to_image", task_id: "550e8400-e29b-41d4-a716-446655440000"}
    });
    expect(JSON.parse(textContent(task))).toMatchObject({
      task: {billing: {reservation: {amount_cents: 37}, settlement: {charged_amount_cents: 37, amount_micro_cents: 37_000_000}, refund: null}}
    });

    const hybrid = await client.callTool({
      name: "create_task",
      arguments: {
        service: "midjourney",
        action: "shorten_prompt",
        params: {prompt: "A detailed mountain landscape"},
        idempotency_key: "stdio-hybrid-task"
      }
    });
    expect(JSON.parse(textContent(hybrid))).toMatchObject({
      completed: true,
      result: {prompts: ["Mountain landscape"]}
    });

    const rejected = await client.callTool({
      name: "create_task",
      arguments: {
        service: "kling",
        action: "text_to_video",
        model: 173,
        params: { reference_image_urls: ["http://localhost/reference.jpg"], duration: 999 },
        idempotency_key: "stdio-server-validation",
        wait: false
      }
    });
    expect(rejected.isError).toBe(true);
    expect(JSON.parse(textContent(rejected))).toEqual({ error: "Server rejected reference media" });
  }, 10_000);
});

function createRuntimeApi(): Server {
  let priceScheduleRequests = 0;
  return createServer((request, response) => {
    response.setHeader("content-type", "application/json");
    if (request.method === "POST" && request.url === "/api/v1/bug_reports") {
      let body = "";
      request.on("data", (chunk) => { body += chunk; });
      request.on("end", () => {
        const input = JSON.parse(body);
        const contract = feedbackFixture(request.headers["idempotency-key"] === "stdio-report-conflict" ? "409" : "201");
        const feedback = contract.response.body.feedback;
        expect(request.headers.authorization).toBe("Bearer fixture-value");
        expect(input.description).toBe(contract.request.description);
        expect(input.source.client).toBe("runapi-mcp");
        expect(input.source.version).toBeTruthy();
        response.statusCode = contract.response.status;
        response.end(JSON.stringify(feedback
          ? {bug_report: {report_id: feedback.id, reference: feedback.reference}}
          : contract.response.body));
      });
    } else if (request.url === "/v1/models") {
      response.end(JSON.stringify({data: []}));
    } else if (request.url?.startsWith("/api/v1/price_schedules")) {
      priceScheduleRequests += 1;
      if (priceScheduleRequests > 1) {
        response.statusCode = 503;
        response.end(JSON.stringify({message: "runtime pricing unavailable"}));
        return;
      }
      response.end(JSON.stringify({
        as_of: "2026-07-23T00:00:00.000000Z",
        price_schedules: [{service: "flux_kontext", action: "text_to_image", model: "flux-kontext-pro", unit_price_cents: 37}]
      }));
    } else if (request.method === "POST" && request.url === "/api/v1/kling/text_to_video") {
      let body = "";
      request.on("data", (chunk) => { body += chunk; });
      request.on("end", () => {
        const input = JSON.parse(body);
        if (input.model !== 173 || input.duration !== 999 ||
            input.reference_image_urls?.[0] !== "http://localhost/reference.jpg") {
          response.statusCode = 500;
          response.end(JSON.stringify({ message: "Unexpected validation request" }));
          return;
        }
        response.statusCode = 400;
        response.end(JSON.stringify({ message: "Server rejected reference media" }));
      });
    } else if (request.method === "POST" && request.url === "/api/v1/midjourney/shorten_prompt") {
      response.statusCode = 202;
      response.setHeader("location", "/api/v1/tasks/123e4567-e89b-42d3-a456-426614174000");
      response.end(JSON.stringify({
        id: "123e4567-e89b-42d3-a456-426614174000",
        status: "processing"
      }));
    } else if (request.url === "/api/v1/tasks/123e4567-e89b-42d3-a456-426614174000") {
      response.end(JSON.stringify({
        id: "123e4567-e89b-42d3-a456-426614174000",
        status: "completed",
        response: {body: {prompts: ["Mountain landscape"]}}
      }));
    } else if (request.url?.includes("550e8400-e29b-41d4-a716-446655440000")) {
      response.end(JSON.stringify({
        id: "550e8400-e29b-41d4-a716-446655440000",
        status: "completed",
        billing: {reservation: {amount_cents: 37}, settlement: {charged_amount_cents: 37, amount_micro_cents: 37_000_000}, refund: null}
      }));
    } else {
      response.statusCode = 404;
      response.end(JSON.stringify({message: "not found"}));
    }
  });
}

function textContent(result: Awaited<ReturnType<Client["callTool"]>>): string {
  const content = result.content?.[0];
  if (!content || content.type !== "text") {
    throw new Error("Expected text tool response");
  }

  return content.text;
}

function feedbackFixture(name: string) {
  const canonical = new URL(`../../../../../test/fixtures/contracts/feedback_submissions/${name}.json`, import.meta.url);
  const generated = new URL(`../fixtures/contracts/feedback_submissions/${name}.json`, import.meta.url);
  return JSON.parse(fs.readFileSync(fs.existsSync(canonical) ? canonical : generated, "utf8"));
}
