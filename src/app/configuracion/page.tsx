"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Shield,
  Activity,
  Cpu,
  Search,
  Globe,
  FileText,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ArrowLeft,
  Key,
  Layers,
  Clock,
  Coins,
  Sliders,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

interface ServiceInfo {
  name: string;
  type: string;
  model?: string;
  configured: boolean;
  status: "CONNECTED" | "DEGRADED" | "DISCONNECTED" | "NOT_CONFIGURED" | "MOCK_MODE";
  message: string;
  keyMasked?: string;
  isPreferred?: boolean;
  isFallback?: boolean;
  ssrfProtection?: boolean;
  maxWords?: number;
}

interface HarnessLimits {
  maxSteps: number;
  defaultSteps: number;
  maxToolCalls: number;
  maxTokens: number;
  globalTimeoutSeconds: number;
  toolTimeoutSeconds: number;
  maxRetries: number;
  minGroundednessScore: number;
  maxWordsPerSource: number;
}

interface DiagnosticsData {
  timestamp: string;
  isMockForced: boolean;
  gemini: ServiceInfo;
  brave: ServiceInfo;
  duckduckgo: ServiceInfo;
  fetchReader: ServiceInfo;
  harnessLimits: HarnessLimits;
  missingCredentials: string[];
}

export default function ConfigurationPage() {
  const [data, setData] = useState<DiagnosticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mockActive, setMockActive] = useState(true);
  const [testingConnectivity, setTestingConnectivity] = useState(false);
  const [testResults, setTestResults] = useState<any | null>(null);

  useEffect(() => {
    fetchDiagnostics();
  }, []);

  async function fetchDiagnostics() {
    try {
      setIsLoading(true);
      const res = await fetch("/api/diagnostics");
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setMockActive(json.isMockForced);
      }
    } catch (err) {
      console.error("Error al cargar diagnósticos:", err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleTestConnectivity() {
    setTestingConnectivity(true);
    try {
      const res = await fetch("/api/diagnostics/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mock: mockActive }),
      });
      if (res.ok) {
        const json = await res.json();
        setTestResults(json);
      }
    } catch (err) {
      console.error("Error en prueba de conectividad:", err);
    } finally {
      setTestingConnectivity(false);
    }
  }

  function renderStatusBadge(status: string) {
    switch (status) {
      case "CONNECTED":
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>CONECTADO</span>
          </span>
        );
      case "DEGRADED":
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>DEGRADADO (FALLBACK)</span>
          </span>
        );
      case "DISCONNECTED":
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <XCircle className="w-3.5 h-3.5" />
            <span>DESCONECTADO</span>
          </span>
        );
      case "NOT_CONFIGURED":
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-orange-500/10 text-orange-400 border border-orange-500/30">
            <Key className="w-3.5 h-3.5" />
            <span>NO CONFIGURADO</span>
          </span>
        );
      case "MOCK_MODE":
      default:
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
            <Cpu className="w-3.5 h-3.5" />
            <span>MODO SIMULADO</span>
          </span>
        );
    }
  }

  if (isLoading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-400">Auditanado estado del arnés y conectividad...</p>
      </div>
    );
  }

  const hasMissingCredentials = !data.gemini.configured;

  return (
    <div className="space-y-8">
      {/* Cabecera y Navegación */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <Link
            href="/"
            data-testid="link-volver-dashboard"
            className="inline-flex items-center space-x-2 text-xs font-mono text-indigo-400 hover:text-indigo-300 mb-2 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver al Dashboard</span>
          </Link>
          <h2
            data-testid="titulo-configuracion"
            className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight"
          >
            Configuración y Salud del Arnés
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            Audita el estado de Gemini API, las herramientas MCP conectadas y los límites de autonomía.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={fetchDiagnostics}
            disabled={isLoading}
            className="inline-flex items-center space-x-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refrescar</span>
          </button>

          <button
            data-testid="btn-probar-conectividad"
            onClick={handleTestConnectivity}
            disabled={testingConnectivity}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-lg shadow-indigo-600/25"
          >
            {testingConnectivity ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Probando Conectividad...</span>
              </>
            ) : (
              <>
                <Activity className="w-3.5 h-3.5" />
                <span>Probar Conectividad</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Alerta de credenciales ausentes (sin cambio silencioso) */}
      {hasMissingCredentials && !data.isMockForced && (
        <div
          data-testid="alerta-credenciales-faltantes"
          className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start space-x-3"
        >
          <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-amber-300">
              Credenciales requeridas no configuradas para modo real
            </h4>
            <p className="text-xs text-amber-200/80 leading-relaxed">
              No se ha detectado la variable <code className="bg-amber-950/60 px-1.5 py-0.5 rounded font-mono text-amber-300">GEMINI_API_KEY</code> en el servidor. Para ejecutar investigaciones reales, configure sus claves en el archivo <code className="bg-amber-950/60 px-1.5 py-0.5 rounded font-mono text-amber-300">.env</code> a partir de <code className="bg-amber-950/60 px-1.5 py-0.5 rounded font-mono text-amber-300">.env.example</code>. El arnés <strong>no realizará cambios silenciosos</strong> a modo simulado sin tu autorización.
            </p>
          </div>
        </div>
      )}

      {/* Control Global de Modo Simulado */}
      <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Cpu className="w-4 h-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">Simulación Determinista (Modo Simulado / Mocks)</h3>
            {data.isMockForced && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                FORZADO POR BAT / ENTORNO
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 max-w-2xl">
            Ejecuta las solicitudes mediante <code className="font-mono text-slate-300">MockAgentRuntime</code> en memoria con respuestas deterministas, sin consumir cuotas de API externa ni generar costos.
          </p>
        </div>

        <label className="flex items-center space-x-3 cursor-pointer self-start sm:self-auto">
          <input
            type="checkbox"
            data-testid="toggle-mock-global"
            checked={mockActive}
            disabled={data.isMockForced}
            onChange={(e) => setMockActive(e.target.checked)}
            className="w-5 h-5 rounded border-slate-700 bg-slate-950 text-indigo-600 focus:ring-indigo-500 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
          />
          <span className="text-xs font-semibold text-slate-200">
            {mockActive ? "Modo Simulado Activado" : "Modo Real (API en Vivo)"}
          </span>
        </label>
      </div>

      {/* Panel 1: Estado de Motor de IA (Gemini) */}
      <div
        data-testid="estado-gemini-api"
        className="p-6 rounded-xl bg-slate-900/90 border border-slate-800 shadow-md space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
              AI
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-white">{data.gemini.name}</h3>
                <span className="text-xs font-mono text-slate-400">({data.gemini.model})</span>
              </div>
              <p className="text-xs text-slate-400">{data.gemini.type}</p>
            </div>
          </div>
          <div>{renderStatusBadge(mockActive ? "MOCK_MODE" : data.gemini.status)}</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800/80 text-xs">
          <div>
            <span className="text-slate-500 block mb-1">Clave de API en Servidor:</span>
            <span className="font-mono text-slate-300 bg-slate-950 px-2 py-1 rounded border border-slate-800 inline-block">
              {data.gemini.keyMasked}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block mb-1">Modelo Configurado:</span>
            <span className="font-mono text-slate-300 font-bold">{data.gemini.model}</span>
          </div>
          <div>
            <span className="text-slate-500 block mb-1">Estado de Gobernanza:</span>
            <span className="text-slate-300">{data.gemini.message}</span>
          </div>
        </div>
      </div>

      {/* Panel 2: Lista de Servidores y Herramientas MCP */}
      <div className="space-y-3">
        <h3 className="text-base font-bold text-white flex items-center space-x-2">
          <Globe className="w-4 h-4 text-indigo-400" />
          <span>Servidores y Conectores de Herramientas MCP</span>
        </h3>

        <div
          data-testid="lista-servidores-mcp"
          className="grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          {/* Card: Brave Search MCP */}
          <div
            data-testid="card-mcp-brave"
            className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Search className="w-4 h-4 text-orange-400" />
                  <h4 className="text-sm font-bold text-white">{data.brave.name}</h4>
                </div>
                {renderStatusBadge(mockActive ? "MOCK_MODE" : data.brave.status)}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Proveedor principal de búsqueda web con extracción de snippets verificados y validación Zod.
              </p>
            </div>
            <div className="pt-3 border-t border-slate-800/80 text-[11px] space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Credencial:</span>
                <span className="font-mono text-slate-300">{data.brave.keyMasked}</span>
              </div>
              <p className="text-slate-500 text-[10px]">{data.brave.message}</p>
            </div>
          </div>

          {/* Card: DuckDuckGo MCP */}
          <div
            data-testid="card-mcp-duckduckgo"
            className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Search className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-sm font-bold text-white">{data.duckduckgo.name}</h4>
                </div>
                {renderStatusBadge(mockActive ? "MOCK_MODE" : data.duckduckgo.status)}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Proveedor alternativo opcional y de respaldo directo. No requiere clave de suscripción API.
              </p>
            </div>
            <div className="pt-3 border-t border-slate-800/80 text-[11px] space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Modalidad:</span>
                <span className="text-emerald-400 font-semibold">Gratuito / Sin API Key</span>
              </div>
              <p className="text-slate-500 text-[10px]">{data.duckduckgo.message}</p>
            </div>
          </div>

          {/* Card: Fetch / Web Reader MCP */}
          <div
            data-testid="card-mcp-fetch"
            className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-3 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <h4 className="text-sm font-bold text-white">{data.fetchReader.name}</h4>
                </div>
                {renderStatusBadge(mockActive ? "MOCK_MODE" : data.fetchReader.status)}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Lector de páginas web gobernado con filtro perimetral SSRF estricto y poda de fuentes.
              </p>
            </div>
            <div className="pt-3 border-t border-slate-800/80 text-[11px] space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Poda de fuentes:</span>
                <span className="text-cyan-400 font-mono font-semibold">Máx 1,500 palabras</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Defensa SSRF:</span>
                <span className="text-emerald-400 font-mono font-semibold">Activa (RFC 1918)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Panel 3: Resultados de la Prueba de Diagnóstico */}
      {testResults && (
        <div
          data-testid="panel-diagnostico"
          className="p-6 rounded-xl bg-slate-900 border border-indigo-500/30 shadow-lg space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Activity className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-bold text-white">Resultados de Prueba de Conectividad</h3>
            </div>
            <span className="text-xs font-mono text-slate-400">
              Tiempo total: {testResults.durationTotalMs}ms &bull; {testResults.mode}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {Object.entries(testResults.results).map(([key, item]: [string, any]) => (
              <div key={key} className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">{item.service}</span>
                  <span className="font-mono text-[11px] text-slate-400">{item.latencyMs}ms</span>
                </div>
                <div>{renderStatusBadge(item.state)}</div>
                <p className="text-[11px] text-slate-400 leading-snug">{item.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Panel 4: Límites de Autonomía y Presupuestos del Arnés (Harness Limits) */}
      <div
        data-testid="panel-limites-presupuestos"
        className="p-6 rounded-xl bg-slate-900/90 border border-slate-800 shadow-md space-y-4"
      >
        <div className="flex items-center space-x-2">
          <Shield className="w-5 h-5 text-indigo-400" />
          <h3 className="text-base font-bold text-white">Límites de Autonomía y Presupuestos Gobernados</h3>
        </div>
        <p className="text-xs text-slate-400">
          Parámetros inmutables de backend que restringen la ejecución del agente para prevenir bucles infinitos, sobrefacturación y consumo desmedido de recursos.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-2">
          <div
            data-testid="limite-pasos"
            className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-center"
          >
            <Layers className="w-4 h-4 text-indigo-400 mx-auto" />
            <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
              Pasos Máximos
            </span>
            <span className="text-lg font-mono font-bold text-white">
              1 - {data.harnessLimits.maxSteps}
            </span>
            <span className="text-[10px] text-slate-400 block">Default: {data.harnessLimits.defaultSteps}</span>
          </div>

          <div
            data-testid="limite-llamadas-mcp"
            className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-center"
          >
            <Search className="w-4 h-4 text-indigo-400 mx-auto" />
            <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
              Llamadas MCP
            </span>
            <span className="text-lg font-mono font-bold text-white">
              {data.harnessLimits.maxToolCalls}
            </span>
            <span className="text-[10px] text-slate-400 block">Máx. por investigación</span>
          </div>

          <div
            data-testid="limite-tokens"
            className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-center"
          >
            <Coins className="w-4 h-4 text-indigo-400 mx-auto" />
            <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
              Presupuesto Tokens
            </span>
            <span className="text-lg font-mono font-bold text-white">
              {data.harnessLimits.maxTokens.toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-400 block">Tokens máximos</span>
          </div>

          <div
            data-testid="limite-timeout"
            className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-center"
          >
            <Clock className="w-4 h-4 text-indigo-400 mx-auto" />
            <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
              Tiempo Global
            </span>
            <span className="text-lg font-mono font-bold text-white">
              {data.harnessLimits.globalTimeoutSeconds}s
            </span>
            <span className="text-[10px] text-slate-400 block">Timeout estricto</span>
          </div>

          <div
            data-testid="limite-poda-fuentes"
            className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-center"
          >
            <FileText className="w-4 h-4 text-indigo-400 mx-auto" />
            <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
              Poda de Contexto
            </span>
            <span className="text-lg font-mono font-bold text-white">
              {data.harnessLimits.maxWordsPerSource.toLocaleString("en-US")}
            </span>
            <span className="text-[10px] text-slate-400 block">Palabras por fuente</span>
          </div>

          <div
            data-testid="limite-groundedness"
            className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-center"
          >
            <CheckCircle2 className="w-4 h-4 text-indigo-400 mx-auto" />
            <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">
              Evals Groundedness
            </span>
            <span className="text-lg font-mono font-bold text-emerald-400">
              &ge; {(data.harnessLimits.minGroundednessScore * 100).toFixed(0)}%
            </span>
            <span className="text-[10px] text-slate-400 block">Umbral de fidelidad</span>
          </div>
        </div>
      </div>
    </div>
  );
}
