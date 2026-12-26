"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Pause, Play } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface SceneView {
  key: string;
  name: string;
  tool: string;
  /** Rendered on the server: never import the logo set here. */
  logo: ReactNode;
  ask: string;
  answer: string;
  rows?: readonly (readonly [string, string])[];
  bars?: readonly (readonly [string, number])[];
}

interface HeroScenePlayerProps {
  scenes: SceneView[];
  copy: {
    tabs: string;
    you: string;
    called: string;
    foot: string;
    pause: string;
    play: string;
  };
}

const SCENE_MS = 6500;

// Each part of a scene comes in after the one before it: the question, the tool
// call, the answer. Only `transform` and `opacity` move, and nothing waits when
// the visitor asked for less motion.
const ENTER =
  "animate-in fade-in slide-in-from-bottom-2 duration-500 fill-mode-both motion-reduce:animate-none";

/**
 * Plays the scenes once, then rests on the first one. Picking a tool, or the
 * pause button, stops it. The first scene is complete in the server HTML, so
 * the hero reads the same without JavaScript. Every panel stays mounted in one
 * grid cell: the frame keeps the height of the tallest scene and never jumps.
 */
export function HeroScenePlayer({ scenes, copy }: HeroScenePlayerProps) {
  const first = scenes[0].key;
  const [active, setActive] = useState(first);
  const [playing, setPlaying] = useState(false);
  const [moved, setMoved] = useState(false);

  useEffect(() => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(true);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      const next = (scenes.findIndex((s) => s.key === active) + 1) % scenes.length;
      setMoved(true);
      setActive(scenes[next].key);
      if (next === 0) setPlaying(false);
    }, SCENE_MS);
    return () => window.clearTimeout(timer);
  }, [playing, active, scenes]);

  function pick(key: string) {
    setPlaying(false);
    setMoved(true);
    setActive(key);
  }

  return (
    <figure className="flex w-full min-w-0 flex-col gap-4">
      <Tabs
        value={active}
        onValueChange={pick}
        className="overflow-hidden rounded-3xl border border-border bg-card shadow-xl"
      >
        <TabsList
          variant="underline"
          aria-label={copy.tabs}
          className="grid h-auto grid-cols-4 items-stretch gap-0 overflow-visible"
        >
          {scenes.map((s) => (
            <TabsTrigger
              key={s.key}
              value={s.key}
              className="h-16 flex-col gap-1.5 text-xs focus-visible:ring-inset focus-visible:ring-offset-0 sm:h-14 sm:flex-row sm:gap-2 sm:text-sm [&_svg]:size-5"
            >
              {s.logo}
              {s.name}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="grid">
          {scenes.map((s) => {
            const enter = moved && s.key === active ? ENTER : undefined;
            return (
              <TabsContent
                key={s.key}
                value={s.key}
                forceMount
                className="mt-0 flex min-w-0 flex-col gap-5 p-5 [grid-area:1/1] data-[state=inactive]:invisible sm:p-7"
              >
                <p
                  className={cn(
                    "max-w-[85%] self-end rounded-2xl rounded-br-sm bg-surface-alt px-4 py-3 text-base leading-snug text-foreground",
                    enter
                  )}
                >
                  <span className="sr-only">{copy.you}: </span>
                  {s.ask}
                </p>

                <div
                  className={cn(
                    "flex min-w-0 items-center gap-3 rounded-xl border border-border px-3.5 py-3",
                    enter && [enter, "delay-500"]
                  )}
                >
                  {s.logo}
                  <span className="min-w-0 flex-1">
                    <code className="block truncate text-[0.8125rem] font-medium text-foreground">
                      {s.tool}
                    </code>
                    <span className="block truncate text-xs text-muted-foreground">
                      {copy.called}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-success/10 text-success"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div className={cn("min-w-0", enter && [enter, "delay-1000"])}>
                  <p className="font-display text-xl leading-snug tracking-tight text-foreground sm:text-2xl">
                    {s.answer}
                  </p>
                  {s.rows && (
                    <dl className="mt-4 border-t border-border">
                      {s.rows.map(([label, value]) => (
                        <div
                          key={label}
                          className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 text-sm"
                        >
                          <dt className="min-w-0 text-foreground">{label}</dt>
                          <dd className="shrink-0 text-muted-foreground">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {s.bars && <Bars bars={s.bars} />}
                </div>
              </TabsContent>
            );
          })}
        </div>
      </Tabs>

      <div className="flex items-start justify-between gap-4">
        <figcaption className="pt-1.5 text-sm text-muted-foreground">{copy.foot}</figcaption>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? copy.pause : copy.play}
          title={playing ? copy.pause : copy.play}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
      </div>
    </figure>
  );
}

function Bars({ bars }: { bars: readonly (readonly [string, number])[] }) {
  const max = Math.max(...bars.map(([, v]) => v));
  return (
    <dl className="mt-4 grid grid-cols-7 gap-2 sm:gap-3">
      {bars.map(([day, value]) => (
        <div key={day} className="flex min-w-0 flex-col-reverse gap-1.5">
          <dt className="text-center text-xs text-muted-foreground">{day}</dt>
          <dd className="flex h-24 flex-col justify-end gap-1">
            <span className="text-center text-xs font-medium tabular-nums text-foreground">
              {value}
            </span>
            <span
              aria-hidden
              className={cn("block rounded-sm", value === max ? "bg-brand" : "bg-surface-band")}
              style={{ height: `${Math.round((value / max) * 72)}%` }}
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}
