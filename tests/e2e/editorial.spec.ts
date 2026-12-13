import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { Client } from "pg";

test("local editorial desk publishes only reviewed revisions", async ({
  page,
  baseURL,
  browser,
}) => {
  test.setTimeout(120000);
  test.skip(
    process.env.ALLOW_DEV_BYPASS !== "true",
    "Requires a development server with the local staff fixture",
  );
  const database = new URL(process.env.DATABASE_URL!);
  const loopback = ["127.0.0.1", "localhost"];
  if (
    !loopback.includes(database.hostname) ||
    !database.pathname.endsWith("_test") ||
    !baseURL ||
    !loopback.includes(new URL(baseURL).hostname)
  ) {
    throw new Error(
      "Editorial fixtures require a local server and local *_test database",
    );
  }

  const db = new Client({ connectionString: database.toString() });
  await db.connect();
  const id = randomUUID();
  const slug = "editorial-" + id;
  const visitor = await browser.newPage({ javaScriptEnabled: false, baseURL });
  const published = async (text: string) => {
    await visitor.goto("/temples/" + slug);
    await expect(visitor.getByText(text, { exact: true })).toBeVisible();
  };
  const submit = async (name: string, revision: number) => {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(
      page.getByText(new RegExp("revision " + revision + " ·")),
    ).toBeVisible({ timeout: 30000 });
  };
  const edit = async (text: string) => {
    await page.getByLabel("Dossier JSON").fill(
      JSON.stringify({
        claims: [
          {
            kind: "official_record",
            text,
            citations: [
              { title: "Fixture record", url: "https://example.org/record" },
            ],
          },
        ],
      }),
    );
  };

  try {
    await db.query(
      `INSERT INTO places(id,slug,primary_name,geom,state_slug,source_name,source_url,source_license)
        VALUES ($1,$2,$2,ST_SetSRID(ST_Point(78,15),4326),'andhra-pradesh','Fixture','https://example.org','CC0')`,
      [id, slug],
    );
    await page.goto("/admin?q=" + slug);
    await page.getByRole("link", { name: new RegExp(slug) }).click();
    await expect(page.getByLabel("Dossier JSON")).toBeVisible({
      timeout: 45000,
    });
    await edit("First reviewed claim");
    await submit("Save draft", 1);
    await published("No verified history yet.");
    await submit("Mark reviewed", 2);
    await submit("Publish", 3);
    await published("First reviewed claim");
    await edit("Updated reviewed claim");
    await submit("Save draft", 4);
    await published("First reviewed claim");
    await expect(visitor.getByText("Updated reviewed claim")).toHaveCount(0);
    await submit("Mark reviewed", 5);
    await submit("Publish", 6);
    await published("Updated reviewed claim");
    await submit("Unpublish", 7);
    await published("No verified history yet.");
  } finally {
    await visitor.close();
    // Immutable revisions stay in the disposable test DB. Withdraw their pin.
    await db.query("UPDATE places SET status='withdrawn' WHERE id=$1", [id]);
    await db.end();
  }
});
