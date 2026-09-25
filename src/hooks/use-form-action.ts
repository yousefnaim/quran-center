"use client";

import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/action-result";

type FormServerAction = (prev: ActionResult | null, formData: FormData) => Promise<ActionResult>;

type Options = {
  onSuccess?: (result: ActionResult) => void;
  /** Show a toast for successful results (default true). */
  toastOnSuccess?: boolean;
};

/**
 * Submits a form to a Server Action without React's automatic form reset,
 * so inputs keep their values when validation fails. Field errors are
 * returned for inline display; other failures surface as a toast.
 */
export function useFormAction(action: FormServerAction, { onSuccess, toastOnSuccess = true }: Options = {}) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const next = await action(result, formData);
      setResult(next);
      if (next.ok) {
        if (toastOnSuccess && next.message) toast.success(next.message);
        onSuccess?.(next);
      } else if (!next.fieldErrors || Object.keys(next.fieldErrors).length === 0) {
        toast.error(next.message);
      }
    });
  }

  const fieldErrors = result && !result.ok ? (result.fieldErrors ?? {}) : {};
  const errorFor = (name: string) => fieldErrors[name]?.[0];

  return { onSubmit, pending, result, errorFor, reset: () => setResult(null) };
}
