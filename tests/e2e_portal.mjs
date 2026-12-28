#!/usr/bin/env node
/**
 * E2E Verification + Visual Screenshots for Pet Center Marília Portal
 * Uses real headless Chrome over CDP (via taste-skill's zero-dep cdp.mjs).
 */
import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { Browser, sleep } from '/home/vinicius/.gemini/config/skills/taste-skill/scripts/lib/cdp.mjs';

const ROOT = resolve('/home/vinicius/temp/petcenter-laudos');
const OUT_DIR = join(ROOT, '.taste-skill', 'e2e');
const BASE_URL = 'http://127.0.0.1:4173';
const PORT = 4173;

mkdirSync(OUT_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await sleep(250);
  }
  throw new Error(`Preview server did not respond at ${url} within ${timeoutMs}ms`);
}

function startPreviewServer() {
  const proc = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
    cwd: ROOT,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return proc;
}

async function waitForCondition(page, predicateExpr, timeoutMs = 8000, label = 'condition') {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const ok = await page.eval(predicateExpr);
    if (ok) return true;
    await sleep(150);
  }
  throw new Error(`Timeout waiting for ${label}`);
}

async function setReactInputValue(page, selector, value) {
  await page.eval(
    ({ sel, val }) => {
      const el = document.querySelector(sel);
      if (!el) throw new Error('Input not found: ' + sel);
      const proto = el.tagName === 'TEXTAREA'
        ? window.HTMLTextAreaElement.prototype
        : el.tagName === 'SELECT'
          ? window.HTMLSelectElement.prototype
          : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) setter.call(el, val);
      else el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    },
    { sel: selector, val: value }
  );
}

async function clickByText(page, selector, textMatch) {
  const clicked = await page.eval(
    ({ sel, txt }) => {
      const els = [...document.querySelectorAll(sel)];
      const target = els.find((e) => (e.textContent || '').trim().includes(txt));
      if (!target) return false;
      target.scrollIntoView({ block: 'center' });
      target.click();
      return true;
    },
    { sel: selector, txt: textMatch }
  );
  if (!clicked) throw new Error(`Could not find "${textMatch}" matching "${selector}"`);
}

async function checkAllImagesLoaded(page) {
  return page.eval(() => {
    const imgs = [...document.querySelectorAll('img')];
    const broken = imgs
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => ({ src: img.getAttribute('src'), alt: img.getAttribute('alt') }));
    return { total: imgs.length, broken };
  });
}

const results = [];
const screenshots = [];
const consoleErrors = [];
const networkErrors = [];

function recordFlow(name, passed, details) {
  results.push({ name, passed, details });
  console.log(`${passed ? 'PASS' : 'FAIL'} | ${name}: ${details}`);
}

const serverProc = startPreviewServer();
let browser;

