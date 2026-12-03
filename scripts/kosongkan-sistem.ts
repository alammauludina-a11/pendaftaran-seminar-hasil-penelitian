// Empties the system for a new seminar season: every table is cleared EXCEPT the admin users
// (with their login accounts and sessions) and the migration history.
// Removed: mahasiswa and dosen (and their accounts/sessions), periode, slots, pendaftaran, kelas, moderator,
// moderator exceptions, pengumuman, file records, AI title interpretations, login logs, failed logins and the
// activity log. PDFs on the server's disk are NOT touched (move them aside on the VPS separately).
//
// Safety:
// - Without --jalankan it only shows what would be removed (preview).
// - It refuses to run unless the archive given in ARSIP exists and holds the same number of rows
//   for every table it is about to empty (so nothing is removed that is not archived).
// - Everything is removed in one transaction: either all of it or nothing.
//
//   ARSIP="$HOME/Backup Seminar/arsip/sebelum-seminar-2026-12/data/data-2026-12-03.json.gz" \
//     npx tsx --env-file=.env.local scripts/kosongkan-sistem.ts               → preview
//   ... scripts/kosongkan-sistem.ts --jalankan                                → empty the database
import { createClient, type InStatement } from "@libsql/client";
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const JALANKAN = process.argv.includes("--jalankan");

// Children before parents, so foreign keys never block a delete
const HAPUS_SEMUA = [
  "moderator", "pengecualian_moderator", "files", "pengumuman", "kelas_seminar", "pendaftaran",
  "slot_waktu", "periode", "interpretasi_judul", "login_log", "login_gagal", "log_aktivitas", "verification",
];
const BUKAN_ADMIN = "(select id from users where role <> 'admin')";
const HAPUS_NON_ADMIN: [string, string][] = [
  ["session", `user_id in ${BUKAN_ADMIN}`],
  ["account", `user_id in ${BUKAN_ADMIN}`],
  ["users", "role <> 'admin'"],
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL belum diatur.");
  const arsipPath = process.env.ARSIP;
  if (!arsipPath || !existsSync(arsipPath)) throw new Error("ARSIP harus menunjuk ke file arsip data-*.json.gz yang ada.");

  const arsip = JSON.parse(gunzipSync(readFileSync(arsipPath)).toString()) as { dibuat: string; tables: Record<string, unknown[]> };
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });

  console.log(`Database : ${new URL(url).host || url}`);
  console.log(`Arsip    : ${arsipPath} (dibuat ${arsip.dibuat})\n`);

  const hitung = async (sql: string) => Number((await client.execute(sql)).rows[0][0]);
  let selisih = false;
  const rencana: { tabel: string; hapus: number; sisa: number }[] = [];

  for (const t of HAPUS_SEMUA) {
    const n = await hitung(`select count(*) from ${t}`);
    const diArsip = arsip.tables[t]?.length ?? 0;
    if (n !== diArsip) { selisih = true; console.log(`  ! ${t}: ${n} baris sekarang, ${diArsip} di arsip`); }
    rencana.push({ tabel: t, hapus: n, sisa: 0 });
  }
  for (const [t, where] of HAPUS_NON_ADMIN) {
    const total = await hitung(`select count(*) from ${t}`);
    const n = await hitung(`select count(*) from ${t} where ${where}`);
    const diArsip = arsip.tables[t]?.length ?? 0;
    // Sessions come and go all the time; only the tables that matter are compared
    if (t !== "session" && total !== diArsip) { selisih = true; console.log(`  ! ${t}: ${total} baris sekarang, ${diArsip} di arsip`); }
    rencana.push({ tabel: t, hapus: n, sisa: total - n });
  }

  const admin = await client.execute("select username, nama from users where role = 'admin' order by created_at");
  console.log("Yang akan dihapus:");
  for (const r of rencana) console.log(`  ${r.tabel.padEnd(24)} ${String(r.hapus).padStart(5)} dihapus${r.sisa ? `, ${r.sisa} tetap (admin)` : ""}`);
  console.log(`\nYang tetap: ${admin.rows.length} admin (${admin.rows.map((r) => r.username).join(", ")}) beserta akun login-nya, dan riwayat migrasi.`);
  console.log("PDF di server tidak disentuh skrip ini.\n");

  if (selisih) {
    console.log("DIBATALKAN: isi database sudah berubah sejak arsip dibuat. Buat arsip baru dulu, lalu ulangi.");
    process.exitCode = 1;
    return;
  }
  if (!JALANKAN) {
    console.log("Ini hanya pratinjau. Tambahkan --jalankan untuk benar-benar mengosongkan.");
    return;
  }

  const perintah: InStatement[] = [
    ...HAPUS_SEMUA.map((t) => `delete from ${t}`),
    ...HAPUS_NON_ADMIN.map(([t, where]) => `delete from ${t} where ${where}`),
  ];
  await client.batch(perintah, "write");

  console.log("Selesai. Isi sekarang:");
  for (const t of [...HAPUS_SEMUA, ...HAPUS_NON_ADMIN.map(([t]) => t)]) {
    console.log(`  ${t.padEnd(24)} ${await hitung(`select count(*) from ${t}`)}`);
  }
}

main().catch((e) => { console.error("GAGAL:", e instanceof Error ? e.message : e); process.exit(1); });
