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

    const { config, index } = validationResult.data;

    if (!index) {
      return NextResponse.json(
        { ok: false, status: 400, reason: "Index is required" },
        { status: 400 }
      );
    }

    // Fetch field capabilities to get all fields and their types
    const result = await fetchEs(
      config,
      `/${encodeURIComponent(index)}/_field_caps?fields=*`,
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
