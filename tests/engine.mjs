import { test } from "node:test";
import assert from "node:assert/strict";
import {
  season,
  draw,
  schedule,
  score,
  ranking,
  states,
  check,
  violations,
  publicTeam,
} from "../src/engine.ts";
function setup(size, format) {
  const s = { ...season("Test"), start: "2027-01-01T18:00", size, format };
  s.teams = Array.from({ length: size }, (_, i) => ({
    id: "t" + i,
    name: "Đội " + i,
  }));
  schedule(s, draw(s, false));
  return s;
}
for (const size of [4, 8, 16, 32])
  for (const format of [0, 1, 2])
    test(size + " teams / format " + format, () => {
      const s = setup(size, format);
      assert.equal(
        s.games.length,
        [(size * (size / 2 - 1)) / 2 + 3, (size * (size - 1)) / 2, size - 1][
          format
        ],
      );
      for (const m of s.games) {
        assert(m.a && m.b && m.a !== m.b);
        Object.assign(m, { status: states[2], x: (m.bo + 1) / 2, y: 0 });
        score(s, m);
      }
      assert(s.champ && s.runner && s.champ !== s.runner);
      const rows = ranking(s, s.draw[0]);
      assert.equal(
        rows.reduce((n, t) => n + t.d, 0),
        0,
      );
      assert.equal(rows[0].p, rows[0].w * 3);
    });
test("invalid scores, duplicate team and UID, privacy", () => {
  const s = setup(8, 0),
    m = s.games[0];
  m.x = 3;
  m.status = states[2];
  assert.throws(() => score(s, m));
  const fresh = { ...season("Test"), open: true };
  const e = {
    id: "code",
    name: "Đội 1",
    tag: "D1",
    season: fresh.id,
    captain: "Private",
    contact: "Private",
    players: Array.from({ length: 5 }, (_, i) => ({
      uid: "12345" + i,
      name: "P" + i,
      role: "",
    })),
  };
  check(fresh, e, []);
  assert.throws(() => check(fresh, e, [e]), /Tên đội/);
  assert.throws(() => check(fresh, { ...e, name: "Đội 2" }, [e]), /UID/);
  assert(!/uid|Private/.test(JSON.stringify(publicTeam(e))));
});
test("group seeds, picks and rollback protection", () => {
  const s = setup(8, 0);
  for (const m of s.games.slice(0, 13)) {
    m.x = (m.bo + 1) / 2;
    m.status = states[2];
    score(s, m);
  }
  const semi = s.games[12];
  assert.equal(semi.a, ranking(s, s.draw[0])[0].id);
  assert.equal(semi.b, ranking(s, s.draw[1])[1].id);
  semi.picks = { 1: ["B, A", "C"], 2: ["a", "D"], 5: ["A", "B"] };
  assert.equal(violations(s, semi).length, 1);
  s.free = false;
  assert.equal(violations(s, semi).length, 2);
  s.games[0].status = states[0];
  assert.throws(() => score(s, s.games[0]), /vòng sau/);
});
