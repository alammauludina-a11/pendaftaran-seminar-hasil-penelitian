/**
 * Dosen are no longer identified by NIP/NPI in the app. The `nip_nim` column is still required and unique,
 * so a new dosen gets an internal code there instead; it is never shown to users.
 */
export const KODE_DOSEN_PREFIX = "DSN-";

export function buatKodeDosen(): string {
  return KODE_DOSEN_PREFIX + crypto.randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase();
}

/** Name used to spot the same dosen twice: case, extra spaces and punctuation spacing ignored. */
export function kunciNamaDosen(nama: string): string {
  return nama.toLowerCase().replace(/\s+/g, " ").replace(/\s*([.,])\s*/g, "$1 ").trim();
}
