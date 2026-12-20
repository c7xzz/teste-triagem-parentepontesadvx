"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// shortcut: consulta o servidor a cada 10 s (polling); trocar por WebSocket/SSE se a equipe crescer muito.
export default function AutoAtualizar({ segundos = 10 }: { segundos?: number }) {
  const router = useRouter();
  const [hora, setHora] = useState("");
  useEffect(() => {
    const atualizar = () => { if (document.visibilityState === "visible") { router.refresh(); setHora(new Date().toLocaleTimeString("pt-BR")); } };
    const timer = setInterval(atualizar, segundos * 1000);
    document.addEventListener("visibilitychange", atualizar); // ao voltar para a aba, atualiza na hora
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", atualizar); };
  }, [router, segundos]);
  return <span className="muted" role="status" aria-live="polite">● Atualização automática{hora && ` · última às ${hora}`}</span>;
}
