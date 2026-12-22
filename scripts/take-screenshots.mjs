import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'http://localhost:3000';
const OUT_DIR = path.join(process.cwd(), 'docs', 'screenshots');
const PASSWORD = process.env.DEMO_PASSWORD || 'Sakhinex#24ca684fee1f9A';

fs.mkdirSync(OUT_DIR, { recursive: true });

function slugify(text) {
  return (text || 'tab')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 35) || 'tab';
}

async function capture(page, filename) {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1000);
  await page.screenshot({
    path: path.join(OUT_DIR, filename),
    fullPage: true,
    animations: 'disabled',
  });
  console.log(`Saved ${filename} (URL: ${page.url()})`);
}

async function loginViaApi(page, email, password) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
  const res = await page.evaluate(
    async ({ email, password }) => {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      return { ok: r.ok, status: r.status };
    },
    { email, password }
  );
  if (!res.ok) {
    console.error(`LOGIN FAILED for ${email}: HTTP ${res.status}`);
    return false;
  }
  console.log(`Logged in as ${email} (HTTP ${res.status})`);
  return true;
}

async function captureDashboardTabs(page, prefix) {
  // Always save the initial view first
  await capture(page, `${prefix}-00-overview.png`);

  // Collect sidebar/tab button labels (skip Logout / Sign out)
  const tabLabels = await page.evaluate(() => {
    const selectors = [
      'aside button',
      'aside a',
      'nav[aria-label] button',
      '[role="tab"]',
      'main nav button',
    ];
    const seen = new Set();
    const out = [];
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
        if (
          text &&
          text.length <= 40 &&
          !/^(logout|log out|sign out|menu|close|notifications?)$/i.test(text) &&
          !seen.has(text)
        ) {
          seen.add(text);
          out.push(text);
        }
      }
    }
    return out;
  });

  let idx = 1;
  for (const label of tabLabels) {
    const target = page
      .locator('aside button, aside a, nav[aria-label] button, [role="tab"], main nav button')
      .filter({ hasText: label })
      .first();

    const isVisible = await target.isVisible().catch(() => false);
    if (!isVisible) continue;

    await target.click().catch(() => {});
    await page.waitForTimeout(900);
    await capture(page, `${prefix}-${String(idx).padStart(2, '0')}-${slugify(label)}.png`);
    idx++;
  }
}

async function main() {
  const browser = await chromium.launch();

  try {
    const roles = [
      { email: 'student@sakhinex.com', route: '/dashboard/student', prefix: 'student' },
      { email: 'recruiter@nexacloud.com', route: '/dashboard/recruiter', prefix: 'recruiter' },
      { email: 'coordinator@sakhinex.com', route: '/dashboard/coordinator', prefix: 'coordinator' },
      { email: 'admin@sakhinex.com', route: '/dashboard/admin', prefix: 'admin' },
    ];

    for (const r of roles) {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 2,
      });
      const p = await ctx.newPage();
      const loggedIn = await loginViaApi(p, r.email, PASSWORD);
      if (loggedIn) {
        await p.goto(`${BASE_URL}${r.route}`, { waitUntil: 'networkidle' });
        await p.waitForTimeout(1000);
        await captureDashboardTabs(p, r.prefix);
      }
      await ctx.close();
    }

    console.log('Done! All dashboard tabs saved to docs/screenshots/');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
