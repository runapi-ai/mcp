import { afterEach, describe, expect, it, vi } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { RunApiClientError } from "@runapi.ai/mcp-core/web";
import { createBusinessServer, createDiscoveryServer, type BusinessToolClient } from "@runapi.ai/mcp/business-tools";
import type { Contract } from "../../src/types.js";

const contract: Contract = {
  actions: {
    "hosted-fixture/text_to_image": {
      model: "hosted-fixture",
      endpoint: "text_to_image",
      models: ["hosted-only-model"],
      fields_by_model: {
        "hosted-only-model": {
          prompt: { type: "string", required: true }
        }
      }
    }
  }
};

const client: BusinessToolClient = {
  listPriceSchedules: async () => ({
    as_of: "2026-07-23T00:00:00.000000Z",
    price_schedules: [{service: "hosted_fixture", action: "text_to_image", model: "hosted-only-model", unit_price_cents: 314}]
  }),
  searchPrompts: async () => ({
    prompts: [],
    pagination: { page: 1, per_page: 20, total: 0, pages: 0 }
  }),
  balance: async () => ({ balance_cents: 0 }),
  reportBug: async () => ({bug_report: {report_id: "FB-12", reference: "runapi/FB-12"}}),
  createTask: async () => ({ id: "task_1", status: "queued" }),
  getTask: async () => ({ id: "task_1", status: "completed" }),
  pollTask: async () => ({ id: "task_1", status: "completed" })
};

let mcpClient: Client | undefined;

afterEach(async () => {
  await mcpClient?.close();
  mcpClient = undefined;
});

