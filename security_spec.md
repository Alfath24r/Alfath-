# Security Specification — Simulasi 3D Panggung NAFS

## 1. Data Invariants
1. Dokumen `stages/{stageId}` boleh dibaca (`get`) oleh siapa saja (termasuk penonton tanpa login) agar teman bisa langsung melihat tata panggung terbaru secara real-time.
2. Tidak ada data PII (`email`, `phone`, `address`) yang disimpan di dokumen publik `stages/{stageId}`.
3. Hanya admin terverifikasi (`request.auth.token.email_verified == true && request.auth.token.email == 'rizqyzizadialfat@gmail.com'`, atau terdaftar di `/admins/{uid}`) yang dapat `create`, `update`, atau `delete` dokumen `stages/{stageId}`.
4. `allow list` pada `/stages` dan `/admins` ditutup (`false`) karena klien hanya mengakses satu dokumen tetap (`stages/nafs-tbjt-solo`).
5. Semua `stageId` wajib lulus regex `^[a-zA-Z0-9_\-]+$` dengan panjang `<= 128`.
6. Pada `create`, `ownerId == request.auth.uid`, `updatedAt == request.time`, dan hanya kunci yang diizinkan (`hasOnly`) yang diterima.
7. Pada `update`, `ownerId` bersifat **immutable** (`incoming().ownerId == existing().ownerId`), `updatedAt == request.time`, dan `affectedKeys().hasOnly(...)` dibatasi ketat.
8. Warna `wallColors` wajib berupa hex 7 karakter `^#[0-9a-fA-F]{6}$`, `overrides` dibatasi `<= 40` kunci, `customObjects` dibatasi `<= 30` elemen.
9. Koleksi `/admins/{adminId}` tidak dapat ditulis oleh client SDK (`allow create, update, delete: if false`).

## 2. "Dirty Dozen" Attack Payloads (Wajib `PERMISSION_DENIED`)
1. Unauthenticated write ke `stages/nafs-tbjt-solo`.
2. Non-admin authenticated user mencoba `update` `stages/nafs-tbjt-solo`.
3. Spoofed admin email dengan `email_verified: false`.
4. Shadow update menyuntikkan field tambahan `isAdmin: true`.
5. Identity spoofing saat `create`: `ownerId` diisi UID milik orang lain.
6. Mengubah `ownerId` pada saat `update` (melanggar immutability).
7. Timestamp spoofing: `updatedAt` diisi waktu klien manual, bukan `request.time`.
8. Path variable poisoning: `stageId` berisi string 500 karakter atau karakter `../`.
9. Enum injection: `d0Layout: "diagonal"` atau `paintingId: "invalid"`.
10. Color poisoning: `wallColors.wallTop: "javascript:alert(1)"`.
11. Unbounded array/map: `customObjects` berisi 50 elemen (`> 30`) atau `overrides` berisi 60 kunci (`> 40`).
12. Client self-promotion: menulis dokumen ke `/admins/{uid}` dengan `{ role: "admin" }`.
