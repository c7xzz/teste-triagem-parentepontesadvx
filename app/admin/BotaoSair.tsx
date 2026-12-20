"use client";
import { useRouter } from "next/navigation";
export default function BotaoSair() {
  const router = useRouter();
  async function sair() {
    try { await fetch("/api/admin/logout", { method: "POST" }); }
    finally { router.replace("/admin/login"); router.refresh(); }
  }
  return <button className="btn btn-secondary btn-small" type="button" onClick={sair}>Sair da conta</button>;
}
