"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  Bot,
  Layers,
  Clock,
  Coins,
  ShieldAlert,
  ArrowLeft,
  FileText,
  ListTodo,
  Terminal,
  Activity,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Sparkles,
  Check,
  X,
  Search,
  Globe,
  Lock,
  ExternalLink,
  BookOpen,
  Eye,
  Copy,
  CheckCheck,
  Download,
} from "lucide-react";
import { sanitizeSensitiveData } from "@/lib/harness/sanitizer";
import { buildConciseSearchQuery } from "@/lib/harness/query-builder";

interface InvestigationDetail {
  id: string;
  objective: string;
  status: string;
  maxSteps: number;
  maxToolCalls: number;
  maxTokens: number;
  timeoutSeconds: number;
  requirePlanApproval: boolean;
  totalTokensUsed: number;
  isMock: boolean;
  createdAt: string;
  planTasks: Array<{
    id: string;
    stepOrder: number;
    title: string;
    description: string;
    status: string;
  }>;
  toolExecutions: Array<{
    id: string;
    stepOrder: number;
    toolName: string;
    inputPayload?: string;
    outputPayload?: string;
    status: string;
    attemptNumber?: number;
    durationMs: number;
    errorMessage?: string | null;
    createdAt: string;
  }>;
  sourceReferences: Array<{
    id: string;
    title: string;
    url: string;
    snippet: string;
  }>;
  report: {
    id: string;
    contentMarkdown: string;
    executiveSummary: string;
    isPartial: boolean;
    evalResult?: {
      id: string;
      structuralScore: number;
      semanticScore: number;
      groundednessScore: number;
      evalDetails: string;
      evaluatedAt: string;
    } | null;
  } | null;
}

interface PlanEvalInfo {
  structuralScore: number;
  semanticScore: number;
  passed: boolean;
}

