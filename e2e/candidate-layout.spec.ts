import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { compile } from "sass";

const css = (path: string) => compile("src/" + path + ".scss").css;
const base =
  readFileSync("src/styles/tokens.css", "utf8") + css("styles/globals");
// Keep the nav selectors separate from legacy .header rules in matches.
const header = css("components/candidate-nav/candidate-nav.module").replace(
  /\.([a-zA-Z]\w*)/g,
  ".nav-$1",
);
const nav = `<div class="nav-header"><a class="nav-brand">Klinnova</a><div class="nav-headerActions">
  <nav class="nav-nav">${["Passende Jobs", "Bewerbungen", "Profil", "Konto"].map((label) => `<a class="nav-navLink">${label}</a>`).join("")}</nav>
  <a>Benachrichtigungen</a><button>Arbeitsbereich</button>
</div></div>`;

// Isolate each CSS module, including the shared header after page styles.
for (const [route, modulePath, limit] of [
  ["profile", "app/candidate/profile/profile", 896],
  ["account", "app/candidate/page", 896],
  ["job", "components/candidate-job-detail/candidate-job-detail", 672],
  [
    "confirmation",
    "components/candidate-application-confirmation/application-confirmation",
    672,
  ],
  ["matches", "components/candidate-matches/candidate-matches", 1136],
  [
    "applications",
    "components/candidate-applications/candidate-applications",
    1136,
  ],
] as const) {
  test(`candidate ${route} keeps a full header and responsive content`, async ({
    page,
  }) => {
    const list = route === "matches" || route === "applications";
    const item = '<li><article class="card">Gebäudereinigung</article></li>';
    await page.setContent(
      `<!doctype html><html lang="de"><style>${base + css(modulePath + ".module") + header}</style><main class="page">${nav}<section>${list ? `<ul class="list">${item + item}</ul>` : "Berlin"}</section></main></html>`,
    );
    for (const width of [1440, 1024, 768, 480, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const layout = await page.evaluate(() => {
        const rect = (s: string) =>
          document.querySelector(s)!.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          header: rect(".nav-header").width,
          content: rect("section").width,
          singleRow:
            rect(".nav-brand").bottom > rect("nav").top &&
            rect(".nav-brand").bottom > rect("button").top,
          paired:
            !!document.querySelector("li") &&
            rect("li").top === rect("li+li").top,
        };
      });
      expect(layout.overflow).toBe(false);
      if (width >= 1024) expect(layout.singleRow).toBe(true);
      if (width === 1440) {
        expect(layout.header).toBe(1136);
        expect(layout.content).toBe(limit);
      }
      if (list) expect(layout.paired).toBe(width >= 1024);
    }
  });
}