try {
  await waitForServer(BASE_URL);
  browser = await Browser.launch({ width: 1440, height: 900 });
  const page = await browser.newPage({ width: 1440, height: 900 });

  await page.send('Log.enable');
  await page.send('Network.enable');

  browser.on(page.sessionId, 'Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') {
      const text = (p.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
      consoleErrors.push(`console.error: ${text}`);
    }
  });
  browser.on(page.sessionId, 'Log.entryAdded', (p) => {
    if (p.entry?.level === 'error') {
      consoleErrors.push(`log.error: ${p.entry.text} (${p.entry.url || ''})`);
    }
  });
  browser.on(page.sessionId, 'Network.loadingFailed', (p) => {
    if (!p.canceled) {
      networkErrors.push(`network.failed: ${p.errorText} (${p.type})`);
    }
  });

  // =========================================================================
  // FLOW A: Home Desktop (1440x900) + QuickBookingWidget + Mobile (390x844)
  // =========================================================================
  try {
    await page.goto(`${BASE_URL}/#/`, { settleMs: 1200 });
    await waitForCondition(page, `!!document.querySelector('h1')`, 6000, 'Home h1');

    const homeCheck = await page.eval(() => {
      const h1 = document.querySelector('h1')?.textContent?.trim() || '';
      const logo = [...document.querySelectorAll('img')].find((i) =>
        (i.getAttribute('src') || '').includes('logo-petcenter')
      );
      return {
        h1,
        logoLoaded: !!(logo && logo.complete && logo.naturalWidth > 0),
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 2,
      };
    });
    const imgsA = await checkAllImagesLoaded(page);

    // Interact with QuickBookingWidget
    await clickByText(page, '.qb-option', 'Exame Laboratorial');
    await setReactInputValue(page, '#qb-pet-name', 'Bento');
    await sleep(250);

    const waHref = await page.eval(() => {
      const link = document.querySelector('.qb-widget a[href*="wa.me"]');
      return link ? link.getAttribute('href') : '';
    });

    const waValid =
      waHref.startsWith('https://wa.me/5514991943623') &&
      waHref.includes('Bento') &&
      decodeURIComponent(waHref).includes('Exame Laboratorial');

    const desktopShot = join(OUT_DIR, 'home-desktop.png');
    await page.screenshot({ path: desktopShot, format: 'png', fullPage: true });
    screenshots.push(desktopShot);

    // Mobile 390x844
    await page.setViewport({ width: 390, height: 844, mobile: true });
    await sleep(600);
    const mobileOverflow = await page.eval(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    const mobileShot = join(OUT_DIR, 'home-mobile.png');
    await page.screenshot({ path: mobileShot, format: 'png', fullPage: true });
    screenshots.push(mobileShot);

    // Restore desktop viewport
    await page.setViewport({ width: 1440, height: 900, mobile: false });
    await sleep(300);

    const ok =
      homeCheck.h1.length > 0 &&
      homeCheck.logoLoaded &&
      imgsA.broken.length === 0 &&
      waValid &&
      !homeCheck.overflowX &&
      !mobileOverflow;

    recordFlow(
      'Flow A (Home Desktop & Mobile + QuickBookingWidget)',
      ok,
      `h1="${homeCheck.h1.slice(0, 40)}...", imgs=${imgsA.total} (broken=${imgsA.broken.length}), waValid=${waValid}, desktopOverflow=${homeCheck.overflowX}, mobileOverflow=${mobileOverflow}`
    );
  } catch (err) {
    recordFlow('Flow A (Home Desktop & Mobile + QuickBookingWidget)', false, err.message);
  }

  // =========================================================================
  // FLOW B: Public Report A4 (#/laudo/PCM-2026-0146)
  // =========================================================================
  try {
    await page.eval(() => { window.location.hash = '#/laudo/PCM-2026-0146'; });
    await sleep(700);
    await waitForCondition(
      page,
      `document.body.innerText.includes('Thor') && document.body.innerText.includes('PCM-2026-0146')`,
      6000,
      'Public report PCM-2026-0146'
    );

    const reportCheck = await page.eval(() => {
      const text = document.body.innerText;
      const logo = [...document.querySelectorAll('img')].find((i) =>
        (i.getAttribute('src') || '').includes('logo-petcenter')
      );
      const rows = document.querySelectorAll('table tbody tr').length;
      const hasSig = text.includes('CRMV');
      return {
        logoLoaded: !!(logo && logo.complete && logo.naturalWidth > 0),
        hasThor: text.includes('Thor'),
        hasProtocol: text.includes('PCM-2026-0146'),
        tableRows: rows,
        hasSig,
      };
    });
    const imgsB = await checkAllImagesLoaded(page);

    const shotB = join(OUT_DIR, 'report-a4.png');
    await page.screenshot({ path: shotB, format: 'png', fullPage: true });
    screenshots.push(shotB);

    const ok =
      reportCheck.logoLoaded &&
      reportCheck.hasThor &&
      reportCheck.hasProtocol &&
      reportCheck.tableRows > 0 &&
      reportCheck.hasSig &&
      imgsB.broken.length === 0;

    recordFlow(
      'Flow B (Public Report A4 #/laudo/PCM-2026-0146)',
      ok,
      `logo=${reportCheck.logoLoaded}, Thor=${reportCheck.hasThor}, tableRows=${reportCheck.tableRows}, sig=${reportCheck.hasSig}, brokenImgs=${imgsB.broken.length}`
    );
  } catch (err) {
    recordFlow('Flow B (Public Report A4 #/laudo/PCM-2026-0146)', false, err.message);
  }

  // =========================================================================
  // FLOW C: Login (#/login) -> Demo Login -> Dashboard (#/sistema)
  // =========================================================================
  try {
    await page.eval(() => { window.location.hash = '#/login'; });
    await sleep(600);
    await waitForCondition(page, `!!document.querySelector('.login-demo-btn')`, 6000, 'Login demo button');

    const imgsLogin = await checkAllImagesLoaded(page);
    const shotLogin = join(OUT_DIR, 'login.png');
    await page.screenshot({ path: shotLogin, format: 'png', fullPage: true });
    screenshots.push(shotLogin);

    await page.eval(() => document.querySelector('.login-demo-btn').click());
    await sleep(700);
    await waitForCondition(
      page,
      `window.location.hash === '#/sistema' && document.body.innerText.includes('Emitir')`,
      6000,
      'Dashboard after demo login'
    );

    const dashCheck = await page.eval(() => ({
      hash: window.location.hash,
      hasSidebar: !!document.querySelector('nav, aside'),
      textLen: document.body.innerText.trim().length,
    }));

    const shotDash = join(OUT_DIR, 'dashboard.png');
    await page.screenshot({ path: shotDash, format: 'png', fullPage: true });
    screenshots.push(shotDash);

    const ok = dashCheck.hash === '#/sistema' && dashCheck.hasSidebar && imgsLogin.broken.length === 0;
    recordFlow(
      'Flow C (Login -> Demo Auth -> Dashboard)',
      ok,
      `hash=${dashCheck.hash}, sidebar=${dashCheck.hasSidebar}, loginBrokenImgs=${imgsLogin.broken.length}`
    );
  } catch (err) {
    recordFlow('Flow C (Login -> Demo Auth -> Dashboard)', false, err.message);
  }

  // =========================================================================
  // FLOW D: Records (#/sistema/cadastros) — Tutores, Pacientes, Veterinários
  // =========================================================================
  try {
    await page.eval(() => { window.location.hash = '#/sistema/cadastros'; });
    await sleep(600);
    await waitForCondition(page, `document.body.innerText.includes('Tutores')`, 6000, 'Records page');

    // Verify Tutores tab (default)
    const tutorsCount = await page.eval(() => document.querySelectorAll('table tbody tr').length);

    // Click Pacientes tab
    await clickByText(page, 'button', 'Pacientes');
    await sleep(350);
    const patientsInfo = await page.eval(() => {
      const text = document.body.innerText;
      const rows = document.querySelectorAll('table tbody tr').length;
      const hasAgeBadges =
        text.includes('Filhote') || text.includes('Adulto') || text.includes('Idoso');
      return { rows, hasAgeBadges };
    });

    // Click Veterinários tab
    await clickByText(page, 'button', 'Veterinários');
    await sleep(350);
    const vetsCount = await page.eval(() => document.querySelectorAll('table tbody tr').length);

    // Switch back to Pacientes for the screenshot so age group badges are shown
    await clickByText(page, 'button', 'Pacientes');
    await sleep(350);

    const shotRecords = join(OUT_DIR, 'records.png');
    await page.screenshot({ path: shotRecords, format: 'png', fullPage: true });
    screenshots.push(shotRecords);

    const ok = tutorsCount > 0 && patientsInfo.rows > 0 && patientsInfo.hasAgeBadges && vetsCount > 0;
    recordFlow(
      'Flow D (Records: Tutores, Pacientes w/ Age Badges, Veterinários)',
      ok,
      `tutors=${tutorsCount}, patients=${patientsInfo.rows}, ageBadges=${patientsInfo.hasAgeBadges}, vets=${vetsCount}`
    );
  } catch (err) {
    recordFlow('Flow D (Records: Tutores, Pacientes w/ Age Badges, Veterinários)', false, err.message);
  }

  // =========================================================================
  // FLOW E: References (#/sistema/referencias) — Canino/Felino x Filhote/Adulto/Idoso
  // =========================================================================
  try {
    await page.eval(() => { window.location.hash = '#/sistema/referencias'; });
    await sleep(600);
    await waitForCondition(
      page,
      `document.body.innerText.includes('Canino') && document.body.innerText.includes('Felino')`,
      6000,
      'Reference Bank page'
    );

    const refCheck = await page.eval(() => {
      const btns = [...document.querySelectorAll('button')].map((b) => b.textContent.trim());
      return {
        hasCanino: btns.some((t) => t.includes('Canino')),
        hasFelino: btns.some((t) => t.includes('Felino')),
        hasFilhote: btns.some((t) => t.includes('Filhote')),
        hasAdulto: btns.some((t) => t.includes('Adulto')),
        hasIdoso: btns.some((t) => t.includes('Idoso')),
        initialRows: document.querySelectorAll('table tbody tr').length,
      };
    });

    // Switch to Felino + Idoso to verify matrix works
    await clickByText(page, 'button', 'Felino');
    await sleep(250);
    await clickByText(page, 'button', 'Idoso');
    await sleep(250);
    const felinoIdosoRows = await page.eval(() => document.querySelectorAll('table tbody tr').length);

    const shotRefs = join(OUT_DIR, 'references.png');
    await page.screenshot({ path: shotRefs, format: 'png', fullPage: true });
    screenshots.push(shotRefs);

    const ok =
      refCheck.hasCanino &&
      refCheck.hasFelino &&
      refCheck.hasFilhote &&
      refCheck.hasAdulto &&
      refCheck.hasIdoso &&
      refCheck.initialRows > 0 &&
      felinoIdosoRows > 0;

    recordFlow(
      'Flow E (Reference Bank Matrix Canino/Felino x Filhote/Adulto/Idoso)',
      ok,
      `matrixSelectors=${ok}, caninoAdultoRows=${refCheck.initialRows}, felinoIdosoRows=${felinoIdosoRows}`
    );
  } catch (err) {
    recordFlow('Flow E (Reference Bank Matrix)', false, err.message);
  }

  // =========================================================================
  // FLOW F: Emit Report (#/sistema/emitir)
  // =========================================================================
  try {
    await page.eval(() => { window.location.hash = '#/sistema/emitir'; });
    await sleep(600);
    await waitForCondition(page, `!!document.querySelector('#emit-patient-select')`, 6000, 'Emit Report page');

    // Select second patient if available, else first
    const selectedVal = await page.eval(() => {
      const sel = document.querySelector('#emit-patient-select');
      const idx = sel.options.length > 1 ? 1 : 0;
      return sel.options[idx]?.value || '';
    });
    if (selectedVal) {
      await setReactInputValue(page, '#emit-patient-select', selectedVal);
      await sleep(300);
    }

    // Click "Preencher valores de exemplo"
    await clickByText(page, 'button', 'Preencher valores de exemplo');
    await sleep(350);

    // Click submit button
    await clickByText(page, 'button[type="submit"]', 'Emitir laudo');
    await sleep(500);

    await waitForCondition(page, `!!document.querySelector('.emit-success-bar')`, 5000, 'Emit success bar');

    const emitCheck = await page.eval(() => {
      const bar = document.querySelector('.emit-success-bar');
      if (!bar) return { found: false };
      const text = bar.innerText;
      const waLinks = [...bar.querySelectorAll('a[href*="wa.me"]')].map((a) => a.getAttribute('href'));
      return {
        found: true,
        hasPdfBtn: text.includes('PDF'),
        hasPublicLinkBtn: text.includes('Abrir link público'),
        waLinksCount: waLinks.length,
        hasProtocol: /PCM-\d{4}-\d+/.test(text),
      };
    });

    const shotEmit = join(OUT_DIR, 'emit-report.png');
    await page.screenshot({ path: shotEmit, format: 'png', fullPage: true });
    screenshots.push(shotEmit);

    const ok =
      emitCheck.found &&
      emitCheck.hasPdfBtn &&
      emitCheck.hasPublicLinkBtn &&
      emitCheck.waLinksCount >= 1 &&
      emitCheck.hasProtocol;

    recordFlow(
      'Flow F (Emit Report + Sample Values + Success Bar)',
      ok,
      `successBar=${emitCheck.found}, pdf=${emitCheck.hasPdfBtn}, publicLink=${emitCheck.hasPublicLinkBtn}, waLinks=${emitCheck.waLinksCount}, protocol=${emitCheck.hasProtocol}`
    );
  } catch (err) {
    recordFlow('Flow F (Emit Report)', false, err.message);
  }

  // =========================================================================
  // FLOW G: History (#/sistema/historico) — Search by animal & tutor
  // =========================================================================
  try {
    await page.eval(() => { window.location.hash = '#/sistema/historico'; });
    await sleep(600);
    await waitForCondition(
      page,
      `!!document.querySelector('.history-search-input') && document.querySelectorAll('table tbody tr').length > 0`,
      6000,
      'History page'
    );

    const totalRows = await page.eval(() => document.querySelectorAll('table tbody tr').length);

    // Search by animal name: Thor
    await setReactInputValue(page, '.history-search-input', 'Thor');
    await sleep(300);
    const byAnimal = await page.eval(() => {
      const rows = [...document.querySelectorAll('table tbody tr')];
      return {
        count: rows.length,
        allMatch: rows.every((r) => r.innerText.toLowerCase().includes('thor')),
      };
    });

    // Clear and get a real tutor name from first row to test tutor search
    await setReactInputValue(page, '.history-search-input', '');
    await sleep(250);
    const sampleTutor = await page.eval(() => {
      // Find a tutor name from the table (typically in second or third column)
      const text = document.querySelector('table tbody')?.innerText || '';
      const candidates = ['Mariana', 'Carlos', 'Fernanda', 'Rafael', 'Juliana', 'Lucas'];
      return candidates.find((c) => text.includes(c)) || '';
    });

    let byTutor = { count: 0, allMatch: false, query: sampleTutor };
    if (sampleTutor) {
      await setReactInputValue(page, '.history-search-input', sampleTutor);
      await sleep(300);
      byTutor = await page.eval((q) => {
        const rows = [...document.querySelectorAll('table tbody tr')];
        return {
          query: q,
          count: rows.length,
          allMatch: rows.length > 0 && rows.every((r) => r.innerText.toLowerCase().includes(q.toLowerCase())),
        };
      }, sampleTutor);
    }

    const ok =
      totalRows > 0 &&
      byAnimal.count > 0 &&
      byAnimal.count < totalRows &&
      byAnimal.allMatch &&
      byTutor.count > 0 &&
      byTutor.allMatch;

    recordFlow(
      'Flow G (History Search by Animal & Tutor)',
      ok,
      `total=${totalRows}, animal("Thor")=${byAnimal.count} (match=${byAnimal.allMatch}), tutor("${byTutor.query}")=${byTutor.count} (match=${byTutor.allMatch})`
    );
  } catch (err) {
    recordFlow('Flow G (History Search)', false, err.message);
  }

  // Merge page.consoleErrors (Runtime.exceptionThrown)
  for (const err of page.consoleErrors) {
    consoleErrors.push(`runtime.exception: ${err}`);
  }

  console.log('\n=== SUMMARY ===');
  console.log(`Flows passed: ${results.filter((r) => r.passed).length}/${results.length}`);
  console.log(`Console/Runtime errors: ${consoleErrors.length}`);
  if (consoleErrors.length) console.log(consoleErrors.join('\n'));
  console.log(`Network errors: ${networkErrors.length}`);
  if (networkErrors.length) console.log(networkErrors.join('\n'));
  console.log('Screenshots saved:');
  for (const s of screenshots) {
    const sizeKb = Math.round(statSync(s).size / 1024);
    console.log(`  - ${s} (${sizeKb} KB)`);
  }

  const allPassed = results.every((r) => r.passed) && consoleErrors.length === 0;
  process.exitCode = allPassed ? 0 : 1;
} finally {
  if (browser) await browser.close();
  try { serverProc.kill('SIGTERM'); } catch {}
}
