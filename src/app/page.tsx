"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Bot,
  Layers,
  ArrowRight,
  ShieldCheck,
  Cpu,
  Clock,
  Coins,
  AlertCircle,
  PlusCircle,
  CheckCircle2,
} from "lucide-react";

interface InvestigationItem {
  id: string;
  objective: string;
  status: string;
  maxSteps: number;
  totalTokensUsed: number;
  requirePlanApproval: boolean;
  isMock: boolean;
  createdAt: string;
}

export default function DashboardPage() {
  const router = useRouter();

  // Estado del formulario
  const [showForm, setShowForm] = useState(true);
  const [objective, setObjective] = useState("");
  const [maxSteps, setMaxSteps] = useState(3);
  const [requirePlanApproval, setRequirePlanApproval] = useState(false);
  const [isMock, setIsMock] = useState(true);
  const [isMockForced, setIsMockForced] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const [validationError, setValidationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Lista de investigaciones
  const [investigations, setInvestigations] = useState<InvestigationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchInvestigations();
    checkDiagnostics();
  }, []);

  async function checkDiagnostics() {
    try {
      const res = await fetch("/api/diagnostics");
      if (res.ok) {
        const d = await res.json();
        if (d.isMockForced) {
          setIsMock(true);
          setIsMockForced(true);
        }
        setGeminiConfigured(Boolean(d.gemini?.configured));
      }
    } catch (e) {
      console.error("Error al consultar diagnósticos:", e);
    }
  }

  async function fetchInvestigations() {
    try {
      const res = await fetch("/api/investigations");
      if (res.ok) {
        const data = await res.json();
        setInvestigations(data);
      }
    } catch (err) {
      console.error("Error al cargar investigaciones:", err);
    } finally {
      setIsLoading(false);
    }
  }

  function handleStepsChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val)) {
      // Clamping visual en frontend
      if (val < 1) setMaxSteps(1);
      else if (val > 5) setMaxSteps(5);
      else setMaxSteps(val);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setValidationError("");

    // Validación en cliente según criterio BDD
    if (!objective.trim() || objective.trim().length < 10) {
      setValidationError("El objetivo debe tener al menos 10 caracteres para formular un plan riguroso");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/investigations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          objective: objective.trim(),
          maxSteps,
          requirePlanApproval,
          isMock,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setValidationError(data.error || "Ocurrió un error al iniciar la investigación");
        setIsSubmitting(false);
        return;
      }

      // Redirección inmediata al monitor
      router.push(`/investigaciones/${data.id}`);
    } catch (err) {
      console.error("Error de conexión:", err);
      setValidationError("Error de conexión con el servidor");
      setIsSubmitting(false);
    }
  }

  function getStatusBadge(status: string) {
    switch (status) {
      case "COMPLETED":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
      case "WAITING_APPROVAL":
        return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      case "EXECUTING":
        return "bg-purple-500/10 text-purple-400 border-purple-500/30";
      case "CANCELLED":
        return "bg-orange-500/10 text-orange-400 border-orange-500/30";
      case "FAILED":
        return "bg-rose-500/10 text-rose-400 border-rose-500/30";
      default:
        return "bg-blue-500/10 text-blue-400 border-blue-500/30";
    }
  }

  return (
    <div className="space-y-10">
      {/* Banner Principal */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1 font-mono">
            <Sparkles className="w-4 h-4" />
            <span>Harness Engineering &bull; Agente Autónomo</span>
          </div>
          <h2
            data-testid="titulo-dashboard"
            className="text-3xl font-extrabold text-white tracking-tight"
          >
            Investigaciones Autónomas Gobernadas
          </h2>
          <p className="text-slate-400 text-sm mt-1 max-w-2xl">
            Formula un objetivo de investigación. El agente diseñará un plan metódico, consultará fuentes web mediante herramientas MCP y elaborará un informe con referencias verificables.
          </p>
        </div>

        <button
          data-testid="btn-nueva-investigacion"
          onClick={() => {
            setShowForm(true);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition shadow-lg shadow-indigo-600/25 space-x-2 self-start"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Nueva Investigación</span>
        </button>
      </div>

      {/* Formulario de Creación de Investigación */}
      {showForm && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 sm:p-8 shadow-xl relative overflow-hidden backdrop-blur">
          <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-center space-x-3 mb-6">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Configurar Nueva Investigación</h3>
              <p className="text-xs text-slate-400">
                Define el tema y los límites de autonomía antes de desplegar el agente.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Campo de Objetivo */}
            <div>
              <label
                htmlFor="objetivo"
                className="block text-sm font-medium text-slate-200 mb-2"
              >
                Objetivo o Tema de Investigación <span className="text-rose-400">*</span>
              </label>
              <textarea
                id="objetivo"
                data-testid="input-objetivo"
                rows={3}
                value={objective}
                onChange={(e) => {
                  setObjective(e.target.value);
                  if (validationError) setValidationError("");
                }}
                placeholder="Ejemplo: Impacto de la inteligencia artificial en la detección temprana del cáncer y sus retos clínicos actuales"
                className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-lg p-3 text-slate-100 placeholder-slate-500 text-sm transition"
              />
              {validationError && (
                <div
                  data-testid="error-validacion-objetivo"
                  className="flex items-center space-x-2 mt-2 text-rose-400 text-xs bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-md"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}
            </div>

            {/* Controles del Arnés (Límites de Autonomía) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-slate-800/80">
              {/* Límite de Pasos */}
              <div className="space-y-2">
                <label
                  htmlFor="maxSteps"
                  className="block text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center space-x-1"
                >
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Límite de Pasos (1 - 5)</span>
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    id="maxSteps"
                    data-testid="input-max-pasos"
                    type="number"
                    min={1}
                    max={5}
                    value={maxSteps}
                    onChange={handleStepsChange}
                    className="w-24 bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-lg px-3 py-2 text-sm text-center text-white font-mono font-bold"
                  />
                  <span className="text-xs text-slate-400">Predeterminado: 3</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Límite estricto de gobernanza en backend para evitar bucles.
                </p>
              </div>

              {/* Aprobación Previa de Plan */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center space-x-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Human-in-the-loop</span>
                </span>
                <label className="flex items-start space-x-3 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    data-testid="switch-aprobar-plan"
                    checked={requirePlanApproval}
                    onChange={(e) => setRequirePlanApproval(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-xs text-slate-300 leading-snug">
                    Aprobación previa del plan antes de consultar fuentes MCP
                  </span>
                </label>
              </div>

              {/* Modo Simulado */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="block text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center space-x-1">
                    <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Modo Simulado (Mocks)</span>
                  </span>
                  {isMockForced && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      FORZADO POR BAT
                    </span>
                  )}
                </div>
                <label className="flex items-start space-x-3 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    data-testid="switch-modo-simulado"
                    checked={isMock}
                    disabled={isMockForced}
                    onChange={(e) => setIsMock(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
                  />
                  <span className="text-xs text-slate-300 leading-snug">
                    {isMockForced
                      ? "Bloqueado en modo simulado para pruebas seguras sin consumo"
                      : "Respuestas deterministas sin consumo de API (para pruebas)"}
                  </span>
                </label>
              </div>
            </div>

            {/* Advertencia si el usuario intenta modo real sin credenciales */}
            {!isMock && !geminiConfigured && (
              <div
                data-testid="alerta-sin-credenciales-real"
                className="flex items-start space-x-2.5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs"
              >
                <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Advertencia de ejecución real: </span>
                  <span>
                    No se detectó la variable <code className="font-mono text-amber-300 font-bold">GEMINI_API_KEY</code> en el servidor. Si inicias la investigación con la casilla desmarcada, el backend rechazará la petición para evitar cambios silenciosos. Configure sus claves en <code className="font-mono text-amber-300">.env</code> o mantenga activado el modo simulado.
                  </span>
                </div>
              </div>
            )}

            {/* Botón de Envío */}
            <div className="flex items-center justify-end space-x-4 pt-4 border-t border-slate-800">
              <button
                type="submit"
                disabled={isSubmitting}
                data-testid="btn-iniciar-investigacion"
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-sm transition shadow-lg shadow-indigo-600/30 space-x-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Iniciando Arnés...</span>
                  </>
                ) : (
                  <>
                    <span>Iniciar Asistente Autónomo</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Historial de Investigaciones */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center space-x-2">
            <span>Historial de Investigaciones</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
              {investigations.length}
            </span>
          </h3>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-slate-500 text-sm">Cargando investigaciones...</div>
        ) : investigations.length === 0 ? (
          <div className="border border-dashed border-slate-800 rounded-xl p-10 text-center space-y-3 bg-slate-900/30">
            <Bot className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-slate-400 text-sm">No hay investigaciones registradas todavía.</p>
            <p className="text-xs text-slate-500">
              Formula tu primer objetivo en el formulario superior para comenzar.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-900/50 backdrop-blur">
            <table
              data-testid="tabla-investigaciones"
              className="w-full text-left text-sm text-slate-300"
            >
              <thead className="text-xs uppercase bg-slate-800/60 text-slate-400 border-b border-slate-800 font-mono">
                <tr>
                  <th className="px-6 py-3.5">Objetivo / Tema</th>
                  <th className="px-6 py-3.5">Estado</th>
                  <th className="px-6 py-3.5">Límite Pasos</th>
                  <th className="px-6 py-3.5">Tokens</th>
                  <th className="px-6 py-3.5">Fecha</th>
                  <th className="px-6 py-3.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {investigations.map((item) => (
                  <tr
                    key={item.id}
                    data-testid={`item-investigacion-${item.id}`}
                    className="hover:bg-slate-800/30 transition group"
                  >
                    <td className="px-6 py-4 font-medium text-white max-w-md truncate">
                      <a
                        href={`/investigaciones/${item.id}`}
                        className="hover:text-indigo-400 transition"
                      >
                        {item.objective}
                      </a>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        data-testid={`badge-estado-${item.id}`}
                        className={`text-xs px-2.5 py-1 rounded-full border font-mono font-medium ${getStatusBadge(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-400">
                      {item.maxSteps} pasos
                    </td>
                    <td
                      data-testid={`metrica-tokens-${item.id}`}
                      className="px-6 py-4 font-mono text-xs text-slate-400"
                    >
                      {item.totalTokensUsed.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(item.createdAt).toLocaleDateString("es-ES", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <a
                        href={`/investigaciones/${item.id}`}
                        className="inline-flex items-center text-xs font-semibold text-indigo-400 hover:text-indigo-300 space-x-1"
                      >
                        <span>Ver Monitor</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
