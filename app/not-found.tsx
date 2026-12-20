import Link from "next/link";
export default function NotFound() { return <section className="container section narrow"><div className="panel"><h1>Página não encontrada</h1><p>O endereço solicitado não existe.</p><Link href="/" className="btn btn-primary">Voltar ao início</Link></div></section>; }
