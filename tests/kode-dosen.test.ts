import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buatKodeDosen, kunciNamaDosen, KODE_DOSEN_PREFIX } from "../src/lib/kode-dosen";
import { isAkunUji } from "../src/lib/data-uji";

describe("buatKodeDosen", () => {
  it("membuat kode internal yang unik dan bukan akun uji", () => {
    const a = buatKodeDosen();
    const b = buatKodeDosen();
    assert.ok(a.startsWith(KODE_DOSEN_PREFIX));
    assert.equal(a.length, KODE_DOSEN_PREFIX.length + 12);
    assert.notEqual(a, b);
    assert.equal(isAkunUji({ nipNim: a }), false);
  });
});

describe("kunciNamaDosen", () => {
  it("menganggap nama yang beda spasi/huruf besar sebagai dosen yang sama", () => {
    assert.equal(kunciNamaDosen("Dr. Budi Santoso, M.Si"), kunciNamaDosen("  dr.budi   santoso ,m.si "));
  });

  it("membedakan nama yang memang lain", () => {
    assert.notEqual(kunciNamaDosen("Budi Santoso"), kunciNamaDosen("Budi Santosa"));
  });
});
