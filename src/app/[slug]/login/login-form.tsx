"use client";

import { useFormState } from "react-dom";

import { LogIn } from "lucide-react";

import { loginTenantAction, type TenantLoginState } from "./actions";

type LoginFormProps = {
  slug: string;
  callbackUrl: string | null;
  created: boolean;
};

export function LoginForm({ slug, callbackUrl, created }: LoginFormProps) {
  const loginAction = loginTenantAction.bind(null, slug, callbackUrl);
  const [state, formAction] = useFormState<TenantLoginState, FormData>(
    loginAction,
    {}
  );

  return (
    <form action={formAction} className="space-y-5">
      {created ? (
        <div className="rounded-md border border-primary/20 bg-primary/5 p-4 text-sm text-primary">
          Cadastro criado. Entre para continuar a configuração da casa.
        </div>
      ) : null}

      <label className="block">
        <span className="text-sm font-medium">E-mail</span>
        <input
          name="email"
          type="email"
          required
          className="mt-2 h-11 w-full rounded-md border border-border bg-white px-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
          placeholder="admin@terreiro.com"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium">Senha</span>
        <input
          name="password"
          type="password"
          required
          className="mt-2 h-11 w-full rounded-md border border-border bg-white px-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
          placeholder="Sua senha"
        />
      </label>

      {state.error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {state.error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={false}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <LogIn className="h-4 w-4" aria-hidden="true" />
        Entrar
      </button>
    </form>
  );
}
