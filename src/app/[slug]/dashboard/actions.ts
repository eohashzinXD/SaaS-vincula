"use server";

import { redirect } from "next/navigation";

import { signOut } from "@/auth";

export async function signOutTenantAction(slug: string) {
  await signOut({
    redirect: false
  });

  redirect(`/${slug}/login`);
}
