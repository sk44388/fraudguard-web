import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { AnalysisResult } from "@fraudguard/schemas";

export function useScan<I>(fn: (input: I) => Promise<AnalysisResult>) {
  const qc = useQueryClient();
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const m = useMutation({
    mutationFn: fn,
    onSuccess: (r) => {
      setResult(r);
      qc.invalidateQueries({ queryKey: ["analyses"] });
      qc.invalidateQueries({ queryKey: ["overview"] });
      if (r.alertId) qc.invalidateQueries({ queryKey: ["alerts"] });
    },
  });
  return { ...m, result, setResult, reset: () => (setResult(null), m.reset()) };
}
