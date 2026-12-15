import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/slug";
import { qrPayloadSchema } from "@/lib/qrPayloadSchema";
import { qrStyleSchema } from "@/lib/qrStyleSchema";
import { MAX_QR_BODY_BYTES, readJsonBody } from "@/lib/requestBody";
import { DYNAMIC_ONLY_KINDS, STATIC_ONLY_KINDS } from "@/lib/qrContent";
import { clientIp } from "@/lib/clientIp";
import { checkRateLimit } from "@/lib/rateLimit";
import {
  bypassCookieName,
  bypassCookieValue,
  getCookie,
  isBypassCookieValid,
  verifyTurnstileToken,
} from "@/lib/turnstile";

const CREATE_LIMIT = 20;
// Quem resolveu o desafio ganha um limite maior por 10 min, não criação ilimitada.
const CREATE_BYPASS_LIMIT = 200;
const CREATE_WINDOW_MS = 60_000;

const baseSchema = z.object({
  name: z.string().trim().min(1).max(120),
  type: z.enum(["STATIC", "DYNAMIC"]),
  style: qrStyleSchema.optional().default({}),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const qrCodes = await prisma.qrCode.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { scanEvents: true } } },
  });

  return NextResponse.json({ qrCodes });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const ip = clientIp(request.headers);
  const bypassed = isBypassCookieValid(
    getCookie(request.headers.get("cookie"), bypassCookieName("create")),
    ip,
    "create"
  );

  if (bypassed && !checkRateLimit(`create-ok:${session.user.id}`, { limit: CREATE_BYPASS_LIMIT, windowMs: CREATE_WINDOW_MS })) {
    // Já resolveu o desafio; outro não adiantaria, então só espera a janela.
    return NextResponse.json(
      { error: "Muitos QR codes criados em pouco tempo. Tente de novo em 1 minuto." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  let setBypassCookie = false;
  if (!bypassed && !checkRateLimit(`create:${session.user.id}`, { limit: CREATE_LIMIT, windowMs: CREATE_WINDOW_MS })) {
    const token = request.headers.get("x-turnstile-token");
    const verified = token ? await verifyTurnstileToken(token, ip) : false;
    if (!verified) {
      return NextResponse.json(
        {
          error: "Muitos QR codes criados em pouco tempo. Resolva o desafio para continuar.",
          requiresTurnstile: true,
        },
        { status: 429 }
      );
    }
    setBypassCookie = true;
  }

  const body = await readJsonBody(request, MAX_QR_BODY_BYTES);
  if (body === undefined) {
    return NextResponse.json(
      { error: "Dados grandes demais — use um logo menor (máx. 500 KB)" },
      { status: 413 }
    );
  }

  const base = baseSchema.safeParse(body);
  if (!base.success) {
    return NextResponse.json(
      { error: base.error.issues[0]?.message ?? "Dados inválidos" },
      { status: 400 }
    );
  }

  const kindPayload = qrPayloadSchema.safeParse(body);
  if (!kindPayload.success) {
    return NextResponse.json(
      { error: kindPayload.error.issues[0]?.message ?? "Dados inválidos para este tipo de QR" },
      { status: 400 }
    );
  }

  const { name, style } = base.data;
  const { kind, payload } = kindPayload.data;
  const type = DYNAMIC_ONLY_KINDS.includes(kind)
    ? "DYNAMIC"
    : STATIC_ONLY_KINDS.includes(kind)
      ? "STATIC"
      : base.data.type;

  let slug: string | undefined;
  if (type === "DYNAMIC") {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateSlug();
      const exists = await prisma.qrCode.findUnique({ where: { slug: candidate } });
      if (!exists) {
        slug = candidate;
        break;
      }
    }
    if (!slug) {
      return NextResponse.json(
        { error: "Não foi possível gerar um slug único, tente novamente" },
        { status: 500 }
      );
    }
  }

  const qrCode = await prisma.qrCode.create({
    data: {
      name,
      type,
      kind,
      payload: payload as Prisma.InputJsonValue,
      style: style as Prisma.InputJsonValue,
      slug,
      userId: session.user.id,
    },
  });

  const response = NextResponse.json({ qrCode }, { status: 201 });
  if (setBypassCookie) {
    response.cookies.set(bypassCookieName("create"), bypassCookieValue(ip, "create"), {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });
  }
  return response;
}
