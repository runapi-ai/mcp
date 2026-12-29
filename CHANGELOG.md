# Changelog

## [v0.21.0](https://github.com/runapi-ai/mcp/releases/tag/v0.21.0) - 2026-12-29

### Added
- Support Seedance 2.6, Seedance 2.6 Flash, Seedance 2.5 omni_reference_task_type, and the Seedance 2.5 draft creation and final render workflow.


## [v0.20.1](https://github.com/runapi-ai/mcp/releases/tag/v0.20.1) - 2026-12-28

### Changed
- Stop advertising all eight retired Producer FUZZ models as callable and include retirement metadata.


## [v0.20.0](https://github.com/runapi-ai/mcp/releases/tag/v0.20.0) - 2026-12-22

### Added
- Add GLM-5.4, MiniMax-M4 and Qwen4-Max text model discovery with Chat Completions and basic text compatibility protocols.
- Add pinned deepseek-v4.1-flash-1214 discovery across all four compatibility protocols.
- Use midjourney-v8.2 for standard fast image generation with optional prompt translation and split images.


## [v0.19.1](https://github.com/runapi-ai/mcp/releases/tag/v0.19.1) - 2026-12-17

### Added
- `get_model_info` now recognizes LLM-protocol models such as `omni-moderation-latest` and returns the RunAPI API operation that serves them (for example `POST /v1/moderations`) instead of reporting an unknown model.
- Add GPT-6.3 Astra conversational protocol operations to the aggregate MCP contract.

### Changed
- Update Hono to 4.13.18 and @hono/node-server to 2.1.8 in the MCP lockfiles, including Hosted MCP.
- Lower Cloudflare Workers observability head_sampling_rate to 0.05 in workers/hosted-mcp/wrangler.jsonc to align with production telemetry settings.

### Fixed
- `create_task`, `get_task` and `check_pricing` now accept services with dots in their slug, such as `gpt-image-2.5`, and route them to the API namespace `gpt_image_2_5`; either spelling works as the `service` argument.
- `list_models` now lists endpoints that take no model, such as Suno `voice_to_validation_phrase`, `generate_voice` and `check_voice`.


## [v0.19.0](https://github.com/runapi-ai/mcp/releases/tag/v0.19.0) - 2026-12-08

### Added
- Submit bug reports with a stable idempotency key and receive a report reference.
- `search_prompts` now returns stored, approved example videos alongside approved example images in `media` in source order, using permanent `cdn.runapi.ai` URLs bound to their approved SHA-256. Reference media and unapproved or unstored examples remain excluded.
- Add HappyWan and HappyWan Prime text-to-video contract metadata to the aggregate RunAPI MCP server.

### Changed
- Restrict Flux Kontext `safety_tolerance` to integers `0` through `2` (default `2`) in the embedded MCP contract.
  Migration: Use an integer from `0` to `2` or omit `safety_tolerance`.

### Removed
- Remove 480p and 580p from Wan Animate Move resolution choices and default to 720p.
  Migration: Use 720p or omit output_resolution for Move. Replace continues to support 480p, 580p, and 720p.
- Remove `spicy` from Grok Imagine video `motion_style` options in the embedded MCP contract.
  Migration: Use `fun`, `normal`, or omit `motion_style` when calling Grok Imagine video tools.
- Remove the retired enable_safety_checker option from the embedded MCP contract.
  Migration: Omit enable_safety_checker from requests; the API silently ignores it for existing callers.


## [v0.18.0](https://github.com/runapi-ai/mcp/releases/tag/v0.18.0) - 2026-11-30

