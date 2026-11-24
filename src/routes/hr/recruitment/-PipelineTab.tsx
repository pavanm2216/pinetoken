import { useState, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Star } from "lucide-react";
import { stages, type Application } from "./-data";
  import { useRecruitment } from "./-RecruitmentContext";

const ALL_STAGES = [...stages, "Hired"];

function PipelineCard({
  c,
  onDragStart,
  onClick,
}: {
  c: Application;
  onDragStart: (e: React.DragEvent) => void;
  onClick: () => void;
}) {
  return (
    <Card
      draggable
      onDragStart={onDragStart}
      className="p-3 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow select-none"
      onClick={onClick}
    >
      <div className="flex items-center gap-2 mb-2">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="text-xs">
            {c.name.split(" ").map((x) => x[0]).join("")}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="font-medium text-sm truncate">{c.name}</div>
          <div className="text-[11px] text-muted-foreground truncate">{c.role}</div>
        </div>
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{c.source}</span>
        <div className="flex items-center gap-0.5">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {c.rating}
        </div>
      </div>
    </Card>
  );
}

export function PipelineTab() {
  const { applications, updateStage } = useRecruitment();
  const [selected, setSelected] = useState<Application | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const draggingId = useRef<string | null>(null);

  const handleDragStart = (e: React.DragEvent, id: string) => {
    draggingId.current = id;
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = (e: React.DragEvent, stage: string) => {
    e.preventDefault();
    if (draggingId.current) {
      updateStage(draggingId.current, stage);
      draggingId.current = null;
    }
    setDragOver(null);
  };

  return (
    <>
      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {ALL_STAGES.map((s) => {
          const items = applications.filter((c) => c.stage === s);
          const isOver = dragOver === s;
          return (
            <div
              key={s}
              onDragOver={(e) => { e.preventDefault(); setDragOver(s); }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => handleDrop(e, s)}
              className={`rounded-xl p-3 transition-colors min-h-[120px] ${
                isOver
                  ? "bg-fuchsia-100 dark:bg-fuchsia-900/30 ring-2 ring-fuchsia-400"
                  : "bg-muted/40"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="font-semibold text-xs truncate">{s}</div>
                <Badge variant="secondary" className="text-xs">{items.length}</Badge>
              </div>
              <div className="space-y-2">
                {items.map((c) => (
                  <PipelineCard
                    key={c.id}
                    c={c}
                    onDragStart={(e) => handleDragStart(e, c.id)}
                    onClick={() => setSelected(c)}
                  />
                ))}
                {items.length === 0 && (
                  <div className={`text-xs text-center py-6 rounded-lg border-2 border-dashed transition-colors ${
                    isOver ? "border-fuchsia-400 text-fuchsia-500" : "border-muted-foreground/20 text-muted-foreground"
                  }`}>
                    {isOver ? "Drop here" : "No candidates"}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selected && (() => {
        const live = applications.find(a => a.id === selected.id) ?? selected;
        return (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-background rounded-xl shadow-xl p-6 max-w-sm w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 mb-4">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="text-base font-semibold">
                  {live.name.split(" ").map((x) => x[0]).join("")}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="font-semibold">{live.name}</div>
                <div className="text-sm text-muted-foreground">{live.role}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm mb-4">
              <div><p className="text-muted-foreground text-xs mb-1">Stage</p><Badge>{live.stage}</Badge></div>
              <div><p className="text-muted-foreground text-xs mb-1">Rating</p>
                <div className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{live.rating}</div>
              </div>
              <div><p className="text-muted-foreground text-xs mb-1">Source</p><p className="font-medium">{live.source}</p></div>
              <div><p className="text-muted-foreground text-xs mb-1">Applied</p><p className="font-medium">{live.applied}</p></div>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground font-medium">Move to stage</p>
              <div className="flex flex-wrap gap-1.5">
                {ALL_STAGES.filter((s) => s !== live.stage).map((s) => (
                  <button
                    key={s}
                    onClick={() => updateStage(live.id, s)}
                    className="text-xs px-2.5 py-1 rounded-full bg-muted hover:bg-fuchsia-100 hover:text-fuchsia-700 dark:hover:bg-fuchsia-900/30 dark:hover:text-fuchsia-400 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <button className="mt-4 w-full text-sm text-muted-foreground hover:text-foreground" onClick={() => setSelected(null)}>Close</button>
          </div>
        </div>
        );
      })()}
    </>
  );
}
