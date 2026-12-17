import {
  contractService,
  fieldSummary,
  findLlmModel,
  findModel,
  findModelForAction,
  findModels,
  listActionGroups,
  listContractModels,
  lookupRuntimePrice,
  runtimePricingErrorMessage,
  type Contract,
  type RuntimePricingClient
} from "@runapi.ai/mcp-core/web";
import { modalityForAction } from "../lib/text.js";
import type { BusinessToolClient } from "../business-tools.js";
import type { LlmModelInfo, ModelInfo, RunApiPrompt, SearchPromptsParams } from "../types.js";

export type ListModelsInput = {
  modality?: "image" | "video" | "audio" | "utility";
  service?: string;
  action?: string;
};

export type GetModelInfoInput = {
  model: string;
  service?: string;
  action?: string;
};

export function listModelsHandler(
  input: ListModelsInput,
  contract: Contract
) {
  let models = listContractModels(contract);
  if (input.modality) {
    models = models.filter((model) => modalityForAction(model.action) === input.modality);
  }
  if (input.service) {
    const service = contractService(input.service, contract);
    models = models.filter((model) => model.service === service);
  }
  if (input.action) {
    models = models.filter((model) => model.action === input.action);
  }

  return {
    count: models.length,
    source: "embedded catalog",
    models: models.map((model) => ({
      model: model.model,
      service: model.service,
      action: model.action,
      modality: modalityForAction(model.action),
      model_line: model.model_line,
      required_fields: fieldSummary(model.fields).filter((field) => field.required).map((field) => field.name)
    }))
  };
}

export async function getModelInfoHandler(
  input: string | GetModelInfoInput,
  contract: Contract,
  client: Pick<RuntimePricingClient, "listPriceSchedules">
) {
  const request = typeof input === "string" ? { model: input } : input;
  const info = request.service && request.action
    ? findModelForAction(request.service, request.action, request.model, contract)
    : findModel(request.model, contract);

  if (!info) {
    if (request.service || request.action) {
      return {
        error: `Unsupported RunAPI model/action combination: ${request.service || "(missing service)"}/${request.action || "(missing action)"} with model ${request.model}`,
        hint: "Call list_models with service/action filters to find supported combinations."
      };
    }

    const llmModel = findLlmModel(request.model, contract);
    if (llmModel) {
      return llmModelInfoResponse(llmModel);
    }

    return {
      error: `Unknown RunAPI model: ${request.model}`,
      hint: "Call list_models first to find valid model slugs."
    };
  }

  const matches = findModels(request.model, contract);
  const ambiguous = !request.service && !request.action && matches.length > 1;

  const pricing = await runtimePricingFor(info, client);
  return {
    ...modelInfoResponse(info, pricing, contract),
    ...(ambiguous ? {
      ambiguous: true,
      hint: "This model supports multiple service/action pairs. Call get_model_info with service and action to inspect the exact input constraints before create_task.",
      matches: matches.map((match) => ({
        service: match.service,
        action: match.action,
        modality: modalityForAction(match.action)
      }))
    } : {})
  };
}

function llmModelInfoResponse(info: LlmModelInfo) {
  return {
    model: info.model,
    kind: "llm",
    operations: info.operations,
    mcp_callable: false,
    hint: `This MCP server does not run LLM-protocol models through create_task. Call ${info.operations.map((operation) => `${operation.method} ${operation.path}`).join(" or ")} on the RunAPI API (or an SDK) with model "${info.model}".`
  };
}

export function listActionsHandler(contract: Contract) {
  return {
    groups: listActionGroups(contract)
  };
}

function modelInfoResponse(info: ModelInfo, pricing: unknown, contract: Contract) {
  const fishSpeech = info.service === "fish-audio" && info.action === "text_to_speech";
  const fishAction = contract.actions["fish-audio/text-to-speech"] as
    (Contract["actions"][string] & { rules?: unknown[] }) | undefined;
  return {
    model: info.model,
    service: info.service,
    action: info.action,
    modality: modalityForAction(info.action),
    model_line: info.model_line,
    fields: fieldSummary(info.fields).map((field) => fishSpeech ? {
      ...field,
      description: info.fields[field.name].description,
      items: info.fields[field.name].items,
      pattern: info.fields[field.name].pattern
    } : field),
    ...(fishSpeech && fishAction?.rules ? { rules: fishAction.rules } : {}),
    price: pricing
  };
}

export async function checkPricingHandler(
  input: { service: string; action: string; model?: string },
  contract: Contract,
  client: Pick<RuntimePricingClient, "listPriceSchedules">
) {
  const info = findModelForAction(input.service, input.action, undefined, contract);
  if (!info) {
    return {
      supported: false,
      message: "No matching RunAPI model/action pair in the local contract.",
      hint: "Use list_models with service/action filters to find supported combinations."
    };
  }

  const model = info.model === undefined ? undefined : input.model ?? info.model;
  const pricing = await runtimePricingFor({ ...info, model }, client);
  return {
    supported: true,
    model,
    service: info.service,
    action: info.action,
    price: pricing
  };
}

async function runtimePricingFor(info: ModelInfo, client: Pick<RuntimePricingClient, "listPriceSchedules">) {
  try {
    return await lookupRuntimePrice(client, {
      service: info.service,
      action: info.action,
      model: info.model
    });
  } catch (error) {
    return {
      error: runtimePricingErrorMessage(error),
      pricing_url: "https://runapi.ai/pricing"
    };
  }
}

export async function searchPromptsHandler(
  input: SearchPromptsParams,
  client: Pick<BusinessToolClient, "searchPrompts">
) {
  try {
    const response = await client.searchPrompts(input);
    return {
      source: "RunAPI Prompt API",
      count: response.prompts.length,
      pagination: response.pagination,
      prompts: response.prompts.map(promptSummary)
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      error: `Prompt API unavailable: ${message}`,
      hint: "Try again later or continue with list_models and get_model_info for model discovery."
    };
  }
}

function promptSummary(prompt: RunApiPrompt) {
  return {
    id: prompt.id,
    title: prompt.title,
    prompt: prompt.prompt,
    template: prompt.template,
    variables: prompt.variables,
    negative_prompt: prompt.negative_prompt,
    modality: prompt.modality,
    category: prompt.category,
    categories: prompt.categories,
    tags: prompt.tags || [],
    preview_url: prompt.preview_url,
    preview_width: prompt.preview_width,
    preview_height: prompt.preview_height,
    media: prompt.media || [],
    endpoints: prompt.eligible_endpoints || []
  };
}