### Added
- `search_prompts` now returns each Prompt's approved example images in `media`, including the cover image of a video Prompt. Example videos and reference images are not returned.
- `search_prompts` now returns recorded width and height for RunAPI-hosted Prompt covers in `media` and beside `preview_url`; other images remain nullable.
- Support nano-banana-2.1 for single-image generation and editing at 1K, 2K, and 4K.
- Expose Muse Video text-to-video and image-to-video endpoints through the MCP catalog.
- Add optional server metadata and branded icons for Hosted MCP connectors.
- `search_prompts` now returns grouped prompt categories under `use`, `style`, and `subject`, and accepts a vocabulary slug or deprecated previous value for `category`.
- Add GPT Image 2.6 text-to-image and image editing models and request fields to the aggregate API contract.
- Support the three public Seedream 5.5 model IDs, output resolution and background controls, and layer decomposition image limits and text recognition.
- Add KIE image and video upscaling tools with request schemas and task polling.
- Add MiniMax H3 text-to-image and image editing with typed image results.
- Expose Flash 1.2 generation and continuation through the embedded contract.
- Add Nemotron 3.5 speech-to-text task creation and result retrieval.
- Add Suno Speech generation from a description or an exact script with asynchronous task retrieval.
- Support Seedance 2.5 Flash with frame and audio-only references and explicit reference task types.
- Support Kling 4.0 standard, series, ecommerce, and webpage images with ordered image results.
- Expose LTX Video text, image, and audio-to-video tools through the aggregate MCP contract.
- Expose 4k output resolution for Seedance 2.5, with H.265 (HEVC) 10-bit output.
- Expose `sort`, `has_image`, and `runnable_by` parameters in `search_prompts` and return `endpoints[].request_example` ready for `create_task`.

### Changed
- Add Kling 4.0 keyframe and reference-to-video actions to the aggregate MCP contract.
- Require Zod 4.6.6 or newer for the Hosted MCP runtime and drop Zod 3.x, which has no patch for GHSA-mrhx-c7xc-m3w5.
- Update Hosted MCP body-parser to 2.4.0 and fast-uri to 3.1.9.
- Update MCP dependency locks for proxy-addr 2.0.8, ip-address 10.7.5, and body-parser 2.4.0.
- Refresh MCP dependency locks to versions without known high or critical advisories while retaining prior security updates.
- Update Hosted MCP vitest and @vitest/mocker from 4.1.10 to 4.1.12 for security maintenance.
- Update @hono/node-server from 1.19.14 to 2.1.5 in the Hosted MCP and MCP root locks for GHSA-rmxm-3fg6-px4f.
- Bind Hosted MCP credential verification and task requests to a fresh edge-derived client IP assertion and return the documented IP allowlist error.
- Accept omitted and empty Producer prompt and lyrics values while retaining the instrumental lyrics validation.
- Make the Suno add-samples start_seconds argument optional and default it to 0 seconds in the Hosted MCP contract.
- Expose Kling V3 Omni image-to-video custom multi-shot fields, conditional prompt validation, and fixed aspect ratios in the aggregate MCP contract.
- Explain that prompt search has an anonymous quota without a key and bills returned prompts with a topped-up key.
- `search_prompts` now returns prompt text with default argument values filled in, plus the original `template` and ordered `variables` for editing.
- The nano-banana-edit edit_image contract now accepts 1 to 10 source_image_urls, matching the service limit.
- Expose only the Suno V6 model family (`suno-v6`, `suno-v6-mini`, `suno-v6-wild`) in the aggregate MCP contract and catalog examples.
- Update search_prompts descriptions, server instructions, and READMEs to reflect free tiered rate limits instead of per-prompt billing.

### Fixed
- Require a nonempty dialogue array whose turns contain text and voice, matching the ElevenLabs text-to-dialogue API contract.


## [v0.17.0](https://github.com/runapi-ai/mcp/releases/tag/v0.17.0) - 2026-10-29

### Added
- `search_prompts` now returns each Prompt's approved example images in `media`, including the cover image of a video Prompt. Example videos and reference images are not returned.
- Support nano-banana-2.1 for single-image generation and editing at 1K, 2K, and 4K.
- Expose Muse Video text-to-video and image-to-video endpoints through the MCP catalog.

### Changed
- Require Zod 4.6.6 or newer for the Hosted MCP runtime and drop Zod 3.x, which has no patch for GHSA-mrhx-c7xc-m3w5.
- Update Hosted MCP body-parser to 2.4.0 and fast-uri to 3.1.9.
- Update MCP dependency locks for proxy-addr 2.0.8, ip-address 10.7.5, and body-parser 2.4.0.
- Refresh MCP dependency locks to versions without known high or critical advisories while retaining prior security updates.
- Update Hosted MCP vitest and @vitest/mocker from 4.1.10 to 4.1.12 for security maintenance.


## [v0.16.2](https://github.com/runapi-ai/mcp/releases/tag/v0.16.2) - 2026-10-23

