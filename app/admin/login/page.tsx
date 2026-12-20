"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
export default function LoginPage() {
  const [email, setEmail] = useState(""); const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(""); const [entrando, setEntrando] = useState(false);
  const router = useRouter();
  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setEntrando(true); setErro("");
    try {
      const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, senha }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.erro || "Não foi possível entrar.");
      router.replace("/admin"); router.refresh();
    } catch (e) { setErro(e instanceof Error ? e.message : "Falha ao entrar."); }
    finally { setEntrando(false); }
  }
  return <section className="container narrow section"><div className="panel login-panel"><span className="kicker kicker-dark">ACESSO RESTRITO</span><h1>Painel da equipe</h1><p className="muted">Entre com suas credenciais para visualizar os pré-atendimentos.</p>
    <form onSubmit={entrar}><label>E-mail profissional<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} /></label>
      <label>Senha<input type="password" autoComplete="current-password" required value={senha} onChange={e=>setSenha(e.target.value)} /></label>
      {erro && <div className="alerta erro" role="alert">{erro}</div>}
      <button className="btn btn-primary btn-enviar" disabled={entrando}>{entrando ? "Autenticando..." : "Acessar painel →"}</button>
    </form><p><Link href="/">← Voltar ao início</Link></p>
  </div></section>;
}
