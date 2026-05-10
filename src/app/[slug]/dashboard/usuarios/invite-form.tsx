"use client";

import { useFormState, useFormStatus } from "react-dom";
import { Link2, Loader2, Send } from "lucide-react";

import {
  createTenantInviteAction,
  type CreateInviteState
} from "@/app/[slug]/dashboard/usuarios/actions";

type InviteFormProps = {
  slug: string;
  roles: Array<{
    id: string;
    name: string;
    description: string | null;
  }>;
};

const initialState: CreateInviteState = {
  ok: false
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Send className="h-4 w-4" aria-hidden="true" />
      )}
      Gerar convite
    </button>
  );
}

export function InviteForm({ slug, roles }: InviteFormProps) {
  const [state, formAction] = useFormState(
    createTenantInviteAction.bind(null, slug),
    initialState
  );

  return (
    <form action={formAction} className="rounded-lg border border-border bg-white p-6 shadow-sm">
      <div>
        <span className="text-sm font-semibold uppercase text-primary">Convite</span>
        <h2 className="mt-2 text-xl font-semibold">Convidar novo membro</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          O link expira em 72 horas. Como o envio por e-mail está desativado, copie
          o link gerado e envie pelo canal da casa.
        </p>
      </div>

      <div className="mt-6 grid gap-4">
        <label className="grid gap-2 text-sm font-medium">
          E-mail
          <input
            name="email"
            type="email"
            required
            className="h-11 rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
            placeholder="membro@exemplo.com"
          />
          {state.fieldErrors?.email ? (
            <span className="text-xs font-medium text-red-600">
              {state.fieldErrors.email}
            </span>
          ) : null}
        </label>

        <label className="grid gap-2 text-sm font-medium">
          Papel
          <select
            name="roleId"
            required
            className="h-11 rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
          >
            <option value="">Selecione</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>
          {state.fieldErrors?.roleId ? (
            <span className="text-xs font-medium text-red-600">
              {state.fieldErrors.roleId}
            </span>
          ) : null}
        </label>
      </div>

      {state.error ? (
        <div className="mt-5 rounded-md border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
          {state.error}
        </div>
      ) : null}

      {state.ok && state.inviteLink ? (
        <div className="mt-5 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          <div className="mb-2 flex items-center gap-2 font-semibold">
            <Link2 className="h-4 w-4" aria-hidden="true" />
            Convite gerado
          </div>
          <code className="block break-all rounded bg-white px-3 py-2 text-xs text-foreground">
            {state.inviteLink}
          </code>
        </div>
      ) : null}

      <div className="mt-6 flex justify-end">
        <SubmitButton />
      </div>
    </form>
  );
}
