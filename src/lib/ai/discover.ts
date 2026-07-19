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

/**
 * Ask Claude for documented automated traffic-enforcement cameras near a
 * point. Returns only entries that pass Zod validation; an empty array means
 * the model knew of no verifiable cameras in the region (or declined).
 */
export async function discoverCameras(
  lat: number,
  lng: number,
  radiusMiles: number,
): Promise<DiscoveredCamera[]> {
  const anthropic = getClient();

  const response = await anthropic.messages.create({
    model: "claude-opus-4-8",
    max_tokens: 16000,
    thinking: { type: "adaptive" },
    system:
      "You are a traffic-safety data assistant. You catalog automated traffic-enforcement cameras (red-light cameras and speed cameras) operated by US state and local governments, based on publicly documented enforcement programs.",
    output_config: {
      format: {
        type: "json_schema",
        schema: SCAN_OUTPUT_SCHEMA,
      },
    },
    messages: [
      {
        role: "user",
        content: [
          `List automated traffic-enforcement cameras within ${radiusMiles} miles of latitude ${lat}, longitude ${lng} in the United States.`,
          "",
          "Rules:",
          "- Include only real, publicly documented installations from government enforcement programs you are confident exist (fixed red-light or speed cameras — not mobile vans, not license-plate readers, not toll gantries).",
          "- Coordinates should be accurate to the named intersection or road segment.",
          "- If you are not confident any documented cameras exist in this area, return an empty cameras array. Never invent locations.",
          "- Return at most 40 cameras, prioritizing those closest to the given point.",
        ].join("\n"),
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    return [];
  }
  if (response.stop_reason === "max_tokens") {
    throw new Error("AI camera discovery response was truncated");
  }

  const text = response.content.find((block) => block.type === "text")?.text;
  if (!text) {
    return [];
  }

  const parsed = rawResponseSchema.parse(JSON.parse(text));

  return parsed.cameras.flatMap((entry) => {
    const result = discoveredCameraSchema.safeParse(entry);
    return result.success ? [result.data] : [];
  });
}
