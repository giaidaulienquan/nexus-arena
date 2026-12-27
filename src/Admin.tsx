import React, { useEffect, useState } from "react";
import { Download, LogOut, Shuffle, Save, RefreshCw } from "lucide-react";
import {
  Full,
  Logo,
  Podium,
  Bracket,
  Ranks,
  Picture,
  useArena,
  date,
  name,
  message,
  networks,
  bans,
  Empty,
} from "./main";
import {
  type Season,
  type Site,
  type Entry,
  type Game,
  season,
  validate,
  formats,
  ruleTitles,
  draw,
  schedule,
  score,
  states,
  publicTeam,
  group,
  sections,
  violations,
} from "./engine";
import { db, local, save, photo, inbox, download, read } from "./db";
import Poster from "./Poster";
const tabs = [
  "Tổng quan",
  "Mùa giải",
  "Đơn đăng ký",
  "Đội tuyển",
  "Bốc thăm",
  "Lịch thi đấu",
  "Nhập kết quả",
  "Bảng xếp hạng",
  "Sơ đồ thi đấu",
  "Cấm chọn",
  "Điều lệ",
  "Vinh danh",
  "Thông báo",
  "Thương hiệu",
  "Sao lưu",
  "Tạo ảnh PNG",
];
type Edit = (s: Season, site: Site, f: FormData) => void | Promise<void>;
const str = (f: FormData, k: string) => String(f.get(k) || "").trim();
function field(
  k: string,
  label: string,
  value: string | number = "",
  type = "text",
  required = false,
  disabled = false,
) {
  return (
    <label key={k}>
      {label}
      <input
        name={k}
        type={type}
        defaultValue={value}
        required={required}
        disabled={disabled}
        min={type === "number" ? 0 : undefined}
        maxLength={type === "text" ? 90 : undefined}
      />
    </label>
  );
}
function opts(
  k: string,
  label: string,
  value: number | string,
  items: (number | string)[],
  index = false,
  lock = false,
) {
  return (
    <label key={k}>
      {label}
      <select name={k} defaultValue={value} disabled={lock}>
        {items.map((x, i) => (
          <option key={i} value={index ? i : x}>
            {x}
          </option>
        ))}
      </select>
    </label>
  );
}
function area(k: string, label: string, value: string) {
  return (
    <label key={k}>
      {label}
      <textarea name={k} defaultValue={value} rows={4} />
    </label>
  );
}
function tick(k: string, label: string, checked: boolean) {
  return (
    <label className="row" key={k}>
      <input name={k} defaultChecked={checked} type="checkbox" />
      {label}
    </label>
  );
}
export default function Admin() {
  const { s, site, setData, select, notify, rev } = useArena(),
    [tab, T] = useState(0),
    [all, A] = useState<Entry[] | null>(null),
    [busy, B] = useState(false),
    [pick, P] = useState(""),
    [preview, D] = useState<string[][]>([]),
    [err, E] = useState(""),
    [spin, S] = useState(0);
  const entries = all?.filter((t) => t.season === s.id) || [],
    pending = entries.filter((t) => t.status === "pending"),
    m = s.games.find((x) => x.id === pick) || s.games[0],
    locked = !!s.games.length;
  async function load() {
    try {
      const a = await inbox();
      const d = await read();
      if (d.site) setData(d.site, d.rev);
      A(a);
      E("");
    } catch (e) {
      E(message(e));
    }
  }
  useEffect(() => {
    if (local) load();
    else if (db)
      db.auth.getSession().then((r) => {
        if (r.data.session) load();
      });
  }, []);
  useEffect(() => {
    D([]);
    P("");
  }, [s.id]);
  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    B(true);
    try {
      const r = await db!.auth.signInWithPassword({
        email: str(f, "email"),
        password: String(f.get("password")),
      });
      if (r.error) E("Đăng nhập thất bại. Kiểm tra email và mật khẩu.");
      else await load();
    } finally {
      B(false);
    }
  }
  async function change(
    fn: Edit,
    f = new FormData(),
    code = "",
    decision = "",
  ) {
    if (busy) return;
    B(true);
    try {
      const data = structuredClone(site),
        a = data.seasons.find((y) => y.id === s.id)!;
      await fn(a, data, f);
      const next = await save(data, rev, code, decision);
      setData(data, next);
      if (code)
        A(
          (prev) =>
            prev?.map((t) =>
              t.id === code ? { ...t, status: decision } : t,
            ) || [],
        );
      if (data.seasons.length > site.seasons.length) {
        select(data.active);
        T(1);
      }
      notify(local ? "Đã lưu trên máy này" : "Đã lưu trực tuyến");
    } catch (e) {
      notify(message(e));
    } finally {
      B(false);
    }
  }
  const form = (edit: Edit, body: React.ReactNode, title = "Lưu thay đổi") => (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault();
        change(edit, new FormData(e.currentTarget));
      }}
    >
      {body}
      <button disabled={busy}>
        <Save size={17} />
        {title}
      </button>
    </form>
  );
  if (!local && !db)
    return (
      <Empty>
        Chưa kết nối Supabase. Cần cấu hình dự án trước khi đăng nhập và mở đăng
        ký.
      </Empty>
    );
  if (!all)
    return (
      <form className="panel login" onSubmit={login}>
        <h3>Đăng nhập quản trị</h3>
        {field("email", "Email", "", "email", true)}
        {field("password", "Mật khẩu", "", "password", true)}
        {err && <p>{err}</p>}
        <button disabled={busy}>Đăng nhập</button>
      </form>
    );
  const toggle = () =>
    change((a) => {
      if (!a.open) validate(a);
      a.open = !a.open;
    });
  const summary = (
    <div className="panel">
      <h3>
        {s.name} · {s.open ? "Đang nhận đơn" : "Đóng đăng ký"}
      </h3>
      <p>
        {pending.length} đơn chờ duyệt · {s.teams.length}/{s.size} đội ·{" "}
        {s.games.filter((x) => x.status === states[2]).length}/{s.games.length}{" "}
        trận đã đấu
      </p>
      <div className="row">
        <button
          disabled={locked || busy || (!s.open && s.teams.length === s.size)}
          onClick={toggle}
        >
          {s.open ? "Đóng đăng ký" : "Mở đăng ký"}
        </button>
        <button className="outline" onClick={() => T(1)}>
          Cấu hình mùa
        </button>
        <button className="outline" onClick={() => T(2)}>
          Duyệt đơn
        </button>
      </div>
    </div>
  );
  function review(t: Entry, yes: boolean) {
    if (!yes && !confirm("Từ chối hoặc rút đội " + t.name + " khỏi mùa này?"))
      return;
    change(
      (a) => {
        if (yes) {
          if (locked || a.teams.length >= a.size)
            throw Error("Không còn suất.");
          a.teams.push(publicTeam(t));
          if (a.teams.length === a.size) a.open = false;
        } else a.teams = a.teams.filter((x) => x.id !== (t.publicId || t.id));
        D([]);
      },
      undefined,
      t.id,
      yes ? "approved" : "rejected",
    );
  }
  function configuration() {
    return (
      <>
        {form(
          (a, b, f) => {
            a.name = str(f, "name");
            a.intro = str(f, "intro");
            a.prize = str(f, "prize");
            if (!a.name) throw Error("Thiếu tên mùa.");
            if (!locked) {
              for (const k of [
                "size",
                "format",
                "groups",
                "advance",
                "bo",
                "play",
                "final",
                "points",
                "loss",
                "tie",
                "gap",
              ] as const)
                a[k] = Number(f.get(k));
              a.start = str(f, "start");
              if (a.size < a.teams.length || a.gap < 1)
                throw Error("Kiểm tra số đội và thời gian giữa hai trận.");
              validate(a);
              D([]);
            }
            if (f.has("default")) b.active = a.id;
          },
          <>
            <h3>Cấu hình {s.name}</h3>
            {locked && (
              <p>Đã công bố lịch. Thể thức được khóa để bảo toàn kết quả.</p>
            )}
            <div className="grid two">
              {field("name", "Tên mùa", s.name, "text", true)}
              {field(
                "start",
                "Khai mạc (giờ Việt Nam)",
                s.start,
                "datetime-local",
                true,
                locked,
              )}
              {opts("size", "Số đội", s.size, [4, 8, 16, 32], false, locked)}
              {opts("format", "Thể thức", s.format, formats, true, locked)}
              {opts(
                "groups",
                "Số bảng (chia đều số đội)",
                s.groups,
                [2, 4, 8, 16],
                false,
                locked,
              )}
              {opts(
                "advance",
                "Đi tiếp mỗi bảng",
                s.advance,
                [1, 2, 4, 8, 16],
                false,
                locked,
              )}
              {(["bo", "play", "final"] as const).map((k, i) =>
                opts(
                  k,
                  [
                    "BO vòng bảng / vòng tròn",
                    "BO loại trực tiếp",
                    "BO chung kết",
                  ][i],
                  s[k],
                  [1, 3, 5, 7],
                  false,
                  locked,
                ),
              )}
              {field("gap", "Cách trận (phút)", s.gap, "number", true, locked)}
              {field("points", "Điểm thắng", s.points, "number", true, locked)}
              {field("loss", "Điểm thua", s.loss, "number", true, locked)}
              {opts(
                "tie",
                "Ưu tiên khi bằng điểm",
                s.tie,
                ["Hiệu số ván", "Số trận thắng"],
                true,
                locked,
              )}
              {field("prize", "Cơ cấu giải thưởng", s.prize)}
            </div>
            {area("intro", "Giới thiệu", s.intro)}
            {tick("default", "Đặt làm mùa mặc định", site.active === s.id)}
          </>,
        )}
        {form(
          (a, b, f) => {
            const title = str(f, "new");
            if (!title || b.seasons.some((t) => t.name === title))
              throw Error("Chọn tên mùa khác.");
            const fresh = season(title);
            if (f.has("copy"))
              Object.assign(fresh, {
                ...a,
                ...{
                  teams: [],
                  games: [],
                  draw: [],
                  open: false,
                  news: "",
                  mvp: "",
                  champ: "",
                  runner: "",
                  third: "",
                  start: "",
                  name: title,
                },
              });
            fresh.id = crypto.randomUUID();
            b.seasons.unshift(fresh);
            b.active = fresh.id;
          },
          <>
            <h3>Tạo mùa mới</h3>
            {field("new", "Tên mùa mới", "", "text", true)}
            {tick("copy", "Sao chép cấu hình và điều lệ mùa đang xem", true)}
            <p>
              Mùa mới sẽ là mùa mặc định. Lịch và thành tích cũ vẫn được lưu.
            </p>
          </>,
          "Tạo mùa",
        )}
      </>
    );
  }
  function lottery() {
    const g = locked ? s.draw : preview;
    return (
      <div className="stage">
        <Full />
        <h2>{s.name} · Bốc thăm</h2>
        {!locked &&
          (s.teams.length !== s.size ? (
            <Empty>
              Cần duyệt đủ {s.size} đội. Hiện có {s.teams.length} đội.
            </Empty>
          ) : (
            <div className="row">
              <button
                onClick={() => {
                  D(draw(s, true));
                  S(spin + 1);
                }}
              >
                <Shuffle size={18} />
                Bốc thăm ngẫu nhiên
              </button>
              <button className="outline" onClick={() => D(draw(s, false))}>
                Chia thủ công
              </button>
            </div>
          ))}
        {g.length > 0 && (
          <>
            <p>
              {locked
                ? "Đã công bố"
                : "Bản xem trước · Chọn tên khác để hoán đổi vị trí."}
            </p>
            <div className="grid" key={spin}>
              {g.map((ids, i) => (
                <div className="panel" key={i}>
                  <h3>{s.format === 0 ? group(i) : formats[s.format]}</h3>
                  {ids.map((id, j) => (
                    <div
                      className="row reveal"
                      key={id}
                      style={{
                        animationDelay:
                          Math.min(2, (i * ids.length + j) * 0.12) + "s",
                      }}
                    >
                      <Logo t={s.teams.find((v) => v.id === id)} />
                      {locked ? (
                        name(s, id)
                      ) : (
                        <select
                          aria-label="Đổi vị trí"
                          value={id}
                          onChange={(e) =>
                            D(
                              g.map((row) =>
                                row.map((x) =>
                                  x === id
                                    ? e.target.value
                                    : x === e.target.value
                                      ? id
                                      : x,
                                ),
                              ),
                            )
                          }
                        >
                          {s.teams.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {!locked && (
              <button
                onClick={() => {
                  if (confirm("Công bố kết quả và khóa thể thức?"))
                    change((a) => schedule(a, g));
                }}
              >
                Công bố và tạo lịch
              </button>
            )}
          </>
        )}
      </div>
    );
  }
  function games() {
    if (!m) return <Empty>Hãy bốc thăm và công bố lịch trước.</Empty>;
    return (
      <>
        <label>
          Chọn trận
          <select value={m.id} onChange={(e) => P(e.target.value)}>
            {s.games.map((x, i) => (
              <option key={x.id} value={x.id}>
                {i + 1}. {x.group} • {name(s, x.a)} – {name(s, x.b)} •{" "}
                {date(x.time)} • {x.status}
              </option>
            ))}
          </select>
        </label>
        <div key={m.id}>
          <h3>
            {m.group} · BO{m.bo} · {m.x} – {m.y}
          </h3>
          {tab === 9 ? (
            <>
              {form(
                (a, b, f) => {
                  a.ban = Number(f.get("ban"));
                  a.free = f.has("free");
                },
                <>
                  {opts("ban", "Luật toàn mùa", s.ban, bans, true)}
                  {tick("free", "Cho phép dùng lại ở ván cuối của BO", s.free)}
                </>,
                "Lưu luật",
              )}
              {m.a && m.b && (
                <Draft
                  m={m}
                  submit={(p) =>
                    change((a) => {
                      a.games.find((x) => x.id === m.id)!.picks = p;
                    })
                  }
                />
              )}
            </>
          ) : (
            form(
              async (a, b, f) => {
                const game = a.games.find((x) => x.id === m.id)!;
                game.status = str(f, "status");
                if (tab === 5) game.time = str(f, "time");
                else {
                  game.x = Number(f.get("x"));
                  game.y = Number(f.get("y"));
                  game.mvp = str(f, "mvp");
                  game.picture =
                    (await photo(f.get("picture") as File, 900)) ||
                    game.picture;
                }
                score(a, game);
              },
              <>
                {tab === 5 ? (
                  field(
                    "time",
                    "Ngày giờ Việt Nam",
                    m.time,
                    "datetime-local",
                    true,
                  )
                ) : (
                  <>
                    <div className="grid two">
                      {field("x", name(s, m.a), m.x, "number", true)}
                      {field("y", name(s, m.b), m.y, "number", true)}
                    </div>
                    {field("mvp", "MVP (tùy chọn)", m.mvp)}
                    <Picture label="Ảnh kết quả (tùy chọn)" id="picture" />
                  </>
                )}
                {opts(
                  "status",
                  "Trạng thái",
                  tab === 6 ? states[2] : m.status,
                  states,
                )}
                <p>
                  {tab === 5
                    ? "Dùng Nhập kết quả để chốt tỷ số."
                    : "Chọn Sắp diễn ra để đặt lại tỷ số."}
                </p>
              </>,
              tab === 5 ? "Cập nhật lịch" : "Xác nhận kết quả",
            )
          )}
        </div>
      </>
    );
  }
  function content() {
    switch (tab) {
      case 0:
        return (
          <>
            {summary}
            <div className="panel">
              <h3>Vận hành mùa giải</h3>
              {[1, 2, 4, 5, 6, 8, 11].map((x, i) => (
                <button key={x} className="plain line" onClick={() => T(x)}>
                  {i + 1}. {tabs[x]} →
                </button>
              ))}
            </div>
          </>
        );
      case 1:
        return configuration();
      case 2:
      case 3:
        return (
          <>
            {summary}
            {(tab === 2
              ? pending
              : entries.filter((t) => t.status === "approved")
            ).map((t) => (
              <article className="panel" key={t.id}>
                <div className="row">
                  <Logo t={t} />
                  <h3>
                    {t.name} · {t.tag}
                  </h3>
                </div>
                <small>{t.id}</small>
                <p>
                  Đội trưởng · {t.captain} · {t.contact}
                </p>
                <details>
                  <summary>Đội hình và UID</summary>
                  {t.players.map((p) => (
                    <p key={p.uid}>
                      {p.name} · {p.uid} · {p.role}
                    </p>
                  ))}
                </details>
                <div className="row">
                  {tab === 2 && (
                    <button
                      disabled={locked || busy || s.teams.length >= s.size}
                      onClick={() => review(t, true)}
                    >
                      Duyệt đội
                    </button>
                  )}
                  <button
                    className="outline"
                    disabled={busy || (tab === 3 && locked)}
                    onClick={() => review(t, false)}
                  >
                    {tab === 2 ? "Từ chối" : "Rút đội"}
                  </button>
                </div>
              </article>
            ))}
          </>
        );
      case 4:
        return lottery();
      case 5:
      case 6:
      case 9:
        return games();
      case 7:
        return <Ranks />;
      case 8:
        return <Bracket />;
      case 10:
        return form(
          (a, b, f) => {
            a.rules = ruleTitles.map((_, i) => str(f, "rule" + i));
          },
          ruleTitles.map((t, i) => area("rule" + i, t, s.rules[i])),
        );
      case 11:
        return (
          <>
            {s.champ ? (
              <Podium t={s} />
            ) : (
              <Empty>
                Nhà vô địch sẽ được công bố tự động khi có đủ kết quả.
              </Empty>
            )}
            {form(
              (a, b, f) => {
                a.mvp = str(f, "mvp");
                a.third = str(f, "third");
              },
              <>
                {field("mvp", "MVP toàn giải", s.mvp)}
                <label>
                  Hạng ba
                  <select name="third" defaultValue={s.third}>
                    <option value="">Không có</option>
                    {s.teams
                      .filter((t) => ![s.champ, s.runner].includes(t.id))
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                  </select>
                </label>
              </>,
            )}
          </>
        );
      case 12:
        return form(
          (a, b, f) => {
            a.news = str(f, "news");
          },
          area("news", "Thông báo trên trang chủ", s.news),
        );
      case 13:
        return form(
          async (a, b, f) => {
            for (const k of ["brand", "slogan", "contact", "color"] as const)
              b[k] = str(f, k);
            if (!b.brand) throw Error("Nhập tên thương hiệu.");
            for (const k of ["logo", "icon", "banner", "bg"] as const)
              b[k] =
                (await photo(
                  f.get(k) as File,
                  ["logo", "icon"].includes(k) ? 240 : 1920,
                )) || (f.has("reset" + k) ? "" : b[k]);
            b.social = networks.map((k) => str(f, k));
            if (b.social.some((k) => k && !/^https:\/\//i.test(k)))
              throw Error("Liên kết phải bắt đầu bằng https://");
            b.hidden = sections
              .map((_, i) => i)
              .filter((i) => !f.has("show" + i));
          },
          <>
            {field("brand", "Tên thương hiệu", site.brand, "text", true)}
            {field("slogan", "Khẩu hiệu", site.slogan)}
            {field("color", "Màu chủ đạo", site.color, "color")}
            <div className="grid two">
              {(["logo", "icon", "banner", "bg"] as const).map((k, i) => (
                <div key={k}>
                  <Picture
                    label={["Logo", "Biểu tượng tab", "Ảnh bìa", "Hình nền"][i]}
                    id={k}
                  />
                  {site[k] && tick("reset" + k, "Khôi phục mặc định", false)}
                </div>
              ))}
            </div>
            {area("contact", "Thông tin liên hệ công khai", site.contact)}
            {networks.map((k, i) => field(k, k, site.social[i], "url"))}
            <h3>Khu vực trang chủ</h3>
            <div className="grid two">
              {sections.map((t, i) =>
                tick("show" + i, t, !site.hidden.includes(i)),
              )}
            </div>
          </>,
        );
      case 14:
        return (
          <div className="panel">
            <p>
              Bản sao lưu có UID và thông tin cá nhân. Hãy giữ tệp ở nơi riêng
              tư.
            </p>
            <button
              onClick={async () => {
                try {
                  const file = URL.createObjectURL(
                    new Blob(
                      [JSON.stringify({ site, entries: await inbox(), rev })],
                      { type: "application/json" },
                    ),
                  );
                  download(file, "arena-" + rev + ".json");
                  setTimeout(() => URL.revokeObjectURL(file), 10000);
                } catch (e) {
                  notify(message(e));
                }
              }}
            >
              <Download />
              Tải bản sao JSON
            </button>
          </div>
        );
      case 15:
        return <Poster />;
    }
  }
  return (
    <>
      {local && (
        <p className="warning">
          Chế độ cục bộ • Dữ liệu chỉ lưu trong trình duyệt này. Không nhập
          thông tin thật.
        </p>
      )}
      <div className="admin">
        <aside>
          {tabs.map((label, i) => (
            <button
              className={"plain " + (i === tab ? "active" : "")}
              key={i}
              onClick={() => T(i)}
            >
              {label}
              {i === 2 ? " (" + pending.length + ")" : ""}
            </button>
          ))}
        </aside>
        <div className="workspace" key={s.id + "-" + tab + "-" + rev}>
          <div className="row between">
            <h2>{tabs[tab]}</h2>
            <div className="row">
              <button className="plain" onClick={load}>
                <RefreshCw size={16} />
                Làm mới
              </button>
              {db && (
                <button
                  className="plain"
                  onClick={async () => {
                    await db!.auth.signOut({ scope: "local" });
                    A(null);
                  }}
                >
                  <LogOut size={16} />
                  Đăng xuất
                </button>
              )}
            </div>
          </div>
          {err && <p>{err}</p>}
          {content()}
        </div>
      </div>
    </>
  );
}
function Draft({
  m,
  submit,
}: {
  m: Game;
  submit: (p: Record<string, string[]>) => void;
}) {
  const { s } = useArena(),
    [p, set] = useState(m.picks || {}),
    [n, N] = useState("1");
  const warnings = violations(s, { ...m, picks: p });
  return (
    <div className="panel">
      <label>
        Ván
        <select value={n} onChange={(e) => N(e.target.value)}>
          {Array.from({ length: m.bo }, (_, i) => (
            <option key={i}>{i + 1}</option>
          ))}
        </select>
      </label>
      {[m.a, m.b].map((id, j) => (
        <label key={id}>
          {name(s, id)}
          <input
            value={p[n]?.[j] || ""}
            placeholder="Tên tướng, cách nhau bằng dấu phẩy"
            onChange={(e) => {
              const v = [...(p[n] || ["", ""])];
              v[j] = e.target.value;
              set({ ...p, [n]: v });
            }}
          />
        </label>
      ))}
      {warnings.map((v, i) => (
        <p key={i} className="warning">
          {v}
        </p>
      ))}
      <h3>Lịch sử</h3>
      {Object.entries(p).map(([k, v]) => (
        <p key={k}>
          Ván {k} • {v.join(" / ")}
        </p>
      ))}
      <div className="row">
        <button onClick={() => submit(p)}>Lưu lựa chọn</button>
        <button
          className="outline"
          onClick={() => {
            if (confirm("Xóa lịch sử trận này?")) {
              set({});
              submit({});
            }
          }}
        >
          Xóa lịch sử trận
        </button>
      </div>
    </div>
  );
}
