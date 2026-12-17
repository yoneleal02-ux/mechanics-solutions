"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Trash2, Languages } from "lucide-react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface VoiceDiagnosticInputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (nextValue: string) => void;
  rows?: number;
  defaultLang?: "es-US" | "en-US";
}

export default function VoiceDiagnosticInput({
  label = "Descripción / Diagnóstico",
  placeholder = "Escribe o presiona el micrófono para dictar en español o inglés...",
  value,
  onChange,
  rows = 4,
  defaultLang = "es-US",
}: VoiceDiagnosticInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [lang, setLang] = useState<"es-US" | "en-US">(defaultLang);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setIsSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignorar error al desmontar
        }
      }
    };
  }, []);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignorar si ya detuvo
      }
    }
    setIsListening(false);
    setInterimText("");
  };

  const startListening = () => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setIsSupported(false);
      setStatusMsg(
        "Tu navegador no soporta dictado por voz. Usa Chrome, Edge o Safari."
      );
      return;
    }

    setStatusMsg(null);
    setInterimText("");

    const recognition = new SpeechRec();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let finalChunk = "";
      let liveChunk = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalChunk += transcript;
        } else {
          liveChunk += transcript;
        }
      }

      setInterimText(liveChunk.trim());

      if (finalChunk.trim()) {
        const current = valueRef.current.trim();
        const combined = current
          ? `${current} ${finalChunk.trim()}`
          : finalChunk.trim();
        onChangeRef.current(combined);
        setInterimText("");
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === "not-allowed") {
        setStatusMsg(
          "Permiso de micrófono bloqueado. Actívalo en el candado de la barra del navegador."
        );
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        setStatusMsg(`Error de micrófono: ${event.error}`);
      }
      setIsListening(false);
      setInterimText("");
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    setIsListening(true);

    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setStatusMsg("No se pudo iniciar el micrófono. Intenta de nuevo.");
    }
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleClear = () => {
    stopListening();
    onChange("");
    setStatusMsg(null);
  };

  const displayedValue = interimText
    ? `${value}${value && !value.endsWith(" ") ? " " : ""}${interimText}`
    : value;

  return (
    <div className="w-full space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-semibold text-[#101b35]">{label}</label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (isListening) stopListening();
              setLang((prev) => (prev === "es-US" ? "en-US" : "es-US"));
            }}
            title="Cambiar idioma del dictado"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Languages className="h-3.5 w-3.5 text-[#0866df]" />
            {lang === "es-US" ? "ES" : "EN"}
          </button>

          <button
            type="button"
            onClick={toggleListening}
            disabled={!isSupported}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${
              isListening
                ? "animate-pulse bg-red-600 hover:bg-red-700"
                : "bg-[#0866df] hover:bg-[#0652b5] disabled:bg-slate-400"
            }`}
          >
            {isListening ? (
              <>
                <MicOff className="h-3.5 w-3.5" />
                Detener
              </>
            ) : (
              <>
                <Mic className="h-3.5 w-3.5" />
                Dictar por voz
              </>
            )}
          </button>

          {value.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              title="Limpiar texto"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <textarea
        rows={rows}
        value={displayedValue}
        placeholder={placeholder}
        onChange={(e) => {
          setInterimText("");
          onChange(e.target.value);
        }}
        className={`w-full rounded-xl border bg-white p-3 text-sm text-[#101b35] transition ${
          isListening
            ? "border-red-400 ring-2 ring-red-200"
            : "border-slate-300 focus:border-[#0866df]"
        }`}
      />

      {isListening && (
        <p className="text-xs font-medium text-red-600">
          Escuchando ({lang === "es-US" ? "Español" : "English"})... habla claro.
        </p>
      )}

      {statusMsg && (
        <p className="text-xs font-medium text-amber-700">{statusMsg}</p>
      )}
    </div>
  );
}