import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Implementation } from "@modelcontextprotocol/sdk/types.js";
import type {
  BugReportInput,
  BugReportResponse,
  Contract,
  PollingOptions,
  RuntimePricingClient,
  RunApiPromptsResponse,
  RunApiTaskResponse,
  SearchPromptsParams,
  TaskLookupOptions
} from "@runapi.ai/mcp-core/web";
import { friendlyError } from "@runapi.ai/mcp-core/web";
import { registerAuthenticatedTools } from "./tools/authenticated.js";
import { registerCatalogTools } from "./tools/catalog.js";

export { actionRoutePath, apiServiceNamespace, errorFromResponse, findAction, PollTimeoutError, taskStatus } from "@runapi.ai/mcp-core/web";
export type { TaskLookupOptions } from "@runapi.ai/mcp-core/web";
export { CompletionWaitUnavailableError, HybridTaskResolutionError } from "./tools/authenticated-handlers.js";
export {
  COMPLETION_WAIT_DEADLINE_MS,
  COMPLETION_WAIT_POLL_INTERVAL_MS
} from "./tools/authenticated-handlers.js";
export {
  HYBRID_TASK_COMPLETION_DEADLINE_MS,
  isHybridTaskAction
} from "./hybrid-task-capability.js";

export type BusinessToolClient = Pick<RuntimePricingClient, "listPriceSchedules"> & {
  searchPrompts(params?: SearchPromptsParams): Promise<RunApiPromptsResponse>;
  balance(): Promise<unknown>;
  reportBug(input: BugReportInput, idempotencyKey: string): Promise<BugReportResponse>;
  createTask(
    service: string,
    action: string,
    params: Record<string, unknown>,
    idempotencyKey: string,
    route?: string
  ): Promise<RunApiTaskResponse>;
  resolveHybridTask?(
    service: string,
    action: string,
    params: Record<string, unknown>,
    idempotencyKey: string,
    options?: HybridTaskOptions,
    route?: string
  ): Promise<HybridTaskResult>;
  getTask(service: string, taskId: string, action?: string, options?: TaskLookupOptions): Promise<RunApiTaskResponse>;
  pollTask(
    service: string,
    taskId: string,
    action?: string,
    options?: PollingOptions,
    lookup?: TaskLookupOptions
  ): Promise<RunApiTaskResponse>;
};

export type HybridTaskOptions = PollingOptions & {
  wait?: boolean;
};

export type HybridTaskResult = Record<string, unknown>;

export type DiscoveryToolClient = Pick<BusinessToolClient, "searchPrompts" | "listPriceSchedules">;

export type DiscoveryServerOptions = {
  name: string;
  version: string;
  serverInfo?: Pick<Implementation, "title" | "websiteUrl" | "icons">;
  instructions?: string;
  contract: Contract;
  client: DiscoveryToolClient;
  errorFormatter?: (error: unknown) => string;
};

export type BusinessServerOptions = Omit<DiscoveryServerOptions, "client"> & {
  client: BusinessToolClient;
};

export type DiscoveryToolDependencies = {
  contract: Contract;
  client: DiscoveryToolClient;
  errorFormatter: (error: unknown) => string;
};

export type BusinessToolDependencies = Omit<DiscoveryToolDependencies, "client"> & {
  client: BusinessToolClient;
};

export function createDiscoveryServer(options: DiscoveryServerOptions): McpServer {
  const server = new McpServer(
    {
      ...options.serverInfo,
      name: options.name,
      version: options.version
    },
    {
      instructions: options.instructions,
      capabilities: {
        tools: {},
        logging: {}
      }
    }
  );

  const dependencies: DiscoveryToolDependencies = {
    contract: options.contract,
    client: options.client,
    errorFormatter: options.errorFormatter ?? hostedError
  };

  registerCatalogTools(server, dependencies);

  return server;
}

export function createBusinessServer(options: BusinessServerOptions): McpServer {
  const server = createDiscoveryServer(options);
  const dependencies: BusinessToolDependencies = {
    contract: options.contract,
    client: options.client,
    errorFormatter: options.errorFormatter ?? hostedError
  };

  registerAuthenticatedTools(server, dependencies);

  return server;
}

function hostedError(error: unknown): string {
  return friendlyError(error, {
    authentication: "RunAPI could not authenticate the credentials attached to this MCP request. Verify them, then retry."
  });
}
