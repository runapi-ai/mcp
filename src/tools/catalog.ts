import { z } from "zod/v4";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { jsonText } from "../lib/tool-response.js";
import type { DiscoveryToolDependencies } from "../business-tools.js";
import { checkPricingHandler, getModelInfoHandler, listActionsHandler, listModelsHandler, searchPromptsHandler } from "./catalog-handlers.js";

export function registerCatalogTools(server: McpServer, dependencies: DiscoveryToolDependencies) {
  server.tool(
    "list_models",
    "List RunAPI models from the embedded catalog. Optional filters: modality, service, or action.",
    {
      modality: z.enum(["image", "video", "audio", "utility"]).optional(),
      service: z.string().optional(),
      action: z.string().optional()
    },
    async ({ modality, service, action }) => {
      return jsonText(listModelsHandler({ modality, service, action }, dependencies.contract));
    }
  );

  server.tool(
    "get_model_info",
    "Get supported endpoint, current runtime pricing, and input constraints for a RunAPI model slug. Add service and action when the model supports multiple endpoints.",
    {
      model: z.string().describe("RunAPI model slug returned by list_models"),
      service: z.string().optional().describe("RunAPI service slug returned by list_models; use with action to disambiguate multi-endpoint models"),
      action: z.string().optional().describe("RunAPI endpoint name returned by list_models; use with service to disambiguate multi-endpoint models")
    },
    async ({ model, service, action }) => {
      return jsonText(await getModelInfoHandler({ model, service, action }, dependencies.contract, dependencies.client));
    }
  );

  server.tool(
    "list_actions",
    "List RunAPI endpoint names grouped by output modality.",
    {},
    async () => jsonText(listActionsHandler(dependencies.contract))
  );

  server.tool(
    "check_pricing",
    "Return current runtime pricing for a RunAPI model/action pair.",
    {
      service: z.string().describe("RunAPI service slug returned by list_models"),
      action: z.string().describe("RunAPI endpoint name, for example text_to_image or text_to_music"),
      model: z.string().optional().describe("RunAPI model slug")
    },
    async ({ service, action, model }) => {
      return jsonText(await checkPricingHandler({ service, action, model }, dependencies.contract, dependencies.client));
    }
  );

  server.tool(
    "search_prompts",
    "Search RunAPI prompt examples by natural-language idea (across languages, default relevance ranking when q is set), modality, category slug or deprecated legacy value, tags, approved example image availability (has_image), or target runnable model (runnable_by). Each result includes resolved prompt text ready to send to a model, the original template, ordered name/default variables for editing, grouped categories (use, style, subject), approved example images and videos in media in source order, and endpoints with ready-to-call request_example bodies. Reference images are not returned; videos use permanent cdn.runapi.ai URLs and remain bound to their approved SHA-256. Free with rate limits: 20 requests/day without a key (up to 10 per call), 200 requests/day with an API key (up to 50 per call), and 10,000 requests/day for topped-up accounts (up to 100 per call).",
    {
      modality: z.string().optional().describe("Prompt modality: image, video, music, or audio."),
      category: z.string().optional(),
      tags: z.array(z.string()).optional().describe("Tags to match. All provided tags must be present."),
      q: z.string().optional().describe("Natural-language search query matched semantically across languages and via full-text search across title, description, categories, tags, and prompt text."),
      sort: z.enum(["relevance", "newest"]).optional().describe("Sort order: relevance (default when q is set) or newest."),
      has_image: z.boolean().optional().describe("Filter by whether the prompt has an approved public example image."),
      runnable_by: z.string().optional().describe("RunAPI model slug (for example flux-kontext-pro or suno-v6) to filter runnable prompts and narrow returned endpoints."),
      model: z.string().optional().describe("Compatibility alias for runnable_by."),
      page: z.number().optional().describe("Page number; 1–20 (values below 1 clamp to 1)."),
      per_page: z.number().optional().describe("Page size; max 10 anonymous, max 50 with a free API key, max 100 for topped-up accounts.")
    },
    async ({ modality, category, tags, q, sort, has_image, runnable_by, model, page, per_page }) => {
      return jsonText(await searchPromptsHandler({
        modality,
        category,
        tags,
        q,
        sort,
        has_image,
        runnable_by,
        model,
        page,
        per_page
      }, dependencies.client));
    }
  );
}
