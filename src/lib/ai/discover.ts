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

/** JSON schema for the structured-output response (types only — Zod does range checks). */
const SCAN_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    cameras: {
      type: "array",
      items: {
        type: "object",
        properties: {
          city: { type: "string" },
          state: {
            type: "string",
            description: "Two-letter US state/district code, e.g. CA, NY, DC",
          },
          type: { type: "string", enum: ["red_light", "speed"] },
          location: {
            type: "string",
            description:
              'Intersection or road segment, e.g. "Main St & 1st Ave" or "I-95 NB near Exit 12"',
          },
          notes: {
            anyOf: [{ type: "string" }, { type: "null" }],
            description: "Short detail such as approach direction or program name",
          },
          lat: { type: "number" },
          lng: { type: "number" },
        },
        required: ["city", "state", "type", "location", "notes", "lat", "lng"],
        additionalProperties: false,
      },
    },
  },
  required: ["cameras"],
  additionalProperties: false,
};

const rawResponseSchema = z.object({ cameras: z.array(z.unknown()) });

/** Return the last text block's text from a response's content blocks. */
function lastText(content: Anthropic.Messages.ContentBlock[]): string | undefined {
  let text: string | undefined;
  for (const block of content) {
    if (block.type === "text") text = block.text;
  }
  return text;
}

/**
 * Step 1 — research current, documented cameras with live web search.
 *
 * The model is grounded in official/government sources at request time instead
 * of relying on training-cutoff recall, so it can surface recent installations
 * (e.g. California AB 645 speed-safety cameras) that memory alone misses. This
 * call deliberately does NOT use structured output: web search attaches source
 * citations, which are incompatible with `output_config.format`. It returns
 * free-form research notes that step 2 turns into structured records.
 */
async function researchCameras(
  anthropic: Anthropic,
  lat: number,
  lng: number,
  radiusMiles: number,
): Promise<string | null> {
  const messages: Anthropic.Messages.MessageParam[] = [
    {
      role: "user",
      content: [
        `Research automated traffic-enforcement cameras (fixed red-light cameras and fixed speed / speed-safety cameras) within roughly ${radiusMiles} miles of latitude ${lat}, longitude ${lng} in the United States.`,
        "",
        "Use web search to consult authoritative, current sources — city and state DOT / police pages, official speed-safety-camera program pages (including California AB 645 pilot cities such as San Francisco, San José, and Oakland), and reputable local reporting. Prioritize the most recent information; camera programs change and new ones launch.",
        "",
        "For each documented camera or camera location you are confident is real and currently operating, write one line with: city, state, type (red-light or speed), the intersection or road segment, and its approximate latitude/longitude. Note the operating program or approach direction when known.",
        "",
        "Rules:",
        "- Only include fixed automated enforcement cameras — NOT mobile speed vans, discontinued programs, license-plate readers, toll gantries, or general traffic/CCTV monitoring cameras.",
        "- Prefer breadth: cover every city in range that has a documented program.",
        "- Do not invent locations or coordinates. If you cannot find documented cameras, say so.",
      ].join("\n"),
    },
  ];

  // Server-side web search runs automatically; we only resume on `pause_turn`
  // (the server hit its per-turn tool-iteration cap and needs another request).
  let response: Anthropic.Messages.Message | null = null;
  let webSearchRequests = 0;
  let toolResultBlocks = 0;
  for (let i = 0; i < 4; i++) {
    response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 12000,
      thinking: { type: "adaptive" },
      output_config: { effort: "high" },
      system:
        "You are a traffic-safety data assistant. You catalog automated traffic-enforcement cameras (red-light and speed cameras) operated by US state and local governments, grounded in publicly documented, current enforcement programs.",
      tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 10 }],
      messages,
    });

    const usage = response.usage as { server_tool_use?: { web_search_requests?: number } };
    webSearchRequests += usage.server_tool_use?.web_search_requests ?? 0;
    toolResultBlocks += response.content.filter((b) =>
      b.type.includes("web_search"),
    ).length;

    if (response.stop_reason === "pause_turn") {
      messages.push({ role: "assistant", content: response.content });
      continue;
    }
    break;
  }

  const text = response ? (lastText(response.content) ?? null) : null;
  console.error(
    "[discover] research:",
    JSON.stringify({
      stopReason: response?.stop_reason ?? null,
      webSearchRequests,
      webSearchBlocks: toolResultBlocks,
      textChars: text?.length ?? 0,
      textHead: text?.slice(0, 400) ?? null,
    }),
  );

  if (!response || response.stop_reason === "refusal") {
    return null;
  }
  return text;
}

/**
 * Step 2 — turn the free-form research notes into validated, structured camera
 * records. No tools here, so structured output (`output_config.format`) is
 * available to guarantee the response shape; Zod then does range validation.
 */
async function extractCameras(
  anthropic: Anthropic,
  research: string,
  radiusMiles: number,
): Promise<DiscoveredCamera[]> {
  const response = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    output_config: {
      format: { type: "json_schema", schema: SCAN_OUTPUT_SCHEMA },
    },
    system:
      "You convert research notes about US automated traffic-enforcement cameras into structured records. Only include cameras clearly supported by the notes; never invent locations or coordinates. Coordinates must be accurate to the named intersection or road segment.",
    messages: [
      {
        role: "user",
        content: [
          `From the research notes below, extract every documented fixed red-light or speed camera into structured records. Return at most 40, prioritizing those closest to the center of the roughly ${radiusMiles}-mile search area.`,
          "",
          "Research notes:",
          research,
        ].join("\n"),
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    return [];
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("AI camera extraction response was truncated");
  }

  const text = lastText(response.content);
  if (!text) {
    return [];
  }

  const parsed = rawResponseSchema.parse(JSON.parse(text));
  const valid = parsed.cameras.flatMap((entry) => {
    const result = discoveredCameraSchema.safeParse(entry);
    return result.success ? [result.data] : [];
  });
  console.error(
    "[discover] extract:",
    JSON.stringify({
      rawCount: parsed.cameras.length,
      validCount: valid.length,
      speed: valid.filter((c) => c.type === "speed").length,
      redLight: valid.filter((c) => c.type === "red_light").length,
    }),
  );
  return valid;
}

/**
 * Discover documented automated traffic-enforcement cameras near a point,
 * grounded in live web search. Returns only entries that pass Zod validation;
 * an empty array means no verifiable cameras were found (or the model declined).
 */
export async function discoverCameras(
  lat: number,
  lng: number,
  radiusMiles: number,
): Promise<DiscoveredCamera[]> {
  const anthropic = getClient();

  const research = await researchCameras(anthropic, lat, lng, radiusMiles);
  if (!research) {
    return [];
  }

  return extractCameras(anthropic, research, radiusMiles);
}
