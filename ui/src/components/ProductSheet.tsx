"use client";

/**
 * ProductsSheet.tsx
 *
 * Drop anywhere in your Next.js app.
 *
 * Requires shadcn/ui components (npx shadcn@latest add sheet button badge card):
 *   - Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription
 *   - Button
 *   - Badge
 *   - Card, CardContent
 *
 * Also requires: lucide-react (ships with shadcn)
 */

import { useState, useCallback } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Layers,
  RefreshCw,
  SendHorizonal,
  ImageIcon,
  VideoIcon,
  CalendarClock,
  Inbox,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Product {
  _id: string;
  url: string;
  type: "image" | "video";
  createdAt: string;
}

// ---------------------------------------------------------------------------
// ProductCard
// ---------------------------------------------------------------------------

function ProductCard({ product }: { product: Product }) {
  const isVideo = product.type === "video";
  const date = new Date(product.createdAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <Card className="group border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-900 transition-colors duration-200 overflow-hidden">
      <CardContent className="p-0">
        {/* Media preview strip */}
        <div className="relative h-36 w-full bg-zinc-800 flex items-center justify-center overflow-hidden">
          {isVideo ? (
            <video
              src={product.url}
              className="h-full w-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
              muted
              playsInline
              onMouseEnter={(e) => (e.currentTarget as HTMLVideoElement).play()}
              onMouseLeave={(e) => {
                const v = e.currentTarget as HTMLVideoElement;
                v.pause();
                v.currentTime = 0;
              }}
            />
          ) : (
            <img
              src={product.url}
              alt="product"
              className="h-full w-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          )}

          {/* Fallback icon shown when media fails / before load */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            {isVideo ? (
              <VideoIcon className="h-8 w-8 text-zinc-600" />
            ) : (
              <ImageIcon className="h-8 w-8 text-zinc-600" />
            )}
          </div>

          {/* Type badge */}
          <Badge
            variant="secondary"
            className="absolute top-2 left-2 text-[10px] uppercase tracking-widest font-semibold bg-black/70 text-zinc-300 border-zinc-700"
          >
            {product.type}
          </Badge>
        </div>

        {/* Meta */}
        <div className="px-4 py-3 space-y-1">
          <p className="text-xs text-zinc-400 font-mono truncate">
            {product.url}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
            <CalendarClock className="h-3 w-3 shrink-0" />
            <span>{date}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// EmptyState
// ---------------------------------------------------------------------------

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
      <Inbox className="h-10 w-10 text-zinc-600" />
      <p className="text-sm text-zinc-500 font-medium">No products yet</p>
      <p className="text-xs text-zinc-600 max-w-[200px]">
        Publish something or flush your scheduled queue to see it here.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ProductsSheet
// ---------------------------------------------------------------------------

export default function ProductsSheet() {
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingRefresh, setLoadingRefresh] = useState(false);
  const [loadingPublish, setLoadingPublish] = useState(false);
  const [publishedCount, setPublishedCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch products
  const fetchProducts = useCallback(async () => {
    setLoadingRefresh(true);
    setError(null);
    try {
      const res = await fetch("/api/products");
      const json = await res.json();
      if (!json.success) throw new Error(json.error ?? "Failed to fetch");
      setProducts(json.data as Product[]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingRefresh(false);
    }
  }, []);

  // Publish scheduled
  const publishScheduled = useCallback(async () => {
    setLoadingPublish(true);
    setPublishedCount(null);
    setError(null);
    try {
      const res = await fetch("/api/publish-schedule-products", {
        method: "POST",
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error ?? "Failed to publish");
      setPublishedCount(json.data.published as number);
      // Refresh list after flush
      await fetchProducts();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingPublish(false);
    }
  }, [fetchProducts]);

  // Open sheet + auto-fetch
  const handleOpen = (value: boolean) => {
    setOpen(value);
    if (value) fetchProducts();
    else {
      setPublishedCount(null);
      setError(null);
    }
  };

  return (
    <>
      {/* Trigger button */}
      <Button
        onClick={() => handleOpen(true)}
        className="gap-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-700 shadow-md"
        variant="outline"
      >
        <Layers className="h-4 w-4" />
        View Products
      </Button>

      {/* Sheet */}
      <Sheet open={open} onOpenChange={handleOpen}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-[480px] bg-zinc-950 border-zinc-800 text-zinc-100 flex flex-col p-0"
        >
          {/* Header */}
          <SheetHeader className="px-5 pt-5 pb-4 border-b border-zinc-800">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SheetTitle className="text-zinc-100 text-base font-semibold tracking-tight">
                  Products
                </SheetTitle>
                <SheetDescription className="text-zinc-500 text-xs mt-0.5">
                  {products.length > 0
                    ? `${products.length} item${products.length !== 1 ? "s" : ""}`
                    : "Your published media"}
                </SheetDescription>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={fetchProducts}
                  disabled={loadingRefresh}
                  className="h-8 gap-1.5 text-xs border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingRefresh ? "animate-spin" : ""}`}
                  />
                  Refresh
                </Button>

                {/* <Button
                  size="sm"
                  onClick={publishScheduled}
                  disabled={loadingPublish}
                  className="h-8 gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white border-0"
                >
                  <SendHorizonal
                    className={`h-3.5 w-3.5 ${loadingPublish ? "animate-pulse" : ""}`}
                  />
                  {loadingPublish ? "Publishing…" : "Publish Scheduled"}
                </Button> */}
              </div>
            </div>

            {/* Feedback banners */}
            {publishedCount !== null && (
              <div className="mt-3 rounded-md bg-emerald-950/60 border border-emerald-800/50 px-3 py-2 text-xs text-emerald-400">
                ✓{" "}
                {publishedCount === 0
                  ? "No scheduled products to publish."
                  : `${publishedCount} scheduled product${publishedCount !== 1 ? "s" : ""} published successfully.`}
              </div>
            )}
            {error && (
              <div className="mt-3 rounded-md bg-red-950/60 border border-red-800/50 px-3 py-2 text-xs text-red-400">
                ✕ {error}
              </div>
            )}
          </SheetHeader>

          {/* Product list */}
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {loadingRefresh && products.length === 0 ? (
              // Skeleton loader
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="h-[170px] rounded-lg bg-zinc-800/50 animate-pulse"
                  />
                ))}
              </div>
            ) : products.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="space-y-3">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
