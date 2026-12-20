// Leitura limitada do corpo antes de interpretar JSON/multipart.
// Evita depender exclusivamente do cabeçalho Content-Length enviado por intermediários.
export async function lerCorpoLimitado(req: Request, limite: number): Promise<Buffer> {
  const declarado = req.headers.get("content-length");
  if (declarado !== null) {
    const tamanho = Number(declarado);
    if (!Number.isSafeInteger(tamanho) || tamanho < 0 || tamanho > limite) throw new Error("TAMANHO");
  }
  if (!req.body) throw new Error("CORPO_AUSENTE");
  const reader = req.body.getReader();
  const partes: Buffer[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > limite) {
        await reader.cancel();
        throw new Error("TAMANHO");
      }
      partes.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  if (total === 0) throw new Error("CORPO_AUSENTE");
  return Buffer.concat(partes, total);
}
