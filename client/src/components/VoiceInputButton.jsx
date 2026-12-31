import { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

export function VoiceInputButton({
  onTranscript,
  onError,
  label = "Voice",
  className = "",
}) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  const handleToggle = () => {
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop error
      }
      setListening(false);
      return;
    }

    const SpeechRecognition =
      typeof window !== "undefined" &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognition) {
      onError?.("Voice input is not supported in this browser.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setListening(true);
      recognition.onend = () => setListening(false);
      recognition.onerror = (event) => {
        setListening(false);
        if (event?.error && event.error !== "aborted") {
          onError?.(
            event.error === "not-allowed"
              ? "Microphone permission was denied."
              : `Voice input error: ${event.error}`
          );
        }
      };
      recognition.onresult = (event) => {
        const transcript = event?.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          onTranscript?.(transcript);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setListening(false);
      onError?.(err?.message || "Could not start voice input.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={listening}
      title={listening ? "Stop voice input" : "Speak to fill text"}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
        listening
          ? "border-rose-300 bg-rose-50 text-rose-700 animate-pulse"
          : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
      } ${className}`}
    >
      {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-emerald-600" />}
      <span>{listening ? "Listening..." : label}</span>
    </button>
  );
}
