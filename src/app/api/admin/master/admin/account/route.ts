import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, account } from "@/db/schema";
import { eq, like } from "drizzle-orm";
import { usernameAdminBerikutnya } from "@/lib/username-admin";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { isAdminUtama } from "@/lib/admin-utama";
import { catatAktivitas } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    // Data Admin is only for the first admin
    if (!isAdminUtama(session.user as { role?: string; username?: string | null })) {
      return NextResponse.json({ error: "Hanya admin utama yang dapat mengelola Data Admin." }, { status: 403 });
    }

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ error: "ID admin wajib diisi." }, { status: 400 });
    }

    const userData = await db.select().from(users).where(eq(users.id, id));
    if (userData.length === 0) {
      return NextResponse.json({ error: "Data admin tidak ditemukan." }, { status: 404 });
    }

    const user = userData[0];

    if (user.username) {
      return NextResponse.json({ error: "Akun untuk admin ini sudah pernah di-generate." }, { status: 400 });
    }

    // Username follows the existing admins: admin2, admin3, ...
    const usernameAda = await db.select({ username: users.username }).from(users).where(like(users.username, "admin%"));
    const generatedUsername = usernameAdminBerikutnya(usernameAda.map((u) => u.username));

    const password = "password123";

    // Hash password using Better Auth's internal context
    const ctx = await auth.$context;
    const hashedPassword = await ctx.password.hash(password);

    // Update the user record in-place (no delete needed)
    await db.update(users).set({
      username: generatedUsername,
      displayUsername: generatedUsername,
    }).where(eq(users.id, id));

    // Insert an account row for credential login
    const userRecord = user;
    await db.insert(account).values({
      id: crypto.randomUUID(),
      accountId: userRecord.id,
      providerId: "credential",
      userId: userRecord.id,
      password: hashedPassword,
      plainPassword: password,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    catatAktivitas({ kategori: "master", aksi: "master.buat_akun", deskripsi: `Membuat akun login untuk admin ${user.nama}`, targetTipe: "admin", targetId: user.id });

    return NextResponse.json({
      success: true,
      message: "Akun berhasil di-generate.",
      username: generatedUsername,
      password: password,
    }, { status: 200 });

  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: "Gagal meng-generate akun admin." }, { status: 500 });
  }
}
