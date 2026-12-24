import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { compile } from "sass";

const base =
  readFileSync("src/styles/tokens.css", "utf8") +
  compile("src/styles/globals.scss").css;

async function renderSurface(page: Page, modulePath: string, html: string) {
  const styles = compile(`src/components/${modulePath}.module.scss`).css;
  await page.setContent(
    `<!doctype html><html lang="de"><style>${base + styles}</style><body>${html}</body></html>`,
  );
}

test("public results pair on desktop and keep a lone vacancy readable", async ({
  page,
}) => {
  const job = `<li><article class="card"><h2 class="cardTitle">${"Büroreinigung".repeat(8)}</h2></article></li>`;
  await renderSurface(
    page,
    "public-jobs/public-jobs",
    `<main class="page"><ul class="list">${job + job}</ul><ul class="list">${job}</ul></main>`,
  );
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const layout = await page.evaluate(() => {
      const first = document.querySelector("li:first-child article")!;
      const second = document.querySelector("li + li article")!;
      const single = document.querySelector("li:only-child article")!;
      return {
        paired:
          first.getBoundingClientRect().top ===
          second.getBoundingClientRect().top,
        singleWidth: single.getBoundingClientRect().width,
      };
    });
    expect(layout.paired).toBe(width >= 1024);
    expect(layout.singleWidth).toBeLessThanOrEqual(672);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});

test("job facts stack before the description on small screens", async ({
  page,
}) => {
  await renderSurface(
    page,
    "public-jobs/public-job-detail",
    `<main class="page"><div class="details"><div class="facts">Vorstellungsgespräch</div><div class="body">${"Berlin".repeat(30)}</div></div></main>`,
  );
  for (const width of [320, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const facts = await page.locator(".facts").boundingBox();
    const body = await page.locator(".body").boundingBox();
    if (!facts || !body) throw new Error("Missing job content");
    if (width < 1024)
      expect(facts.y + facts.height).toBeLessThanOrEqual(body.y);
    else expect(facts.x + facts.width).toBeLessThanOrEqual(body.x);
    expect(body.width).toBeLessThanOrEqual(672);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});

test("operator tables scroll by keyboard without moving the page", async ({
  page,
}) => {
  await renderSurface(
    page,
    "internal-verification/internal-verification",
    `
 <nav class="nav"><a href="#">Employers</a></nav>
 <main class="page"><h1 class="heading">Employers</h1>
 <div class="tableWrapper" tabindex="0" role="region" aria-label="Employers">
 <table class="table"><tbody><tr><td>Berlin</td><td>View<span class="srOnly">Example employer</span></td></tr></tbody></table>
 </div></main>`,
  );
  for (const width of [1440, 768, 320]) {
    await page.setViewportSize({ width, height: 800 });
    expect(
      await page.evaluate(
        () =>
          document.querySelector("nav a")!.getBoundingClientRect().left ===
          document.querySelector("h1")!.getBoundingClientRect().left,
      ),
    ).toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  const region = page.getByRole("region");
  await page.getByRole("link").focus();
  await page.keyboard.press("Tab");
  await expect(region).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => region.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollX)).toBe(0);
});
