import { NextResponse } from "next/server";
import { db, transaksi } from "@/db";
import { users, pendaftaran } from "@/db/schema";
import { and, eq, ne } from "drizzle-orm";
import { kunciNamaDosen } from "@/lib/kode-dosen";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { catatAktivitas, labelUsers } from "@/lib/audit";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authSession = await auth.api.getSession({ headers: await headers() });
    if (!authSession?.user || authSession.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const label = await labelUsers([id]);
    // Delete user (cascades to account, session via schema FK)
    await db.delete(users).where(eq(users.id, id));

    catatAktivitas({ kategori: "master", aksi: "master.hapus", deskripsi: `Menghapus dosen ${label}`, targetTipe: "dosen", targetId: id });

    return NextResponse.json({ message: "Data dosen berhasil dihapus." }, { status: 200 });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Gagal menghapus data dosen." }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authSession = await auth.api.getSession({ headers: await headers() });
    if (!authSession?.user || authSession.user.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { prodi, jabatan, statusDosen } = body;
    const name = String(body.name ?? "").trim();
    // NIP/NPI is no longer shown or asked; it is only changed when a caller still sends one
    const nip = String(body.nip ?? "").trim() || undefined;

    if (!name) {
      return NextResponse.json({ error: "Nama wajib diisi." }, { status: 400 });
    }

    // Username (login) is only changed when the caller sends one, and only for a dosen whose account exists
    let username: string | undefined;
    if (body.username !== undefined && body.username !== null) {
      username = String(body.username).trim().toLowerCase();
      if (!/^[a-z0-9_.]{3,30}$/.test(username)) {
        return NextResponse.json({ error: "Username harus 3–30 karakter dan hanya berisi huruf, angka, titik (.), atau garis bawah (_)." }, { status: 400 });
      }
      const dosen = await db.query.users.findFirst({ where: eq(users.id, id), columns: { username: true } });
      if (!dosen?.username) {
        return NextResponse.json({ error: "Akun login dosen ini belum dibuat. Tekan Generate Akun terlebih dahulu." }, { status: 400 });
      }
      if (username === dosen.username) {
        username = undefined;
      } else if (await db.query.users.findFirst({ where: and(eq(users.username, username), ne(users.id, id)), columns: { id: true } })) {
        return NextResponse.json({ error: `Username "${username}" sudah dipakai pengguna lain.` }, { status: 409 });
      }
    }

    const dosenLain = await db.select({ nama: users.nama }).from(users).where(and(eq(users.role, "dosen"), ne(users.id, id)));
    if (dosenLain.some((d) => d.nama && kunciNamaDosen(d.nama) === kunciNamaDosen(name))) {
      return NextResponse.json({ error: "Dosen lain dengan nama ini sudah terdaftar." }, { status: 409 });
    }

    // The dospem names stored on registrations are a display copy: rename them together with the dosen
    const updated = await transaksi(async (tx) => {
      const updated = await tx
        .update(users)
        .set({
          nipNim: nip,
          nama: name,
          prodi: prodi,
          jabatan: jabatan,
          statusDosen: statusDosen,
          ...(username ? { username, displayUsername: username } : {}),
        })
        .where(eq(users.id, id))
        .returning();
      if (updated.length > 0) {
        await tx.update(pendaftaran).set({ dospem1: name }).where(eq(pendaftaran.dospem1Id, id));
        await tx.update(pendaftaran).set({ dospem2: name }).where(eq(pendaftaran.dospem2Id, id));
      }
      return updated;
    });

    if (updated.length === 0) {
      return NextResponse.json({ error: "Data dosen tidak ditemukan." }, { status: 404 });
    }

    catatAktivitas({ kategori: "master", aksi: "master.ubah", deskripsi: username ? `Mengubah data dosen ${name} (username menjadi ${username})` : `Mengubah data dosen ${name}`, targetTipe: "dosen", targetId: id });

    return NextResponse.json({
      message: "Data dosen berhasil diubah.",
      dosen: {
        id: updated[0].id,
        nip: updated[0].nipNim, // internal only (test-account check), never shown
        name: updated[0].nama,
        prodi: updated[0].prodi,
        jabatan: updated[0].jabatan,
        statusDosen: updated[0].statusDosen,
        username: updated[0].username,
      }
    }, { status: 200 });
  } catch (error: any) {
    console.error(error);
    if (error.message?.includes("UNIQUE")) {
      return NextResponse.json({ error: "Data dosen sudah terdaftar untuk pengguna lain." }, { status: 409 });
    }
    return NextResponse.json({ error: "Gagal mengubah data dosen." }, { status: 500 });
  }
}

