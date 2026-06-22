import { NextRequest, NextResponse } from "next/server";
import { esConfigSchema, esProxyRequestSchema } from "@/lib/es/schema";
import { fetchEs } from "@/lib/es/client";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request
    const validationResult = esProxyRequestSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { ok: false, status: 400, reason: validationResult.error.flatten() },
        { status: 400 }
      );
    }

    const { config } = validationResult.data;

    // First, try the root endpoint to get cluster info
    const rootResult = await fetchEs(config, "/", "GET");

    if (!rootResult.ok) {
      return NextResponse.json(rootResult, { status: rootResult.status || 500 });
    }

    // Get cluster health
    const healthResult = await fetchEs(config, "/_cluster/health", "GET");

    // Combine results
    const clusterInfo = rootResult.data as { name?: string; version?: { number: string } };
    const healthInfo = healthResult.ok ? (healthResult.data as { status: string; number_of_nodes: number }) : null;

    return NextResponse.json({
      ok: true,
      data: {
        clusterName: clusterInfo.name || "unknown",
        version: clusterInfo.version?.number || "unknown",
        health: healthInfo?.status || "unknown",
        numberOfNodes: healthInfo?.number_of_nodes || 0,
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        status: 500,
        type: "internal_error",
        reason: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
