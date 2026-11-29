import { useEffect, useRef, useState } from "react";

const MENSAJE_INICIAL = {
  id: "bienvenida",
  rol: "assistant",
  texto:
    "Hola 👋 Soy el asistente de inteligencia artificial de AyniSalud.\n\nPuedo ayudarte a redactar textos, resumir información y generar borradores de apoyo.",
};

export default function AsistenteIA() {
  const [prompt, setPrompt] = useState("");
  const [mensajes, setMensajes] = useState([MENSAJE_INICIAL]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [abierto, setAbierto] = useState(false);
  const finChatRef = useRef(null);

  const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

  useEffect(() => {
    if (abierto) {
      finChatRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [mensajes, cargando, error, abierto]);

  const enviarConsulta = async () => {
    const textoLimpio = prompt.trim();
    if (!textoLimpio || cargando) return;

    setCargando(true);
    setError("");
    setPrompt("");
    setMensajes((prev) => [
      ...prev,
      { id: `${Date.now()}-user`, rol: "user", texto: textoLimpio },
    ]);

    try {
      const token = localStorage.getItem("token");

      const res = await fetch(`${API_URL}/api/asistente-ia`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ prompt: textoLimpio }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Error al consultar el asistente");
      }

      setMensajes((prev) => [
        ...prev,
        {
          id: `${Date.now()}-ia`,
          rol: "assistant",
          texto: data.respuesta || "No se generó una respuesta en este momento.",
        },
      ]);
    } catch (err) {
      setError(err.message || "Ocurrió un error inesperado.");
    } finally {
      setCargando(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await enviarConsulta();
  };

  const handleKeyDown = async (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      await enviarConsulta();
    }
  };

  return (
    <div className="fixed bottom-24 right-5 z-[9998] flex flex-col items-end">

      {/* Ventana flotante */}
      {abierto && (
        <div className="mb-2.5 flex max-h-[68vh] w-[330px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-teal-900/15 bg-white shadow-2xl sm:w-[350px]">

          {/* Encabezado */}
          <div className="flex shrink-0 items-center justify-between gap-2 bg-teal-900 px-3.5 py-2.5 text-white">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm">
                ✨
              </div>

              <div className="min-w-0">
                <h3 className="text-sm font-bold leading-tight">
                  Asistente IA
                </h3>
                <p className="truncate text-[11px] text-teal-100">
                  Apoyo informativo de AyniSalud
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAbierto(false)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-base text-white transition hover:bg-white/10"
              aria-label="Cerrar asistente"
            >
              ×
            </button>
          </div>

          {/* Cuerpo con scroll interno */}
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">

            {/* Hilo de mensajes tipo chat */}
            <div className="flex flex-col gap-2">
              {mensajes.map((msg) => {
                const esUsuario = msg.rol === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      esUsuario ? "items-end" : "items-start"
                    }`}
                  >
                    {!esUsuario && msg.id !== "bienvenida" && (
                      <span className="mb-0.5 px-1 text-[10px] font-semibold text-teal-800">
                        ✨ Respuesta de la IA
                      </span>
                    )}

                    <div
                      className={`max-w-[90%] break-words whitespace-pre-wrap rounded-2xl px-3 py-2 text-[12.5px] leading-[1.4rem] ${
                        esUsuario
                          ? "rounded-tr-sm bg-teal-800 text-white shadow-sm"
                          : "rounded-tl-sm border border-slate-200/80 bg-slate-100 text-slate-700"
                      }`}
                    >
                      {msg.texto}
                    </div>
                  </div>
                );
              })}

              {/* Indicador de carga */}
              {cargando && (
                <div className="rounded-xl bg-teal-50 px-3 py-1.5 text-xs text-teal-800">
                  ✨ Generando respuesta, espera un momento...
                </div>
              )}

              {/* Error */}
              {error && (
                <div className="break-words rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div ref={finChatRef} />
            </div>

            {/* Formulario */}
            <form onSubmit={handleSubmit} className="mt-auto space-y-1.5 border-t border-slate-100 pt-2">
              <textarea
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Escribe tu consulta aquí..."
                className="w-full resize-none rounded-xl border border-slate-300 px-2.5 py-1.5 text-[12.5px] text-slate-800 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
              />

              <button
                type="submit"
                disabled={cargando || !prompt.trim()}
                className="w-full rounded-xl bg-teal-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cargando ? "Consultando IA..." : "Enviar consulta"}
              </button>
            </form>

            {/* Nota informativa */}
            <p className="text-center text-[10px] leading-snug text-slate-400">
              IA de apoyo informativo. No sustituye la valoración del personal de salud.
            </p>
          </div>
        </div>
      )}

      {/* Botón flotante IA */}
      <button
        type="button"
        onClick={() => setAbierto(!abierto)}
        className="flex items-center gap-2 rounded-full bg-teal-800 px-4 py-2.5 text-white shadow-xl transition duration-200 hover:-translate-y-0.5 hover:bg-teal-900 hover:shadow-2xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
        aria-label={abierto ? "Cerrar Asistente IA" : "Abrir Asistente IA"}
      >
        <span className="text-base">✨</span>

        <span className="text-xs font-semibold">
          {abierto ? "Cerrar IA" : "Asistente IA"}
        </span>
      </button>

    </div>
  );
}