"use server";

import { redirect } from "next/navigation";
import { signIn, signOut } from "@/lib/admin-auth";

export async function adminLogin(formData: FormData) {
  const ok = await signIn(String(formData.get("password") ?? ""));
  redirect(ok ? "/admin" : "/admin?e=1");
}

export async function adminLogout() {
  await signOut();
  redirect("/admin");
}
