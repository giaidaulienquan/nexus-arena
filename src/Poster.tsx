import { useState, useRef } from "react";
import { useArena, name, date, message } from "./main";
import { ranking, group, vietnam, winner, type Team } from "./engine";
import { download } from "./db";
const titles = [
  "Mở đăng ký",
  "Bảng đấu",
  "Đối đầu",
  "Lịch thi đấu",
  "Kết quả",
  "Bảng xếp hạng",
  "Chung kết",
  "Nhà vô địch",
];
function image(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(Error("Không thể tải ảnh."));
    i.src = url;
  });
}
export default function Poster() {
  const { s, site, notify } = useArena(),
    [i, I] = useState(0),
    [wide, W] = useState(false),
    [match, M] = useState(""),
    [day, D] = useState(vietnam(Date.now()).slice(0, 10)),
    [page, P] = useState(0),
    [ready, R] = useState(false),
    ref = useRef<HTMLCanvasElement>(null);
  const games = s.games.filter(
      (m) =>
        m.a &&
        m.b &&
        (i !== 4 || winner(m)) &&
        (i !== 6 || m.group === "Chung kết"),
    ),
    m = games.find((x) => x.id === match) || games[0],
    vs = [2, 4, 6].includes(i);
  let rows: { text: string; t?: Team }[] = [];
  if (i === 0)
    rows = [
      { text: s.size + " đội tuyển  /  " + s.name },
      { text: "Khai mạc  •  " + date(s.start) },
      { text: s.prize || site.slogan },
      { text: location.origin + location.pathname },
    ];
  if (i === 1 || i === 5)
    s.draw.forEach((ids, j) => {
      const prefix = s.format === 0 ? group(j) + "    " : "";
      if (i === 5)
        ranking(s, ids).forEach((r, k) =>
          rows.push({
            text:
              prefix +
              (k + 1) +
              ". " +
              name(s, r.id) +
              "    •    " +
              r.p +
              " điểm    /    HS " +
              r.d,
            t: s.teams.find((t) => t.id === r.id),
          }),
        );
      else
        ids.forEach((id) =>
          rows.push({
            text: prefix + name(s, id),
            t: s.teams.find((t) => t.id === id),
          }),
        );
    });
  if (i === 3)
    games
      .filter((g) => g.time.startsWith(day))
      .forEach((g) =>
        rows.push({
          text:
            g.time.slice(11) +
            "    " +
            name(s, g.a) +
            "  /  " +
            name(s, g.b) +
            "   •   BO" +
            g.bo,
        }),
      );
  if (i === 7 && s.champ)
    rows = [
      { text: name(s, s.champ), t: s.teams.find((t) => t.id === s.champ) },
      {
        text: s.teams
          .find((t) => t.id === s.champ)!
          .players.map((p) => p.name)
          .join("   •   "),
      },
    ];
  const pages = Math.ceil(rows.length / 6);
  async function render() {
    try {
      await document.fonts.ready;
      const c = ref.current!,
        ctx = c.getContext("2d")!,
        w = (c.width = wide ? 1920 : 1080),
        h = (c.height = 1080);
      const art = await image(site.banner || "./arena.webp"),
        k = Math.max(w / art.width, h / art.height);
      ctx.drawImage(
        art,
        (w - art.width * k) * 0.65,
        0,
        art.width * k,
        art.height * k,
      );
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#080a1680");
      g.addColorStop(1, "#070815fa");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const gold = site.color;
      function line(
        text: string,
        x: number,
        y: number,
        size: number,
        color = "#fff",
        max = w - 160,
      ) {
        ctx.font = "800 " + size + 'px "Barlow Condensed"';
        ctx.fillStyle = color;
        ctx.fillText(text, x, y, max);
      }
      ctx.drawImage(await image(site.logo || "./mark.svg"), 76, 65, 84, 84);
      line(
        site.brand.toUpperCase() + "   /   " + s.name.toUpperCase(),
        184,
        125,
        46,
        gold,
        w - 260,
      );
      line(titles[i].toUpperCase(), 80, 285, 110);
      ctx.fillStyle = gold;
      ctx.fillRect(80, 322, 158, 8);
      if (vs) {
        ctx.textAlign = "center";
        for (const [j, id] of [m.a, m.b].entries()) {
          const t = s.teams.find((t) => t.id === id)!,
            x = w * (j ? 0.76 : 0.24);
          ctx.drawImage(
            await image(t.logo || "./mark.svg"),
            x - 116,
            445,
            232,
            232,
          );
          line(t.name, x, 770, 68, "white", w * 0.36);
        }
        line(
          i === 4 ? m.x + " : " + m.y : "VS",
          w / 2,
          625,
          120,
          gold,
          w * 0.23,
        );
        line(date(m.time) + "   /   BO" + m.bo, w / 2, 928, 50);
        ctx.textAlign = "left";
      } else {
        let y = 432;
        for (const r of rows.slice(page * 6, page * 6 + 6)) {
          if (r.t?.logo)
            ctx.drawImage(await image(r.t.logo), 80, y - 55, 64, 64);
          line(
            r.text,
            r.t?.logo ? 165 : 80,
            y,
            i === 7 && y === 432 ? 94 : 50,
            y === 432 ? gold : "#fff",
            w - 245,
          );
          y += 100;
        }
      }
      line(
        "LIÊN QUÂN MOBILE   //   " +
          (i === 3 ? day : site.brand.toUpperCase()) +
          (pages > 1 ? "     " + (page + 1) + "/" + pages : ""),
        80,
        1020,
        30,
        gold,
      );
      R(true);
    } catch (e) {
      notify(message(e));
    }
  }
  return (
    <div
      className="panel"
      onChange={() => {
        R(false);
        P(0);
      }}
    >
      <label>
        Mẫu ảnh
        <select
          value={i}
          onChange={(e) => {
            I(+e.target.value);
            M("");
          }}
        >
          {titles.map((t, k) => (
            <option value={k} key={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      {vs && (
        <label>
          Trận
          <select value={m?.id || ""} onChange={(e) => M(e.target.value)}>
            {games.map((g) => (
              <option key={g.id} value={g.id}>
                {name(s, g.a)} – {name(s, g.b)}
              </option>
            ))}
          </select>
        </label>
      )}
      {i === 3 && (
        <input type="date" value={day} onChange={(e) => D(e.target.value)} />
      )}
      <label>
        Tỷ lệ
        <select value={+wide} onChange={(e) => W(!!+e.target.value)}>
          <option value="0">Vuông 1:1</option>
          <option value="1">Ngang 16:9</option>
        </select>
      </label>
      {pages > 1 && (
        <label>
          Trang
          <select
            value={page}
            onChange={(e) => {
              e.stopPropagation();
              R(false);
              P(+e.target.value);
            }}
          >
            {Array.from({ length: pages }, (_, k) => (
              <option value={k} key={k}>
                {k + 1}
              </option>
            ))}
          </select>
        </label>
      )}
      {(vs ? !!m : !!rows.length) ? (
        <button onClick={render}>Xem trước</button>
      ) : (
        <p>Chưa có dữ liệu phù hợp.</p>
      )}
      <canvas hidden={!ready} ref={ref} />
      {ready && (
        <button
          onClick={() =>
            download(
              ref.current!.toDataURL(),
              "arena-" + i + "-" + page + ".png",
            )
          }
        >
          Tải PNG
        </button>
      )}
    </div>
  );
}
