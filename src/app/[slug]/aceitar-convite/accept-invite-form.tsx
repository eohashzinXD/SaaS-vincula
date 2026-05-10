"use client";

import { useFormState, useFormStatus } from "react-dom";
import { CheckCircle2, Loader2 } from "lucide-react";

import {
  acceptTenantInviteAction,
  type AcceptInviteState
} from "@/app/[slug]/aceitar-convite/actions";

type AcceptInviteFormProps = {
  slug: string;
  token: string;
};

const initialState: AcceptInviteState = {
  ok: false
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
      )}
      Aceitar convite
    </button>
  );
}

export function AcceptInviteForm({ slug, token }: AcceptInviteFormProps) {
  const [state, formAction] = useFormState(
    acceptTenantInviteAction.bind(null, slug, token),
    initialState
  );

  return (
    <form action={formAction} className="mt-6 grid gap-4">
      <label className="grid gap-2 text-sm font-medium">
        Nome completo
        <input
          name="name"
          required
          minLength={3}
          className="h-11 rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
          placeholder="Seu nome"
        />
        {state.fieldErrors?.name ? (
          <span className="text-xs font-medium text-red-600">
            {state.fieldErrors.name}
          </span>
        ) : null}
      </label>

      <label className="grid gap-2 text-sm font-medium">
        Senha
        <input
          name="password"
          type="password"
          required
          minLength={8}
          className="h-11 rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
          placeholder="Mínimo de 8 caracteres"
        />
        {state.fieldErrors?.password ? (
          <span className="text-xs font-medium text-red-600">
            {state.fieldErrors.password}
          </span>
        ) : null}
      </label>

      {state.error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
          {state.error}
        </div>
      ) : null}

      <SubmitButton />
    </form>
  );
}
