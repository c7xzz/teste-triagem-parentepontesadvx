import Link from "next/link";
export default function Home() {
  return <>
    <section className="hero"><div className="container hero-grid">
      <div><span className="kicker">ATENDIMENTO DIGITAL</span><h1>Seu atendimento jurídico começa aqui.</h1>
        <p className="hero-text">Conte brevemente o que aconteceu, encaminhe os documentos disponíveis e receba um protocolo para acompanhar seu pré-atendimento. Não é necessário ir ao escritório nesta etapa.</p>
        <div className="acoes"><Link href="/atendimento" className="btn btn-gold">Iniciar pré-atendimento <span>→</span></Link><Link href="/admin/login" className="btn btn-outline-light">Acesso da equipe</Link></div>
        <p className="nota-hero">O envio das informações não estabelece, por si só, contratação ou representação jurídica.</p>
      </div>
      <div className="hero-panel"><div className="icone-grande">⚖</div><h2>Simples para você. Organizado para nossa equipe.</h2>
        <div className="linha-passo"><b>01</b><span>Preencha os dados e descreva sua necessidade.</span></div>
        <div className="linha-passo"><b>02</b><span>Envie os documentos que já possui.</span></div>
        <div className="linha-passo"><b>03</b><span>Guarde o link privado de acompanhamento.</span></div>
      </div>
    </div></section>
    <section className="container section"><div className="section-heading"><span className="kicker kicker-dark">COMO FUNCIONA</span><h2>Atendimento sem deslocamento inicial</h2><p>Selecione a área relacionada ao seu caso. Nossa equipe receberá o relato de forma organizada.</p></div>
      <div className="cards-3"><article className="area-card"><div className="area-icon">§</div><h3>Direito Previdenciário</h3><p>Benefícios do INSS, BPC/LOAS, aposentadorias e outras demandas previdenciárias.</p></article>
      <article className="area-card"><div className="area-icon">⌂</div><h3>Direito Imobiliário / SPU</h3><p>Regularização de imóveis, terrenos de marinha, ocupação e documentação imobiliária.</p></article>
      <article className="area-card"><div className="area-icon">✦</div><h3>Outras demandas</h3><p>Descreva sua necessidade para que o escritório avalie o encaminhamento adequado.</p></article></div>
      <div className="centralizado"><Link href="/atendimento" className="btn btn-primary">Preencher formulário →</Link></div>
    </section>
  </>;
}
