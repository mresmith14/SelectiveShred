const DEFAULT_RULES = [
  { id: 'shopping', name: 'Shopping', enabled: true, delay: 5, patterns: ['amazon\.', 'ebay\.', 'shopify\.', 'etsy\.', 'walmart\.'] },
  { id: 'medical', name: 'Medical', enabled: true, delay: 5, patterns: ['webmd\.', 'mayoclinic\.', 'healthline\.', 'nih\.gov', 'cdc\.gov'] },
  { id: 'adult', name: 'Adult', enabled: true, delay: 2, patterns: ['pornhub\.', 'xvideos\.', 'xhamster\.', 'onlyfans\.'] },
  { id: 'financial', name: 'Financial', enabled: false, delay: 10, patterns: ['bank\.', 'credit', 'investing\.', 'paypal\.', 'chase\.'] }
];

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ 
    rules: DEFAULT_RULES, 
    customPatterns: [],
    settings: { globalEnabled: true, clearCookies: false, clearCache: false, showNotifications: true },
    shredded_stats: { today: 0, total: 0, lastReset: new Date().toDateString() }
  });
});

chrome.history.onVisited.addListener((item) => {
  if (!item.url || item.url.startsWith('chrome://')) return;
  chrome.storage.local.get(['rules', 'customPatterns', 'settings'], (data) => {
    if (data.settings?.globalEnabled === false) return;
    const allRules = [...(data.rules || DEFAULT_RULES), ...(data.customPatterns || [])];
    const match = allRules.find(r => r.enabled && r.patterns.some(p => new RegExp(p, 'i').test(item.url)));
    if (match) {
      const alarmName = `del_${Date.now()}`;
      chrome.alarms.create(alarmName, { delayInMinutes: match.delay });
      chrome.storage.local.get(['pending'], (d) => {
        const pending = d.pending || {};
        pending[alarmName] = { url: item.url, category: match.name };
        chrome.storage.local.set({ pending });
      });
    }
  });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (!alarm.name.startsWith('del_')) return;
  chrome.storage.local.get(['pending'], (data) => {
    const item = data.pending?.[alarm.name];
    if (item) {
      chrome.history.deleteUrl({ url: item.url });
      chrome.storage.local.get(['shredded_stats'], (s) => {
        const stats = s.shredded_stats || { today: 0, total: 0, lastReset: new Date().toDateString() };
        const today = new Date().toDateString();
        if (stats.lastReset !== today) { stats.today = 0; stats.lastReset = today; }
        stats.today++; stats.total++;
        chrome.storage.local.set({ shredded_stats: stats });
      });
      delete data.pending[alarm.name];
      chrome.storage.local.set({ pending: data.pending });
    }
  });
});

chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  if (req.action === 'panicMode') {
    chrome.storage.local.get(['rules', 'customPatterns'], async (data) => {
      const patterns = [...(data.rules || []), ...(data.customPatterns || [])].filter(r => r.enabled).flatMap(r => r.patterns);
      const history = await new Promise(r => chrome.history.search({ text: '', maxResults: 1000 }, r));
      let deleted = 0;
      for (const h of history) {
        if (patterns.some(p => new RegExp(p, 'i').test(h.url))) {
          await new Promise(r => chrome.history.deleteUrl({ url: h.url }, r));
          deleted++;
        }
      }
      chrome.storage.local.get(['shredded_stats'], (s) => {
        const stats = s.shredded_stats || { today: 0, total: 0, lastReset: new Date().toDateString() };
        stats.today += deleted; stats.total += deleted;
        chrome.storage.local.set({ shredded_stats: stats });
      });
      sendResponse({ deleted });
    });
    return true;
  }
  if (req.action === 'getStats') {
    chrome.storage.local.get(['shredded_stats'], (d) => sendResponse(d.shredded_stats));
    return true;
  }
});.today = 0;
          stats.lastReset = today;
        }

        stats.today++;
        stats.total++;
        chrome.storage.local.set({ [STATS_KEY]: stats });
      });

      // Cleanup pending
      delete pending[alarm.name];
      chrome.storage.local.set({ [PENDING_KEY]: pending });

      // Optional notification
      chrome.storage.local.get(['settings'], (s) => {
        if (s.settings?.showNotifications) {
          chrome.notifications.create({
            type: 'basic',
            iconUrl: 'icons/icon128.png',
            title: 'History Shredded',
            message: `Deleted ${new URL(item.url).hostname} (${item.category})`
          });
        }
      });

      // Optional: clear cookies/cache
      chrome.storage.local.get(['settings'], (s) => {
        const settings = s.settings || {};
        if (settings.clearCookies || settings.clearCache) {
          try {
            const domain = new URL(item.url).hostname;
            chrome.browsingData.remove({
              origins: [`https://${domain}`, `http://${domain}`]
            }, {
              cookies: settings.clearCookies || false,
              cache: settings.clearCache || false
            });
          } catch (e) {}
        }
      });
    });
  });
});

