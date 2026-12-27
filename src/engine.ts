export type Player = { name: string; role: string };
export type Team = {
  id: string;
  name: string;
  tag: string;
  logo: string;
  players: Player[];
};
export type Entry = Omit<Team, "players"> & {
  players: (Player & { uid: string })[];
  publicId?: string;
  season: string;
  captain: string;
  contact: string;
  status: string;
};
export type Game = {
  id: string;
  group: string;
  r: number;
  i: number;
  a: string;
  b: string;
  time: string;
  bo: number;
  status: string;
  x: number;
  y: number;
  mvp?: string;
  picture?: string;
  picks?: Record<string, string[]>;
};
export const states = [
  "Sắp diễn ra",
  "Đang thi đấu",
  "Đã kết thúc",
  "Tạm hoãn",
];
export const formats = [
  "Chia bảng và loại trực tiếp",
  "Vòng tròn",
  "Loại trực tiếp",
];
export const sections = [
  "Thống kê",
  "Trận nổi bật",
  "Đội tuyển",
  "Sắp thi đấu",
  "Kết quả",
  "Xếp hạng",
  "Giới thiệu",
  "Thông báo",
  "Vô địch mùa trước",
  "Đếm ngược",
  "Giải thưởng",
  "Mạng xã hội",
];
export const ruleTitles = [
  "Điều kiện tham gia",
  "Đội hình",
  "Thể thức",
  "Cấm chọn",
  "Tính điểm",
  "Đến muộn",
  "Bỏ trận",
  "Gian lận",
  "Giải thưởng",
];
export const defaultRules = [
  "Đội trưởng đại diện đội đăng ký và chịu trách nhiệm về thông tin đã gửi. Mỗi UID chỉ tham gia một đội trong mùa.",
  "Mỗi đội có 5 thành viên chính thức và tối đa 2 dự bị. Báo trước cho ban tổ chức khi đổi người.",
  "Theo cấu hình mùa giải bên dưới.",
  "Hai đội đối chiếu lịch sử chọn tướng sau mỗi ván.",
  "Xếp theo tổng điểm, sau đó theo các tiêu chí đã công bố.",
  "Có mặt trước giờ thi đấu 15 phút. Đến muộn quá 10 phút có thể bị xử thua.",
  "Đội tự ý bỏ trận bị xử thua trắng.",
  "Cấm dùng phần mềm can thiệp, thi đấu hộ hoặc dàn xếp kết quả. Vi phạm có thể bị loại.",
  "Ban tổ chức công bố cơ cấu giải thưởng trước khi khai mạc.",
];
export function season(name: string) {
  return {
    id: "s1",
    name,
    size: 8,
    open: false,
    format: 0,
    groups: 2,
    advance: 2,
    bo: 3,
    play: 5,
    final: 7,
    points: 3,
    loss: 0,
    tie: 0,
    gap: 60,
    start: "",
    prize: "",
    mvp: "",
    third: "",
    champ: "",
    runner: "",
    intro:
      "Sân chơi Liên Quân Mobile dành cho các đội tuyển cộng đồng. Tập hợp đồng đội, chinh phục từng vòng đấu và ghi tên vào đại sảnh danh vọng.",
    news: "",
    ban: 1,
    free: true,
    rules: [...defaultRules],
    teams: [] as Team[],
    draw: [] as string[][],
    games: [] as Game[],
  };
}
export type Season = ReturnType<typeof season>;
export const initial = {
  brand: "Nexus Arena",
  logo: "",
  icon: "",
  banner: "",
  bg: "",
  color: "#ffcf60",
  slogan: "Bản lĩnh hội tụ. Vinh quang gọi tên.",
  contact: "",
  social: ["", "", "", ""],
  hidden: [] as number[],
  active: "s1",
  seasons: [season("Mùa 01")],
};
export type Site = typeof initial;
export const group = (i: number) => "Bảng " + String.fromCharCode(65 + i);
export const round = (n: number) =>
  n === 2
    ? "Chung kết"
    : n === 4
      ? "Bán kết"
      : n === 8
        ? "Tứ kết"
        : "Vòng " + n + " đội";