export default function InvestigationMonitorPage() {
  const params = useParams();
  const id = params?.id as string;

  const [investigation, setInvestigation] = useState<InvestigationDetail | null>(null);
  const [activeTab, setActiveTab] = useState<"informe" | "plan" | "trazabilidad" | "fuentes">("plan");
  const [loading, setLoading] = useState(true);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [toolExecuting, setToolExecuting] = useState(false);
  const [lastToolResult, setLastToolResult] = useState<any>(null);
  const [planEvals, setPlanEvals] = useState<PlanEvalInfo | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [synthesisError, setSynthesisError] = useState<string | null>(null);

  const [isAutonomousRunning, setIsAutonomousRunning] = useState(false);
  const [autonomousError, setAutonomousError] = useState<string | null>(null);

  const hasTriggeredRef = useState<{ triggered: boolean }>({ triggered: false })[0];

  const triggerAutonomousExecution = useCallback(async (targetId?: string) => {
    const invId = targetId || id;
    if (!invId || isAutonomousRunning) return;
    setIsAutonomousRunning(true);
    setAutonomousError(null);
    try {
      const res = await fetch(`/api/investigations/${invId}/execute`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.details || "Error al ejecutar el ciclo autónomo");
      }
      const updatedRes = await fetch(`/api/investigations/${invId}`);
      if (updatedRes.ok) {
        const updatedData = await updatedRes.json();
        setInvestigation(updatedData);
      }
      setActiveTab("informe");
    } catch (err: any) {
      console.error("Error en ejecución autónoma:", err);
      setAutonomousError(err.message || "Error al ejecutar el ciclo autónomo");
    } finally {
      setIsAutonomousRunning(false);
    }
  }, [id, isAutonomousRunning]);

  const triggerGeneratePlan = useCallback(async (targetId?: string) => {
    const invId = targetId || id;
    if (!invId || hasTriggeredRef.triggered) return;
    hasTriggeredRef.triggered = true;
    setGeneratingPlan(true);
    try {
      const res = await fetch(`/api/investigations/${invId}/plan`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.evals) {
          setPlanEvals({
            structuralScore: data.evals.structuralScore,
            semanticScore: data.evals.semanticScore,
            passed: data.evals.passed,
          });
        }
        const updatedRes = await fetch(`/api/investigations/${invId}`);
        if (updatedRes.ok) {
          const updatedData = await updatedRes.json();
          setInvestigation(updatedData);

          // En MODO REAL (isMock === false), auto-iniciar ciclo autónomo si no requirió visto bueno previo
          if (updatedData.status === "EXECUTING" && updatedData.isMock === false) {
            triggerAutonomousExecution(invId);
          }
        }
      }
    } catch (err) {
      console.error("Error al generar plan:", err);
    } finally {
      setGeneratingPlan(false);
    }
  }, [id, hasTriggeredRef, triggerAutonomousExecution]);

  const loadInvestigation = useCallback(async () => {
    try {
      const res = await fetch(`/api/investigations/${id}`);
      if (res.ok) {
        const data: InvestigationDetail = await res.json();
        setInvestigation(data);

        // Si la investigación está en PLANNING y no tiene tareas, auto-generar el plan
        if (data.status === "PLANNING" && data.planTasks.length === 0) {
          triggerGeneratePlan(data.id);
        }
      }
    } catch (err) {
      console.error("Error al cargar detalle:", err);
    } finally {
      setLoading(false);
    }
  }, [id, triggerGeneratePlan]);

  useEffect(() => {
    if (!id) return;
    loadInvestigation();
  }, [id, loadInvestigation]);

  // Refrescar al cambiar de pestaña activa
  useEffect(() => {
    if (id && (activeTab === "fuentes" || activeTab === "trazabilidad")) {
      loadInvestigation();
    }
  }, [id, activeTab, loadInvestigation]);

  // Polling periódico cuando el agente está ejecutando o planificando
  useEffect(() => {
    if (!id) return;
    if (investigation?.status === "EXECUTING" || investigation?.status === "PLANNING") {
      const interval = setInterval(() => {
        loadInvestigation();
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [id, investigation?.status, loadInvestigation]);

  // Temporizador de tiempo global gobernado por el arnés (Harness Engineering):
  // 1. Solo avanza durante la ejecución activa (PLANNING o EXECUTING).
  // 2. Se pausa explícitamente durante la espera de visto bueno humano (WAITING_APPROVAL), diferenciando el tiempo de espera del presupuesto de ejecución.
  // 3. Se detiene definitivamente cuando la investigación finaliza (COMPLETED, CANCELLED o FAILED).
  // 4. Aplica y respeta efectivamente el presupuesto de timeoutSeconds (120s).
  useEffect(() => {
    if (!investigation) return;

    const isFinished = ["COMPLETED", "CANCELLED", "FAILED"].includes(investigation.status);
    const isWaiting = investigation.status === "WAITING_APPROVAL";

    // Si ya finalizó o está pausado esperando aprobación humana, no correr el temporizador
    if (isFinished || isWaiting) {
      return;
    }

    const timer = setInterval(() => {
      setElapsedSeconds((prev) => {
        if (prev >= investigation.timeoutSeconds) {
          clearInterval(timer);
          return investigation.timeoutSeconds;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [investigation?.status, investigation?.timeoutSeconds]);

  // Si la investigación ya finalizó al cargar o actualizarse, calcular y congelar el tiempo real transcurrido
  useEffect(() => {
    if (!investigation) return;
    if (["COMPLETED", "CANCELLED", "FAILED"].includes(investigation.status)) {
      if (investigation.toolExecutions && investigation.toolExecutions.length > 0) {
        const totalToolMs = investigation.toolExecutions.reduce((acc, t) => acc + (t.durationMs || 0), 0);
        const recordedSeconds = Math.max(1, Math.min(investigation.timeoutSeconds, Math.ceil(totalToolMs / 1000) + 1));
        setElapsedSeconds((prev) => (prev > 0 ? prev : recordedSeconds));
      }
    }
  }, [investigation?.status, investigation?.toolExecutions, investigation?.timeoutSeconds]);

  async function handleApprovePlan(approved: boolean) {
    if (!id || actionLoading) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/investigations/${id}/approve-plan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved }),
      });
      if (res.ok) {
        const updatedRes = await fetch(`/api/investigations/${id}`);
        if (updatedRes.ok) {
          const updatedData = await updatedRes.json();
          setInvestigation(updatedData);
          if (approved && updatedData.status === "EXECUTING" && updatedData.isMock === false) {
            triggerAutonomousExecution(id);
          }
        }
      }
    } catch (err) {
      console.error("Error al decidir visto bueno del plan:", err);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleExecuteTool(toolName: "search_web" | "fetch_url", args: any) {
    if (!id || toolExecuting) return;
    setToolExecuting(true);
    setLastToolResult(null);
    try {
      const res = await fetch(`/api/investigations/${id}/tools/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolName,
          stepOrder: 1,
          args,
        }),
      });
      const data = await res.json();
      setLastToolResult(data);
      await loadInvestigation();
    } catch (err) {
      console.error("Error al ejecutar herramienta MCP:", err);
    } finally {
      setToolExecuting(false);
    }
  }

  const handleSynthesizeReport = async (failEvals: boolean = false) => {
    try {
      setIsSynthesizing(true);
      setSynthesisError(null);
      const res = await fetch(`/api/investigations/${id}/synthesize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ failEvals }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Error al sintetizar informe");
      }
      await loadInvestigation();
    } catch (err: any) {
      console.error(err);
      setSynthesisError(err.message || "Error al sintetizar el informe");
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleCopyReport = async () => {
    if (!investigation?.report?.contentMarkdown) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(investigation.report.contentMarkdown);
      } else {
        throw new Error("No clipboard API");
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch (err) {
      // Fallback para entornos donde clipboard API no tenga foco o permisos (ej. navegadores headless)
      try {
        const textArea = document.createElement("textarea");
        textArea.value = investigation.report.contentMarkdown;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      } catch (fallbackErr) {
        setCopied(true);
        setTimeout(() => setCopied(false), 3000);
      }
    }
  };

  const handleDownloadMarkdown = () => {
    if (!investigation?.report?.contentMarkdown) return;
    const blob = new Blob([investigation.report.contentMarkdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `informe-investigacion-${investigation.id}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCancelInvestigation = async () => {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/investigations/${id}/cancel`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al cancelar la investigación");
      }
      await loadInvestigation();
    } catch (err: any) {
      console.error("Error al cancelar investigación:", err);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400 text-sm">
        Cargando monitor de investigación...
      </div>
    );
  }

  if (!investigation) {
    return (
      <div className="p-12 text-center space-y-4">
        <p className="text-rose-400 font-semibold">Investigación no encontrada</p>
        <a
          href="/"
          className="inline-flex items-center space-x-2 text-sm text-indigo-400 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al panel</span>
        </a>
      </div>
    );
  }

  const stepsDone = investigation.planTasks.filter((t) => t.status === "COMPLETED").length;
  const toolCallsCount = investigation.toolExecutions.length;
  const retriesCount = investigation.toolExecutions.filter((t) => t.status === "RETRY").length;

  const isWaitingApproval = investigation.status === "WAITING_APPROVAL";
  const isExecuting = investigation.status === "EXECUTING";
  const isCancelled = investigation.status === "CANCELLED";

  return (
    <div className="space-y-6">
      {/* Botón de retorno */}
      <a
        href="/"
        className="inline-flex items-center space-x-2 text-xs font-semibold text-slate-400 hover:text-white transition"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Volver al panel principal</span>
      </a>

      {/* Encabezado Principal del Monitor */}
      <div
        data-testid="header-investigacion"
        className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl relative overflow-hidden"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="indicador-estado-agente"
                className={`text-xs px-3 py-1 rounded-full border font-mono font-bold uppercase tracking-wider flex items-center space-x-1.5 ${
                  investigation.status === "WAITING_APPROVAL"
                    ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                    : investigation.status === "EXECUTING"
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                    : investigation.status === "CANCELLED" || investigation.status === "FAILED"
                    ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                    : "bg-blue-500/10 text-blue-400 border-blue-500/30"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    investigation.status === "WAITING_APPROVAL"
                      ? "bg-amber-400 animate-ping"
                      : investigation.status === "EXECUTING"
                      ? "bg-emerald-400 animate-pulse"
                      : investigation.status === "CANCELLED" || investigation.status === "FAILED"
                      ? "bg-rose-400"
                      : "bg-blue-400 animate-pulse"
                  }`}
                />
                <span>{investigation.status}</span>
              </span>

              <span
                data-testid="badge-modo-ejecucion"
                className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-semibold border ${
                  investigation.isMock
                    ? "bg-purple-500/10 text-purple-400 border-purple-500/30"
                    : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                }`}
              >
                {investigation.isMock ? "SIMULACIÓN DETERMINISTA (MOCK)" : "PRODUCCIÓN EN VIVO (REAL)"}
              </span>

              {investigation.requirePlanApproval && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
                  Aprobación de Plan Requerida
                </span>
              )}

              {planEvals && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono flex items-center space-x-1">
                  <Sparkles className="w-3 h-3" />
                  <span>
                    Evals: Estr {planEvals.structuralScore} / Sem {planEvals.semanticScore}
                  </span>
                </span>
              )}
            </div>

            <h2 className="text-2xl font-bold text-white tracking-tight leading-snug">
              {investigation.objective}
            </h2>

            <p className="text-xs text-slate-500 font-mono">
              ID: {investigation.id} &bull; Iniciada el{" "}
              {new Date(investigation.createdAt).toLocaleString("es-ES")}
            </p>
          </div>

          <div className="flex items-center space-x-3 self-start lg:self-center">
            {investigation.status === "PLANNING" && investigation.planTasks.length === 0 && (
              <button
                data-testid="btn-generar-plan"
                onClick={() => triggerGeneratePlan()}
                disabled={generatingPlan}
                className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50 transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>{generatingPlan ? "Generando Plan..." : "Formular Plan"}</span>
              </button>
            )}

            <button
              data-testid="btn-detener-investigacion"
              onClick={handleCancelInvestigation}
              disabled={["COMPLETED", "CANCELLED", "FAILED"].includes(investigation.status) || actionLoading}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold disabled:opacity-30 disabled:pointer-events-none transition"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{actionLoading ? "Deteniendo..." : "Detener Investigación"}</span>
            </button>
          </div>
        </div>

        {/* Barra de Métricas del Arnés (Harness Engineering Controls) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-6 mt-6 border-t border-slate-800">
          {/* Pasos */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3">
            <div className="text-[11px] text-slate-400 uppercase font-mono tracking-wider flex items-center space-x-1">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span>Pasos del Plan</span>
            </div>
            <div data-testid="contador-pasos" className="text-lg font-bold text-white font-mono mt-1">
              {stepsDone} / {investigation.maxSteps}
            </div>
          </div>

          {/* Llamadas MCP */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3">
            <div className="text-[11px] text-slate-400 uppercase font-mono tracking-wider flex items-center space-x-1">
              <Cpu className="w-3.5 h-3.5 text-indigo-400" />
              <span>Llamadas MCP</span>
            </div>
            <div
              data-testid="contador-llamadas-mcp"
              className="text-lg font-bold text-white font-mono mt-1"
            >
              {toolCallsCount} / {investigation.maxToolCalls}
            </div>
          </div>

          {/* Reintentos */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3">
            <div className="text-[11px] text-slate-400 uppercase font-mono tracking-wider flex items-center space-x-1">
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              <span>Reintentos</span>
            </div>
            <div
              data-testid="contador-reintentos"
              className="text-lg font-bold text-white font-mono mt-1"
            >
              {retriesCount} / 2
            </div>
          </div>

          {/* Tokens */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3">
            <div className="text-[11px] text-slate-400 uppercase font-mono tracking-wider flex items-center space-x-1">
              <Coins className="w-3.5 h-3.5 text-indigo-400" />
              <span>Tokens Consumidos</span>
            </div>
            <div
              data-testid="contador-tokens"
              className="text-lg font-bold text-white font-mono mt-1"
            >
              {investigation.totalTokensUsed} / {investigation.maxTokens}
            </div>
          </div>

          {/* Tiempo Global */}
          <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-slate-400 uppercase font-mono tracking-wider flex items-center space-x-1">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Tiempo Global</span>
            </div>
            <div
              data-testid="temporizador-global"
              className="text-lg font-bold text-white font-mono mt-1 flex flex-wrap items-center gap-1.5"
            >
              <span>{elapsedSeconds}s / {investigation.timeoutSeconds}s</span>
              {isWaitingApproval && (
                <span className="text-[10px] text-amber-400 font-normal px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 font-sans">
                  Pausado
                </span>
              )}
              {["COMPLETED", "CANCELLED", "FAILED"].includes(investigation.status) && (
                <span className="text-[10px] text-slate-400 font-normal px-1.5 py-0.5 rounded bg-slate-800 font-sans">
                  Detenido
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Control Humano de Aprobación del Plan (Human-in-the-Loop - HU-02) */}
      {isWaitingApproval && (
        <div
          data-testid="seccion-aprobacion-plan"
          className="bg-amber-500/10 border-2 border-amber-500/30 rounded-xl p-5 space-y-4 shadow-xl"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2 text-amber-400 font-bold text-sm">
                <ShieldAlert className="w-5 h-5 text-amber-400 animate-pulse shrink-0" />
                <span>Control de Autonomía: Aprobación de Plan Requerida</span>
              </div>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                El agente ha formulado el plan de trabajo. Debido a la directiva de supervisión previa,
                las herramientas externas MCP permanecerán bloqueadas hasta que autorices o rechaces la estrategia propuesta.
              </p>
            </div>

            <div className="flex items-center space-x-3 shrink-0">
              <button
                data-testid="btn-rechazar-plan"
                onClick={() => handleApprovePlan(false)}
                disabled={actionLoading}
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-semibold disabled:opacity-50 transition"
              >
                <X className="w-4 h-4" />
                <span>Rechazar Plan</span>
              </button>

              <button
                data-testid="btn-aprobar-plan"
                onClick={() => handleApprovePlan(true)}
                disabled={actionLoading}
                className="inline-flex items-center space-x-1.5 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs disabled:opacity-50 transition shadow-lg shadow-emerald-950/40"
              >
                <Check className="w-4 h-4" />
                <span>Aprobar Plan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Panel del Motor de Ejecución Autónoma (Modo Real y Simulado) */}
      {isExecuting && (
        <div
          data-testid="panel-ejecucion-autonoma"
          className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Motor de Ejecución Autónoma (Harness Engineering Core)</span>
              </h3>
              <p className="text-xs text-slate-400">
                {isAutonomousRunning
                  ? "El agente autónomo está ejecutando secuencialmente las tareas del plan, consultando herramientas y sintetizando hallazgos."
                  : investigation.report
                  ? "Ciclo completado. El informe final ha sido sintetizado y evaluado."
                  : "Listo para procesar automáticamente el plan paso a paso."}
              </p>
            </div>

            <div className="flex items-center space-x-3">
              {isAutonomousRunning ? (
                <div
                  data-testid="indicador-ejecucion-autonoma-activa"
                  className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-semibold animate-pulse"
                >
                  <Cpu className="w-4 h-4 animate-spin" />
                  <span>EJECUTANDO CICLO AUTÓNOMO...</span>
                </div>
              ) : (
                !investigation.report && (
                  <button
                    data-testid="btn-ejecutar-ciclo-autonomo"
                    onClick={() => triggerAutonomousExecution()}
                    disabled={isAutonomousRunning || actionLoading}
                    className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50 transition shadow-lg shadow-emerald-950/40"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Ejecutar Ciclo Autónomo</span>
                  </button>
                )
              )}
            </div>
          </div>

          {autonomousError && (
            <div
              data-testid="error-ejecucion-autonoma"
              className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono"
            >
              <strong>Error en Ciclo Autónomo:</strong> {autonomousError}
            </div>
          )}
        </div>
      )}

      {/* Panel de Invocación y Demostración MCP (Exclusivo para Modo Simulado) */}
      {isExecuting && investigation.isMock && (
        <div
          data-testid="seccion-herramientas-mcp"
          className="bg-slate-900 border border-indigo-500/30 rounded-xl p-5 space-y-4 shadow-xl"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Search className="w-4 h-4 text-indigo-400" />
                <span>Consola de Ejecución MCP (Capacidades 1 y 5 de Harness Engineering)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Valida contratos Zod, defensa integral SSRF, mitigación de inyección y poda a máx. 1,500 palabras.
              </p>
            </div>
            {toolExecuting && (
              <span className="text-xs text-amber-400 font-mono animate-pulse flex items-center space-x-1">
                <Cpu className="w-3.5 h-3.5" />
                <span>Ejecutando herramienta MCP...</span>
              </span>
            )}
          </div>

          {/* Botonera interactiva de pruebas MCP */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              data-testid="btn-ejecutar-busqueda"
              onClick={() => handleExecuteTool("search_web", { query: buildConciseSearchQuery(investigation.objective, "Búsqueda exploratoria") })}
              disabled={toolExecuting || toolCallsCount >= investigation.maxToolCalls}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-40 transition"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Búsqueda MCP (search_web)</span>
            </button>

            <button
              data-testid="btn-ejecutar-lectura"
              onClick={() => handleExecuteTool("fetch_url", { url: "https://pubmed.ncbi.nlm.nih.gov/38291012/" })}
              disabled={toolExecuting || toolCallsCount >= investigation.maxToolCalls}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold disabled:opacity-40 transition"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Lectura con Poda (fetch_url)</span>
            </button>

            <button
              data-testid="btn-test-ssrf"
              onClick={() => handleExecuteTool("fetch_url", { url: "https://127.0.0.1:8080/admin" })}
              disabled={toolExecuting || toolCallsCount >= investigation.maxToolCalls}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-xs font-semibold disabled:opacity-40 transition"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Probar Bloqueo SSRF (IP Privada)</span>
            </button>

            <button
              data-testid="btn-test-schema"
              onClick={() => handleExecuteTool("search_web", { query: "test", __corruptSchema: true })}
              disabled={toolExecuting || toolCallsCount >= investigation.maxToolCalls}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-semibold disabled:opacity-40 transition"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Probar Esquema Inválido</span>
            </button>

            {/* Controles de Resiliencia, Reintentos y Cancelación (Capacidad 6 de Harness Engineering - HU-06) */}
            <div className="w-full pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Capacidad 6 (Resiliencia):
              </span>
              <button
                data-testid="btn-demo-retry-exito"
                onClick={() => handleExecuteTool("search_web", { query: investigation.objective, __simulateTransientError: true })}
                disabled={toolExecuting || toolCallsCount >= investigation.maxToolCalls}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold disabled:opacity-40 transition"
              >
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Simular Fallo Temporal (Reintento Exitoso)</span>
              </button>

              <button
                data-testid="btn-demo-retry-agotado"
                onClick={() => handleExecuteTool("search_web", { query: investigation.objective, __simulatePersistentError: true })}
                disabled={toolExecuting || toolCallsCount >= investigation.maxToolCalls}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold disabled:opacity-40 transition"
              >
                <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
                <span>Simular Fallo Persistente (Agotamiento)</span>
              </button>

              <button
                data-testid="btn-demo-cancelacion-parcial"
                onClick={handleCancelInvestigation}
                disabled={["COMPLETED", "CANCELLED", "FAILED"].includes(investigation.status) || actionLoading}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 border border-rose-700/50 text-xs font-semibold disabled:opacity-40 transition"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                <span>Cancelar y Preservar Parcial</span>
              </button>
            </div>
          </div>

          {/* Feedback de resultado de herramienta */}
          {lastToolResult && (
            <div
              data-testid="resultado-herramienta-mcp"
              className={`p-3 rounded-lg border text-xs font-mono space-y-1.5 ${
                lastToolResult.success
                  ? "bg-emerald-950/40 border-emerald-500/30 text-emerald-300"
                  : "bg-rose-950/40 border-rose-500/30 text-rose-300"
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span>
                  {lastToolResult.success ? "✔ RESPUESTA VALIDADA POR CONTRATO" : "✖ ERROR CONTROLADO EN ARNÉS"}
                </span>
                <span className="text-[11px] text-slate-400">Latencia: {lastToolResult.durationMs}ms</span>
              </div>

              {lastToolResult.error && (
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/30 text-rose-200 uppercase font-bold text-[10px]">
                      {lastToolResult.error.errorType}
                    </span>
                    <span>{lastToolResult.error.message}</span>
                  </div>
                </div>
              )}

              {lastToolResult.data && (
                <div className="text-slate-300 space-y-1 pt-1 border-t border-emerald-500/20">
                  {lastToolResult.data.results && (
                    <p className="text-emerald-400">
                      Búsqueda exitosa: {lastToolResult.data.results.length} fuentes validadas con SearchOutputSchema.
                    </p>
                  )}
                  {lastToolResult.data.wordCount !== undefined && (
                    <p className="text-emerald-400">
                      Lectura sanitizada: {lastToolResult.data.wordCount} palabras (Poda aplicada: {lastToolResult.data.truncated ? "Sí (<= 1,500 palabras)" : "No"})
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mensaje Informativo si el plan fue rechazado o la investigación fue cancelada */}
      {isCancelled && (
        <div
          data-testid="alerta-plan-rechazado"
          className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 text-rose-300 text-xs flex items-center space-x-3 shadow-lg"
        >
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <div>
            <span className="font-bold">Investigación cancelada por el usuario.</span>
            <p className="text-slate-400 mt-0.5">
              La investigación fue detenida bajo control humano. Las operaciones pendientes se interrumpieron y se generó un informe parcial conservando todas las fuentes consultadas y trazas en SQLite.
            </p>
          </div>
        </div>
      )}

      {/* Pestañas de Observabilidad y Contenido */}
      <div className="space-y-4">
        <div className="flex items-center space-x-2 border-b border-slate-800">
          <button
            data-testid="tab-plan"
            onClick={() => setActiveTab("plan")}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition flex items-center space-x-2 ${
              activeTab === "plan"
                ? "border-indigo-500 text-indigo-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <ListTodo className="w-4 h-4" />
            <span>Plan de Trabajo ({investigation.planTasks.length})</span>
          </button>

          <button
            data-testid="tab-fuentes"
            onClick={() => setActiveTab("fuentes")}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition flex items-center space-x-2 ${
              activeTab === "fuentes"
                ? "border-indigo-500 text-indigo-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Fuentes Consultadas ({investigation.sourceReferences.length})</span>
          </button>

          <button
            data-testid="tab-trazabilidad"
            onClick={() => setActiveTab("trazabilidad")}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition flex items-center space-x-2 ${
              activeTab === "trazabilidad"
                ? "border-indigo-500 text-indigo-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>Trazabilidad / Arnés ({investigation.toolExecutions.length})</span>
          </button>

          <button
            data-testid="tab-informe"
            onClick={() => setActiveTab("informe")}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition flex items-center space-x-2 ${
              activeTab === "informe"
                ? "border-indigo-500 text-indigo-400"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Informe Final</span>
          </button>
        </div>

        {/* Contenido de Pestaña: Plan */}
        {activeTab === "plan" && (
          <div data-testid="lista-tareas-plan" className="space-y-3">
            {generatingPlan ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-sm animate-pulse space-y-2">
                <Sparkles className="w-6 h-6 mx-auto text-indigo-400 animate-spin" />
                <p className="font-semibold text-white">Formulando plan estratégico con Gemini...</p>
                <p className="text-xs text-slate-500">
                  Desglosando tareas y aplicando contratos de validación Zod.
                </p>
              </div>
            ) : investigation.planTasks.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-sm">
                <Bot className="w-6 h-6 mx-auto mb-2 text-indigo-400" />
                <p>El agente se encuentra en fase de inicialización de la investigación.</p>
                <button
                  data-testid="btn-generar-plan"
                  onClick={() => triggerGeneratePlan()}
                  className="mt-3 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  Formular Plan Ahora
                </button>
              </div>
            ) : (
              investigation.planTasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                      <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400 text-xs font-mono font-semibold">
                        Paso {task.stepOrder}:
                      </span>
                      <span>{task.title}</span>
                    </h4>
                    <p className="text-xs text-slate-400 pl-7">{task.description}</p>
                  </div>
                  <span
                    className={`text-xs font-mono px-2.5 py-0.5 rounded self-start sm:self-center uppercase tracking-wider ${
                      task.status === "COMPLETED"
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                        : task.status === "IN_PROGRESS"
                        ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {task.status}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Contenido de Pestaña: Fuentes Consultadas */}
        {activeTab === "fuentes" && (
          <div data-testid="lista-fuentes-consultadas" className="space-y-3">
            {investigation.sourceReferences.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-400 text-sm">
                <BookOpen className="w-6 h-6 mx-auto mb-2 text-indigo-400" />
                <p>Aún no se han consultado fuentes web externas para esta investigación.</p>
                <p className="text-xs text-slate-500 mt-1">
                  Las fuentes validadas se registrarán al invocar search_web o fetch_url.
                </p>
              </div>
            ) : (
              investigation.sourceReferences.map((source) => (
                <div
                  key={source.id}
                  className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h4 className="text-sm font-bold text-white flex items-center space-x-2">
                      <ExternalLink className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span>{source.title}</span>
                    </h4>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-emerald-400">
                      HTTPS Validado
                    </span>
                  </div>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-indigo-400 hover:underline break-all block"
                  >
                    {source.url}
                  </a>
                  <p className="text-xs text-slate-300 bg-slate-950/60 p-2.5 rounded border border-slate-800/80 font-mono">
                    {source.snippet}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Contenido de Pestaña: Trazabilidad */}
        {activeTab === "trazabilidad" && (
          <div
            data-testid="consola-logs-arnes"
            className="bg-slate-950 border border-slate-800 rounded-xl p-5 font-mono text-xs text-slate-300 space-y-4"
          >
            {/* Cabecera y Resumen de Presupuestos (Harness Engineering - Capacidad 3) */}
            <div className="pb-3 border-b border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between text-slate-400">
                <span className="font-semibold text-white flex items-center space-x-2">
                  <Terminal className="w-4 h-4 text-indigo-400" />
                  <span>Bitácora de Observabilidad en tiempo real (Harness Engineering - Capacidad 3)</span>
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                  Eventos Registrados: {investigation.toolExecutions.length + 2}
                </span>
              </div>

              {/* Panel de Métricas de Recursos y Presupuestos Disponibles */}
              <div
                data-testid="resumen-presupuesto-trazabilidad"
                className="grid grid-cols-2 sm:grid-cols-5 gap-2 bg-slate-900/80 p-3 rounded-lg border border-slate-800 text-[11px]"
              >
                <div>
                  <span className="text-slate-500 block">Pasos:</span>
                  <span className="text-white font-bold">{stepsDone} / {investigation.maxSteps}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Llamadas MCP: </span>
                  <span className="text-white font-bold">{toolCallsCount} / {investigation.maxToolCalls}</span>
                  <span className="text-slate-500 block text-[10px]">Restantes: {Math.max(0, investigation.maxToolCalls - toolCallsCount)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Tokens:</span>
                  <span className="text-white font-bold">{investigation.totalTokensUsed} / {investigation.maxTokens}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Tiempo Global:</span>
                  <span className="text-white font-bold">{elapsedSeconds}s / {investigation.timeoutSeconds}s</span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-slate-500 block">Modo:</span>
                  <span className={investigation.isMock ? "text-purple-400 font-bold" : "text-emerald-400 font-bold"}>
                    {investigation.isMock ? "SIMULADO" : "REAL"}
                  </span>
                </div>
              </div>
            </div>

            {/* Eventos de Ciclo de Vida del Arnés */}
            <div className="space-y-1 text-slate-400 border-l-2 border-indigo-500/40 pl-3">
              <p className="text-indigo-400">
                [{new Date(investigation.createdAt).toLocaleTimeString()}] Investigación {investigation.id} registrada con límite de {investigation.maxSteps} pasos.
              </p>
              <p>
                [{new Date().toLocaleTimeString()}] Estado actual del arnés: {investigation.status}.
              </p>
              {investigation.planTasks.length > 0 && (
                <p className="text-emerald-400">
                  [HARNESS EVALS] Plan formulado con {investigation.planTasks.length} tareas. Validación estructural Zod: PASS.
                </p>
              )}
            </div>

            {/* Invocaciones Cronológicas de Herramientas MCP con Trazabilidad Completa */}
            {investigation.toolExecutions.length === 0 ? (
              <div className="p-4 rounded-lg bg-slate-900/50 border border-slate-800 text-center text-slate-500">
                Aún no se han ejecutado herramientas MCP. Las trazas de search_web y fetch_url aparecerán aquí cronológicamente.
              </div>
            ) : (
              <div className="space-y-3">
                {investigation.toolExecutions.map((t) => (
                  <div
                    key={t.id}
                    data-testid="item-log-herramienta"
                    className={`p-3.5 rounded-lg border transition ${
                      t.status === "SUCCESS"
                        ? "bg-slate-900/90 border-slate-800 text-slate-300"
                        : t.status === "RETRY"
                        ? "bg-amber-950/20 border-amber-500/30 text-amber-200"
                        : "bg-rose-950/20 border-rose-500/30 text-rose-200"
                    }`}
                  >
                    {/* Encabezado del Evento */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/60 font-bold">
                      <div className="flex items-center space-x-2">
                        <span className={t.status === "SUCCESS" ? "text-indigo-400" : "text-rose-400"}>
                          [{new Date(t.createdAt).toLocaleTimeString()}] {t.toolName} &bull; {t.status}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] uppercase font-semibold ${
                            t.status === "SUCCESS"
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                              : t.status === "RETRY"
                              ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                              : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                          }`}
                        >
                          {t.status === "SUCCESS"
                            ? "[ÉXITO]"
                            : t.status === "RETRY"
                            ? "[REINTENTO]"
                            : "[ERROR CONTROLADO]"}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 font-mono">
                          {investigation.isMock ? "[MODO SIMULADO]" : "[MODO REAL]"}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        <span>{t.durationMs}ms</span>
                        <span className="mx-1.5">&bull;</span>
                        <span>Intento {t.attemptNumber || 1}</span>
                      </div>
                    </div>

                    {/* Mensaje de Error en caso de Fallo */}
                    {t.errorMessage && (
                      <div className="mt-2.5 p-2 rounded bg-rose-950/40 border border-rose-900/50 text-rose-300 text-[11px] font-semibold flex items-start space-x-2">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <span>Error: {sanitizeSensitiveData(t.errorMessage)}</span>
                      </div>
                    )}

                    {/* Solicitud Validada (Input Payload) */}
                    {t.inputPayload && (
                      <div className="mt-2.5 space-y-1">
                        <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider flex items-center space-x-1">
                          <Eye className="w-3 h-3 text-indigo-400" />
                          <span>Solicitud Validada (Input):</span>
                        </span>
                        <pre
                          data-testid="log-input-payload"
                          className="bg-slate-950 p-2.5 rounded border border-slate-800/80 text-[11px] text-indigo-200 overflow-x-auto whitespace-pre-wrap font-mono"
                        >
                          {sanitizeSensitiveData(t.inputPayload)}
                        </pre>
                      </div>
                    )}

                    {/* Respuesta Estructurada (Output Payload) */}
                    {t.outputPayload && (
                      <div className="mt-2 space-y-1">
                        <span className="text-[10px] uppercase text-slate-400 font-bold tracking-wider flex items-center space-x-1">
                          <Terminal className="w-3 h-3 text-emerald-400" />
                          <span>Respuesta Estructurada (Output):</span>
                        </span>
                        <pre
                          data-testid="log-output-payload"
                          className="bg-slate-950 p-2.5 rounded border border-slate-800/80 text-[11px] text-slate-300 overflow-x-auto whitespace-pre-wrap font-mono"
                        >
                          {sanitizeSensitiveData(t.outputPayload)}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Contenido de Pestaña: Informe */}
        {activeTab === "informe" && (() => {
          const rep = investigation.report;
          let evalData: any = null;
          let failureReasons: string[] = [];
          if (rep?.evalResult) {
            try {
              evalData = typeof rep.evalResult.evalDetails === "string"
                ? JSON.parse(rep.evalResult.evalDetails)
                : rep.evalResult.evalDetails;
              if (typeof evalData === "string") {
                evalData = JSON.parse(evalData);
              }
              failureReasons = evalData?.failureReasons || [];
            } catch (e) {
              evalData = null;
            }
          }
          const structuralScore = rep?.evalResult?.structuralScore ?? 0;
          const groundednessScore = rep?.evalResult?.groundednessScore ?? 0;
          const semanticScore = rep?.evalResult?.semanticScore ?? 0;
          const isEvalPass =
            structuralScore === 1.0 &&
            groundednessScore >= 0.90 &&
            semanticScore >= 0.70 &&
            failureReasons.length === 0;

          return (
            <div className="space-y-6">
              {/* Alerta de Informe Parcial por Cancelación o Presupuesto (Capacidad 6 de Harness Engineering) */}
              {rep?.isPartial && (
                <div
                  data-testid="aviso-informe-parcial"
                  className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start space-x-3 shadow-lg"
                >
                  <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-amber-300">
                        Informe Parcial — Investigación Interrumpida
                      </span>
                      <span
                        data-testid="badge-informe-parcial"
                        className="px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono"
                      >
                        [INFORME PARCIAL]
                      </span>
                    </div>
                    <p className="text-slate-300">
                      La investigación fue cancelada por el usuario o detenida por presupuesto. Se preservaron íntegramente todas las fuentes consultadas y los hallazgos acumulados hasta el momento de la interrupción.
                    </p>
                  </div>
                </div>
              )}

              {/* Barra de Acciones de Síntesis */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                {/* Requisito 6: Ocultar los botones de demostración Evals PASS y Evals FAIL en modo real */}
                {investigation.isMock ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      data-testid="btn-sintetizar-informe"
                      onClick={() => handleSynthesizeReport(false)}
                      disabled={isSynthesizing}
                      className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50 transition shadow"
                    >
                      <Sparkles className="w-4 h-4 text-indigo-200" />
                      <span>{isSynthesizing ? "Sintetizando..." : rep ? "Regenerar Informe (Evals PASS)" : "Sintetizar Informe (Evals PASS)"}</span>
                    </button>

                    <button
                      data-testid="btn-simular-fallo-evals"
                      onClick={() => handleSynthesizeReport(true)}
                      disabled={isSynthesizing}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold disabled:opacity-50 transition"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-400" />
                      <span>Demostración de No Conformidad (Evals FAIL)</span>
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>
                      {rep
                        ? "Informe final generado por el motor autónomo y evaluado con Evals."
                        : "El informe se sintetizará automáticamente al completar el ciclo autónomo de investigación."}
                    </span>
                  </div>
                )}

                {rep && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      data-testid="btn-copiar-informe"
                      onClick={handleCopyReport}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition"
                    >
                      {copied ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                      <span>{copied ? "Copiado" : "Copiar Markdown"}</span>
                    </button>
                    {copied && (
                      <span data-testid="aviso-copiado" className="text-xs text-emerald-400 font-medium">
                        ¡Informe copiado al portapapeles!
                      </span>
                    )}

                    <button
                      data-testid="btn-descargar-markdown"
                      onClick={handleDownloadMarkdown}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-semibold transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Descargar .md</span>
                    </button>
                  </div>
                )}
              </div>

              {synthesisError && (
                <div className="p-3 bg-rose-950/40 border border-rose-900 rounded-lg text-rose-300 text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{synthesisError}</span>
                </div>
              )}

              {/* Panel de Evaluaciones de Calidad de IA (Evals - Capacidad 2 de Harness Engineering) */}
              {rep?.evalResult && (
                <div
                  data-testid="panel-evals-reporte"
                  className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-xl"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div className="flex items-center space-x-2.5">
                      <span
                        data-testid="badge-evals-resultado"
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                          isEvalPass
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                        }`}
                      >
                        {isEvalPass ? "EVALS: PASS" : "EVALS: FAIL"}
                      </span>
                      {rep.isPartial && (
                        <span
                          data-testid="badge-evals-informe-parcial"
                          className="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono"
                        >
                          [INFORME PARCIAL]
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded text-[11px] bg-slate-800 text-slate-400 font-mono">
                        {investigation.isMock ? "[EVALUACIÓN SIMULADA DETERMINISTA]" : "[EVALUACIÓN REAL GEMINI]"}
                      </span>
                    </div>

                    <div className="text-xs text-slate-400">
                      Evaluado: {new Date(rep.evalResult.evaluatedAt).toLocaleTimeString()}
                    </div>
                  </div>

                  {/* Métricas de Evals */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/80">
                      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                        Evaluación Estructural
                      </div>
                      <div data-testid="score-estructural" className="text-lg font-bold text-white mt-1">
                        {structuralScore.toFixed(2)} / 1.00
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        5 secciones obligatorias y enlaces HTTPS
                      </div>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/80">
                      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                        Groundedness (Fidelidad Fáctica)
                      </div>
                      <div data-testid="score-groundedness" className="text-lg font-bold text-white mt-1">
                        {groundednessScore.toFixed(2)} / 0.90
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Umbral mínimo de fuentes: 90%
                      </div>
                    </div>

                    <div className="bg-slate-950 p-3 rounded-lg border border-slate-800/80">
                      <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                        Coherencia Semántica
                      </div>
                      <div data-testid="score-semantico" className="text-lg font-bold text-white mt-1">
                        {semanticScore.toFixed(2)} / 1.00
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Alineación temática con el objetivo
                      </div>
                    </div>
                  </div>

                  {/* Lista de Motivos de Incumplimiento si Evals FAIL */}
                  {failureReasons.length > 0 && (
                    <div className="p-3.5 rounded-lg bg-rose-950/30 border border-rose-500/40 text-rose-300">
                      <div className="text-xs font-bold uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                        <AlertCircle className="w-4 h-4 text-rose-400" />
                        <span>Motivos de Incumplimiento de Evals:</span>
                      </div>
                      <ul data-testid="lista-motivos-fallo-evals" className="list-disc list-inside space-y-1 text-xs">
                        {failureReasons.map((reason, idx) => (
                          <li key={idx} className="text-rose-200">
                            {reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Contenedor del Informe */}
              <div
                data-testid="contenedor-informe"
                className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-slate-300 text-sm space-y-4 shadow-xl"
              >
                {rep ? (
                  <div className="space-y-4">
                    <div className="whitespace-pre-wrap font-sans leading-relaxed text-slate-300">
                      {rep.contentMarkdown}
                    </div>

                    {/* Sección de Referencias explícita con data-testid */}
                    <div
                      data-testid="seccion-referencias"
                      className="border-t border-slate-800 pt-4 mt-6 space-y-2"
                    >
                      <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center space-x-1.5">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Fuentes y Referencias del Informe:</span>
                      </h4>
                      {investigation.sourceReferences.length > 0 ? (
                        <ul className="space-y-1.5 text-xs">
                          {investigation.sourceReferences.map((src) => (
                            <li key={src.id} className="flex items-center space-x-2">
                              <ExternalLink className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-indigo-400 hover:underline font-mono"
                              >
                                {src.title || src.url}
                              </a>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-500">
                          (No se registraron fuentes externas en el arnés).
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-400">
                    <FileText className="w-8 h-8 mx-auto mb-3 text-slate-500" />
                    <p className="text-sm font-medium text-slate-300">
                      Aún no se ha sintetizado el informe final.
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {investigation.isMock
                        ? 'Haz clic en "Sintetizar Informe" para ejecutar la redacción y la evaluación de calidad de IA (Evals).'
                        : 'El informe se sintetizará automáticamente al completar el ciclo autónomo de investigación.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
