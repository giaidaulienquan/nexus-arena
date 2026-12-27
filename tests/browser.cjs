const pw = require("playwright-core"),
  assert = require("assert");
(async () => {
  const b = await pw.chromium.launch({ channel: "chrome", headless: true });
  const p = await b.newPage({ viewport: { width: 1366, height: 850 } });
  p.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(6000);
  const go = async (route) => {
    await p.goto("http://localhost:5178/#/" + route);
    await p.waitForTimeout(130);
  };
  const f = (n) => p.locator('[name="' + n + '"]'),
    button = async (n) => {
      await p.getByRole("button", { name: n, exact: true }).first().click();
      await p.waitForTimeout(140);
    },
    tab = async (n) => {
      await p.locator("aside button").nth(n).click();
      await p.waitForTimeout(90);
    };
  try {
    await go("admin");
    await tab(1);
    await f("new").fill("Mùa thử");
    await button("Tạo mùa");
    await f("start").fill("2028-01-11T18:00");
    await button("Lưu thay đổi");
    await tab(0);
    await button("Mở đăng ký");
    for (let k = 0; k < 8; k++) {
      await go("");
      await go("dang-ky");
      for (let [n, v] of Object.entries({
        name: [
          "Hổ Xám",
          "Đại Bàng",
          "Lửa Đỏ",
          "Đêm Tím",
          "Sóng Thần",
          "Tia Sét",
          "Đại Dương",
          "Hắc Long",
        ][k],
        tag: "HQ" + k,
        captain: "Thử nghiệm",
        contact: "PRIVATE-TEST",
      }))
        await f(n).fill(v);
      for (let i = 0; i < 5; i++) {
        await f("p" + i).fill("Tuyển thủ " + i);
        await f("u" + i).fill("10000" + k + i);
      }
      await p.locator("input[type=checkbox]").check();
      await button("Gửi đăng ký");
      await p.getByText("Đã lưu đơn", { exact: false }).waitFor();
    }
    console.log("saved 8 entries");
    await p.reload();
    await go("admin");
    await tab(2);
    for (let k = 0; k < 8; k++) await button("Duyệt đội");
    await tab(4);
    await button("Bốc thăm ngẫu nhiên");
    await button("Công bố và tạo lịch");
    await tab(9);
    await p
      .getByPlaceholder(/Tên tướng/)
      .first()
      .fill("A, B");
    await p.locator(".workspace select").last().selectOption("2");
    await p
      .getByPlaceholder(/Tên tướng/)
      .first()
      .fill("A, C");
    await p.getByText(/đã được chọn/).waitFor();
    await button("Lưu lựa chọn");
    await tab(6);
    assert.equal(
      await p.locator(".workspace select").first().locator("option").count(),
      15,
    );
    for (let i = 0; i < 15; i++) {
      await p
        .locator(".workspace select")
        .first()
        .selectOption("m" + i);
      await f("x").fill(i < 12 ? "2" : i === 14 ? "4" : "3");
      await f("y").fill("1");
      await button("Xác nhận kết quả");
      assert(
        (
          await p
            .locator(".workspace select")
            .first()
            .locator("option:checked")
            .innerText()
        ).includes("Đã kết thúc"),
        "match " + i,
      );
    }
    console.log("15 matches finished");
    await tab(15);
    await button("Xem trước");
    await p.locator("canvas:visible").first().waitFor();
    let d = p.waitForEvent("download");
    await button("Tải PNG");
    console.log("export", (await d).suggestedFilename());
    await tab(14);
    d = p.waitForEvent("download");
    await button("Tải bản sao JSON");
    const backup = JSON.parse(
      require("fs").readFileSync(await (await d).path()),
    );
    assert(!JSON.stringify(backup.site).includes("PRIVATE-TEST"));
    assert(backup.site.seasons[0].champ);
    console.log(
      "champion, backup",
      backup.site.seasons.length,
      backup.entries.length,
    );
    await go("vinh-danh");
    await p.reload();
    await p.locator(".podium").waitFor();
    for (const width of [1366, 390]) {
      await p.setViewportSize({ width, height: 840 });
      for (const page of [
        "",
        "doi-tuyen",
        "lich-thi-dau",
        "xep-hang",
        "so-do",
        "giai-dau",
        "dieu-le",
        "vinh-danh",
        "lien-he",
        "dang-ky",
        "admin",
      ]) {
        await go(page);
        if (
          await p.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth + 1,
          )
        )
          console.log("OVERFLOW", page, width);
        if (["so-do", "xep-hang", "vinh-danh"].includes(page)) {
          await p.waitForTimeout(520);
          await p.screenshot({ path: page + width + ".png" });
        }
      }
    }
    console.log("PASS");
  } catch (e) {
    console.log(
      e.message,
      (await p.locator("body").innerText()).slice(0, 1200),
    );
    process.exitCode = 1;
  }
  await b.close();
})();
