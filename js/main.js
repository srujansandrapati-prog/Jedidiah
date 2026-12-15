import { db } from './core/db.js';
import { runMigrations } from './core/migrate.js';
import { initI18n, getLang, setLang, t } from './core/i18n.js';
import { router } from './core/router.js';
import { bus } from './core/bus.js';
import { emptyStateHTML, toast } from './core/ui.js';
import { platform } from './platform.js';
import { initTimers } from './timers.js';
import { initAlarms } from './alarms.js';

const ROUTE_META = {
  today: { module: './views/today.js', titleKey: 'nav.today', batch: 2 },
  schedule: { module: './views/schedule.js', titleKey: 'nav.schedule', batch: 2 },
  mocktests: { module: './views/mocktests.js', titleKey: 'nav.mocktests', batch: 4 },
  progress: { module: './views/progress.js', titleKey: 'nav.progress', batch: 5 },
  diary: { module: './views/diary-view.js', titleKey: 'nav.diary', batch: 6 },
  settings: { module: './views/settings.js', titleKey: 'nav.settings', batch: 7 }
};

function createLazyRoute(name, meta) {
  return async (ctx) => {
    document.getElementById('page-title').textContent = t(meta.titleKey, name);
    closeMobileDrawer();
    try {
      const mod = await import(meta.module);
      if (typeof mod.mount === 'function') {
        return await mod.mount(ctx);
      }
    } catch {
      const counts = await Promise.all(
        ['profiles', 'slots', 'exams', 'syllabus', 'diary'].map(async (s) => [s, (await db.getAll(s)).length])
      );
      const summary = counts.map(([k, v]) => `${k}: ${v}`).join(' · ');
      ctx.viewEl.innerHTML = emptyStateHTML(
        `${t(meta.titleKey)} — Ready for Batch ${meta.batch}`,
        `Jedidiah core is live (${t('common.offlineReady')}). DB snapshot → ${summary}`
      );
    }
  };
}

function closeMobileDrawer() {
  const app = document.getElementById('app');
  const backdrop = document.getElementById('sidebar-backdrop');
  app.classList.remove('mobile-nav-open');
  backdrop.hidden = true;
}

async function initShellControls() {
  const app = document.getElementById('app');
  const backdrop = document.getElementById('sidebar-backdrop');
  const collapseBtn = document.getElementById('sidebar-collapse-btn');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const langBtn = document.getElementById('lang-toggle-btn');
  const runtimeBadge = document.getElementById('runtime-badge');

  runtimeBadge.textContent = platform.isNative ? 'Android' : 'Web';

  const collapsed = await db.getSetting('sidebarCollapsed', false);
  app.classList.toggle('sidebar-collapsed', Boolean(collapsed));

  collapseBtn.addEventListener('click', async () => {
    const next = !app.classList.contains('sidebar-collapsed');
    app.classList.toggle('sidebar-collapsed', next);
    await db.setSetting('sidebarCollapsed', next);
  });

  mobileMenuBtn.addEventListener('click', () => {
    app.classList.add('mobile-nav-open');
    backdrop.hidden = false;
  });

  backdrop.addEventListener('click', closeMobileDrawer);

  langBtn.addEventListener('click', async () => {
    const next = getLang() === 'en' ? 'te' : 'en';
    await setLang(next);
    const meta = ROUTE_META[router.currentRoute];
    if (meta) document.getElementById('page-title').textContent = t(meta.titleKey);
    toast(next === 'te' ? 'తెలుగు UI సిద్ధం' : 'Switched to English', 'success');
  });

  bus.on('lang:changed', () => {
    const meta = ROUTE_META[router.currentRoute];
    if (meta) document.getElementById('page-title').textContent = t(meta.titleKey);
  });
}

function registerServiceWorker() {
  if (!platform.isNative && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('[SW registration skipped]', err);
    });
  }
}

async function boot() {
  try {
    await runMigrations();
    await initI18n();
    await initShellControls();
    await initTimers();
    await initAlarms();

    for (const [name, meta] of Object.entries(ROUTE_META)) {
      router.register(name, createLazyRoute(name, meta));
    }

    router.start('today');
    registerServiceWorker();
  } catch (err) {
    console.error('[Jedidiah Boot Error]', err);
    document.getElementById('view').innerHTML = emptyStateHTML('Startup Error', err.message);
  }
}

boot();
