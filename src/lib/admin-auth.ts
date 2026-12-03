import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { isAdminUtama } from "@/lib/admin-utama";

/**
 * Returns a 401 response when the current request is not made by a logged-in admin, otherwise null.
 * Usage in a route handler:
 *   const denied = await requireAdmin();
 *   if (denied) return denied;
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || (session.user as { role?: string }).role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

/** Like requireAdmin, but only for the first admin: other admins get 403. */
export async function requireAdminUtama(): Promise<NextResponse | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || (session.user as { role?: string }).role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminUtama(session.user as { role?: string; username?: string | null })) {
    return NextResponse.json({ error: "Hanya admin utama yang dapat membuka Analisis Log." }, { status: 403 });
  }
  return null;
}
