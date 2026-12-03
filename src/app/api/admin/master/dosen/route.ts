import { NextResponse } from "next/server";
import { db } from "@/db";
import { users, account } from "@/db/schema";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { catatAktivitas } from "@/lib/audit";
import { buatKodeDosen, kunciNamaDosen } from "@/lib/kode-dosen";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const dosenData = await db
      .select({
         id: users.id,
         nip: users.nipNim,
         name: users.nama,
         prodi: users.prodi,
         jabatan: users.jabatan,
         statusDosen: users.statusDosen,
         username: users.username,
         accountCreatedAt: account.createdAt,
         accountUpdatedAt: account.updatedAt,
         accountPlainPassword: account.plainPassword,
      })
      .from(users)
      .leftJoin(account, eq(users.id, account.userId))
      .where(eq(users.role, "dosen"));

    const formattedData = dosenData.map((d) => {
      let isPasswordChanged = false;
      if (d.accountCreatedAt && d.accountUpdatedAt) {
        const diff = Math.abs(d.accountUpdatedAt.getTime() - d.accountCreatedAt.getTime());
        isPasswordChanged = diff > 5000;
      }
      
      return {
        id: d.id,
        nip: d.nip,
        name: d.name,
        prodi: d.prodi || "Informatika",
        jabatan: d.jabatan || "Dosen",
        statusDosen: d.statusDosen || "Dosen Tetap",
        account: d.username ? { 
            username: d.username, 
            password: d.accountPlainPassword || "password123",
            isPasswordChanged
        } : null,
      };
    });

    return NextResponse.json({ dosen: formattedData }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { prodi, jabatan, statusDosen } = body;
    const name = String(body.name ?? "").trim();

    if (!name) {
      return NextResponse.json({ error: "Nama wajib diisi." }, { status: 400 });
    }

    // NIP/NPI is no longer asked: the same dosen is recognised by name instead
    const dosenAda = await db.select({ nama: users.nama }).from(users).where(eq(users.role, "dosen"));
    if (dosenAda.some((d) => d.nama && kunciNamaDosen(d.nama) === kunciNamaDosen(name))) {
      return NextResponse.json({ error: "Dosen dengan nama ini sudah terdaftar." }, { status: 409 });
    }

    // nip_nim is required and unique: an optional NIP (e.g. from scripts) or an internal code
    const nip = String(body.nip ?? "").trim() || buatKodeDosen();
    const placeholderEmail = `${nip.toLowerCase()}@staff.ipb.ac.id`;

    const newUser = await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        email: placeholderEmail,
        role: "dosen",
        name: name,
        nama: name,
        nipNim: nip,
        prodi: prodi || "Informatika",
        jabatan: jabatan || "Dosen",
        statusDosen: statusDosen || "Dosen Tetap",
        emailVerified: false,
      })
      .returning();

    catatAktivitas({ kategori: "master", aksi: "master.tambah", deskripsi: `Menambahkan dosen ${name}`, targetTipe: "dosen", targetId: newUser[0].id });

    return NextResponse.json({
      message: "Data dosen berhasil ditambahkan.",
      dosen: {
        id: newUser[0].id,
        nip: newUser[0].nipNim, // internal only (test-account check), never shown
        name: newUser[0].nama,
        prodi: newUser[0].prodi || "Informatika",
        jabatan: newUser[0].jabatan || "Dosen",
        statusDosen: newUser[0].statusDosen,
        account: null,
      },
    }, { status: 201 });
  } catch (error: any) {
    console.error(error);
    const errorString = String(error) + " " + String(error.cause);
    if (errorString.includes("UNIQUE") || errorString.includes("unique")) {
      return NextResponse.json({ error: "Data dosen sudah terdaftar." }, { status: 409 });
    }
    return NextResponse.json({ error: "Gagal menambahkan data dosen." }, { status: 500 });
  }
}
