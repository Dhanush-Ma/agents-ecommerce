/**
 * Next.js App Router — All product API routes in one file
 * Place this file at: app/api/[[...route]]/route.ts
 *
 * Endpoints:
 *   POST /api/publish                   — create a product
 *   GET  /api/products                  — list all products
 *   POST /api/schedule                  — schedule a product
 *   POST /api/publish-schedule-products — flush scheduled → actual products
 *
 * Requires:
 *   npm install mongodb zod
 *
 * .env.local:
 *   MONGO_URI="mongodb+srv://..."
 */

import { NextRequest, NextResponse } from "next/server";
import { MongoClient, Db, Collection, ObjectId } from "mongodb";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Zod Schemas
// ---------------------------------------------------------------------------

const ProductSchema = z.object({
  url: z.string().url({ message: "url must be a valid URL" }),
  type: z.enum(["image", "video"], {
    errorMap: () => ({ message: 'type must be "image" or "video"' }),
  }),
});

const ScheduleSchema = ProductSchema.extend({
  scheduledAt: z.string(),
});

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ProductPayload = z.infer<typeof ProductSchema>;
type SchedulePayload = z.infer<typeof ScheduleSchema>;

interface ProductDoc extends ProductPayload {
  _id?: ObjectId;
  createdAt: Date;
}

interface ScheduledProductDoc extends SchedulePayload {
  _id?: ObjectId;
  createdAt: Date;
  scheduledAt: string;
}

// ---------------------------------------------------------------------------
// MongoDB connection (cached across hot-reloads in dev)
// ---------------------------------------------------------------------------

declare global {
  // Prevent multiple MongoClient instances in Next.js dev mode
  var _mongoClient: MongoClient | undefined;
}

async function getDb(): Promise<Db> {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("MONGO_URI is not defined in environment variables");
  }

  if (!global._mongoClient) {
    global._mongoClient = new MongoClient(uri);
    await global._mongoClient.connect();
  }

  return global._mongoClient.db(); // uses the DB name from the URI
}

async function getCollections(): Promise<{
  products: Collection<ProductDoc>;
  scheduled: Collection<ScheduledProductDoc>;
}> {
  const db = await getDb();
  return {
    products: db.collection<ProductDoc>("products"),
    scheduled: db.collection<ScheduledProductDoc>("scheduled_products"),
  };
}

// ---------------------------------------------------------------------------
// Response helpers
// ---------------------------------------------------------------------------

function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

function err(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

// ---------------------------------------------------------------------------
// Route resolver
// ---------------------------------------------------------------------------

function getRoute(req: NextRequest): string {
  return req.nextUrl.pathname.replace(/^\/api\//, "").replace(/\/$/, "");
}

// ---------------------------------------------------------------------------
// POST /api/publish
// ---------------------------------------------------------------------------

async function handlePublish(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Request body must be valid JSON");
  }

  const parsed = ProductSchema.safeParse(body);
  if (!parsed.success) {
    return err(parsed.error.errors.map((e) => e.message).join(", "));
  }

  const { products } = await getCollections();

  const doc: ProductDoc = {
    ...parsed.data,
    createdAt: new Date(),
  };

  const result = await products.insertOne(doc);

  return ok(
    {
      _id: result.insertedId,
      ...doc,
      createdAt: doc.createdAt.toISOString(),
    },
    201,
  );
}

// ---------------------------------------------------------------------------
// GET /api/products
// ---------------------------------------------------------------------------

async function handleGetProducts(): Promise<NextResponse> {
  const { products } = await getCollections();

  const docs = await products.find({}).sort({ createdAt: -1 }).toArray();

  const data = docs.map((d) => ({
    ...d,
    createdAt: d.createdAt.toISOString(),
  }));

  return ok(data);
}

// ---------------------------------------------------------------------------
// POST /api/schedule
// ---------------------------------------------------------------------------

async function handleSchedule(req: NextRequest): Promise<NextResponse> {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return err("Request body must be valid JSON");
    }

    const parsed = ScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return err(parsed.error.errors.map((e) => e.message).join(", "));
    }

    const { scheduled } = await getCollections();

    const doc: ScheduledProductDoc = {
      ...parsed.data,
      createdAt: new Date(),
    };

    const result = await scheduled.insertOne(doc);

    return ok(
      {
        _id: result.insertedId,
        ...doc,
        createdAt: doc.createdAt.toISOString(),
      },
      201,
    );
  } catch (error) {
    console.log(error);
  }
}

// ---------------------------------------------------------------------------
// POST /api/publish-schedule-products
// Moves all scheduled docs → products collection and clears the schedule
// ---------------------------------------------------------------------------

async function handlePublishScheduled(): Promise<NextResponse> {
  const { products, scheduled } = await getCollections();

  const scheduledDocs = await scheduled.find({}).toArray();

  if (scheduledDocs.length === 0) {
    return ok({ published: 0, products: [] });
  }

  // Strip scheduledAt, keep only product fields
  const productDocs: ProductDoc[] = scheduledDocs.map(
    ({ url, type, createdAt }) => ({
      url,
      type,
      createdAt,
    }),
  );

  const insertResult = await products.insertMany(productDocs);

  // Clear the schedule collection
  await scheduled.deleteMany({});

  const published = productDocs.map((d, i) => ({
    _id: insertResult.insertedIds[i],
    ...d,
    createdAt: d.createdAt.toISOString(),
  }));

  return ok({ published: published.length, products: published });
}

// ---------------------------------------------------------------------------
// Next.js App Router exports
// ---------------------------------------------------------------------------

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const route = getRoute(req);
    switch (route) {
      case "products":
        return await handleGetProducts();
      default:
        return err(`Unknown GET route: /api/${route}`, 404);
    }
  } catch (e) {
    console.error(e);
    return err("Internal server error", 500);
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const route = getRoute(req);
    switch (route) {
      case "publish":
        return await handlePublish(req);
      case "schedule":
        return await handleSchedule(req);
      case "publish-schedule-products":
        return await handlePublishScheduled();
      default:
        return err(`Unknown POST route: /api/${route}`, 404);
    }
  } catch (e) {
    console.error(e);
    return err("Internal server error", 500);
  }
}