export function vietnam(t: number) {
  return new Date(t + 7 * 36e5).toISOString().slice(0, 16);
}
export const instant = (t: string) => Date.parse(t + ":00+07:00");
export function ranking(s: Season, ids: string[]) {
  let rows = ids.map((id) => {
    let w = 0,
      l = 0,
      d = 0,
      f = 0;
    for (const m of s.games)
      if (
        m.status === states[2] &&
        (m.a === id || m.b === id) &&
        (s.format === 2 || !m.r)
      ) {
        const n = (m.x - m.y) * (m.a === id ? 1 : -1);
        n > 0 ? w++ : l++;
        d += n;
        f += m.a === id ? m.x : m.y;
      }
    return { id, w, l, d, f, p: w * s.points + l * s.loss };
  });
  return rows.sort(
    (a, b) =>
      b.p - a.p ||
      (s.tie ? b.w - a.w : b.d - a.d) ||
      b.d - a.d ||
      b.w - a.w ||
      b.f - a.f ||
      ids.indexOf(a.id) - ids.indexOf(b.id),
  );
}
export function validate(s: Season) {
  if (!s.start || !Number.isFinite(instant(s.start)))
    throw Error("Hãy chọn ngày giờ khai mạc.");
  if (
    s.format === 0 &&
    (s.groups > s.size / 2 ||
      s.advance > s.size / s.groups ||
      s.advance < 1 ||
      (s.advance & (s.advance - 1)) !== 0)
  )
    throw Error(
      "Kiểm tra số bảng và số đội đi tiếp. Tổng số đội đi tiếp cần là lũy thừa của 2.",
    );
}
export function draw(s: Season, random: boolean) {
  const ids = s.teams.map((t) => t.id);
  if (random)
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  const n = s.format === 0 ? s.groups : 1;
  return Array.from({ length: n }, (_, i) =>
    ids.slice((i * ids.length) / n, ((i + 1) * ids.length) / n),
  );
}
function create(
  s: Season,
  a: string,
  b: string,
  label: string,
  r: number,
  i: number,
  bo: number,
): Game {
  const m = {
    id: "m" + s.games.length,
    group: label,
    r,
    i,
    a,
    b,
    time: vietnam(instant(s.start) + s.gap * 60000 * s.games.length),
    bo,
    status: states[0],
    x: 0,
    y: 0,
  };
  s.games.push(m);
  return m;
}
export function schedule(s: Season, g: string[][]) {
  validate(s);
  if (
    s.games.length ||
    g.flat().length !== s.size ||
    new Set(g.flat()).size !== s.size ||
    s.teams.some((t) => !g.flat().includes(t.id))
  )
    throw Error("Cần đủ đội và chưa có lịch thi đấu.");
  s.open = false;
  s.draw = g;
  if (s.format !== 2) {
    const pools = g.map((p) => [...p]),
      n = pools[0].length;
    for (let k = 0; k < n - 1; k++)
      pools.forEach((p, i) => {
        for (let j = 0; j < n / 2; j++)
          create(
            s,
            p[j],
            p[n - j - 1],
            s.format ? "Vòng tròn" : group(i),
            0,
            k,
            s.bo,
          );
        p.splice(1, 0, p.pop()!);
      });
  }
  if (s.format !== 1) {
    let n = s.format === 0 ? s.groups * s.advance : s.size;
    for (let r = 1; n > 1; r++, n /= 2)
      for (let i = 0; i < n / 2; i++)
        create(s, "", "", round(n), r, i, n === 2 ? s.final : s.play);
  }
  progress(s);
}
export const winner = (m: Game) =>
  m.status === states[2] ? (m.x > m.y ? m.a : m.b) : "";
