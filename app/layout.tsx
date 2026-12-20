import type { Metadata } from "next";
import Link from "next/link";
import "./tailwind.css";
import "./globals.css";
export const metadata: Metadata = {
  title: "Pré-atendimento | Parente Ponte Advogados",
  description: "Canal digital de pré-atendimento jurídico do escritório Parente Ponte Advogados Associados.",
  robots: { index: false, follow: false }
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>
    <header className="site-header"><div className="container header-content">
      <Link className="marca" href="/"><span className="marca-simbolo">PP</span><span><strong>PARENTE PONTE</strong><small>ADVOGADOS ASSOCIADOS</small></span></Link>
      <nav className="nav"><Link href="/atendimento">Iniciar atendimento</Link><Link href="/admin">Área da equipe</Link></nav>
    </div></header>
    <main>{children}</main>
    <footer className="site-footer"><div className="container footer-content"><span>© {new Date().getFullYear()} Parente Ponte Advogados Associados</span><Link href="/privacidade">Privacidade e proteção de dados</Link></div></footer>
  </body></html>;
}
