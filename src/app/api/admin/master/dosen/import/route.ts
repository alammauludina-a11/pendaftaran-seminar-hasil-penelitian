import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { buatKodeDosen, kunciNamaDosen } from "@/lib/kode-dosen";
import { catatAktivitas } from "@/lib/audit";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user || session.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { dosenList } = body;

    if (!Array.isArray(dosenList) || dosenList.length === 0) {
      return NextResponse.json({ error: "Format data tidak valid atau kosong." }, { status: 400 });
    }

    // NIP/NPI is no longer used: a dosen already registered (or listed twice in the file) is recognised by name
    const dosenAda = await db.select({ nama: users.nama }).from(users).where(eq(users.role, "dosen"));
    const namaTerpakai = new Set(dosenAda.map((d) => kunciNamaDosen(d.nama ?? "")));

    const newUsers = [];
    for (const dosen of dosenList) {
      const name = String(dosen.nama || dosen.Nama || dosen["Nama Dosen"] || dosen["nama dosen"] || dosen["NAMA DOSEN"] || "").trim();
      if (!name) continue;

      const kunci = kunciNamaDosen(name);
      if (namaTerpakai.has(kunci)) continue;
      namaTerpakai.add(kunci);

      const nip = buatKodeDosen();
      const placeholderEmail = `${nip.toLowerCase()}@dosen.ipb.ac.id`;

      newUsers.push({
        id: crypto.randomUUID(),
        email: placeholderEmail,
        role: "dosen" as const,
        name,
        nama: name,
        nipNim: nip,
        prodi: "Informatika",
        jabatan: "Pengajar",
        statusAktif: "Aktif",
        emailVerified: false,
      });
    }

    if (newUsers.length === 0) {
      const adaNama = dosenList.some((d: Record<string, unknown>) => d.nama || d.Nama || d["Nama Dosen"] || d["nama dosen"] || d["NAMA DOSEN"]);
      return adaNama
        ? NextResponse.json({ error: "Semua data dosen di file tersebut sudah terdaftar." }, { status: 409 })
        : NextResponse.json({ error: "Tidak ada data valid yang bisa diimport. Pastikan ada kolom \"Nama Dosen\"." }, { status: 400 });
    }
    const toInsert = newUsers;

    const insertedUsers = await db.insert(users).values(toInsert).returning();

    const formattedData = insertedUsers.map((d) => ({
      id: d.id,
      nip: d.nipNim,
      name: d.nama,
      prodi: d.prodi || "Informatika",
      jabatan: d.jabatan || "Pengajar",
      account: null,
    }));

    catatAktivitas({ kategori: "master", aksi: "master.impor", deskripsi: `Mengimpor ${insertedUsers.length} data dosen dari file`, targetTipe: "dosen" });

    return NextResponse.json({
      message: `Berhasil import ${insertedUsers.length} data dosen.`,
      dosen: formattedData,
    }, { status: 201 });

  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: "Gagal memproses import data." }, { status: 500 });
  }
}
