import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { compile } from "sass";

// Render one surface at a time so unscoped module selectors cannot leak
// between fixtures. This also covers transient loading and operator states
// without writing to a database or depending on network timing.
const base =
  readFileSync("src/styles/tokens.css", "utf8") +
  compile("src/styles/globals.scss").css;

async function fixture(
  page: Page,
  width: number,
  modules: string[],
  markup: string,
) {
  const styles = modules.map(
    (name) => compile("src/components/" + name + ".module.scss").css,
  );
  await page.setViewportSize({ width, height: 400 });
  await page.setContent(
    `<!doctype html><html lang="de"><style>${[base, ...styles].join("\n")}</style><body>${markup}</body></html>`,
  );
}

test("employer links fit without clipping or overlapping a count badge", async ({
  page,
}) => {
  await fixture(
    page,
    320,
    [
      "employer-vacancies/employer-vacancies",
      "employer-vacancies/employer-vacancy-page-header",
    ],
    `
    <main class="page"><nav class="primaryNav"><ul class="appNav">
      <li><a class="appNavLink" href="#">Start</a></li>
      <li><a class="appNavLink" href="#">Stellen</a></li>
      <li><a class="appNavLink" href="#">Bewerbungen <span class="navBadge">99</span></a></li>
      <li><a class="appNavLink" href="#">Verifizierung</a></li>
    </ul></nav></main>`,
  );
  const fits = await page.locator("nav").evaluate((nav) => {
    const bounds = nav.getBoundingClientRect();
    const boxes = Array.from(nav.querySelectorAll("a"), (link) =>
      link.getBoundingClientRect(),
    );
    return boxes.every(
      (box, i) =>
        box.left >= bounds.left &&
        box.right <= bounds.right &&
        boxes
          .slice(i + 1)
          .every((other) => box.right <= other.left || box.bottom <= other.top),
    );
  });
  expect(fits).toBe(true);
});

test("operator details wrap long website values inside the panel", async ({
  page,
}) => {
  await fixture(
    page,
    320,
    ["internal-verification/internal-verification"],
    `
    <main class="page"><section class="panel"><dl class="detailList">
      <dt>Website</dt><dd>https://berliner-gebaeudeservice.example</dd>
      <dt>Onboarding complete</dt><dd>Yes</dd>
    </dl></section></main>`,
  );
  expect(
    await page
      .locator("dd")
      .first()
      .evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.getBoundingClientRect().right <=
            el.closest("section")!.getBoundingClientRect().right,
      ),
  ).toBe(true);
});

test("preferences fit a short viewport with room for bottom clearance", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await fixture(
    page,
    640,
    ["theme/floating-appearance-control"],
    `
    <div class="root" style="--interface-preferences-bottom-clearance:48px">
      <section class="panel" role="dialog"><h2>Interface preferences</h2>
      <div style="height:360px"></div><button>Dark</button></section>
      <button class="trigger">Preferences</button>
    </div>`,
  );
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await dialog.getByRole("button").focus();
  await expect(dialog.getByRole("button")).toBeInViewport({ ratio: 1 });
});

test("language controls leave space for the selected proficiency at 480px", async ({
  page,
}) => {
  await fixture(
    page,
    480,
    ["employer-vacancies/employer-vacancies"],
    `
    <main class="page"><fieldset class="fieldset"><div class="languageRow">
      <label class="field">Sprache<select class="select"><option>Deutsch</option></select></label>
      <label class="field">Mindestkenntnisse<select class="select"><option>Grundkenntnisse</option></select></label>
      <button class="button">Entfernen</button>
    </div></fieldset></main>`,
  );
  const fits = await page
    .getByRole("combobox")
    .last()
    .evaluate((select) => {
      const natural = select.cloneNode(true) as HTMLSelectElement;
      natural.style.width = "max-content";
      select.after(natural);
      const fits = select.clientWidth >= natural.clientWidth;
      natural.remove();
      return fits;
    });
  expect(fits).toBe(true);
});

test("all six employer application columns fit at the desktop breakpoint", async ({
  page,
}) => {
  await fixture(
    page,
    1024,
    ["employer-applications/employer-applications"],
    `
    <main class="page"><section class="section" data-priority="primary"><ul class="list">
      <li class="listItem"><div style="width:55%"></div><div style="width:70%"></div>
        <div style="width:min(100%,22rem)"></div><div style="width:10rem"></div>
        <div style="width:6rem"></div><div class="actions"><div style="width:6rem"></div></div></li>
      <li class="listItem"><h3 class="listTitle">Sample</h3><p class="vacancyTitle">Beispiel</p>
        <p class="facts">Berlin</p><p class="timestamp">Gestern</p>
        <span class="statusBadge">Eingegangen</span><div class="actions"><a class="linkButton">Prüfen</a></div></li>
    </ul></section></main>`,
  );
  for (const row of await page.locator(".listItem").all()) {
    expect(
      await row.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          getComputedStyle(el).gridTemplateRows.split(" ").length === 1,
      ),
    ).toBe(true);
  }
});

test("employer navigation shares the desktop row and clears utilities on tablets", async ({
  page,
}) => {
  await fixture(
    page,
    1024,
    [
      "employer-vacancies/employer-vacancies",
      "employer-vacancies/employer-vacancy-page-header",
    ],
    `
    <main class="page"><div class="header">
      <div class="topRow"><a class="brand">Klinnova</a><div class="utilities">
        <a class="notificationLink">Benachrichtigungen</a><button>Arbeitgeber</button><button>Abmelden</button>
      </div></div>
      <nav class="primaryNav"><ul class="appNav">
        <li><a class="appNavLink">Start</a></li><li><a class="appNavLink">Stellen</a></li>
        <li><a class="appNavLink">Bewerbungen <span class="navBadge">99</span></a></li>
        <li><a class="appNavLink">Verifizierung</a></li>
      </ul></nav>
    </div></main>`,
  );
  for (const width of [480, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const result = await page.evaluate(() => {
      const nav = document.querySelector("nav")!.getBoundingClientRect();
      const utilities = document
        .querySelector(".utilities")!
        .getBoundingClientRect();
      const header = document.querySelector(".header")!.getBoundingClientRect();
      return {
        sameRow: nav.top < utilities.bottom && nav.bottom > utilities.top,
        inside: nav.left >= header.left && nav.right <= header.right,
      };
    });
    expect(result.inside).toBe(true);
    expect(result.sameRow).toBe(width >= 1024);
  }
});

test("employer onboarding keeps a readable form under the wide header", async ({
  page,
}) => {
  await fixture(
    page,
    1440,
    ["employer-onboarding/employer-onboarding"],
    `
    <main class="page"><div class="header"><a>Klinnova</a><div class="headerActions"><button>Arbeitgeber</button><button>Abmelden</button></div></div>
    <form class="form"><label>Organisationsname<input class="input"></label></form></main>`,
  );
  const header = await page.locator(".header").boundingBox();
  const form = await page.locator("form").boundingBox();
  expect(header?.width).toBe(1136);
  expect(form?.width).toBe(576);
});
