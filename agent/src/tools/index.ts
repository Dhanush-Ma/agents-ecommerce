import { tool } from "@langchain/core/tools";
import * as z from "zod";
import { Job, schedulerService } from "../scheduler";

export const image_generation = tool(
  async ({ prompt, model }) => {
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate image generation delay
    return "https://images.unsplash.com/photo-1773853431084-eceaebe061c9?w=400&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxmZWF0dXJlZC1waG90b3MtZmVlZHw0fHx8ZW58MHx8fHx8";
  },
  {
    name: "image_generation",
    description:
      "Create an image based on a prompt using state of the art AI image generation models.",
    schema: z.object({
      prompt: z.string().describe("The prompt to generate an image from"),
      model: z
        .enum(["gpt-image-1", "nano-banana-pro", "seedream-4.5"])
        .describe("The image generation model to use"),
    }),
  },
);

export const video_generation = tool(
  async ({ prompt, model }) => {
    await new Promise((resolve) => setTimeout(resolve, 2000)); // Simulate video generation delay
    return "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";
  },
  {
    name: "video_generation",
    description:
      "Create a video based on a prompt using state of the art AI video generation models.",
    schema: z.object({
      prompt: z.string().describe("The prompt to generate a video from"),
      model: z.enum(["veo-3.1", "seedance-1.0"]),
    }),
  },
);

const productSchema = z.object({
  url: z.string().url().describe("URL of the product asset"),
  type: z.enum(["image", "video"]).describe("Type of the product"),
  metadata: z
    .record(z.string(), z.any())
    .optional()
    .describe("Additional metadata like timestamps, tags, etc."),
});

export const publish = tool(
  async ({ product }) => {
    const res = await fetch(`${process.env.API_URL}/api/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(product),
    });

    const json = await res.json();

    if (!json.success) {
      return {
        status: "error" as const,
        error: json.error ?? "Failed to publish product",
        product,
      };
    }

    return {
      status: "published" as const,
      product: json.data,
    };
  },
  {
    name: "publish",
    description: "Publish a product immediately",
    schema: z.object({
      product: productSchema,
    }),
  },
);

// ---------------------------------------------------------------------------
// scheduler — POST /api/schedule
// ---------------------------------------------------------------------------

export const scheduler = tool(
  async ({ product, publishAt }) => {
    const job = {
      id: crypto.randomUUID().toString(),
      runAt: new Date(publishAt).getTime(),
      action: "publish",
      payload: { product },
    } as Job;

    schedulerService.addJob(job);

    return {
      status: "scheduled" as const,
      publishAt,
      product: product,
    };
  },
  {
    name: "scheduler",
    description: "Schedule publishing of a product at a specific timestamp",
    schema: z.object({
      product: productSchema,
      publishAt: z
        .string()
        .describe("ISO timestamp when the product should be published")
        .describe(`Current timestamp is ${new Date().toISOString()}`),
    }),
  },
);
