"use client";
// Baseado no componente CalendarScheduler de ruixen.com, adaptado: calendário e horários em menus suspensos,
// período ou dia único, horários vindos do setor jurídico, pt-BR.
import * as React from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, ChevronDown, Clock } from "lucide-react";
import type { DateRange, Matcher } from "react-day-picker";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface CalendarSchedulerValue { inicio: string; fim: string; hora: string; }
export interface CalendarSchedulerProps {
  /** "range": o cliente escolhe um período de dias; "single": a equipe escolhe um dia. */
  mode?: "range" | "single";
  title?: string;
  /** Horários do setor agrupados por turno, ex.: { "Manhã": ["08:00", ...], "Tarde": [...] }. */
  timeSlots: Record<string, string[]>;
  disabled?: Matcher | Matcher[];
  defaultMonth?: Date;
  value?: Partial<CalendarSchedulerValue>;
  highlightTime?: string;
  /** Chamado quando data(s) e horário estão escolhidos, ou com null quando a escolha é desfeita. */
  onConfirm?: (value: CalendarSchedulerValue | null) => void;
}

const paraData = (s?: string) => (s ? new Date(`${s}T12:00:00`) : undefined);
const paraTexto = (d?: Date) => (d ? format(d, "yyyy-MM-dd") : "");
const curta = (d: Date) => format(d, "EEE, dd/MM/yyyy", { locale: ptBR });

function CalendarScheduler({ mode = "range", title = "Agendar visita", timeSlots, disabled, defaultMonth, value, highlightTime, onConfirm }: CalendarSchedulerProps) {
  const [range, setRange] = React.useState<DateRange | undefined>(value?.inicio ? { from: paraData(value.inicio), to: paraData(value.fim || value.inicio) } : undefined);
  const [time, setTime] = React.useState<string | undefined>(value?.hora || undefined);
  const [abrirData, setAbrirData] = React.useState(false);
  const [abrirHora, setAbrirHora] = React.useState(false);
  const cliques = React.useRef(0); // cliques no calendário desde que abriu: o 2º fecha (mesmo dia = período de 1 dia)
  const slots = Object.values(timeSlots).flat();

  const emitir = (r: DateRange | undefined, t: string | undefined) => {
    const ok = r?.from && t && slots.includes(t);
    onConfirm?.(ok ? { inicio: paraTexto(r!.from), fim: paraTexto(r!.to || r!.from), hora: t! } : null);
  };
  // setor mudou e o horário escolhido não existe nele: desfaz a escolha do horário
  React.useEffect(() => { if (time && !slots.includes(time)) { setTime(undefined); emitir(range, undefined); } }, [slots.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const rotuloData = !range?.from ? (mode === "range" ? "Selecionar período" : "Selecionar data")
    : mode === "single" || !range.to || +range.to === +range.from ? curta(range.from)
    : `${curta(range.from)} até ${curta(range.to)}`;

  return (
    <Card className="w-full max-w-[640px] shadow-none">
      <CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent className="flex flex-col gap-3 sm:flex-row">
        <Popover open={abrirData} onOpenChange={o => { setAbrirData(o); cliques.current = 0; }}>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("flex-[2] justify-between font-normal", !range?.from && "text-muted-foreground")} aria-label="Escolher datas">
              <span className="flex items-center gap-2"><CalendarDays className="size-4" />{rotuloData}</span><ChevronDown className="size-4 opacity-60" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="p-0">
            {mode === "range"
              ? <Calendar mode="range" required selected={range} disabled={disabled} defaultMonth={range?.from || defaultMonth}
                  onSelect={r => { setRange(r); emitir(r, time); cliques.current++; if (cliques.current >= 2 || (r.to && +r.to !== +r.from!)) setAbrirData(false); }} />
              : <Calendar mode="single" selected={range?.from} disabled={disabled} defaultMonth={range?.from || defaultMonth}
                  onSelect={d => { const r = d ? { from: d, to: d } : undefined; setRange(r); emitir(r, time); if (d) setAbrirData(false); }} />}
            {mode === "range" && <p className="px-3 pb-2 text-xs text-muted-foreground">Clique no primeiro e no último dia. Para um único dia, clique duas vezes nele.</p>}
          </PopoverContent>
        </Popover>

        <Popover open={abrirHora} onOpenChange={setAbrirHora}>
          <PopoverTrigger asChild>
            <Button variant="outline" disabled={!slots.length} className={cn("flex-1 justify-between font-normal", !time && "text-muted-foreground")} aria-label="Escolher horário">
              <span className="flex items-center gap-2"><Clock className="size-4" />{time || "Selecionar horário"}</span><ChevronDown className="size-4 opacity-60" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="max-h-[320px] w-64 overflow-y-auto">
            {Object.entries(timeSlots).map(([turno, lista]) => (
              <div key={turno} className="mb-2">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{turno}</p>
                <div className="grid grid-cols-3 gap-2">
                  {lista.map(slot => (
                    <Button key={slot} variant={time === slot ? "default" : "outline"} size="sm"
                      className={cn("w-full", highlightTime === slot && time !== slot && "border-ring")}
                      title={highlightTime === slot ? "Horário desejado pelo cliente" : undefined}
                      onClick={() => { setTime(slot); emitir(range, slot); setAbrirHora(false); }}>
                      {slot}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </PopoverContent>
        </Popover>
      </CardContent>
      <CardFooter className="justify-between gap-2 text-xs">
        <Button variant="ghost" size="sm" onClick={() => { setRange(undefined); setTime(undefined); onConfirm?.(null); }}>Limpar</Button>
        {range?.from && time && <span className="font-medium text-green-700">✓ Escolha registrada</span>}
      </CardFooter>
    </Card>
  );
}

export { CalendarScheduler };
