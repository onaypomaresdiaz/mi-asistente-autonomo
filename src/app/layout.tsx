import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mi Asistente Autónomo | Harness Engineering",
  description: "Plataforma de investigación autónoma gobernada con Google Gemini y Model Context Protocol",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <body className="bg-slate-950 text-slate-100 min-h-screen flex flex-col antialiased">
        <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <a href="/" className="flex items-center space-x-3 group">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-indigo-500 to-cyan-400 flex items-center justify-center font-bold text-slate-950 shadow-lg shadow-indigo-500/20">
                  AA
                </div>
                <div>
                  <h1 className="text-base font-bold text-white group-hover:text-indigo-400 transition">
                    Mi Asistente Autónomo
                  </h1>
                  <p className="text-xs text-slate-400 font-mono">Harness Engineering Core</p>
                </div>
              </a>
            </div>

            <nav className="flex items-center space-x-4">
              <a
                href="/"
                className="text-sm font-medium text-slate-300 hover:text-white px-3 py-1.5 rounded-md hover:bg-slate-800 transition"
              >
                Panel
              </a>
              <a
                href="/configuracion"
                className="text-sm font-medium text-slate-400 hover:text-slate-200 px-3 py-1.5 rounded-md hover:bg-slate-800 transition"
              >
                Configuración
              </a>
              <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-mono">
                Gemini + MCP
              </span>
            </nav>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>

        <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500 bg-slate-900/40">
          <div className="max-w-7xl mx-auto px-4">
            Mi Asistente Autónomo &bull; Proyecto Educativo Harness Engineering &bull; 2026
          </div>
        </footer>
      </body>
    </html>
  );
}
