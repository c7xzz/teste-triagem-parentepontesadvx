"use client";
import { useRef, useState, type DragEvent } from "react";
import { FileTextIcon, ImageIcon, UploadCloudIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = { arquivos: File[]; onChange: (arquivos: File[]) => void; max: number; maxMb: number; accept: string };

const tamanho = (b: number) => b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / 1024 / 1024).toFixed(2)} MB`;

// Card de upload com arrastar-e-soltar; a validação final continua no envio do formulário e na API.
export function FileUploadCard({ arquivos, onChange, max, maxMb, accept }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [arrastando, setArrastando] = useState(false);
  const adicionar = (novos: File[]) => onChange([...arquivos, ...novos].slice(0, max));
  const soltar = (e: DragEvent) => { e.preventDefault(); setArrastando(false); adicionar(Array.from(e.dataTransfer.files)); };
  const cheio = arquivos.length >= max;

  return (
    <div className="my-[18px] rounded-[14px] border border-[var(--line)] bg-white p-5 shadow-[0_7px_22px_#142c4008]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div><strong className="block text-base">Enviar documentos</strong><span className="block text-sm text-[var(--muted)]">Até {max} arquivos, máximo de {maxMb} MB cada.</span></div>
        <span className="rounded-full bg-[#f2ead8] px-3 py-1 text-xs font-bold text-[#80642c]">{arquivos.length}/{max}</span>
      </div>
      <button type="button" disabled={cheio} onClick={() => input.current?.click()}
        onDragOver={e => { e.preventDefault(); setArrastando(true); }} onDragLeave={() => setArrastando(false)} onDrop={soltar}
        className={cn("flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors",
          arrastando ? "border-[#a17e37] bg-[#f8f3e8]" : "border-[#c8d2db] bg-[#fafbfc] hover:border-[#a17e37]")}>
        <span className="grid size-12 place-items-center rounded-full bg-[#f2ead8] text-[#80642c]"><UploadCloudIcon className="size-6" /></span>
        <span className="font-bold text-[var(--ink)]">{cheio ? "Limite de arquivos atingido" : <>Arraste os arquivos aqui ou <span className="text-[#846126] underline">procure no dispositivo</span></>}</span>
        <span className="text-xs font-normal text-[var(--muted)]">Formatos permitidos: PDF, JPG, PNG e WEBP.</span>
      </button>
      <input ref={input} type="file" multiple style={{ display: "none" }} accept={accept} onChange={e => { adicionar(Array.from(e.target.files || [])); e.target.value = ""; }} />
      {arquivos.length > 0 && <ul className="m-0 mt-4 grid list-none gap-2 p-0">
        {arquivos.map((f, i) => {
          const grande = f.size > maxMb * 1024 * 1024;
          return <li key={`${f.name}-${i}`} className={cn("flex items-center gap-3 rounded-[10px] border p-3", grande ? "border-[#e5b3ab] bg-[#fff2f0]" : "border-[var(--line)] bg-[#f8fafb]")}>
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-[var(--navy)]">{f.type.startsWith("image/") ? <ImageIcon className="size-4" /> : <FileTextIcon className="size-4" />}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{f.name}</span>
              <span className={cn("block text-xs", grande ? "text-[#8b2f28]" : "text-[var(--muted)]")}>{tamanho(f.size)}{grande && ` · acima de ${maxMb} MB`}</span></span>
            <button type="button" aria-label={`Remover ${f.name}`} onClick={() => onChange(arquivos.filter((_, j) => j !== i))}
              className="grid size-8 place-items-center rounded-md text-[var(--muted)] hover:bg-white hover:text-[#8b2f28]"><XIcon className="size-4" /></button>
          </li>;
        })}
      </ul>}
    </div>
  );
}