// Panic Mode - Immediate deletion
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'panicMode') {
    executePanicMode().then(result => {
      sendResponse(result);
    });
    return true; // Keep channel open for async
  }

  if (request.action === 'getStats') {
    chrome.storage.local.get([STATS_KEY], (data) => {
      const stats = data[STATS_KEY] || { today: 0, total: 0, lastReset: new Date().toDateString() };
      const today = new Date().toDateString();
      if (stats.lastReset !== today) {
        stats.today = 0;
        stats.lastReset = today;
      }
      sendResponse(stats);
    });
    return true;
  }
});

async function executePanicMode() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['rules', 'customPatterns', 'settings'], async (data) => {
      const allRules = [...(data.rules || []), ...(data.customPatterns || [])]
        .filter(r => r.enabled);

      if (allRules.length === 0) {
        resolve({ deleted: 0, closed: 0 });
        return;
      }

      const allPatterns = allRules.flatMap(r => r.patterns);

      // Get history
      const historyItems = await new Promise(r => chrome.history.search({ text: '', maxResults: 1000 }, r));

      let deletedCount = 0;
      const deletedUrls = [];

      for (const item of historyItems) {
        const shouldDelete = allPatterns.some(pattern => {
          try {
            return new RegExp(pattern, 'i').test(item.url);
          } catch (e) {
            return item.url.toLowerCase().includes(pattern.toLowerCase());
          }
        });

        if (shouldDelete) {
          await new Promise(r => chrome.history.deleteUrl({ url: item.url }, r));
          deletedCount++;
          deletedUrls.push(item.url);
        }
      }

      // Update stats
      chrome.storage.local.get([STATS_KEY], (statsData) => {
        const stats = statsData[STATS_KEY] || { today: 0, total: 0, lastReset: new Date().toDateString() };
        const today = new Date().toDateString();
        if (stats.lastReset !== today) {
          stats.today = 0;
          stats.lastReset = today;
        }
        stats.today += deletedCount;
        stats.total += deletedCount;
        chrome.storage.local.set({ [STATS_KEY]: stats });
      });

      // Close matching tabs
      const tabs = await new Promise(r => chrome.tabs.query({}, r));
      let closedCount = 0;
      const tabsToClose = [];

      for (const tab of tabs) {
        if (!tab.url) continue;
        const shouldClose = allPatterns.some(pattern => {
          try {
            return new RegExp(pattern, 'i').test(tab.url);
          } catch (e) {
            return tab.url.toLowerCase().includes(pattern.toLowerCase());
          }
        });
        if (shouldClose) {
          tabsToClose.push(tab.id);
          closedCount++;
        }
      }

      if (tabsToClose.length > 0) {
        chrome.tabs.remove(tabsToClose);
      }

      // Clear pending deletions since we already deleted them
      chrome.storage.local.set({ [PENDING_KEY]: {} });

      // Clear all alarms
      chrome.alarms.getAll((alarms) => {
        alarms.forEach(alarm => {
          if (alarm.name.startsWith('delete_')) {
            chrome.alarms.clear(alarm.name);
          }
        });
      });

      // Notification
      if (data.settings?.showNotifications !== false) {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon128.png',
          title: '🔥 Panic Mode Complete',
          message: `Shredded ${deletedCount} entries, closed ${closedCount} tabs`
        });
      }

      resolve({ deleted: deletedCount, closed: closedCount });
    });
  });
}
