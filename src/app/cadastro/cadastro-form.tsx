"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  LockKeyhole,
  SearchCheck
} from "lucide-react";

import { plans } from "@/components/marketing/plan-data";
import {
  createTenantSignupAction,
  type SignupActionState
} from "@/app/cadastro/actions";
import { normalizeSlug } from "@/lib/slug";

type SignupFormValues = {
  tenantName: string;
  slug: string;
  responsibleName: string;
  email: string;
  password: string;
  plan: "basico" | "profissional" | "premium";
};

const planSlugs = {
  básico: "basico",
  basico: "basico",
  profissional: "profissional",
  premium: "premium"
} as const;

type SlugStatus =
  | {
      state: "idle";
      message: string;
    }
  | {
      state: "checking";
      message: string;
    }
  | {
      state: "available";
      message: string;
    }
  | {
      state: "unavailable";
      message: string;
    };

function planSlugFromSearch(value: string | null): SignupFormValues["plan"] {
  if (!value) {
    return "profissional";
  }

  const normalized = normalizeSlug(value) as keyof typeof planSlugs;
  return planSlugs[normalized] ?? "profissional";
}

export function CadastroForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState(1);
  const [slugStatus, setSlugStatus] = useState<SlugStatus>({
    state: "idle",
    message: "Escolha o endereço público da casa."
  });
  const [actionState, setActionState] = useState<SignupActionState | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedPlan = planSlugFromSearch(searchParams.get("plano"));

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors }
  } = useForm<SignupFormValues>({
    defaultValues: {
      tenantName: "",
      slug: "",
      responsibleName: "",
      email: "",
      password: "",
      plan: selectedPlan
    }
  });

  const slug = watch("slug");
  const tenantName = watch("tenantName");
  const plan = watch("plan");

  useEffect(() => {
    if (!tenantName || slug) {
      return;
    }

    setValue("slug", normalizeSlug(tenantName), {
      shouldDirty: true,
      shouldValidate: true
    });
  }, [tenantName, setValue, slug]);

  useEffect(() => {
    const normalized = normalizeSlug(slug ?? "");

    if (slug !== normalized) {
      setValue("slug", normalized, {
        shouldDirty: true,
        shouldValidate: true
      });
      return;
    }

    if (normalized.length < 3) {
      setSlugStatus({
        state: "idle",
        message: "Use ao menos 3 caracteres."
      });
      return;
    }

    const controller = new AbortController();
    setSlugStatus({
      state: "checking",
      message: "Verificando disponibilidade..."
    });

    const timeout = window.setTimeout(() => {
      fetch(`/api/tenants/check-slug?slug=${encodeURIComponent(normalized)}`, {
        signal: controller.signal
      })
        .then((response) => response.json())
        .then((data: { available: boolean; reason?: string }) => {
          setSlugStatus(
            data.available
              ? {
                  state: "available",
                  message: "Endereço disponível."
                }
              : {
                  state: "unavailable",
                  message: data.reason ?? "Este endereço já está em uso."
                }
          );
        })
        .catch((error) => {
          if (error instanceof DOMException && error.name === "AbortError") {
            return;
          }

          setSlugStatus({
            state: "unavailable",
            message: "Não foi possível verificar agora."
          });
        });
    }, 350);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [setValue, slug]);

  const currentPlan = useMemo(
    () =>
      plans.find((item) => normalizeSlug(item.name) === plan) ??
      plans.find((item) => item.name === "Profissional"),
    [plan]
  );

  function goNext() {
    setActionState(null);
    setStep((current) => Math.min(current + 1, 3));
  }

  function goBack() {
    setActionState(null);
    setStep((current) => Math.max(current - 1, 1));
  }

  function onSubmit(values: SignupFormValues) {
    if (slugStatus.state !== "available") {
      setActionState({
        ok: false,
        error: "Confirme um endereço disponível antes de continuar.",
        fieldErrors: {
          slug: slugStatus.message
        }
      });
      setStep(1);
      return;
    }

    startTransition(async () => {
      const result = await createTenantSignupAction(values);
      setActionState(result);

      if (result.ok) {
        if (result.redirectUrl.startsWith("http")) {
          window.location.assign(result.redirectUrl);
          return;
        }

        router.push(result.redirectUrl);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
        <div className="mb-8 flex items-center gap-2">
          {[1, 2, 3].map((item) => (
            <div key={item} className="flex flex-1 items-center gap-2">
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm font-semibold ${
                  step >= item
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {step > item ? <Check className="h-4 w-4" aria-hidden="true" /> : item}
              </span>
              {item < 3 ? <span className="h-px flex-1 bg-border" /> : null}
            </div>
          ))}
        </div>

        {step === 1 ? (
          <section className="space-y-5">
            <div>
              <h2 className="text-2xl font-semibold">Dados do terreiro</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Essas informações criam o tenant e o primeiro administrador da casa.
              </p>
            </div>

            <label className="block">
              <span className="text-sm font-medium">Nome do terreiro</span>
              <input
                {...register("tenantName", {
                  required: "Informe o nome do terreiro.",
                  minLength: {
                    value: 3,
                    message: "Informe ao menos 3 caracteres."
                  }
                })}
                className="mt-2 h-11 w-full rounded-md border border-border bg-white px-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                placeholder="Ex: Tenda de Umbanda Caboclo Pena Branca"
              />
              {errors.tenantName ? (
                <span className="mt-2 block text-sm text-red-600">
                  {errors.tenantName.message}
                </span>
              ) : null}
            </label>

            <label className="block">
              <span className="text-sm font-medium">Endereço da casa</span>
              <div className="mt-2 flex overflow-hidden rounded-md border border-border bg-white focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15">
                <span className="inline-flex items-center border-r border-border bg-muted px-3 text-sm text-muted-foreground">
                  vincula.app/
                </span>
                <input
                  {...register("slug", {
                    required: "Informe um endereço.",
                    minLength: {
                      value: 3,
                      message: "Informe ao menos 3 caracteres."
                    }
                  })}
                  className="h-11 min-w-0 flex-1 px-3 outline-none"
                  placeholder="minha-casa"
                />
              </div>
              <span
                className={`mt-2 flex items-center gap-2 text-sm ${
                  slugStatus.state === "available"
                    ? "text-primary"
                    : slugStatus.state === "unavailable"
                      ? "text-red-600"
                      : "text-muted-foreground"
                }`}
              >
                {slugStatus.state === "checking" ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <SearchCheck className="h-4 w-4" aria-hidden="true" />
                )}
                {actionState?.ok === false && actionState.fieldErrors?.slug
                  ? actionState.fieldErrors.slug
                  : slugStatus.message}
              </span>
            </label>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium">Responsável</span>
                <input
                  {...register("responsibleName", {
                    required: "Informe o responsável.",
                    minLength: {
                      value: 3,
                      message: "Informe ao menos 3 caracteres."
                    }
                  })}
                  className="mt-2 h-11 w-full rounded-md border border-border bg-white px-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                  placeholder="Nome completo"
                />
                {errors.responsibleName ? (
                  <span className="mt-2 block text-sm text-red-600">
                    {errors.responsibleName.message}
                  </span>
                ) : null}
              </label>

              <label className="block">
                <span className="text-sm font-medium">E-mail</span>
                <input
                  {...register("email", {
                    required: "Informe o e-mail.",
                    pattern: {
                      value: /\S+@\S+\.\S+/,
                      message: "Informe um e-mail válido."
                    }
                  })}
                  className="mt-2 h-11 w-full rounded-md border border-border bg-white px-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                  placeholder="admin@terreiro.com"
                />
                {errors.email ? (
                  <span className="mt-2 block text-sm text-red-600">
                    {errors.email.message}
                  </span>
                ) : null}
              </label>
            </div>

            <label className="block">
              <span className="text-sm font-medium">Senha</span>
              <input
                {...register("password", {
                  required: "Informe a senha.",
                  minLength: {
                    value: 8,
                    message: "Use ao menos 8 caracteres."
                  }
                })}
                type="password"
                className="mt-2 h-11 w-full rounded-md border border-border bg-white px-3 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
                placeholder="Mínimo de 8 caracteres"
              />
              {errors.password ? (
                <span className="mt-2 block text-sm text-red-600">
                  {errors.password.message}
                </span>
              ) : null}
            </label>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="space-y-5">
            <div>
              <h2 className="text-2xl font-semibold">Escolha o plano</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                O plano Profissional inicia com 14 dias grátis.
              </p>
            </div>

            <div className="grid gap-4">
              {plans.map((item) => {
                const value = normalizeSlug(item.name) as SignupFormValues["plan"];
                const selected = plan === value;

                return (
                  <label
                    key={item.name}
                    className={`block cursor-pointer rounded-lg border p-4 transition ${
                      selected
                        ? "border-primary bg-primary/5 ring-2 ring-primary/15"
                        : "border-border bg-white hover:bg-muted/50"
                    }`}
                  >
                    <input
                      {...register("plan")}
                      type="radio"
                      value={value}
                      className="sr-only"
                    />
                    <span className="flex items-start justify-between gap-4">
                      <span>
                        <span className="block text-lg font-semibold">{item.name}</span>
                        <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                          {item.description}
                        </span>
                      </span>
                      <span className="text-right">
                        <span className="font-mono text-2xl font-semibold">
                          R$ {item.price}
                        </span>
                        <span className="block text-xs text-muted-foreground">/mês</span>
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        ) : null}

        {step === 3 ? (
          <section className="space-y-5">
            <div>
              <h2 className="text-2xl font-semibold">Confirmar cadastro</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Revise os dados antes de criar o tenant.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-background p-5">
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Terreiro</dt>
                  <dd className="mt-1 font-semibold">{tenantName || "-"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Endereço</dt>
                  <dd className="mt-1 font-semibold">/{slug || "-"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Plano</dt>
                  <dd className="mt-1 font-semibold">{currentPlan?.name}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Trial</dt>
                  <dd className="mt-1 font-semibold">14 dias</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm leading-6 text-primary">
              O cadastro cria o tenant, o primeiro administrador, os papéis,
              permissões e categorias iniciais. O pagamento via AbacatePay entra na
              próxima etapa.
            </div>
          </section>
        ) : null}

        {actionState?.ok === false ? (
          <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {actionState.error}
          </div>
        ) : null}

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 1 || isPending}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-semibold transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar
          </button>

          {step < 3 ? (
            <button
              type="button"
              onClick={goNext}
              disabled={isPending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Continuar
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Criar conta
            </button>
          )}
        </div>
      </div>

      <aside className="h-fit rounded-lg border border-border bg-white p-6 shadow-sm">
        <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-md bg-primary/10 text-primary">
          <LockKeyhole className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-semibold">Isolamento desde o cadastro</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Cada casa nasce como um tenant independente. A sessão, permissões e queries
          usam o `tenantId` da conta, não apenas o endereço da URL.
        </p>

        <div className="mt-6 rounded-lg bg-background p-4">
          <div className="text-sm font-semibold">Plano selecionado</div>
          <div className="mt-3 flex items-end gap-1">
            <span className="text-sm text-muted-foreground">R$</span>
            <span className="font-mono text-3xl font-semibold">{currentPlan?.price}</span>
            <span className="pb-1 text-sm text-muted-foreground">/mês</span>
          </div>
          <div className="mt-3 text-sm text-muted-foreground">{currentPlan?.users}</div>
          <div className="mt-1 text-sm text-muted-foreground">{currentPlan?.storage}</div>
        </div>
      </aside>
    </form>
  );
}