### Changed
- Update Hosted MCP Hono from 4.12.31 to 4.13.13.
- Update Hosted MCP Vite from 8.1.5 to 8.3.5 and refresh its transitive build dependencies.
- Withhold unreleased Vidu and Qwen 2.1 callable metadata; constrain unconfirmed Seedance adaptive-duration projections where present.


## [v0.16.1](https://github.com/runapi-ai/mcp/releases/tag/v0.16.1) - 2026-10-22

### Fixed
- Configure Hosted MCP to redact query strings in platform request logs and disable Logpush exports while retaining invocation logs.
- Upgrade @modelcontextprotocol/sdk to ^1.32.1 to address security advisories.


## [v0.16.0](https://github.com/runapi-ai/mcp/releases/tag/v0.16.0) - 2026-10-15

### Breaking
- Change search_prompts to prefixed string IDs and Prompt Collection summaries; remove the featured filter and legacy service, action, runapi_model, and featured fields.
  Migration: Remove featured arguments, treat prompt IDs as prm_ strings, and read prompt text and eligible endpoints from the new Prompt Collection shape.
- Fish s1, s2-pro and s2.1-pro temporary cloning accepts at most one HTTPS audio URL with its exact transcript and cannot be combined with voice_id.
  Migration: Upload local or Base64 audio through POST /api/v1/files, pass the returned URL in references[0].audio with exact text, keep one sample and remove voice_id. Ensure the URL remains valid while queued and read. Choose voice_id alone for an existing voice.

### Added
- Add Qwen 2.1 text-to-image and edit-image tools to the aggregate MCP contract; the content safety toggle is available on text-to-image only.
- Add HeyGen Video text-to-video and image-to-video tools to the aggregate MCP contract.
- Add custom and automatic shot_type storyboarding with optional sound and custom shot duration constraints.
- Add Vidu Q4 image-to-video and reference-to-video creation and task retrieval.

### Changed
- The aggregate MCP contract accepts background transparent for seedream-5-pro-edit only, with output_format png.
- The aggregate MCP contract accepts background as transparent, opaque, or auto for GPT Image 2 and GPT Image 2.5 text-to-image and edit-image.
- The aggregate MCP contract accepts duration_seconds -1 (automatic) in addition to 4-15 for seedance-2.0, seedance-2.0-fast, and seedance-2-mini.
- Declare the server defaults for aspect_ratio on Kling 3.0, v2.5 Turbo and v2.1 Master text_to_video, Seedance 2.0, 2.0 Fast and 2 Mini, Flux 2 Flex and Pro and HappyHorse text_to_video, generate_audio on Seedance 2.0 and 2.0 Fast, output_resolution on OmniHuman 1.5, and aspect_ratio (1:1) and output_resolution (2k) on Seedream v4 text_to_image and edit_image in the aggregate MCP contract.
- Update Grok Imagine, Seedance 2.5, Seedream, and Wan 2.7 Image parameter limits.
- Link MiniMax H3 pricing directly to the published model price table.
- Declare output_count default 1 for every Ideogram V3 model in the aggregate MCP contract, matching the image count the service generates when the field is omitted.
- Non-Pro Seedream edit models no longer disclose background. Seedream 5 Pro edit continues to disclose only transparent.

### Removed
- Remove retired model choices from creation metadata and document historical task lookup.
  Migration: Retired models return HTTP 410 for new requests. Query existing task IDs with the original task endpoint; no automatic replacement is applied.
- Remove the Kling motion-control background_source parameter, which the API no longer accepts.
  Migration: Drop background_source from Kling motion-control requests; the API returns 400 when it is sent.

### Fixed
- Use explicit retirement metadata to exclude retired media models from discovery and creation recommendations.
  Migration: Query existing tasks with get_task. Retirement replacements are informational and do not remap model IDs.


## [v0.15.0](https://github.com/runapi-ai/mcp/releases/tag/v0.15.0) - 2026-09-30

### Changed
- Send tool arguments to the service without local model, enum, range, required-field, or cross-field validation. Tool descriptions still list declared types and known values.
  Migration: Invalid arguments now return the service's error, including its message, instead of a local tool-input rejection.
- Declare the auto server default for audio_setting on happyhorse edit_video in the aggregate MCP contract.


## [v0.14.0](https://github.com/runapi-ai/mcp/releases/tag/v0.14.0) - 2026-09-29

