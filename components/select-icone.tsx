"use client";
import type { ReactElement } from "react";
import { ScanIcon } from "lucide-react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/c-select-2-utils/select";

export type OpcaoIcone = { label: string; value: string; icon?: ReactElement };
type Props = {
  opcoes: OpcaoIcone[]; placeholder?: string; icon?: ReactElement;
  value?: string; defaultValue?: string; onChange?: (valor: string) => void;
  name?: string; required?: boolean; ariaLabel?: string; className?: string;
};

// Select com ícones (padrão do formulário). Valor "" sem opção correspondente mostra o placeholder.
export function SelectIcone({ opcoes, placeholder = "Selecione", icon, value, defaultValue, onChange, name, required, ariaLabel, className }: Props) {
  const iconePadrao = icon ?? <ScanIcon />;
  const comIcone = (el?: ReactElement) => <span className="flex size-4 shrink-0 text-[var(--muted)] [&>svg]:size-4">{el ?? iconePadrao}</span>;
  const achar = (v: string | null) => opcoes.find(o => o.value === (v ?? ""));
  return (
    <Select<string>
      items={opcoes} name={name} required={required}
      value={value} defaultValue={defaultValue ?? (value === undefined ? "" : undefined)}
      onValueChange={v => onChange?.(v ?? "")}>
      <SelectTrigger aria-label={ariaLabel} className={className ?? "mt-1.5 mb-[17px]"}>
        <SelectValue>
          {(v: string | null) => { const o = achar(v); return (
            <span className="flex items-center gap-2 truncate">{comIcone(o?.icon)}<span className={o ? "" : "text-[var(--muted)]"}>{o?.label ?? placeholder}</span></span>
          ); }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        <SelectGroup>
          {opcoes.map(o => <SelectItem key={o.value} value={o.value}>{comIcone(o.icon)}{o.label}</SelectItem>)}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
