document.addEventListener('DOMContentLoaded', () => {
  loadRules();
  loadSettings();

  document.getElementById('addRule').addEventListener('click', addCustomRule);

  ['clearCookies', 'clearCache', 'showNotifications'].forEach(id => {
    document.getElementById(id).addEventListener('change', saveSettings);
  });
});

function loadRules() {
  chrome.storage.local.get(['rules', 'customPatterns'], (data) => {
    const builtIn = document.getElementById('builtInRules');
    const custom = document.getElementById('customRules');

    builtIn.innerHTML = (data.rules || []).map((r, i) => `
      <div class="rule-row">
        <input type="checkbox" ${r.enabled ? 'checked' : ''} data-idx="${i}" class="toggle-rule">
        <span class="name">${r.name}</span>
        <input type="number" value="${r.delay}" data-idx="${i}" class="delay-input" min="1" max="60">
        <span class="patterns">${r.patterns.slice(0, 2).join(', ')}${r.patterns.length > 2 ? '...' : ''}</span>
      </div>
    `).join('');

    custom.innerHTML = (data.customPatterns || []).map((r, i) => `
      <div class="rule-row">
        <input type="checkbox" ${r.enabled ? 'checked' : ''} data-cidx="${i}" class="toggle-custom">
        <span class="name">${r.name}</span>
        <input type="number" value="${r.delay}" data-cidx="${i}" class="delay-custom" min="1" max="60">
        <span class="patterns">${r.patterns.join(', ')}</span>
        <button onclick="deleteCustom(${i})" style="padding: 6px 12px; background: #666;">Delete</button>
      </div>
    `).join('');

    document.querySelectorAll('.toggle-rule').forEach(t => t.addEventListener('change', (e) => {
      const idx = e.target.dataset.idx;
      chrome.storage.local.get(['rules'], (d) => { d.rules[idx].enabled = e.target.checked; chrome.storage.local.set({ rules: d.rules }); });
    }));

    document.querySelectorAll('.delay-input').forEach(t => t.addEventListener('change', (e) => {
      const idx = e.target.dataset.idx;
      chrome.storage.local.get(['rules'], (d) => { d.rules[idx].delay = parseInt(e.target.value); chrome.storage.local.set({ rules: d.rules }); });
    }));
  });
}

function loadSettings() {
  chrome.storage.local.get(['settings'], (d) => {
    const s = d.settings || {};
    document.getElementById('clearCookies').checked = s.clearCookies || false;
    document.getElementById('clearCache').checked = s.clearCache || false;
    document.getElementById('showNotifications').checked = s.showNotifications !== false;
  });
}

function saveSettings() {
  chrome.storage.local.get(['settings'], (d) => {
    const settings = d.settings || {};
    settings.clearCookies = document.getElementById('clearCookies').checked;
    settings.clearCache = document.getElementById('clearCache').checked;
    settings.showNotifications = document.getElementById('showNotifications').checked;
    chrome.storage.local.set({ settings });
  });
}

function addCustomRule() {
  const name = document.getElementById('newName').value;
  const pattern = document.getElementById('newPattern').value;
  const delay = parseInt(document.getElementById('newDelay').value);

  if (!name || !pattern) return;

  chrome.storage.local.get(['customPatterns'], (d) => {
    const custom = d.customPatterns || [];
    custom.push({ id: `custom_${Date.now()}`, name, enabled: true, delay, patterns: [pattern] });
    chrome.storage.local.set({ customPatterns: custom }, loadRules);
  });

  document.getElementById('newName').value = '';
  document.getElementById('newPattern').value = '';
}

function deleteCustom(idx) {
  chrome.storage.local.get(['customPatterns'], (d) => {
    const custom = d.customPatterns || [];
    custom.splice(idx, 1);
    chrome.storage.local.set({ customPatterns: custom }, loadRules);
  });
}