import { mkdirSync } from "fs";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error(
    "Instale o Playwright temporariamente: npm i -D playwright && npx playwright install chromium"
  );
  process.exit(1);
}

mkdirSync("docs/screenshots", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 480, height: 900 } });
await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.locator("#modeSelect").screenshot({ path: "docs/screenshots/mode-select.png" });

await page.getByRole("button", { name: "Comprar sem jogar" }).click();
await page.waitForTimeout(600);
await page.locator("#uiModal").screenshot({ path: "docs/screenshots/catalog-root.png" });

await page.getByRole("option", { name: /Lacrados/i }).click();
await page.waitForTimeout(400);
await page.getByRole("option").first().click();
await page.waitForTimeout(500);
await page.locator("#uiModal").screenshot({ path: "docs/screenshots/product-detail.png" });

await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
await page.waitForTimeout(400);
await page.getByRole("option", { name: /Ir ao carrinho/i }).click();
await page.waitForTimeout(500);
await page.locator("#uiModal").screenshot({ path: "docs/screenshots/cart.png" });

await page.goto("http://127.0.0.1:4173/", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await page.getByRole("button", { name: "Explorar a loja" }).click();
await page.waitForTimeout(1500);
await page.locator(".device").screenshot({ path: "docs/screenshots/shop-interact.png" });

await browser.close();
console.log("screenshots ok");
