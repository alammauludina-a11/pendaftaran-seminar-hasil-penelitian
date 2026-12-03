/**
 * Username for a newly generated admin account: admin2, admin3, ...
 * Takes the number after the highest existing "adminN" (the first admin is plain "admin"),
 * so a number freed by a deleted admin is not handed out again.
 */
export function usernameAdminBerikutnya(usernameAda: (string | null)[]): string {
  let tertinggi = 1;
  for (const u of usernameAda) {
    const cocok = /^admin(\d+)$/.exec(u ?? "");
    if (cocok) tertinggi = Math.max(tertinggi, Number(cocok[1]));
  }
  return `admin${tertinggi + 1}`;
}
