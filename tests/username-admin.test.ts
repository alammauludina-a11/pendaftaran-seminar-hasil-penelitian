import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { usernameAdminBerikutnya } from "../src/lib/username-admin";

describe("usernameAdminBerikutnya", () => {
  it("mulai dari admin2", () => {
    assert.equal(usernameAdminBerikutnya([]), "admin2");
    assert.equal(usernameAdminBerikutnya(["admin"]), "admin2");
  });

  it("melanjutkan nomor tertinggi", () => {
    assert.equal(usernameAdminBerikutnya(["admin", "admin2"]), "admin3");
    assert.equal(usernameAdminBerikutnya(["admin", "admin2", "admin3"]), "admin4");
  });

  it("tidak memakai ulang nomor yang kosong karena admin dihapus", () => {
    assert.equal(usernameAdminBerikutnya(["admin", "admin3"]), "admin4");
  });

  it("mengabaikan username lain", () => {
    assert.equal(usernameAdminBerikutnya(["admin", "admin_budi", "administrator", null, "admin2x"]), "admin2");
  });
});
