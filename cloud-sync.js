(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const statusEl = $('cloudStatus');
  const helpEl = $('cloudHelp');
  const emailEl = $('cloudEmail');
  const signInBtn = $('cloudSignIn');
  const signOutBtn = $('cloudSignOut');
  const syncBtn = $('cloudSyncNow');
  const cfg = window.AR_CLOUD_CONFIG || {};
  const url = String(cfg.supabaseUrl || '').trim();
  const anon = String(cfg.supabaseAnonKey || '').trim();
  const table = String(cfg.tableName || 'claim_expenses').trim();
  let client = null;
  let activeUser = null;
  let syncBusy = false;
  let syncTimer = null;
  let listenersReady = false;

  const configured = /^https:\/\//i.test(url) && anon && !url.includes('PASTE_') && !anon.includes('PASTE_');
  function status(text, isError = false) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.style.color = isError ? '#a33b3b' : '#64748b';
  }
  function help(text) {
    if (!helpEl) return;
    helpEl.textContent = text;
    helpEl.style.display = 'block';
  }
  function showSignedIn(user) {
    activeUser = user || null;
    if (signInBtn) signInBtn.hidden = !!activeUser;
    if (signOutBtn) signOutBtn.hidden = !activeUser;
    if (syncBtn) syncBtn.hidden = !activeUser;
    if (emailEl) emailEl.hidden = !!activeUser;
  }
  function explainMissingSetup() {
    status('Cloud is not configured yet. Your expenses remain safely on this device.', true);
    help('The GitHub repository must include cloud-config.js and cloud-sync.js. Also create the Supabase claim_expenses table using supabase-schema.sql, then add your Supabase Project URL and PUBLIC anon key to cloud-config.js.');
  }
  function getApp() { return window.ClaimApp; }
  function waitForLocalDatabase() {
    const app = getApp();
    if (app && app.isReady && app.isReady()) return Promise.resolve();
    return new Promise(resolve => window.addEventListener('claim-storage-ready', resolve, { once: true }));
  }
  function iso(value) {
    const d = value ? new Date(value) : new Date(0);
    return Number.isNaN(d.getTime()) ? new Date(0).toISOString() : d.toISOString();
  }
  function toRow(item, userId) {
    return {
      user_id: userId,
      id: String(item.id || item.timestamp || ('claim-' + Date.now())),
      transaction_date: item.date || new Date().toISOString().slice(0,10),
      category: item.category || 'Miscellaneous',
      purchase_source: item.source || '',
      particulars: item.particulars || '',
      purpose: item.purpose || '',
      amount: Number(item.amount) || 0,
      distance: item.distance == null ? null : Number(item.distance),
      transaction_timestamp: iso(item.timestamp),
      updated_at: iso(item.updatedAt || item.timestamp),
      receipt_name: item.receiptName || null,
      receipt_data: item.receiptData || null,
      receipt_width: item.receiptWidth == null ? null : Number(item.receiptWidth),
      receipt_height: item.receiptHeight == null ? null : Number(item.receiptHeight),
      is_deleted: !!item.isDeleted
    };
  }
  function fromRow(row) {
    return {
      id: row.id,
      date: row.transaction_date,
      category: row.category,
      source: row.purchase_source || '',
      particulars: row.particulars || '',
      purpose: row.purpose || '',
      amount: Number(row.amount) || 0,
      distance: row.distance == null ? null : Number(row.distance),
      timestamp: row.transaction_timestamp || row.updated_at,
      updatedAt: row.updated_at || row.transaction_timestamp,
      receiptName: row.receipt_name || '',
      receiptData: row.receipt_data || null,
      receiptWidth: row.receipt_width == null ? null : Number(row.receipt_width),
      receiptHeight: row.receipt_height == null ? null : Number(row.receipt_height),
      isDeleted: !!row.is_deleted
    };
  }
  function updatedValue(record) { return new Date(record.updatedAt || record.timestamp || 0).getTime() || 0; }
  function mergeRecords(local, remote) {
    const map = new Map();
    for (const record of remote) map.set(String(record.id || record.timestamp), record);
    for (const record of local) {
      const id = String(record.id || record.timestamp);
      const old = map.get(id);
      if (!old || updatedValue(record) >= updatedValue(old)) map.set(id, record);
    }
    return [...map.values()].sort((a,b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.timestamp || '').localeCompare(String(b.timestamp || '')));
  }
  async function syncAll(reason = 'manual') {
    if (!client || !activeUser || syncBusy) return;
    const app = getApp();
    if (!app || !app.isReady || !app.isReady()) return;
    syncBusy = true;
    if (syncBtn) { syncBtn.disabled = true; syncBtn.textContent = 'Syncing…'; }
    try {
      status('Synchronising expenses with your cloud account…');
      const { data, error } = await client.from(table).select('*').eq('user_id', activeUser.id);
      if (error) throw error;
      const local = app.getEntries();
      const remote = (data || []).map(fromRow);
      const merged = mergeRecords(local, remote);
      await app.replaceEntries(merged, { silent: true });
      const rows = merged.map(item => toRow(item, activeUser.id));
      for (let i = 0; i < rows.length; i += 100) {
        const batch = rows.slice(i, i + 100);
        if (!batch.length) continue;
        const result = await client.from(table).upsert(batch, { onConflict: 'user_id,id' });
        if (result.error) throw result.error;
      }
      const visible = merged.filter(x => !x.isDeleted).length;
      status('Cloud connected · ' + visible + ' expense record(s) synchronised.');
      help('Your records are synchronised for this account. Use the same email on your iPhone and Surface.');
    } catch (error) {
      status('Cloud sync failed: ' + (error.message || 'Unknown error'), true);
      help('Check the Supabase table, Row Level Security policies, and the GitHub Pages URL in Supabase Authentication > URL Configuration.');
    } finally {
      syncBusy = false;
      if (syncBtn) { syncBtn.disabled = false; syncBtn.textContent = 'Sync now'; }
    }
  }
  function scheduleSync() {
    if (!activeUser || !client) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncAll('change'), 900);
  }
  async function initialise() {
    if (!configured) { explainMissingSetup(); return; }
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      status('The cloud library could not load. Check your internet connection and reload.', true);
      help('Supabase JavaScript is loaded from jsDelivr. The app can still save expenses locally while offline.');
      return;
    }
    try {
      client = window.supabase.createClient(url, anon, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
      await waitForLocalDatabase();
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      if (data.session && data.session.user) {
        showSignedIn(data.session.user);
        await syncAll('restore-session');
      } else {
        showSignedIn(null);
        status('Cloud is configured. Enter your email to connect.');
        help('We will email you a secure sign-in link. Open that link on this device to connect.');
      }
      client.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session && session.user) {
          showSignedIn(session.user);
          Promise.resolve().then(() => syncAll('sign-in'));
        } else if (event === 'SIGNED_OUT') {
          showSignedIn(null);
          status('Signed out. Your local expenses remain on this device.');
        }
      });
      if (!listenersReady) {
        window.addEventListener('claim-data-changed', scheduleSync);
        listenersReady = true;
      }
    } catch (error) {
      status('Cloud initialisation failed: ' + (error.message || 'Unknown error'), true);
      help('Verify the Supabase Project URL and public anon key in cloud-config.js.');
    }
  }
  if (signInBtn) signInBtn.addEventListener('click', async () => {
    if (!configured) { explainMissingSetup(); return; }
    if (!client) { status('Cloud is still starting. Please reload and try again.', true); return; }
    const email = String(emailEl && emailEl.value || '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      status('Enter a valid email address first.', true); if (emailEl) emailEl.focus(); return;
    }
    signInBtn.disabled = true; signInBtn.textContent = 'Sending link…';
    try {
      const redirect = location.origin + location.pathname;
      const { error } = await client.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
      if (error) throw error;
      status('Secure sign-in link sent to ' + email + '. Check your inbox.');
      help('Open the Supabase sign-in email on this same device. After signing in, the app will synchronise automatically.');
    } catch (error) {
      status('Could not send sign-in link: ' + (error.message || 'Unknown error'), true);
    } finally {
      signInBtn.disabled = false; signInBtn.textContent = 'Connect cloud account';
    }
  });
  if (signOutBtn) signOutBtn.addEventListener('click', async () => {
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) status('Sign-out failed: ' + error.message, true);
  });
  if (syncBtn) syncBtn.addEventListener('click', () => syncAll('manual'));
  if (!configured) explainMissingSetup();
  else initialise();
})();