export function progress(s: Season) {
  if (!s.games.length) return;
  const completed = s.games.filter((m) => !m.r).every(winner);
  let seeds: string[] = [];
  if (s.format === 1) {
    const [a, b, c] = ranking(s, s.draw[0]);
    s.champ = completed ? a.id : "";
    s.runner = completed ? b.id : "";
    s.third = completed ? c.id : "";
    return;
  }
  if (s.format === 2) seeds = s.draw[0];
  else if (completed) {
    let p = s.draw.map((ids) =>
      ranking(s, ids)
        .slice(0, s.advance)
        .map((x) => x.id),
    );
    for (let k = 0; k < p.length; k += 2)
      for (let i = 0; i < s.advance; i++)
        seeds.push(p[k][i], p[k + 1][s.advance - 1 - i]);
  }
  for (let r = 1; ; r++) {
    const ms = s.games.filter((m) => m.r === r);
    if (!ms.length) break;
    ms.forEach((m, i) => {
      const a = seeds[2 * i] || "",
        b = seeds[2 * i + 1] || "";
      if (a !== m.a || b !== m.b) {
        if (
          m.status === states[2] ||
          m.status === states[1] ||
          Object.keys(m.picks || {}).length
        )
          throw Error(
            "Hãy đặt lại kết quả và xóa lịch sử chọn tướng của vòng sau trước khi đổi đội.",
          );
        Object.assign(m, { a, b, x: 0, y: 0, mvp: "", picture: "" });
      }
    });
    seeds = ms.map(winner);
  }
  const last = s.games.at(-1)!;
  s.champ = winner(last);
  s.runner = s.champ ? (last.a === s.champ ? last.b : last.a) : "";
}
export function score(s: Season, m: Game) {
  const max = (m.bo + 1) / 2;
  if ((m.status === states[2] || m.status === states[1]) && (!m.a || !m.b))
    throw Error("Chưa xác định đủ hai đội.");
  if (m.status === states[0]) m.x = m.y = 0;
  if (
    ![m.x, m.y].every((v) => Number.isInteger(v) && v >= 0 && v <= max) ||
    Math.min(m.x, m.y) >= max ||
    (m.status === states[2]) !== (Math.max(m.x, m.y) === max)
  )
    throw Error(
      "Tỷ số không hợp lệ. Đội thắng BO" + m.bo + " cần thắng " + max + " ván.",
    );
  progress(s);
}
export function publicTeam(e: Entry): Team {
  return {
    id: e.publicId || e.id,
    name: e.name,
    tag: e.tag,
    logo: e.logo,
    players: e.players.map(({ name, role }) => ({ name, role })),
  };
}
export const norm = (v: string) => v.trim().replace(/\s+/g, " ").toLowerCase();
export function check(s: Season, e: Entry, all: Entry[]) {
  if (!s.open || s.games.length || s.teams.length >= s.size)
    throw Error("Đăng ký đã đóng hoặc đã đủ đội.");
  const used = all.filter((t) => t.season === s.id && t.status !== "rejected");
  if (used.some((t) => norm(t.name) === norm(e.name)))
    throw Error("Tên đội đã đăng ký trong mùa này.");
  const u = e.players.map((p) => p.uid);
  if (
    new Set(u).size !== u.length ||
    used.some((t) => t.players.some((p) => u.includes(p.uid)))
  )
    throw Error("UID bị trùng trong đội hoặc trong mùa giải.");
  if (
    !e.captain ||
    !e.contact ||
    !e.name ||
    !e.tag ||
    e.players.length < 5 ||
    e.players.length > 7 ||
    e.players.some((p) => !p.name || !/^\d{4,24}$/.test(p.uid))
  )
    throw Error("Kiểm tra tên đội, liên hệ, tên và UID của từng tuyển thủ.");
}
export function violations(s: Season, m: Game) {
  const seen = [new Set<string>(), new Set<string>()],
    warnings: string[] = [];
  for (let i = 1; i <= m.bo; i++) {
    const used = new Set<string>();
    m.picks?.[i]?.forEach((line, j) => {
      for (const name of line.split(",").map(norm).filter(Boolean)) {
        if (
          used.has(name) ||
          (s.ban &&
            !(s.free && i === m.bo) &&
            seen[s.ban === 2 ? 0 : j].has(name))
        )
          warnings.push("Ván " + i + " · " + name + " đã được chọn");
        used.add(name);
        seen[s.ban === 2 ? 0 : j].add(name);
      }
    });
  }
  return warnings;
}
