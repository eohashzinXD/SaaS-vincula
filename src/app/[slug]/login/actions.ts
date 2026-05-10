"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";

import { signIn } from "@/auth";

export type TenantLoginState = {
  error?: string;
};

export async function loginTenantAction(
  slug: string,
  callbackUrl: string | null,
  _state: TenantLoginState,
  formData: FormData
): Promise<TenantLoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  try {
    await signIn("credentials", {
      email,
      password,
      slug,
      scope: "tenant",
      redirect: false
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error: "E-mail ou senha inválidos."
      };
    }

    throw error;
  }

  redirect(callbackUrl || `/${slug}/dashboard`);
}
