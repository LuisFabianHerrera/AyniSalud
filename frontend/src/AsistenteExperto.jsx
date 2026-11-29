import React, { useEffect, useRef, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_URL || 'https://aynisalud.onrender.com').replace(/\/+$/, '');

export default function AsistenteExperto() {
  const [abierto, setAbierto] = useState(false);
  const [consulta, setConsulta] = useState('');
  const [cargando, setCargando] = useState(false);
  const [respuesta, setRespuesta] = useState(null);
  const [error, setError] = useState('');
  const finPanelRef = useRef(null);

  const sugerencias = [
    'Protocolo presión arterial alta',
    'Pautas dieta blanda e hiposódica',
    'Protocolo de los 5 correctos en fármacos'
  ];

  useEffect(() => {
    if (abierto) {
      finPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [respuesta, cargando, error, abierto]);

  const enviarConsulta = async (textoConsulta) => {
    const pregunta = textoConsulta || consulta;
    if (!pregunta.trim() || cargando) return;

    setCargando(true);
    setError('');
    setRespuesta(null);
    setConsulta(pregunta);

    try {
      const token = sessionStorage.getItem('aynisalud_token');
      const res = await fetch(`${API_BASE}/api/asistente-experto`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ mensaje: pregunta }),
      });

      const rawText = await res.text();
      let data = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      if (!res.ok) {
        if (res.status === 401) {
          sessionStorage.removeItem('aynisalud_token');
          window.dispatchEvent(new Event('ayni-expired'));
        }
        throw new Error(
          data?.error ||
          data?.message ||
          rawText ||
          `Error del servidor (${res.status}) al consultar el protocolo.`
        );
      }

      if (!data) {
        throw new Error('El servidor respondió sin un formato JSON válido.');
      }

      if (data.success) setRespuesta(data.resultado);
      else setError(data.error || 'No se pudo procesar la consulta.');
    } catch (err) {
      setError(err.message || 'Error de conexión con el servidor.');
    } finally {
      setCargando(false);
    }
  };

  const colorPrioridad = (prioridad) => {
    switch (prioridad) {
      case 'Alta': return 'bg-red-100 text-red-800 border-red-300';
      case 'Media': return 'bg-amber-100 text-amber-800 border-amber-300';
      default: return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9997] flex flex-col items-end font-sans">

      {/* Ventana flotante */}
      {abierto && (
        <div className="mb-2.5 flex max-h-[62vh] w-[320px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-teal-900/15 bg-white shadow-2xl sm:w-[340px]">

          {/* Encabezado */}
          <div className="flex shrink-0 items-center justify-between gap-2 bg-teal-900 px-3.5 py-2.5 text-white">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm">
                🩺
              </div>

              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold leading-tight">
                  Asistente Gerontológico
                </h3>
                <p className="truncate text-[11px] text-teal-100">
                  Sistema Experto Local • AyniSalud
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
          <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto bg-white p-3">

            {/* Sugerencias rápidas */}
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-slate-600">
                Consultas rápidas de turno:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {sugerencias.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    disabled={cargando}
                    onClick={() => enviarConsulta(sug)}
                    className="rounded-lg border border-teal-800/20 bg-slate-100 px-2.5 py-1 text-left text-[11.5px] text-teal-950 transition hover:bg-teal-50 disabled:opacity-50"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>

            {/* Formulario */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                enviarConsulta();
              }}
              className="space-y-1.5 border-t border-slate-100 pt-2"
            >
              <label className="block text-[11.5px] font-semibold text-slate-700">
                Consulta operativa o clínica:
              </label>
              <textarea
                rows={2}
                value={consulta}
                onChange={(e) => setConsulta(e.target.value)}
                placeholder="Ej. ¿Qué hacer si hay retraso en medicación?"
                maxLength={1000}
                className="w-full resize-none rounded-xl border border-slate-300 px-2.5 py-1.5 text-[12.5px] text-slate-800 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10"
              />

              <button
                type="submit"
                disabled={cargando || !consulta.trim()}
                className="w-full rounded-xl bg-teal-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {cargando ? 'Analizando protocolo...' : 'Consultar Protocolo'}
              </button>
            </form>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="break-words rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            {/* Resultado del protocolo */}
            {respuesta && (
              <div className="space-y-2 rounded-2xl rounded-tl-sm border border-slate-200/80 bg-slate-100 p-3 text-slate-700">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800">
                    {respuesta.categoria}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${colorPrioridad(respuesta.nivelPrioridad)}`}
                  >
                    Prioridad {respuesta.nivelPrioridad}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-[12.5px] leading-[1.35rem] text-slate-800">
                  {respuesta.recomendacion}
                </p>
              </div>
            )}

            {/* Nota informativa */}
            <p className="mt-auto text-center text-[10px] leading-snug text-slate-400">
              Orientación de apoyo; no sustituye la valoración del personal sanitario.
            </p>

            <div ref={finPanelRef} />
          </div>
        </div>
      )}

      {/* Botón flotante Asistente Experto */}
      <button
  type="button"
  onClick={() => setAbierto(!abierto)}
  className="flex items-center gap-2 rounded-full bg-teal-800 px-4 py-2.5 text-white shadow-xl transition duration-200 hover:-translate-y-0.5 hover:bg-teal-900 hover:shadow-2xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
  aria-label={abierto ? 'Cerrar Asistente Experto' : 'Abrir Asistente Experto'}
>
  <span className="text-base">🩺</span>
  <span className="text-[13px] font-semibold">
    {abierto ? 'Cerrar Experto' : 'Asistente Experto'}
  </span>
</button>

    </div>
  );
}