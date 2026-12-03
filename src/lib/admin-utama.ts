/** Username of the first admin. Only this admin may open Analisis Log (login and activity logs). */
export const ADMIN_UTAMA_USERNAME = "admin";

/** Safe to use on the client: decides whether the Analisis Log menu is shown. The API checks it again. */
export const isAdminUtama = (user: { role?: string | null; username?: string | null } | null | undefined) =>
  user?.role === "admin" && user.username === ADMIN_UTAMA_USERNAME;
