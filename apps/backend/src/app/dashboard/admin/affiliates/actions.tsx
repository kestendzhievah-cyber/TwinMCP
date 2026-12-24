"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function usePatch(url: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const patch = async (body: object, done: string) => {
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (res.ok) {
        toast.success(done);
        router.refresh();
      } else toast.error(data.message ?? "Échec. Réessayez.");
    } catch {
      toast.error("Erreur réseau. Réessayez.");
    }
    setBusy(false);
  };
  return { busy, patch };
}

export function SettleForm({ id }: { id: string }) {
  const { busy, patch } = usePatch(`/api/v2/admin/affiliates/payouts/${id}`);
  const [reference, setReference] = useState("");
  const settle = (status: "paid" | "rejected", done: string) =>
    patch({ status, reference: reference.trim() }, done);
  const empty = !reference.trim();
  return (
    <div className="flex min-w-72 items-center gap-2">
      <Input
        aria-label="Référence du virement, ou motif du refus"
        placeholder="Référence ou motif"
        maxLength={200}
        value={reference}
        onChange={(e) => setReference(e.target.value)}
      />
      <Button size="sm" disabled={busy || empty} onClick={() => settle("paid", "Noté comme payé")}>
        Payé
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={busy || empty}
        onClick={() => settle("rejected", "Demande refusée")}
      >
        Refuser
      </Button>
    </div>
  );
}

export function BlockButton({ id, blocked }: { id: string; blocked: boolean }) {
  const { busy, patch } = usePatch(`/api/v2/admin/affiliates/${id}`);
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={() =>
        patch(
          { status: blocked ? "active" : "blocked" },
          blocked ? "Versements débloqués" : "Versements bloqués"
        )
      }
    >
      {blocked ? "Débloquer" : "Bloquer"}
    </Button>
  );
}
