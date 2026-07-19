import { z } from "zod";

export const cameraTypeSchema = z.enum(["red_light", "speed"]);
export type CameraType = z.infer<typeof cameraTypeSchema>;

/** Camera as served by the API (timestamps serialized to strings). */
export const cameraSchema = z.object({
  id: z.number(),
  city: z.string(),
  state: z.string(),
  type: cameraTypeSchema,
  location: z.string(),
  notes: z.string().nullable(),
  lat: z.number(),
  lng: z.number(),
  source: z.string(),
});
export type CameraDTO = z.infer<typeof cameraSchema>;

export const nearbyCameraSchema = cameraSchema.extend({
  distanceMiles: z.number(),
});
export type NearbyCamera = z.infer<typeof nearbyCameraSchema>;

export const nearbyQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radiusMiles: z.coerce.number().positive().max(250).default(100),
});

export const scanRequestSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const scanResponseSchema = z.object({
  scanned: z.boolean(),
  alreadyScanned: z.boolean(),
  regionKey: z.string(),
  discovered: z.number(),
  inserted: z.number(),
});
export type ScanResponse = z.infer<typeof scanResponseSchema>;

/** Shape the AI discovery call must return for each camera. */
export const discoveredCameraSchema = z.object({
  city: z.string().min(1),
  state: z.string().length(2),
  type: cameraTypeSchema,
  location: z.string().min(1),
  notes: z.string().nullable(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type DiscoveredCamera = z.infer<typeof discoveredCameraSchema>;