### Changed
- Require output_resolution for Wan 2.5 and Kling 3.0 motion control, audio for Wan 2.6 Flash edit, and duration_seconds for sound effects, add the Kling 2.6 sound-mode and Hailuo 2.3 1080p duration rules, and declare server defaults for optional media fields, in the aggregate MCP contract.
- The aggregate MCP contract accepts only duration_seconds 5 or 10 for wan-2.5-image-to-video and wan-2.5-text-to-video.


## [v0.13.1](https://github.com/runapi-ai/mcp/releases/tag/v0.13.1) - 2026-09-28

### Fixed
- MCP plugin tests no longer store an API key-shaped fixture as a string literal.


## [v0.13.0](https://github.com/runapi-ai/mcp/releases/tag/v0.13.0) - 2026-09-28

### Added
- Serve the authenticated Hosted MCP transport directly from `https://runapi.ai/.well-known/mcp`.
- Add typesafe/system-one and jev-latest to the aggregate MCP contract catalog.

### Changed
- Build the Hosted MCP Worker with the globally installed wrangler CLI instead of a Worker-local dependency.
- Hosted MCP 503 responses now say "Service temporarily unavailable", matching the rest of RunAPI.
- Add remaster_audio variation_category and updated Live delegation descriptions to the aggregate MCP contract.

### Fixed
- Preserve arbitrary TypeSafe state and question data, including string and array state, in MCP requests.


## [v0.12.7](https://github.com/runapi-ai/mcp/releases/tag/v0.12.7) - 2026-09-16

### Fixed
- Remove scanner-detectable test fixture secrets from the aggregate MCP security scan surface.


## [v0.12.6](https://github.com/runapi-ai/mcp/releases/tag/v0.12.6) - 2026-09-16

### Added
- Add Suno V6 model variants to the aggregate MCP contract.
- Add the Suno persona, voice, style-expansion, timestamped-lyrics, audio-export, music-visualization, and music-from-sample capabilities to the aggregate MCP contract.

### Changed
- Refresh generated MCP contract metadata for canonical Voice consumption.


## [v0.12.5](https://github.com/runapi-ai/mcp/releases/tag/v0.12.5) - 2026-09-11

### Added
- Add GPT Image 2.5 Flare and Sunburst request contracts to aggregate MCP metadata.

### Changed
- Align MCP landing page with unified site navigation and visual design refresh.
- Keep model catalog navigation available from the MCP page and its Markdown version while preserving existing URLs.

### Fixed
- Remove signup bonus advertising from the MCP page while keeping account and API key access available.


## [v0.12.4](https://github.com/runapi-ai/mcp/releases/tag/v0.12.4) - 2026-09-09

### Changed
- Link the MCP installation section to the localized Developer Docs Overview.
- Validate Nano Banana Pro requests with no more than eight reference images.

### Fixed
- Reject non-auto aspect ratios for Seedance 2.5 frame-guided video requests before submission.


## [v0.12.3](https://github.com/runapi-ai/mcp/releases/tag/v0.12.3) - 2026-09-07

### Added
- Add gemini-omni-flash-1-1 video generation with frame controls and model-specific validation.
- Expose the optional full-body character reference field in the aggregate MCP contract.

### Fixed
- Add optional prompt input for Suno add samples requests.


## [v0.12.2](https://github.com/runapi-ai/mcp/releases/tag/v0.12.2) - 2026-09-04

### Breaking
- Correct Image 2.0 edit validation to require source_image_urls and aspect_ratio instead of task-based edit fields.
  Migration: Replace source_task_id and mask_indices with one to five source_image_urls and an aspect_ratio; prompt is optional.

### Added
- Add Grok Imagine Image 2.0 text-to-image, segment-map, and segment-backed image editing requests.
- Accept public image_url inputs for Image 2.0 segment-map requests.

### Changed
- Refresh aggregate contract metadata for hybrid terminal and 202 Task API responses.
- Allow Hosted MCP tools to follow deferred Task Result locations and return terminal response bodies.
- Add length limits for prompt, lyrics, style, title and range limits for style_weight, weirdness_constraint, audio_weight across Suno endpoints.

### Deprecated
- Deprecate source_task_id for Image 2.0 segment-map requests.
  Replacement: Send image_url instead; source_task_id remains accepted for compatibility.

### Fixed
- Restrict the Topaz image upscale tool to the supported 1x, 2x, and 4x factors.


## [v0.12.1](https://github.com/runapi-ai/mcp/releases/tag/v0.12.1) - 2026-08-25

