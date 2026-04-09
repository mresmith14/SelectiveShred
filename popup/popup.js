document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('globalToggle');
  const panicBtn = document.getElementById('panicBtn');

  chrome.storage.local.get(['rules', 'settings'], (data) => {
    toggle.checked = data.settings?.globalEnabled !== false;
    document.getElementById('rulesList').innerHTML = (data.rules || []).map(r => `
      <div class="rule">
        <span>${r.name}</span>
        <span class="rule-status ${r.enabled ? '' : 'off'}">${r.enabled ? 'ON' : 'OFF'}</span>
      </div>
    `).join('');
  });

  chrome.runtime.sendMessage({ action: 'getStats' }, (s) => {
    if (s) { document.getElementById('todayCount').textContent = s.today || 0; document.getElementById('totalCount').textContent = s.total || 0; }
  });

  toggle.addEventListener('change', (e) => {
    chrome.storage.local.get(['settings'], (d) => {
      const settings = d.settings || {}; settings.globalEnabled = e.target.checked; chrome.storage.local.set({ settings });
    });
  });

  panicBtn.addEventListener('click', () => {
    panicBtn.textContent = '⏳ SHREDDING...';
    chrome.runtime.sendMessage({ action: 'panicMode' }, (r) => {
      panicBtn.textContent = `✓ Deleted ${r?.deleted || 0}`;
      setTimeout(() => panicBtn.textContent = '🚨 PANIC MODE', 2000);
      chrome.runtime.sendMessage({ action: 'getStats' }, (s) => {
        document.getElementById('todayCount').textContent = s?.today || 0;
        document.getElementById('totalCount').textContent = s?.total || 0;
      });
    });
  });

  document.getElementById('optionsBtn').addEventListener('click', () => chrome.runtime.openOptionsPage());
});