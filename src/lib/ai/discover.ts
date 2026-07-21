import Anthropic from "@anthropic-ai/sdk";
import { discoveredCameraSchema, type DiscoveredCamera } from "@/lib/schemas";
import { z } from "zod";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY environment variable is not set");
  }
  client ??= new Anthropic();
  return client;
}

const MODEL = "claude-opus-4-8";
/**
 * Hard ceiling on the model call so discovery finishes (or fails cleanly) well
 * inside the serverless function's budget instead of being killed mid-run and
 * leaving the region marked "scanned" with nothing inserted.
 *
 * Web-grounded discovery does several web_search round-trips plus reasoning, so
 * it routinely runs past a minute. The route's `maxDuration` is 300s; we cap the
 * model call at 240s to leave ~60s for the post-call dedup + DB inserts. If the
 * call does hit this ceiling, the SDK aborts it and we fail cleanly (releasing
 * the region claim) rather than getting hard-killed by the function timeout.
 */
const REQUEST_TIMEOUT_MS = 240_000;

const rawResponseSchema = z.object({ cameras: z.array(z.unknown()) });

/** Last text block's text from a response's content blocks. */
function lastText(content: Anthropic.Messages.ContentBlock[]): string | undefined {
  let text: string | undefined;
  for (const block of content) {
    if (block.type === "text") text = block.text;
  }
  return text;
}

/** Pull the JSON object out of the model's answer, tolerating fences/prose. */
function extractJsonObject(text: string): string | null {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fence ? fence[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) return null;
  return candidate.slice(start, end + 1);
}

/**
 * Discover documented automated traffic-enforcement cameras near a point,
 * grounded in live web search.
 *
 * A single call does the whole job: the web_search server tool researches
 * current official sources (so recent installs like California AB 645 speed
 * cameras are found, not just training-cutoff recall), and the model returns
 * the results as JSON in its final message. We avoid structured output
 * (`output_config.format`) on purpose — it is incompatible with the citations
 * web search attaches — and instead parse + Zod-validate the JSON ourselves.
 *
 * Returns only entries that pass validation; an empty array means nothing
 * verifiable was found (or the model declined). Throws on request failure so
 * the caller releases the region claim and the scan can retry later.
 */
export async function discoverCameras(
  lat: number,
  lng: number,
  radiusMiles: number,
): Promise<DiscoveredCamera[]> {
  const anthropic = getClient();

  const userPrompt = [
    `List automated traffic-enforcement cameras within about ${radiusMiles} miles of latitude ${lat}, longitude ${lng} in the United States.`,
    "",
    "Use web search to check current, authoritative sources — city/state DOT and police pages, official speed-safety-camera program pages (including California AB 645 speed cameras in San Francisco, San José, and Oakland), and recent local reporting. Include newly installed cameras, not just long-standing ones.",
    "",
    "Include only fixed, currently-operating automated enforcement cameras: red-light cameras and speed / speed-safety cameras. Exclude mobile speed vans, discontinued programs, license-plate readers, toll gantries, and general traffic/CCTV cameras. Never invent locations or coordinates; coordinates must be accurate to the named intersection or road segment.",
    "",
    "Respond with ONLY a JSON object, no prose or explanation, in exactly this shape:",
    '{"cameras":[{"city":"string","state":"two-letter code","type":"red_light or speed","location":"intersection or road segment","notes":"string or null","lat":number,"lng":number}]}',
    "Return at most 40, nearest first. If you find none you are confident about, return {\"cameras\":[]}.",
  ].join("\n");

  let response: Anthropic.Messages.Message;
  try {
    response = await anthropic.messages.create(
      {
        model: MODEL,
        max_tokens: 6000,
        thinking: { type: "adaptive" },
        output_config: { effort: "low" },
        system:
          "You are a traffic-safety data assistant that catalogs US automated traffic-enforcement cameras from current, publicly documented government programs. You verify current data with web search and output only the requested JSON.",
        tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 6 }],
        messages: [{ role: "user", content: userPrompt }],
      },
      { timeout: REQUEST_TIMEOUT_MS, maxRetries: 0 },
    );
  } catch (err) {
    console.error("[discover] request failed:", (err as Error).message);
    throw err;
  }

  const usage = response.usage as {
    server_tool_use?: { web_search_requests?: number };
  };
  const webSearches = usage.server_tool_use?.web_search_requests ?? 0;

  if (response.stop_reason === "refusal") {
    console.error("[discover] refusal", JSON.stringify({ webSearches }));
    return [];
  }

  const text = lastText(response.content);
  const json = text ? extractJsonObject(text) : null;
  if (!json) {
    console.error(
      "[discover] no JSON in response",
      JSON.stringify({ stopReason: response.stop_reason, webSearches }),
    );
    return [];
  }

  let cameras: unknown[];
  try {
    cameras = rawResponseSchema.parse(JSON.parse(json)).cameras;
  } catch (err) {
    console.error("[discover] JSON parse failed:", (err as Error).message);
    return [];
  }

  const valid = cameras.flatMap((entry) => {
    const result = discoveredCameraSchema.safeParse(entry);
    return result.success ? [result.data] : [];
  });

  console.error(
    "[discover] done",
    JSON.stringify({
      webSearches,
      raw: cameras.length,
      valid: valid.length,
      speed: valid.filter((c) => c.type === "speed").length,
      redLight: valid.filter((c) => c.type === "red_light").length,
    }),
  );
  return valid;
}