### Breaking
- Correct Image 2.0 edit validation to require source_image_urls and aspect_ratio instead of task-based edit fields.
  Migration: Replace source_task_id and mask_indices with one to five source_image_urls and an aspect_ratio; prompt is optional.

### Added
- Add Grok Imagine Image 2.0 text-to-image, segment-map, and segment-backed image editing requests.
- Accept public image_url inputs for Image 2.0 segment-map requests.

### Deprecated
- Deprecate source_task_id for Image 2.0 segment-map requests.
  Replacement: Send image_url instead; source_task_id remains accepted for compatibility.

### Fixed
- Restrict the Topaz image upscale tool to the supported 1x, 2x, and 4x factors.


## [v0.12.0](https://github.com/runapi-ai/mcp/releases/tag/v0.12.0) - 2026-08-21

### Added
- Add Fish Audio voice creation, listing, lookup, and reusable voice_id contract metadata.
- Add Grok Imagine Image 2.0 text-to-image, segment-map, and segment-backed image editing requests.
- Accept 1080p output resolution for Seedance 2.5 video generation.
- Add Kling text-to-video and edit-video tools to the aggregate MCP contract.

### Fixed
- Reject Suno text-to-music auto_lyrics prompts longer than 3000 characters before creating a task.


## [v0.11.0](https://github.com/runapi-ai/mcp/releases/tag/v0.11.0) - 2026-08-17

### Added
- Add Fish Audio voice creation, listing, lookup, and reusable voice_id contract metadata.

### Fixed
- Reject Suno text-to-music auto_lyrics prompts longer than 3000 characters before creating a task.


## [v0.10.0](https://github.com/runapi-ai/mcp/releases/tag/v0.10.0) - 2026-08-14

### Changed
- Serve Hosted and Local aggregate model discovery entirely from the MCP Embedded Catalog.

### Removed
- Remove catalog_models, runtime model merging, and the unsupported LLM discovery filter from aggregate discovery.
  Migration: Use list_models and actions[].models for the executable model roster exposed by this server release.

### Fixed
- Describe replace-section windows as requiring at least 10 seconds without a 60-second maximum.
- Accept enable_safety_checker for Hailuo 02 Pro image-to-video and Wan 2.7 video edit requests.


## [v0.9.1](https://github.com/runapi-ai/mcp/releases/tag/v0.9.1) - 2026-08-12

### Added
- Add the Seedream layer decomposition contract to aggregate MCP discovery and execution.
- Expose Seedance 2.5 fields and validation through the aggregate MCP server.

### Changed
- Publish the complete MCP landing page content and structured metadata in its Markdown representation.

### Removed
- Stop advertising the retired gpt-5.2-pro model.
  Migration: Use a currently advertised GPT model instead; gpt-5.2 remains available through Chat Completions but no longer supports Responses.

### Fixed
- Expose the Runway text-only and first-frame aspect_ratio rules from the shared Input Contract.
- Reject enable_safety_checker for Hailuo 02 Pro image-to-video and Wan 2.7 video edit requests.


## [v0.9.0](https://github.com/runapi-ai/mcp/releases/tag/v0.9.0) - 2026-08-10

### Breaking
- Reject OmniHuman audio-to-video prompts over 300 characters before sending the request.
  Migration: Upgrade the MCP server and shorten OmniHuman audio-to-video prompts to 300 characters or fewer.

### Added
- Add contract metadata for Suno music inspiration requests.


## [v0.8.0](https://github.com/runapi-ai/mcp/releases/tag/v0.8.0) - 2026-08-07

### Added
- Add MiniMax H3 input rules to the aggregate MCP contract.


## [v0.7.4](https://github.com/runapi-ai/mcp/releases/tag/v0.7.4) - 2026-08-06

### Added
- Register Suno tools for stitching audio, remastering audio, and adding samples from a selected time range.

### Changed
- Guide MCP users through a recommended Hosted setup or a Local compatibility setup with client-specific connection, authentication, verification, and troubleshooting steps.


## [v0.7.3](https://github.com/runapi-ai/mcp/releases/tag/v0.7.3) - 2026-08-04

### Changed
- Resolve MCP prices from the RunAPI Price Schedule API instead of embedded package data.

### Fixed
- Cancel the Hosted MCP pricing subrequest when its deadline expires or its parent request disconnects.


