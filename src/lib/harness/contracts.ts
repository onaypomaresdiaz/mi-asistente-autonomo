import { z } from "zod";

// Contrato de creación de investigación (HU-01)
export const CreateInvestigationSchema = z.object({
  objective: z
    .string({
      required_error: "El objetivo de investigación es obligatorio",
    })
    .trim()
    .min(10, "El objetivo debe tener al menos 10 caracteres")
    .max(500, "El objetivo no puede superar los 500 caracteres"),
  maxSteps: z
    .number({
      required_error: "El número de pasos es obligatorio",
    })
    .int("El número de pasos debe ser un entero")
    .min(1, "El límite mínimo es de 1 paso")
    .max(5, "El límite máximo de pasos permitido en el arnés es de 5")
    .default(3),
  requirePlanApproval: z.boolean().default(false),
  isMock: z.boolean().default(false),
});

export type CreateInvestigationInput = z.infer<typeof CreateInvestigationSchema>;

// Contratos de Planificación y Tareas (HU-02)
export const PlanTaskSchema = z.object({
  stepOrder: z.number().int().min(1).max(5),
  title: z
    .string()
    .trim()
    .min(3, "El título de la tarea debe tener al menos 3 caracteres")
    .max(150, "El título no puede superar los 150 caracteres"),
  description: z
    .string()
    .trim()
    .min(10, "La descripción de la tarea debe tener al menos 10 caracteres")
    .max(600, "La descripción no puede superar los 600 caracteres"),
});

export type PlanTaskInput = z.infer<typeof PlanTaskSchema>;

export const PlanSchema = z.object({
  tasks: z
    .array(PlanTaskSchema)
    .min(2, "El plan debe contener al menos 2 tareas estructuradas")
    .max(5, "El plan no puede superar las 5 tareas permitidas por el arnés"),
});

export type PlanInput = z.infer<typeof PlanSchema>;

export const ApprovePlanSchema = z.object({
  approved: z.boolean({
    required_error: "Debe indicar si aprueba o rechaza el plan",
  }),
});

export type ApprovePlanInput = z.infer<typeof ApprovePlanSchema>;

// Tipado Fuerte de Errores MCP y Gobernanza de Arnés (HU-03)
export type MCPErrorType =
  | "SCHEMA_INVALID"
  | "TIMEOUT"
  | "SSRF_BLOCKED"
  | "RATE_LIMITED"
  | "PROVIDER_DOWN"
  | "BUDGET_EXCEEDED";

export interface MCPToolError {
  success: false;
  errorType: MCPErrorType;
  message: string;
  toolName: string;
  attemptNumber: number;
}

// Contratos de Harness Engineering para herramientas MCP
export const SearchInputSchema = z.object({
  query: z.string().min(2, "La consulta debe tener al menos 2 caracteres").max(200),
  count: z.number().int().min(1).max(5).default(3),
});

export const SearchResultItemSchema = z.object({
  title: z.string(),
  url: z.string().url().refine((u) => u.startsWith("https://"), "Debe ser HTTPS"),
  snippet: z.string().min(1),
});

export const SearchOutputSchema = z.object({
  success: z.boolean(),
  results: z.array(SearchResultItemSchema),
  provider: z.enum(["brave", "duckduckgo", "mock"]),
  query: z.string(),
});

export const FetchInputSchema = z.object({
  url: z.string().url().refine((u) => u.startsWith("https://"), "Solo se permite el esquema HTTPS"),
});

export const FetchOutputSchema = z.object({
  success: z.boolean(),
  url: z.string().url(),
  content: z.string(),
  wordCount: z.number(),
  truncated: z.boolean(),
});
