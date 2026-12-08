import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { BusinessToolDependencies } from "../business-tools.js";
import { RunApiClientError } from "@runapi.ai/mcp-core/web";
import { PACKAGE_VERSION } from "../constants.js";
import { jsonText } from "../lib/tool-response.js";
import {
  checkBalanceHandler,
  createTaskHandler,
  getTaskHandler
} from "./authenticated-handlers.js";

export function registerAuthenticatedTools(server: McpServer, dependencies: BusinessToolDependencies) {
  server.tool(
    "check_balance",
    "Return the authenticated RunAPI account balance and spending metrics.",
    {},
    async () => {
      const result = await checkBalanceHandler(dependencies.client, dependencies.errorFormatter);
      return typeof result === "object" && result !== null && "error" in result
        ? {...jsonText(result), isError: true}
        : jsonText(result);
    }
  );

  server.tool(
    "report_bug",
    "Submit a RunAPI bug report. Reuse the same idempotency key when retrying one report, including after an unknown outcome.",
    {
      description: z.string().trim().min(1).max(10000),
      idempotency_key: z.string().min(1).max(128).regex(/^[A-Za-z0-9._:-]+$/),
      task_id: z.string().optional(),
      request_id: z.string().optional(),
      context: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional()
    },
    async ({ idempotency_key, ...input }) => {
      try {
        return jsonText(await dependencies.client.reportBug({
          ...input,
          source: { client: "runapi-mcp", version: PACKAGE_VERSION }
        }, idempotency_key));
      } catch (error) {
        const message = error instanceof RunApiClientError && (error.status ?? 0) >= 500
          ? error.message
          : dependencies.errorFormatter(error);
        return { ...jsonText({ error: message }), isError: true };
      }
    }
  );

  server.tool(
    "create_task",
    "Run a RunAPI operation with a caller-generated idempotency key. Asynchronous operations can optionally poll until completion.",
    {
      service: z.string().describe("RunAPI service slug returned by list_models"),
      action: z.string().describe("RunAPI endpoint name, for example text_to_image"),
      model: z.unknown().optional().meta({ type: "string" }).describe("RunAPI model value sent to the server without local validation."),
      params: z.record(z.string(), z.unknown()).default({}).describe("Endpoint parameters sent to RunAPI for server-side validation."),
      idempotency_key: z.string().describe("Opaque caller-generated key for safely replaying one logical task creation."),
      wait: z.boolean().default(true).describe("Wait for the completed result when the endpoint requires durable processing."),
      timeout_ms: z.number().int().positive().optional()
        .describe("Requested completion deadline in milliseconds; values above the endpoint limit are capped."),
      poll_interval_ms: z.number().int().positive().optional().describe("Status check interval while waiting for completion.")
    },
    async ({ service, action, model, params, idempotency_key, wait, timeout_ms, poll_interval_ms }, extra) => {
      const progressToken = extra._meta?.progressToken;
      const result = await createTaskHandler(
        { service, action, model, params, idempotency_key, wait, timeout_ms, poll_interval_ms },
        dependencies.client,
        dependencies.contract,
        dependencies.errorFormatter,
        async (progress) => {
          await extra.sendNotification?.({
            method: "notifications/progress",
            params: progress
          });
        },
        progressToken
      );
      const response = {
        ...jsonText(result),
        structuredContent: result
      };
      return "error" in result ? { ...response, isError: true } : response;
    }
  );

  server.tool(
    "get_task",
    "Fetch the current status and latest payload for an existing RunAPI task.",
    {
      service: z.string(),
      action: z.string().optional().describe("RunAPI endpoint name. Provide this when using media task routes."),
      task_id: z.string()
    },
    async ({ service, action, task_id }) => {
      const result = await getTaskHandler(
        { service, action, task_id },
        dependencies.client,
        dependencies.contract,
        dependencies.errorFormatter
      );
      return "error" in result ? {...jsonText(result), isError: true} : jsonText(result);
    }
  );
}
