import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite(),
  uid = "10000000-0000-0000-0000-000000000001";
try {
  await db.exec(
    "create role anon;create role authenticated;create schema auth; create table auth.users(id uuid primary key);insert into auth.users values('" +
      uid +
      "');create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;",
  );
  await db.exec(
    readFileSync("supabase.sql", "utf8").replace("THAY_UUID_ADMIN", uid),
  );
  const q = async (sql, ...values) =>
    (await db.query("select public.arena_" + sql + " as x", values)).rows[0].x;
  await db.exec("set role authenticated");
  await assert.rejects(q("admin()"), /quyền/);
  await db.exec("set request.jwt.claim.sub='" + uid + "'");
  const site = {
    seasons: [{ id: "s1", teams: [], games: [], open: true, size: 8 }],
  };
  assert.equal(await q("save(0,$1)", site), 1);
  await assert.rejects(q("save(0,$1)", site), /thay đổi/);
  await db.exec("reset request.jwt.claim.sub;set role anon");
  const form = {
    consent: true,
    season: "s1",
    name: "Test",
    tag: "TT",
    logo: "",
    captain: "Private",
    contact: "Private",
    players: Array.from({ length: 5 }, (_, i) => ({
      name: "P" + i,
      uid: "12345" + i,
      role: "",
    })),
  };
  const code = await q("join($1)", form);
  assert.equal(code.length, 12);
  await assert.rejects(q("join($1)", form), /Tên đội/);
  await assert.rejects(q("join($1)", { ...form, name: "Test2" }), /UID/);
  await assert.rejects(q("save(1,$1)", site), /permission/);
  await assert.rejects(q("admin()"), /permission/);
  await assert.rejects(
    db.query("select * from arena_private.entries"),
    /permission/,
  );
  assert(!JSON.stringify(await q("read()")).includes("Private"));
  await db.exec(
    "set role authenticated;set request.jwt.claim.sub='" + uid + "'",
  );
  assert.equal((await q("admin()"))[0].contact, "Private");
  assert.equal(await q("save(1,$1,$2,'approved')", site, code), 2);
  assert.equal((await q("admin()"))[0].status, "approved");
  console.log("SQL PASS");
} catch (e) {
  console.log(e.message, e.where, e.position);
  process.exitCode = 1;
}
await db.close();
