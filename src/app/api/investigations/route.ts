import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { CreateInvestigationSchema } from "@/lib/harness/contracts";
import { HARNESS_LIMITS } from "@/lib/harness/limits";

export async function GET() {
  try {
    const investigations = await prisma.investigation.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            planTasks: true,
            toolExecutions: true,
            sourceReferences: true,
          },
        },
      },
    });
    return NextResponse.json(investigations);
  } catch (error) {
    console.error("Error al obtener investigaciones:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Validación estricta con Zod en backend
    const parseResult = CreateInvestigationSchema.safeParse(body);
    if (!parseResult.success) {
      const issues = parseResult.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return NextResponse.json(
        {
          error: "Validación de arnés fallida",
          details: issues,
        },
        { status: 400 }
      );
    }

    const { objective, maxSteps, requirePlanApproval, isMock } = parseResult.data;

    const simulateMissingKey = req.headers.get("x-test-simulate-missing-key") === "true";
    const hasApiKey = simulateMissingKey ? false : Boolean(process.env.GEMINI_API_KEY);

    // Regla HU-07: Comprobación estricta de credenciales en modo real para evitar fallback silencioso
    if (isMock === false && !hasApiKey) {
      return NextResponse.json(
        {
          error: "No se puede iniciar una investigación en modo real: GEMINI_API_KEY no está configurada en las variables de entorno del servidor. Configure su clave en .env o active la casilla 'Modo simulado (Mocks)'.",
          errorType: "MISSING_CREDENTIALS",
        },
        { status: 400 }
      );
    }

    const isMockEffective = typeof isMock === "boolean" ? isMock : (process.env.MOCK_AGENT === "true" || process.env.NEXT_PUBLIC_FORCE_MOCK === "true");

    // Comprobación adicional de límites de gobernanza del arnés
    if (maxSteps < HARNESS_LIMITS.MIN_STEPS || maxSteps > HARNESS_LIMITS.MAX_STEPS) {
      return NextResponse.json(
        {
          error: `El límite de pasos debe estar entre ${HARNESS_LIMITS.MIN_STEPS} y ${HARNESS_LIMITS.MAX_STEPS}`,
        },
        { status: 400 }
      );
    }

    // Creación en SQLite
    const investigation = await prisma.investigation.create({
      data: {
        objective,
        maxSteps,
        maxToolCalls: HARNESS_LIMITS.MAX_TOOL_CALLS,
        maxTokens: HARNESS_LIMITS.MAX_TOKENS,
        timeoutSeconds: HARNESS_LIMITS.GLOBAL_TIMEOUT_SECONDS,
        requirePlanApproval,
        isMock: isMockEffective,
        status: "PLANNING",
      },
    });

    return NextResponse.json(investigation, { status: 201 });
  } catch (error) {
    console.error("Error al crear investigación:", error);
    return NextResponse.json({ error: "Error interno al procesar la solicitud" }, { status: 500 });
  }
}
