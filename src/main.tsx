import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ChevronDown,
  Menu,
  X,
  ShieldCheck,
  ArrowUpRight,
  Activity,
  CalendarDays,
  ChevronRight,
  Swords,
  Users,
  Trophy,
  Timer,
  ArrowRight,
  Maximize,
  Crown,
  Shield,
  CheckCircle2,
  Send,
  Layers,
  UserPlus,
} from "lucide-react";
import confetti from "canvas-confetti";
import {
  initial,
  states,
  group,
  ranking,
  instant,
  formats,
  ruleTitles,
  norm,
  winner,
  check,
  type Team,
  type Site,
  type Season,
  type Entry,
  type Game,
} from "./engine";
import { db, local, read, join, photo } from "./db";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/kanit/900-italic.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "./style.css";
const Admin = React.lazy(() => import("./Admin"));
const nav = [
  "Trang chủ",
  "Giải đấu",
  "Đội tuyển",
  "Lịch thi đấu",
  "Bảng xếp hạng",
  "Sơ đồ thi đấu",
  "Điều lệ",
  "Đại sảnh danh vọng",
  "Liên hệ",
  "Đăng ký",
  "Quản trị",
];
const paths = [
  "",
  "giai-dau",
  "doi-tuyen",
  "lich-thi-dau",
  "xep-hang",
  "so-do",
  "dieu-le",
  "vinh-danh",
  "lien-he",
  "dang-ky",
  "admin",
];
const url = (i: number) => "#/" + paths[i];
const pageId = () => Math.max(0, paths.indexOf(location.hash.split("/")[1]));
const C = createContext({
  site: initial,
  s: initial.seasons[0],
  rev: 0,
  reduce: false,
  setData: (_: Site, n: number) => {},
  notify: (_: string) => {},
  select: (_: string) => {},
});
export const useArena = () => useContext(C);
export const name = (s: Season, id: string) =>
  s.teams.find((t) => t.id === id)?.name || "Chờ xác định";
