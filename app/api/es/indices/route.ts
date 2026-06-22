import { NextRequest, NextResponse } from "next/server";
import { esProxyRequestSchema } from "@/lib/es/schema";
import { fetchEs } from "@/lib/es/client";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const validationResult = esProxyRequestSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { ok: false, status: 400, reason: validationResult.error.flatten() },
        { status: 400 }
      );
    }

    const { config } = validationResult.data;

    // Fetch indices from _cat/indices
    const result = await fetchEs(
      config,
      "/_cat/indices?format=json&bytes=b&h=index,health,status,docs.count,store.size,pri,rep",
      "GET"
    );

    if (!result.ok) {
      return NextResponse.json(result, { status: result.status || 500 });
    }

    return NextResponse.json({
      ok: true,
      data: result.data,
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
