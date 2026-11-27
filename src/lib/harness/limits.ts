export const HARNESS_LIMITS = {
  MIN_STEPS: 1,
  DEFAULT_STEPS: 3,
  MAX_STEPS: 5,
  MAX_TOOL_CALLS: 10,
  MAX_TOKENS: 25000,
  GLOBAL_TIMEOUT_SECONDS: 120,
  TOOL_TIMEOUT_SECONDS: 20,
  MAX_RETRIES: 2,
} as const;

export function validateStepLimit(steps: number): { valid: boolean; value: number; error?: string } {
  if (typeof steps !== "number" || isNaN(steps)) {
    return { valid: false, value: HARNESS_LIMITS.DEFAULT_STEPS, error: "El valor de pasos debe ser un número válido" };
  }
  if (steps < HARNESS_LIMITS.MIN_STEPS || steps > HARNESS_LIMITS.MAX_STEPS) {
    return {
      valid: false,
      value: Math.min(Math.max(steps, HARNESS_LIMITS.MIN_STEPS), HARNESS_LIMITS.MAX_STEPS),
      error: `El límite de pasos debe estar estrictamente entre ${HARNESS_LIMITS.MIN_STEPS} y ${HARNESS_LIMITS.MAX_STEPS}`,
    };
  }
  return { valid: true, value: steps };
}