export const date = (t: string) =>
  t
    ? t.slice(11) + " · " + t.slice(0, 10).split("-").reverse().join("/")
    : "Chưa ấn định";
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Có lỗi khi xử lý. Vui lòng thử lại.";
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="panel empty">
      <Shield size={35} />
      <p>{children}</p>
    </div>
  );
}
export function Picture({ label, id }: { label: string; id: string }) {
  return (
    <label>
      {label}
      <input type="file" name={id} accept="image/png,image/webp,image/jpeg" />
    </label>
  );
}
function App() {
  const [site, set] = useState(initial),
    [rev, setRev] = useState(-1),
    [id, select] = useState(""),
    [hash, route] = useState(location.hash),
    [menu, toggle] = useState(false),
    [toast, notify] = useState(""),
    [error, fail] = useState(""),
    [reduce, motion] = useState(
      () =>
        localStorage.getItem("motion") === "off" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const page = pageId(),
    s =
      site.seasons.find((x) => x.id === (id || site.active)) || site.seasons[0];
  function setData(v: Site, n: number) {
    set(v);
    setRev(n);
  }
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const d = await read(rev);
        if (active) {
          fail("");
          if (d.site && d.rev !== rev) setData(d.site, d.rev);
        }
      } catch {
        if (active) fail("Không thể đồng bộ dữ liệu. Đang thử kết nối lại…");
      }
    }
    if (page !== 10 || rev < 0) refresh();
    const timer = setInterval(() => {
      if (!document.hidden && (page !== 10 || rev < 0 || error)) refresh();
    }, 25000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [page, rev, error]);
  useEffect(() => {
    const change = () => {
      route(location.hash);
      toggle(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => notify(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    document.title = site.brand + " • " + nav[page];
    document.querySelector<HTMLLinkElement>("link[rel=icon]")!.href =
      site.icon || site.logo || "./mark.svg";
    const el = document.documentElement;
    el.style.setProperty("--gold", site.color);
    el.classList.toggle("reduce", reduce);
  }, [site, page, reduce]);
  useEffect(() => {
    const observer = new IntersectionObserver((items) =>
      items.forEach((i) => {
        if (i.isIntersecting) {
          i.target.classList.add("seen");
          observer.unobserve(i.target);
        }
      }),
    );
    document.querySelectorAll(".block").forEach((e) => observer.observe(e));
    return () => observer.disconnect();
  }, [hash, s, rev]);
  const link = (i: number) => (
    <a
      key={i}
      className={page === i ? "active" : ""}
      href={url(i)}
      onClick={() => toggle(false)}
    >
      {nav[i]}
    </a>
  );
  const logo = (
    <a className="brand" href="#/">
      <img src={site.logo || "./mark.svg"} />
      <span>
        {site.brand.split(" ")[0]}
        <em>{site.brand.split(" ").slice(1).join(" ")}</em>
      </span>
    </a>
  );
  const selector = (
    <label className="season">
      <Layers size={16} />
      <select
        aria-label="Mùa giải"
        value={s.id}
        onChange={(e) => {
          select(e.target.value);
          toggle(false);
          if (hash.startsWith("#/doi-tuyen/")) location.hash = url(2);
        }}
      >
        {site.seasons.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </label>
  );
  return (
    <C.Provider value={{ site, s, rev, setData, reduce, notify, select }}>
      <div
        className="shell"
        style={
          site.bg
            ? {
                backgroundImage:
                  "linear-gradient(#080a16c9,#080a16ee),url(" + site.bg + ")",
              }
            : {}
        }
      >
        <header>
          <div className="wrap bar">
            {logo}
            <nav>
              {[0, 1, 2, 3, 4].map(link)}
              <button
                className={page >= 5 && page <= 8 ? "plain active" : "plain"}
                onClick={() => toggle(!menu)}
              >
                Thêm <ChevronDown size={15} />
              </button>
            </nav>
            <div className="row tools">
              {selector}
              <a className="btn sm" href={url(9)}>
                Đăng ký <ArrowUpRight size={17} />
              </a>
              <button
                className="mobile plain"
                aria-label="Menu"
                onClick={() => toggle(!menu)}
              >
                {menu ? <X /> : <Menu />}
              </button>
            </div>
            {menu && (
              <>
                <div className="backdrop" onClick={() => toggle(false)} />
                <div className="menu panel">
                  <div className="mobile">{[0, 1, 2, 3, 4].map(link)}</div>
                  {[5, 6, 7, 8, 9, 10].map(link)}
                </div>
              </>
            )}
          </div>
        </header>
        {error && <div className="warning">{error}</div>}
        {toast && (
          <div role="status" className="toast" onClick={() => notify("")}>
            {toast}
          </div>
        )}
        <main key={page === 10 ? hash : hash + s.id}>
          {page === 0 ? (
            <Home />
          ) : (
            <div className="wrap body">
              <small className="eyebrow">
                {s.name} &nbsp; / &nbsp; Liên Quân Mobile
              </small>
              <h1>{nav[page]}</h1>
              {page === 1 ? (
                <Info />
              ) : page === 2 ? (
                <Teams id={hash.split("/")[2]} />
              ) : page === 3 ? (
                <Schedule />
              ) : page === 4 ? (
                <Ranks />
              ) : page === 5 ? (
                <Bracket />
              ) : page === 6 ? (
                <Rules />
              ) : page === 7 ? (
                <Hall />
              ) : page === 8 ? (
                <Contact />
              ) : page === 9 ? (
                <Register />
              ) : (
                <React.Suspense fallback="Đang mở quản trị…">
                  <Admin />
                </React.Suspense>
              )}
            </div>
          )}
        </main>
        <footer>
          <div className="wrap row between">
            {logo}
            <div className="row">{[6, 7, 8].map(link)}</div>
            <div className="row">
              <button
                className="plain"
                onClick={() => {
                  localStorage.setItem("motion", reduce ? "on" : "off");
                  motion(!reduce);
                }}
              >
                <Activity size={16} />
                {reduce ? "Bật chuyển động" : "Giảm chuyển động"}
              </button>
              <a className="row" href="#/admin">
                <ShieldCheck size={16} />
                Quản trị
              </a>
            </div>
          </div>
        </footer>
      </div>
    </C.Provider>
  );
}
function Counter({ n }: { n: number }) {
  const [v, set] = useState(0),
    { reduce } = useArena();
  useEffect(() => {
    let frame = 0,
      t = performance.now();
    function tick(now: number) {
      const p = Math.min(1, (now - t) / 900);
      set(Math.round(n * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [n]);
  return <b>{reduce ? n : v}</b>;
}
function Countdown() {
  const { s } = useArena(),
    [now, set] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const t = Math.floor((instant(s.start) - now) / 1000);
  if (!(t > 0)) return null;
  return (
    <div className="clock">
      <small className="row">
        <Timer size={16} /> Đếm ngược khai mạc
      </small>
      <div className="row">
        {[
          Math.floor(t / 86400),
          Math.floor(t / 3600) % 24,
          Math.floor(t / 60) % 60,
          t % 60,
        ].map((v, i) => (
          <div key={i}>
            <b>{String(v).padStart(2, "0")}</b>
            {["Ngày", "Giờ", "Phút", "Giây"][i]}
          </div>
        ))}
      </div>
    </div>
  );
}
function Block({
  title,
  to,
  children,
}: {
  title: string;
  to?: number;
  children: React.ReactNode;
}) {
  return (
    <section className="block">
      <div className="row between">
        <h2>{title}</h2>
        {to && (
          <a className="more row" href={url(to)}>
            Xem tất cả <ArrowRight size={16} />
          </a>
        )}
      </div>
      {children}
    </section>
  );
}
function Home() {
  const { site, s, reduce } = useArena(),
    ref = useRef<HTMLDivElement>(null),
    on = (n: number) => !site.hidden.includes(n);
  useEffect(() => {
    const move = () => {
      if (ref.current)
        ref.current.style.transform =
          "translateY(" + (reduce ? 0 : Math.min(scrollY * 0.14, 110)) + "px)";
    };
    move();
    window.addEventListener("scroll", move, { passive: true });
    return () => window.removeEventListener("scroll", move);
  }, [reduce]);
  const list = s.games
      .filter((m) => m.a && m.b)
      .sort((a, b) => a.time.localeCompare(b.time)),
    future = list.filter((m) => m.status === states[0]),
    past = list.filter(winner).reverse(),
    featured = list.find((m) => m.status === states[1]) || future[0] || past[0],
    prev = site.seasons[site.seasons.indexOf(s) + 1];
  const words = site.brand.split(" "),
    stats = [
      s.teams.length,
      s.teams.reduce((a, t) => a + t.players.length, 0),
      s.games.length,
      site.seasons.filter((t) => t.games.length || t.open || t.teams.length)
        .length,
    ];
  return (
    <>
      <section className="hero">
        <div
          ref={ref}
          className="art"
          style={{
            backgroundImage: "url(" + (site.banner || "./arena.webp") + ")",
          }}
        />
        <div className="sparks">
          {Array.from({ length: 28 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37) % 100) + "%",
                animationDelay: -i * 0.7 + "s",
                animationDuration: 5 + (i % 6) + "s",
              }}
            />
          ))}
        </div>
        <div className="wrap heroIn">
          <div className="copy">
            <div className="kicker">
              <i />
              Liên Quân Mobile <span>/</span> {s.name}
            </div>
            <h1
              style={
                {
                  "--len": Math.max(5, ...words.map((w) => w.length)),
                } as React.CSSProperties
              }
            >
              {words[0]}
              <strong>{words.slice(1).join(" ")}</strong>
            </h1>
            <p>{site.slogan}</p>
            {on(10) && s.prize && (
              <div className="prize row">
                <Trophy /> {s.prize}
              </div>
            )}
            <div className="row actions">
              <a href="#/dang-ky" className="btn">
                <UserPlus size={20} />
                Đăng ký tham gia
              </a>
              <a href="#/lich-thi-dau" className="btn outline">
                <CalendarDays size={19} />
                Lịch thi đấu
              </a>
            </div>
          </div>
          {on(9) && s.start && <Countdown />}
        </div>
      </section>
      <div className="wrap home">
        {on(0) && (
          <div className="stats">
            {[Shield, Users, Swords, Trophy].map((Icon, i) => (
              <div className="stat" key={i}>
                <div className="statIcon">
                  <Icon strokeWidth={1.65} />
                </div>
                <div>
                  <Counter n={stats[i]} />
                  <span>
                    {["Đội tham gia", "Tuyển thủ", "Trận đấu", "Mùa giải"][i]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
        {on(1) && featured && (
          <Block title="Trận đấu nổi bật" to={3}>
            <Match m={featured} big />
          </Block>
        )}
        {on(2) && s.teams.length > 0 && (
          <Block title="Đội tuyển nổi bật" to={2}>
            <Teams limit={4} />
          </Block>
        )}
        {on(3) && future.length > 0 && (
          <Block title="Sắp thi đấu" to={3}>
            {future.slice(0, 3).map((m) => (
              <Match key={m.id} m={m} />
            ))}
          </Block>
        )}
        {on(4) && past.length > 0 && (
          <Block title="Kết quả gần nhất" to={3}>
            {past.slice(0, 3).map((m) => (
              <Match key={m.id} m={m} />
            ))}
          </Block>
        )}
        {on(5) && s.games.length > 0 && (
          <Block title="Bảng xếp hạng" to={4}>
            <Ranks short />
          </Block>
        )}
        {on(6) && (
          <Block title="Tổng quan giải đấu" to={1}>
            <Info small />
          </Block>
        )}
        {on(7) && s.news && (
          <Block title="Thông báo mới nhất">
            <p className="panel">{s.news}</p>
          </Block>
        )}
        {on(8) && prev?.champ && (
          <Block title="Nhà vô địch mùa trước" to={7}>
            <Podium t={prev} />
          </Block>
        )}
        {on(11) && site.social.some(Boolean) && (
          <Block title="Kết nối">
            <Contact />
          </Block>
        )}
      </div>
    </>
  );
}
export const bans = [
  "Cho phép dùng lại",
  "Mỗi đội không được dùng lại tướng đã chọn",
  "Cả hai đội không được dùng lại tướng đã chọn",
];
function Info({ small = false }) {
  const { s } = useArena();
  return (
    <>
      <div className="grid info">
        {[Users, Swords, CalendarDays].map((I, i) => (
          <article key={i} className="panel">
            <I />
            <small>
              {["Quy mô", "Thể thức", "Khai mạc · Giờ Việt Nam"][i]}
            </small>
            <h3>
              {[s.size + " đội tuyển", formats[s.format], date(s.start)][i]}
            </h3>
          </article>
        ))}
      </div>
      <p>{s.intro}</p>
      {!small && (
        <div className="panel">
          <h3>{s.name}</h3>
          {s.format === 0 && (
            <p>
              {s.groups} bảng • {s.size / s.groups} đội mỗi bảng • {s.advance}{" "}
              đội đầu mỗi bảng đi tiếp
            </p>
          )}
          <p>
            {s.format !== 2 && "Vòng tròn BO" + s.bo + " "}
            {s.format !== 1 &&
              " · Loại trực tiếp BO" + s.play + " · Chung kết BO" + s.final}
          </p>
          <p>
            Thắng {s.points} điểm, thua {s.loss} điểm. Khi bằng điểm, xét{" "}
            {s.tie ? "số trận thắng, hiệu số" : "hiệu số, số trận thắng"}, số
            ván thắng rồi thứ tự bốc thăm.
          </p>
          <p>
            {bans[s.ban]}
            {s.ban > 0 && s.free
              ? " (trừ ván cuối nếu thi đấu đủ số ván)."
              : ""}
          </p>
          {s.prize && <p>Giải thưởng • {s.prize}</p>}
          <a href="#/dang-ky" className="btn sm">
            {s.open ? "Đăng ký tham gia" : "Thông tin đăng ký"} <ChevronRight />
          </a>
        </div>
      )}
    </>
  );
}
function Rules() {
  const { s } = useArena();
  return (
    <>
      <div className="panel">
        {s.rules.map((r, i) => (
          <div key={i}>
            <h3>
              {i + 1}. {ruleTitles[i]}
            </h3>
            <p>{r}</p>
          </div>
        ))}
      </div>
      <h2>Cấu hình mùa giải</h2>
      <Info />
    </>
  );
}
export const networks = ["Facebook", "TikTok", "YouTube", "Zalo"];
function Contact() {
  const { site } = useArena();
  return (
    <div className="panel">
      {site.contact ||
        (!site.social.some(Boolean) &&
          "Ban tổ chức chưa công bố kênh liên hệ.")}
      <div className="row">
        {site.social.map(
          (v, i) =>
            /^https:\/\//i.test(v) && (
              <a
                className="btn sm outline"
                key={i}
                href={v}
                target="_blank"
                rel="noreferrer"
              >
                {networks[i]} ↗
              </a>
            ),
        )}
      </div>
    </div>
  );
}
export function Logo({ t }: { t?: Team }) {
  return t?.logo ? (
    <img loading="lazy" className="logo" src={t.logo} alt="" />
  ) : (
    <span className="logo fallback">
      <Shield />
      {t?.tag.slice(0, 4) || "?"}
    </span>
  );
}
export function Side({ id }: { id: string }) {
  const { s } = useArena(),
    t = s.teams.find((t) => t.id === id);
  return (
    <a className="side" href={id ? "#/doi-tuyen/" + id : "#/so-do"}>
      <Logo t={t} />
      {t?.name || "Chờ xác định"}
    </a>
  );
}
export function Match({ m, big = false }: { m: Game; big?: boolean }) {
  return (
    <article className={"panel match " + (big ? "big" : "")}>
      <small>
        {m.group} · BO{m.bo} &nbsp; | &nbsp; {date(m.time)}
      </small>
      <div className="duel">
        <Side id={m.a} />
        <b key={m.x + "-" + m.y}>
          {m.status === states[0] ? "VS" : m.x + " : " + m.y}
        </b>
        <Side id={m.b} />
      </div>
      <small className={m.status === states[1] ? "live" : ""}>
        {m.status}
        {m.mvp && " • MVP " + m.mvp}
      </small>
      {m.picture && (
        <details>
          <summary>Ảnh kết quả</summary>
          <img src={m.picture} />
        </details>
      )}
    </article>
  );
}
function Teams({ id, limit }: { id?: string; limit?: number }) {
  const { s, site } = useArena(),
    team = s.teams.find((t) => t.id === id);
  if (!s.teams.length)
    return (
      <Empty>
        Chưa có đội được duyệt. <a href="#/dang-ky">Xem đăng ký</a>
      </Empty>
    );
  function record(t: Team) {
    const g = s.games.filter(
        (m) => winner(m) && (m.a === t.id || m.b === t.id),
      ),
      w = g.filter((m) => winner(m) === t.id).length;
    return (
      w +
      " thắng · " +
      (g.length - w) +
      " thua" +
      (g.length ? " · " + Math.round((w / g.length) * 100) + "% thắng" : "")
    );
  }
  if (team)
    return (
      <>
        <a href="#/doi-tuyen">← Tất cả đội tuyển</a>
        <div className="panel team">
          <Logo t={team} />
          <h2>
            {team.name} · {team.tag}
          </h2>
          {record(team)}
        </div>
        <h2>Đội hình</h2>
        <div className="grid">
          {team.players.map((p, i) => (
            <div className="panel" key={i}>
              {i >= 5 ? "Dự bị" : i + 1} · {p.name} <small>{p.role}</small>
            </div>
          ))}
        </div>
        <h2>Thành tích qua các mùa</h2>
        {site.seasons.map((y) => {
          const t = y.teams.find((t) => norm(t.name) === norm(team.name));
          return (
            t && (
              <p key={y.id}>
                {y.name} ·{" "}
                {y.champ === t.id
                  ? "Vô địch"
                  : y.runner === t.id
                    ? "Á quân"
                    : y.third === t.id
                      ? "Hạng ba"
                      : y.games.filter((m) => winner(m) === t.id).length +
                        " trận thắng"}
              </p>
            )
          );
        })}
        <h2>Lịch thi đấu và kết quả</h2>
        <Schedule team={team.id} />
      </>
    );
  return (
    <div className="grid cards">
      {s.teams.slice(0, limit).map((t) => (
        <a className="team panel" key={t.id} href={"#/doi-tuyen/" + t.id}>
          <Logo t={t} />
          <h3>{t.name}</h3>
          <small>
            {t.tag} · {t.players.length} tuyển thủ
          </small>
          <p>{record(t)}</p>
        </a>
      ))}
    </div>
  );
}
function Schedule({ team = "" }: { team?: string }) {
  const { s } = useArena(),
    [day, D] = useState(""),
    [g, G] = useState(""),
    [t, T] = useState(team);
  const list = s.games
    .filter(
      (m) =>
        (!t || m.a === t || m.b === t) &&
        (!g || m.group === g) &&
        m.time.startsWith(day),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
  return (
    <>
      {!team && (
        <div className="row filters">
          <label>
            Ngày · Giờ Việt Nam
            <input
              type="date"
              value={day}
              onChange={(e) => D(e.target.value)}
            />
          </label>
          <label>
            Vòng đấu
            <select value={g} onChange={(e) => G(e.target.value)}>
              <option value="">Tất cả vòng</option>
              {[...new Set(s.games.map((m) => m.group))].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Đội tuyển
            <select value={t} onChange={(e) => T(e.target.value)}>
              <option value="">Tất cả đội</option>
              {s.teams.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="outline"
            onClick={() => {
              T("");
              G("");
              D("");
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
      )}
      {list.length ? (
        list.map((m) => <Match key={m.id} m={m} />)
      ) : (
        <Empty>
          {s.games.length
            ? "Không có trận phù hợp."
            : "Lịch sẽ xuất hiện sau khi công bố bốc thăm."}
        </Empty>
      )}
    </>
  );
}
export function Ranks({ short = false }) {
  const { s } = useArena();
  if (!s.draw.length) return <Empty>Chưa công bố chia bảng.</Empty>;
  const done = s.games.filter((m) => !m.r).every(winner);
  return (
    <>
      {s.draw.slice(0, short ? 1 : undefined).map((ids, i) => (
        <div className="panel ranks" key={i}>
          <h3>{s.format === 0 ? group(i) : formats[s.format]}</h3>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "#",
                    "Đội tuyển",
                    "Trận",
                    "Thắng",
                    "Thua",
                    "HS",
                    "Điểm",
                  ].map((v) => (
                    <th key={v}>{v}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ranking(s, ids)
                  .slice(0, short ? 4 : undefined)
                  .map((t, j) => (
                    <tr
                      key={t.id + j + t.p}
                      className={
                        s.format === 0
                          ? j < s.advance
                            ? "through"
                            : done
                              ? "out"
                              : "race"
                          : s.format === 2 && t.l
                            ? "out"
                            : ""
                      }
                    >
                      <td>{j + 1}</td>
                      <td>
                        <Side id={t.id} />
                      </td>
                      <td>{t.w + t.l}</td>
                      <td>{t.w}</td>
                      <td>{t.l}</td>
                      <td>
                        {t.d > 0 ? "+" : ""}
                        {t.d}
                      </td>
                      <td>{t.p}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {s.format === 0 && (
            <p>
              <span className="green">
                ● {done ? "Đi tiếp" : "Trong nhóm đi tiếp"}
              </span>{" "}
              &nbsp; {done ? "○ Bị loại" : "🔹 Đang cạnh tranh"}
            </p>
          )}
        </div>
      ))}
    </>
  );
}
export function Full() {
  return (
    <button
      type="button"
      className="outline sm"
      onClick={async (e) => {
        const el = e.currentTarget.parentElement!;
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (el.requestFullscreen) await el.requestFullscreen();
        else el.classList.toggle("expanded");
      }}
    >
      <Maximize size={16} /> Toàn màn hình
    </button>
  );
}
export function Bracket() {
  const { s } = useArena(),
    rounds = [...new Set(s.games.map((m) => m.r))].filter(Boolean);
  if (!rounds.length)
    return (
      <Empty>
        {s.format === 1 ? "Mùa này thi đấu vòng tròn." : "Chưa có nhánh đấu."}
      </Empty>
    );
  return (
    <div className="stage">
      <Full />
      <div className="scroll">
        <div className="bracket">
          {rounds.map((r) => {
            const list = s.games.filter((m) => m.r === r);
            return (
              <div className="round" key={r}>
                <h3>{list[0].group}</h3>
                {list.map((m) => (
                  <div className="pair" key={m.id}>
                    <div className="node">
                      {[m.a, m.b].map((id, i) => (
                        <div
                          className={
                            "row between " +
                            (winner(m)
                              ? winner(m) === id
                                ? "win"
                                : "out"
                              : "")
                          }
                          key={i}
                        >
                          <Side id={id} />
                          <b>{m.status === states[0] ? "–" : i ? m.y : m.x}</b>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
          <div className="cup">
            <Trophy size={56} />
            {s.champ ? name(s, s.champ) : "Vô địch"}
          </div>
        </div>
      </div>
      {s.champ && <Podium t={s} />}
    </div>
  );
}
export function Podium({ t }: { t: Season }) {
  const { reduce } = useArena(),
    team = t.teams.find((x) => x.id === t.champ);
  useEffect(() => {
    if (team && !reduce)
      confetti({
        particleCount: 110,
        spread: 115,
        origin: { y: 0.5 },
        colors: ["#ffe08f", "#fff", "#9471ff"],
      });
  }, [t.champ, reduce]);
  return team ? (
    <div className="panel podium">
      <Crown size={50} />
      <Logo t={team} />
      <small>Nhà vô địch • {t.name}</small>
      <h2>{team.name}</h2>
      {team.players.map((p) => p.name).join(" · ")}
      <p>
        Á quân · {name(t, t.runner)}{" "}
        {t.third && "  |  Hạng ba · " + name(t, t.third)}
      </p>
      {t.mvp && <b>MVP · {t.mvp}</b>}
    </div>
  ) : null;
}
function Hall() {
  const { site } = useArena(),
    list = site.seasons.filter((s) => s.champ),
    wins = list.map((t) => name(t, t.champ));
  return list.length ? (
    <>
      {list.map((t) => (
        <Podium t={t} key={t.id} />
      ))}
      <h2>Số lần vô địch</h2>
      {[...new Set(wins.map(norm))].map((n) => (
        <p className="panel" key={n}>
          {wins.find((v) => norm(v) === n)} ·{" "}
          {wins.filter((v) => norm(v) === n).length} cúp
        </p>
      ))}
    </>
  ) : (
    <Empty>Nhà vô địch đầu tiên sẽ được vinh danh tại đây.</Empty>
  );
}
function Register() {
  const { s, notify } = useArena(),
    [code, set] = useState(""),
    [busy, wait] = useState(false);
  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget),
      v = (k: string) => String(f.get(k) || "").trim();
    wait(true);
    try {
      const e: Entry = {
        id: "",
        season: s.id,
        name: v("name"),
        tag: v("tag"),
        logo: await photo(f.get("logo") as File),
        captain: v("captain"),
        contact: v("contact"),
        status: "pending",
        players: Array.from({ length: 7 }, (_, i) => ({
          name: v("p" + i),
          uid: v("u" + i),
          role: v("r" + i),
        })).filter((p, i) => i < 5 || p.uid || p.name || p.role),
      };
      if (v("website")) throw Error("Đơn không hợp lệ.");
      check(s, e, []);
      set(await join(e));
      window.scrollTo(0, 0);
    } catch (e) {
      notify(message(e));
    } finally {
      wait(false);
    }
  }
  if (code)
    return (
      <div className="panel empty">
        <CheckCircle2 />
        <h2>Đã lưu đơn {local ? "trên máy này" : ""}</h2>
        <p>Hãy giữ mã đăng ký để đối chiếu khi chờ duyệt.</p>
        <h3>{code}</h3>
      </div>
    );
  return (
    <div className="panel">
      <h3>
        {s.name} · Còn {s.size - s.teams.length}/{s.size} suất
      </h3>
      {!s.open || s.teams.length >= s.size ? (
        <>
          <p>
            {s.teams.length === s.size
              ? "Đã đủ đội."
              : "Ban tổ chức chưa mở đăng ký cho mùa này."}
          </p>
          <a className="btn outline" href="#/dieu-le">
            Xem điều lệ <ArrowRight />
          </a>
        </>
      ) : (
        <form onSubmit={submit}>
          <p>
            {local ? "Chế độ cục bộ. Đơn chỉ lưu trong trình duyệt này. " : ""}
            UID và thông tin liên hệ chỉ dành cho ban tổ chức.
          </p>
          <div className="grid two">
            {[
              "Tên đội tuyển",
              "Viết tắt",
              "Tên đội trưởng",
              "Điện thoại hoặc Facebook",
            ].map((v, i) => (
              <label key={v}>
                {v}
                <input
                  required
                  name={["name", "tag", "captain", "contact"][i]}
                  minLength={i === 3 ? 6 : 2}
                  maxLength={[40, 8, 65, 150][i]}
                />
              </label>
            ))}
            <Picture label="Logo đội (nếu có)" id="logo" />
          </div>
          <input hidden name="website" autoComplete="off" />
          <h3>Đội hình thi đấu</h3>
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="players">
              <label>
                {i >= 5 ? "Dự bị " + (i - 4) : "Tuyển thủ " + (i + 1)}
                <input
                  placeholder="Tên trong game"
                  maxLength={40}
                  name={"p" + i}
                  required={i < 5}
                />
              </label>
              <label>
                UID
                <input
                  pattern="[0-9]{4,24}"
                  inputMode="numeric"
                  name={"u" + i}
                  required={i < 5}
                />
              </label>
              <label>
                Vị trí
                <input name={"r" + i} maxLength={32} placeholder="Tùy chọn" />
              </label>
            </div>
          ))}
          <label className="row">
            <input required type="checkbox" />
            Tôi đã đọc và đồng ý với{" "}
            <a target="_blank" href="#/dieu-le">
              điều lệ giải
            </a>
          </label>
          <button disabled={busy}>
            <Send size={17} />
            {busy ? "Đang lưu…" : "Gửi đăng ký"}
          </button>
        </form>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