describe("Business Tools composition", () => {
  it.each([createDiscoveryServer, createBusinessServer])("passes optional server metadata through initialize", async (createServer) => {
    const serverInfo = {
      title: "Fixture server",
      websiteUrl: "https://runapi.ai",
      icons: [{src: "https://runapi.ai/icon.svg", mimeType: "image/svg+xml", sizes: ["any"]}]
    };
    const server = createServer({name: "fixture", version: "1.0.0", serverInfo, contract, client});
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({name: "metadata-test", version: "0.0.0"});

    await Promise.all([server.connect(serverTransport), mcpClient.connect(clientTransport)]);

    expect(mcpClient.getServerVersion()).toEqual({
      name: "fixture",
      version: "1.0.0",
      title: "Fixture server",
      websiteUrl: "https://runapi.ai",
      icons: [{src: "https://runapi.ai/icon.svg", mimeType: "image/svg+xml", sizes: ["any"]}]
    });
  });

  it("excludes retired models from discovery and rejects their info without requesting pricing", async () => {
    const staleContract: Contract = {
      actions: {
        "elevenlabs/audio_isolation": {
          model: "elevenlabs",
          endpoint: "audio_isolation",
          models: ["audio-isolation", "active-audio-model"],
          fields_by_model: {
            "audio-isolation": { audio_url: { type: "string", required: true } },
            "active-audio-model": { audio_url: { type: "string", required: true } }
          }
        }
      },
      retired_models: {
        elevenlabs: { provider: "elevenlabs", versions: [{ id: "audio-isolation" }] }
      }
    };
    const listPriceSchedules = vi.fn(async () => ({
      as_of: "2026-07-23T00:00:00.000000Z",
      price_schedules: [{service: "elevenlabs", action: "audio_isolation", model: "active-audio-model", unit_price_cents: 314}]
    }));
    const server = createBusinessServer({
      name: "runapi-retired-model-test",
      version: "0.0.0",
      contract: staleContract,
      client: { ...client, listPriceSchedules }
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "retired-model-test", version: "0.0.0" });
    await Promise.all([server.connect(serverTransport), mcpClient.connect(clientTransport)]);

    for (const filters of [{}, { service: "elevenlabs" }, { action: "audio_isolation" }]) {
      const result = parseText(await mcpClient.callTool({ name: "list_models", arguments: filters }));
      expect(result).toMatchObject({ count: 1, models: [{ model: "active-audio-model" }] });
    }
    for (const request of [
      { model: "audio-isolation" },
      { service: "elevenlabs", action: "audio_isolation", model: "audio-isolation" }
    ]) {
      const result = parseText(await mcpClient.callTool({ name: "get_model_info", arguments: request }));
      expect(result.error).toBeTruthy();
    }
    expect(listPriceSchedules).not.toHaveBeenCalled();

    const activeInfo = parseText(await mcpClient.callTool({
      name: "get_model_info",
      arguments: { service: "elevenlabs", action: "audio_isolation", model: "active-audio-model" }
    }));
    expect(activeInfo).toMatchObject({
      model: "active-audio-model",
      fields: [{ name: "audio_url", type: "string", required: true }],
      price: { price_schedule: { unit_price_cents: 314 } }
    });
    expect(listPriceSchedules).toHaveBeenCalledOnce();
  });

  it("exposes exactly the five Hosted discovery tools", async () => {
    const server = createDiscoveryServer({
      name: "runapi-hosted-discovery-test",
      version: "0.0.0",
      contract,
      client
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "hosted-discovery-test", version: "0.0.0" });

    await Promise.all([
      server.connect(serverTransport),
      mcpClient.connect(clientTransport)
    ]);

    const tools = await mcpClient.listTools();

    expect(mcpClient.getServerVersion()).toEqual({name: "runapi-hosted-discovery-test", version: "0.0.0"});
    expect(tools.tools.map((tool) => tool.name).sort()).toEqual([
      "check_pricing",
      "get_model_info",
      "list_actions",
      "list_models",
      "search_prompts"
    ]);
    const searchPrompts = tools.tools.find((tool) => tool.name === "search_prompts");
    expect(searchPrompts?.description).toContain("Free with rate limits");
    expect(searchPrompts?.description).not.toContain("billed per returned prompt");
    expect(searchPrompts?.inputSchema.properties).toMatchObject({
      sort: expect.any(Object),
      has_image: expect.any(Object),
      runnable_by: expect.any(Object)
    });
  });

  it("forwards search_prompts relevance/filter arguments and preserves endpoints[].request_example", async () => {
    const searchPrompts = vi.fn(async () => ({
      prompts: [{
        id: "prm_coffee",
        title: "Coffee Shop Poster",
        prompt: "Minimalist coffee shop poster",
        template: "Minimalist {argument name=\"subject\" default=\"coffee shop\"} poster",
        variables: [{ name: "subject", default: "coffee shop" }],
        categories: { use: ["social-media-post"], style: [], subject: [] },
        tags: ["coffee"],
        eligible_endpoints: [{
          service: "flux-kontext",
          action: "text_to_image",
          model: "flux-kontext-pro",
          path: "/api/v1/flux_kontext/text_to_image",
          request_example: {
            model: "flux-kontext-pro",
            prompt: "Minimalist coffee shop poster"
          }
        }]
      }],
      pagination: { page: 1, per_page: 5, total: 1, pages: 1 }
    }));
    const server = createDiscoveryServer({
      name: "runapi-prompt-search-test",
      version: "0.0.0",
      contract,
      client: { ...client, searchPrompts }
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "prompt-search-test", version: "0.0.0" });
    await Promise.all([server.connect(serverTransport), mcpClient.connect(clientTransport)]);

    const result = parseText(await mcpClient.callTool({
      name: "search_prompts",
      arguments: {
        q: "给咖啡店做一张小红书风格海报",
        sort: "relevance",
        has_image: true,
        runnable_by: "flux-kontext-pro",
        per_page: 5
      }
    }));

    expect(searchPrompts).toHaveBeenCalledWith(expect.objectContaining({
      q: "给咖啡店做一张小红书风格海报",
      sort: "relevance",
      has_image: true,
      runnable_by: "flux-kontext-pro",
      per_page: 5
    }));
    expect(result).toMatchObject({
      count: 1,
      prompts: [{
        id: "prm_coffee",
        endpoints: [{
          service: "flux-kontext",
          action: "text_to_image",
          model: "flux-kontext-pro",
          path: "/api/v1/flux_kontext/text_to_image",
          request_example: {
            model: "flux-kontext-pro",
            prompt: "Minimalist coffee shop poster"
          }
        }]
      }]
    });
  });

  it("exposes exactly the nine Business Tools without Local Login", async () => {
    const server = createBusinessServer({
      name: "runapi-business-tools-test",
      version: "0.0.0",
      contract,
      client
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "business-tools-test", version: "0.0.0" });

    await Promise.all([
      server.connect(serverTransport),
      mcpClient.connect(clientTransport)
    ]);

    const tools = await mcpClient.listTools();

    expect(tools.tools.map((tool) => tool.name).sort()).toEqual([
      "check_balance",
      "check_pricing",
      "create_task",
      "get_model_info",
      "get_task",
      "list_actions",
      "list_models",
      "report_bug",
      "search_prompts"
    ]);
    const createTask = tools.tools.find((tool) => tool.name === "create_task");
    expect(createTask?.inputSchema.required).toContain("idempotency_key");
  });

  it("forwards the caller's opaque idempotency key to the injected task client", async () => {
    const createTask = vi.fn(async () => ({ id: "task_1", status: "queued" }));
    const server = createBusinessServer({
      name: "runapi-business-tools-test",
      version: "0.0.0",
      contract,
      client: {...client, createTask}
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "business-tools-test", version: "0.0.0" });

    await Promise.all([
      server.connect(serverTransport),
      mcpClient.connect(clientTransport)
    ]);

    await mcpClient.callTool({
      name: "create_task",
      arguments: {
        service: "hosted-fixture",
        action: "text_to_image",
        model: "hosted-only-model",
        params: {prompt: "fixture"},
        idempotency_key: "opaque-business-request-1",
        wait: false
      }
    });

    expect(createTask).toHaveBeenCalledWith(
      "hosted-fixture",
      "text_to_image",
      {model: "hosted-only-model", prompt: "fixture"},
      "opaque-business-request-1",
      undefined
    );
  });

  it("marks task creation failures as MCP tool errors", async () => {
    const server = createBusinessServer({
      name: "runapi-business-tools-test",
      version: "0.0.0",
      contract,
      client: {
        ...client,
        createTask: async () => {
          throw new RunApiClientError("conflicting task input", 409);
        }
      }
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "business-tools-test", version: "0.0.0" });
    await Promise.all([
      server.connect(serverTransport),
      mcpClient.connect(clientTransport)
    ]);

    const result = await mcpClient.callTool({
      name: "create_task",
      arguments: {
        service: "hosted-fixture",
        action: "text_to_image",
        model: "hosted-only-model",
        params: {prompt: "fixture"},
        idempotency_key: "conflicting-business-request",
        wait: false
      }
    });

    expect(result.isError).toBe(true);
    expect(parseText(result).error).toBeTruthy();
  });

  it("marks get_task IP allowlist failures as MCP tool errors", async () => {
    const server = createBusinessServer({
      name: "runapi-business-tools-test",
      version: "0.0.0",
      contract,
      client: {
        ...client,
        getTask: async () => {
          throw new RunApiClientError("ip_not_allowed: Client IP is not allowed", 403);
        }
      }
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "business-tools-test", version: "0.0.0" });
    await Promise.all([
      server.connect(serverTransport),
      mcpClient.connect(clientTransport)
    ]);

    const result = await mcpClient.callTool({
      name: "get_task",
      arguments: { service: "hosted-fixture", task_id: "task_123" }
    });

    expect(result.isError).toBe(true);
    expect(parseText(result).error).toContain("ip_not_allowed");
  });

  it("does not mark post-creation polling failures as MCP tool errors", async () => {
    const server = createBusinessServer({
      name: "runapi-business-tools-test",
      version: "0.0.0",
      contract,
      client: {
        ...client,
        pollTask: async () => {
          throw new RunApiClientError("poll unavailable", 503);
        }
      }
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "business-tools-test", version: "0.0.0" });
    await Promise.all([
      server.connect(serverTransport),
      mcpClient.connect(clientTransport)
    ]);

    const result = await mcpClient.callTool({
      name: "create_task",
      arguments: {
        service: "hosted-fixture",
        action: "text_to_image",
        model: "hosted-only-model",
        params: {prompt: "fixture"},
        idempotency_key: "polling-business-request",
        wait: true
      }
    });

    expect(result.isError).not.toBe(true);
    expect(parseText(result)).toMatchObject({
      task_id: "task_1",
      status: "queued",
      hint: expect.stringContaining("get_task")
    });
  });

  it("serves model information and pricing from the injected runtime client", async () => {
    const server = createBusinessServer({
      name: "runapi-business-tools-test",
      version: "0.0.0",
      contract,
      client
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "business-tools-test", version: "0.0.0" });

    await Promise.all([
      server.connect(serverTransport),
      mcpClient.connect(clientTransport)
    ]);

    const modelInfo = await mcpClient.callTool({
      name: "get_model_info",
      arguments: { model: "hosted-only-model" }
    });
    const checkedPrice = await mcpClient.callTool({
      name: "check_pricing",
      arguments: {
        service: "hosted-fixture",
        action: "text_to_image",
        model: "hosted-only-model"
      }
    });

    expect(parseText(modelInfo)).toMatchObject({
      model: "hosted-only-model",
      service: "hosted-fixture",
      action: "text_to_image",
      price: {
        price_schedule: { unit_price_cents: 314 }
      }
    });
    expect(parseText(checkedPrice)).toMatchObject({
      supported: true,
      model: "hosted-only-model",
      price: {
        price_schedule: { unit_price_cents: 314 }
      }
    });
  });

  it("uses the client injected for this Business server", async () => {
    const balance = vi.fn(async () => ({ request_scope: "request-123" }));
    const server = createBusinessServer({
      name: "runapi-business-tools-test",
      version: "0.0.0",
      contract,
      client: { ...client, balance }
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "business-tools-test", version: "0.0.0" });

    await Promise.all([
      server.connect(serverTransport),
      mcpClient.connect(clientTransport)
    ]);

    const result = await mcpClient.callTool({ name: "check_balance", arguments: {} });

    expect(balance).toHaveBeenCalledOnce();
    expect(parseText(result)).toEqual({ request_scope: "request-123" });
  });

  it("does not direct Hosted authentication failures to Local Login or config", async () => {
    const server = createBusinessServer({
      name: "runapi-business-tools-test",
      version: "0.0.0",
      contract,
      client: {
        ...client,
        balance: async () => {
          throw new RunApiClientError("unauthorized", 401);
        }
      }
    });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    mcpClient = new Client({ name: "business-tools-test", version: "0.0.0" });

    await Promise.all([
      server.connect(serverTransport),
      mcpClient.connect(clientTransport)
    ]);

    const result = parseText(await mcpClient.callTool({
      name: "check_balance",
      arguments: {}
    }));

    expect(result.error).toContain("credentials attached to this MCP request");
    expect(result.error).not.toMatch(/login|~\/.config|RUNAPI_API_KEY/i);
  });
});

function parseText(result: Awaited<ReturnType<Client["callTool"]>>): Record<string, unknown> {
  const content = result.content?.[0];
  if (!content || content.type !== "text") {
    throw new Error("Expected text tool response");
  }

  return JSON.parse(content.text) as Record<string, unknown>;
}