## [v0.7.2](https://github.com/runapi-ai/mcp/releases/tag/v0.7.2) - 2026-07-29

### Added
- Publish Hosted MCP OAuth discovery and OAuth-first setup for Claude Desktop, Cursor, VS Code, and Windsurf.

### Removed
- Remove seedance-v1-lite from aggregate MCP contract data.
  Migration: Use seedance-v1-pro or another supported Seedance model.

### Fixed
- Point the aggregate MCP product documentation link to the canonical Rails Developer Docs guide entry.
- Use kill-switch containment and forward-fix recovery across Durable Object migrations.


## [v0.7.1](https://github.com/runapi-ai/mcp/releases/tag/v0.7.1) - 2026-07-28

### Changed
- Serve the canonical authentication guide at auth.md.

### Fixed
- Invoke Cloudflare fetch without adapter receivers across credential verification, business requests, and error reporting so requests are no longer converted into service availability errors before reaching RunAPI.
- Record redacted credential verification failure stages so service availability errors can be diagnosed without exposing credentials or response payloads.


## [v0.7.0](https://github.com/runapi-ai/mcp/releases/tag/v0.7.0) - 2026-07-28

### Breaking
- Return current runtime Price Schedule data from get_model_info and check_pricing instead of the package pricing snapshot.
  Migration: Read the returned price_schedule object and handle an explicit runtime pricing lookup error with its canonical pricing link.

### Added
- Include Kling O1 text-to-video and image-to-video contracts, pricing metadata, and reference-media validation.
- Return a task reference fallback when Completion Wait concurrency is unavailable.
- Add Hosted MCP connection guidance and audited release safeguards for remote clients.

### Changed
- Include Flux 2 Max models and request constraints in aggregate MCP discovery and validation data.

### Fixed
- Preserve RunAPI Task Billing Facts in create_task and get_task responses without representing a general Price Schedule as a task charge.


## [v0.6.0](https://github.com/runapi-ai/mcp/releases/tag/v0.6.0) - 2026-07-23

### Added
- Stream asynchronous create_task waits over request-scoped SSE with heartbeats, optional client-token progress, and the terminal result in the same response.
- Return a non-error Task Reference Fallback with continuation fields when the 300-second Completion Wait deadline is reached.

### Fixed
- Keep synchronous and submit-only task calls on JSON responses, and never invent a progress token for clients that did not provide one.


## [v0.5.0](https://github.com/runapi-ai/mcp/releases/tag/v0.5.0) - 2026-07-23

### Breaking
- Require a caller-generated idempotency_key on every create_task call and preserve it as the RunAPI Idempotency-Key header.
  Migration: Generate one opaque key per logical task and reuse it only with identical input when retrying an unknown create result.

### Added
- Let Hosted MCP sessions check balance, create tasks without waiting, and query task status through request-scoped credentials.

### Fixed
- Preserve the created task ID and current status when optional polling times out or disconnects so callers can continue with get_task without recreating the task.


## [v0.3.0](https://github.com/runapi-ai/mcp/releases/tag/v0.3.0) - 2026-07-22

### Added
- Add inline Fish Audio reference samples to the aggregate speech contract.
- Add Suno lyric blending and its current contract metadata.
- Add Grok 4.3 and Grok 4.5 Responses support to the aggregate model contract.
- Add Flux image generation and editing contract data to aggregate model discovery and pricing lookup.

### Changed
- Refresh the embedded pricing data after the reviewed Suno generation pricing change.

### Removed
- Remove `gemini-3-pro-preview` from the aggregate MCP model contract.
  Migration: Choose another currently supported model ID; no replacement alias is provided.

### Fixed
- Sync Grok Imagine 1.5 Fast pricing metadata with the canonical catalog.


## [v0.2.1](https://github.com/runapi-ai/mcp/releases/tag/v0.2.1) - 2026-07-21

### Added
- Expose optional `seed` constraints for Seedance 1.5 Pro and V1 Pro Fast tools.

### Changed
- Refresh the embedded catalog and pricing data from the canonical RunAPI contract.


## [v0.2.0](https://github.com/runapi-ai/mcp/releases/tag/v0.2.0) - 2026-07-20

### Breaking
- Replace Grok Imagine image-to-video `source_image_urls` with scalar `source_image_url`.
  Migration: Set `source_image_url` to the source image URL when creating an image-to-video task.

### Added
- Refresh the aggregate contract and pricing data so `shorten_prompt` is available through the all-model MCP server.
- Include the current Grok Imagine Video 1.5 Fast contract and pricing data in the aggregate MCP server.
- Add Gemini TTS model discovery, input contracts, task creation, and task polling.
- Add Seedream 5 Pro text-to-image and edit-image models with model-specific validation.
- Expose advanced stem separation parameters and response metadata through the aggregate MCP server.

### Changed
- Publish Seedream 5-Lite output format metadata and model-specific validation in the aggregate MCP server.

### Fixed
- Enforce model-specific collection limits from the current RunAPI input contract.


## [v0.1.19](https://github.com/runapi-ai/mcp/releases/tag/v0.1.19) - 2026-07-18

### Fixed
- Remove retired Claude and Qwen model IDs from the aggregate MCP server.

## [v0.1.18](https://github.com/runapi-ai/mcp/releases/tag/v0.1.18) - 2026-07-17

### Changed
- Add Midjourney contract and pricing data to the aggregate MCP server.
- Include refreshed Midjourney pricing data and robust aggregate input-rule handling for required-only schemas.

## [v0.1.17](https://github.com/runapi-ai/mcp/releases/tag/v0.1.17) - 2026-07-16

### Changed
- Add Kling V3 Turbo text-to-video and image-to-video contract data to the aggregate MCP server.
- Read generated input rules from contract data and reject invalid Kling V3 Turbo parameter combinations before task creation.
- Refresh aggregate MCP contract and pricing data slices so Grok Imagine Video 1.5 Preview appears in model discovery and task creation.

## [v0.1.16](https://github.com/runapi-ai/mcp/releases/tag/v0.1.16) - 2026-07-08

### Changed
- Refresh bundled MCP contract and pricing data for current catalog models.

## [v0.1.15](https://github.com/runapi-ai/mcp/releases/tag/v0.1.15) - 2026-07-08

### Changed
- Publish aggregate MCP login onboarding, optional API key metadata, and refreshed server instructions.

## [v0.1.14](https://github.com/runapi-ai/mcp/releases/tag/v0.1.14) - 2026-07-08

### Changed
- Refresh aggregate contract data for the RunAPI MCP server.
- Publish the v0.1.14 MCP package and registry metadata.

## [v0.1.13](https://github.com/runapi-ai/mcp/releases/tag/v0.1.13) - 2026-06-24

### Fixed
- Refresh aggregate contract and pricing data for Seedance text-to-video.
- Add release smoke coverage so aggregate data must match the committed RunAPI contract and pricing sources before publishing.

## [v0.1.12](https://github.com/runapi-ai/mcp/releases/tag/v0.1.12) - 2026-06-24

### Changed
- Publish aggregate MCP server v0.1.12.
- Pin the package to @runapi.ai/mcp-core v0.1.3.
- Refresh package and MCP Registry metadata for this release.

## [v0.1.11](https://github.com/runapi-ai/mcp/releases/tag/v0.1.11) - 2026-06-24

### Changed
- Publish the aggregate server covering the full model catalog, aligned with the shared MCP runtime. Adds a committed lockfile so the repo CI and Docker build run npm ci.

## Legacy notes without GitHub Release provenance

### 0.1.9

- Internal: extracted reusable logic into the standalone `@runapi.ai/mcp-core` package; the server now consumes it. No change to tools, behavior, or output.

### 0.1.8

- Removed `chat` tool. LLM users should connect directly via SDK.

### 0.1.5

- Added free `search_prompts` tool backed by the RunAPI Prompt API.
- Added prompt search filters for modality, category, tags, query, model, featured, and pagination.
- Aligned Apache-2.0 package metadata and npm tarball contents for public release.

### 0.1.4

- Added Official MCP Registry metadata.

### 0.1.0

- Initial RunAPI MCP server.
- Added free catalog tools: `list_models`, `get_model_info`, `list_actions`, `check_pricing`.
- Added authenticated tools: `create_task`, `get_task`, `check_balance`.
- Added service route normalization for authenticated media task URLs.
- Added long-running media polling hardening for audio-like tasks.
- Added init command for Claude Code, Cursor, Windsurf, VS Code, and Roo.
- Added Claude Code plugin assets, manual eval scenarios, CI validation, Glama metadata, and distribution listing drafts.
