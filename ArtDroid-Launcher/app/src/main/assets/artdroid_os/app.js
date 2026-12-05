(function () {
  'use strict';

  var bridge = window.ArtDroidBridge || null;

  var WALLPAPERS = [
    { key: 'wp-futuristic-aurora', title: 'Azure Ribbon', cat: 'Futuristic' },
    { key: 'wp-gradient-prism', title: 'Electric Prism', cat: 'Gradient' },
    { key: 'wp-abstract-nebula', title: 'Deep Nebula', cat: 'Abstract' },
    { key: 'wp-nature-horizon', title: 'Midnight Horizon', cat: 'Horizon' },
    { key: 'wp-dark-obsidian', title: 'Obsidian Blue', cat: 'Dark' }
  ];

  // Built-in functional apps & web services.
  // On Android devices, native roles already present on the device are omitted so there are no duplicates,
  // while web/Google PC shortcuts remain available to open inside ArtDroid Browser or Chrome.
  var INTERNAL_APPS = [
    { id: 'internal:browser', label: 'Browser', iconKey: 'browser', category: 'Internet', role: 'browser', isInternal: true },
    { id: 'internal:google_search', label: 'Google Search', iconKey: 'google', category: 'Internet', role: 'web_app', url: 'https://www.google.com', isInternal: true, alwaysShow: true },
    { id: 'internal:file_manager', label: 'File Explorer', iconKey: 'file_manager', category: 'Utilities', role: 'file_manager', isInternal: true },
    { id: 'internal:settings', label: 'Settings', iconKey: 'settings', category: 'Utilities', role: 'settings', isInternal: true },
    { id: 'internal:gallery', label: 'Gallery', iconKey: 'gallery', category: 'Media', role: 'gallery', isInternal: true },
    { id: 'internal:camera', label: 'Camera', iconKey: 'camera', category: 'Media', role: 'camera', isInternal: true },
    { id: 'internal:calculator', label: 'Calculator', iconKey: 'calculator', category: 'Utilities', role: 'calculator', isInternal: true },
    { id: 'internal:calendar', label: 'Calendar', iconKey: 'calendar', category: 'Productivity', role: 'calendar', isInternal: true },
    { id: 'internal:clock', label: 'Clock', iconKey: 'clock', category: 'Utilities', role: 'clock', isInternal: true },
    { id: 'internal:notes', label: 'Notes', iconKey: 'notes', category: 'Productivity', role: 'notes', isInternal: true },
    { id: 'internal:music', label: 'Music Player', iconKey: 'music', category: 'Media', role: 'music', isInternal: true },
    { id: 'internal:video_player', label: 'Video Player', iconKey: 'video_player', category: 'Media', role: 'video_player', isInternal: true },
    { id: 'internal:downloads', label: 'Downloads', iconKey: 'downloads', category: 'Utilities', role: 'downloads', isInternal: true },
    { id: 'internal:contacts', label: 'Contacts', iconKey: 'contacts', category: 'Communication', role: 'contacts', isInternal: true },
    { id: 'internal:phone', label: 'Phone', iconKey: 'phone', category: 'Communication', role: 'phone', isInternal: true },
    { id: 'internal:messages', label: 'Messages', iconKey: 'messages', category: 'Communication', role: 'messages', isInternal: true },
    { id: 'internal:youtube_web', label: 'YouTube Web', iconKey: 'youtube', category: 'Internet', role: 'web_app', url: 'https://m.youtube.com', isInternal: true, alwaysShow: true },
    { id: 'internal:gmail_web', label: 'Gmail Web', iconKey: 'gmail', category: 'Communication', role: 'web_app', url: 'https://mail.google.com', isInternal: true, alwaysShow: true },
    { id: 'internal:drive_web', label: 'Google Drive Web', iconKey: 'drive', category: 'Productivity', role: 'web_app', url: 'https://drive.google.com', isInternal: true, alwaysShow: true },
    { id: 'internal:maps_web', label: 'Google Maps Web', iconKey: 'maps', category: 'Internet', role: 'web_app', url: 'https://maps.google.com', isInternal: true, alwaysShow: true },
    { id: 'internal:play_store', label: 'Play Store', iconKey: 'playstore', category: 'Utilities', role: 'playstore', isInternal: true }
  ];

  var DEFAULT_WIDGET_ORDER = ['clock_weather', 'calendar', 'monitor', 'quick_cc'];

  var DEFAULT_BOOKMARKS = [
    { title: 'Google Search', url: 'https://www.google.com' },
    { title: 'YouTube', url: 'https://m.youtube.com' },
    { title: 'Gmail', url: 'https://mail.google.com' },
    { title: 'Google Drive', url: 'https://drive.google.com' },
    { title: 'Google Maps', url: 'https://maps.google.com' },
    { title: 'Wikipedia', url: 'https://en.m.wikipedia.org/wiki/Android_(operating_system)' }
  ];

  var DEFAULT_VIRTUAL_FS = {
    downloads: [
      { name: 'Welcome_Guide.txt', isDirectory: false, sizeLabel: '2.4 KB', date: 'Today', path: '/virtual/downloads/Welcome_Guide.txt', mimeType: 'text/plain' },
      { name: 'ArtDroid_Wallpaper.jpg', isDirectory: false, sizeLabel: '524 KB', date: 'Today', path: '/virtual/downloads/ArtDroid_Wallpaper.jpg', mimeType: 'image/jpeg' }
    ],
    documents: [
      { name: 'Desktop_Notes.txt', isDirectory: false, sizeLabel: '1.1 KB', date: 'Today', path: '/virtual/documents/Desktop_Notes.txt', mimeType: 'text/plain' }
    ],
    pictures: [
      { name: 'Wallpaper_Azure.jpg', isDirectory: false, sizeLabel: '524 KB', date: 'Today', path: '/virtual/pictures/Wallpaper_Azure.jpg', mimeType: 'image/jpeg' }
    ],
    music: [],
    movies: [],
    internal: [
      { name: 'Downloads', isDirectory: true, rootNav: 'downloads', sizeLabel: 'Folder', date: 'Storage', path: '/virtual/downloads', mimeType: 'Directory' },
      { name: 'Documents', isDirectory: true, rootNav: 'documents', sizeLabel: 'Folder', date: 'Storage', path: '/virtual/documents', mimeType: 'Directory' },
      { name: 'Pictures', isDirectory: true, rootNav: 'pictures', sizeLabel: 'Folder', date: 'Storage', path: '/virtual/pictures', mimeType: 'Directory' },
      { name: 'Music', isDirectory: true, rootNav: 'music', sizeLabel: 'Folder', date: 'Storage', path: '/virtual/music', mimeType: 'Directory' },
      { name: 'Movies', isDirectory: true, rootNav: 'movies', sizeLabel: 'Folder', date: 'Storage', path: '/virtual/movies', mimeType: 'Directory' }
    ],
    apk: []
  };

  var state = {
    theme: 'dark',
    accent: 'blue',
    wallpaper: 'wp-futuristic-aurora',
    transparency: 84,
    iconSize: 46,
    taskbarCompact: false,
    taskbarRounded: false,
    taskbarHidden: false,
    animations: true,
    lowRam: false,
    showDesktopWidgets: true,
    userName: 'User',
    weatherCity: 'Local Sky',
    weatherTemp: '28°C',
    notesText: 'Welcome to your HyperDroid PC Desktop workspace.\nWrite notes here and tap Save.',
    currentPage: 0,
    widgetOrder: DEFAULT_WIDGET_ORDER.slice(),
    widgetCalYear: new Date().getFullYear(),
    widgetCalMonth: new Date().getMonth(),
    localDesktopIds: [],
    localTaskbarIds: [],
    localFavoriteIds: [],
    localRecentMap: {},
    desktopFolders: [
      { id: 'folder:workspace', label: 'Workspace', items: ['internal:notes', 'internal:calculator', 'internal:calendar'] }
    ],
    customWebShortcuts: [],
    bookmarks: DEFAULT_BOOKMARKS.slice(),
    browserHistory: [],
    downloads: [],
    virtualFs: DEFAULT_VIRTUAL_FS,
    clipboardFile: null,
    selectedDrawerAppId: null,
    drawerCategory: 'All',
    drawerSort: 'az',
    startNav: 'home',
    startCategory: 'All',
    startAllApps: false,
    explorerRoot: 'home',
    explorerGrid: true,
    explorerQuery: '',
    explorerSelectedFile: null,
    settingsTab: 'personalization',
    installedAndroidApps: [],
    detectedRoles: {},
    floatingWindows: [],
    focusedWindowId: null,
    nextZIndex: 100,
    windowCounter: 0,
    showDesktopMinimizedIds: [],
    systemInfo: {
      model: 'Android Device',
      release: '15',
      sdkInt: 35,
      batteryPct: 72,
      charging: false,
      wifiConnected: true,
      wifiLabel: 'Connected',
      bluetoothOn: true,
      airplaneOn: false,
      dndOn: false,
      availRamMb: 3990,
      totalRamMb: 8192,
      storageFree: '63.8 GB',
      storageUsed: '64.2 GB',
      storageTotal: '128 GB',
      storageUsedPct: 50,
      volumePct: 65,
      brightnessPct: 85,
      isLowRamDevice: false,
      isAndroidGo: false,
      isDefaultHome: false,
      notifAccess: false,
      deviceSecure: false,
      locale: 'English'
    },
    notifications: []
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cloneObj(obj) {
    try { return JSON.parse(JSON.stringify(obj)); } catch (e) { return obj; }
  }

  function loadLocalState() {
    try {
      var raw = localStorage.getItem('artdroid_hyperdroid_state_v1');
      if (raw) {
        var parsed = JSON.parse(raw);
        for (var k in parsed) {
          if (Object.prototype.hasOwnProperty.call(parsed, k)) {
            state[k] = parsed[k];
          }
        }
      }
    } catch (e) {}

    if (!state.widgetOrder || state.widgetOrder.length !== 4) {
      state.widgetOrder = DEFAULT_WIDGET_ORDER.slice();
    }
    if (!state.bookmarks || state.bookmarks.length === 0) {
      state.bookmarks = DEFAULT_BOOKMARKS.slice();
    }
    if (!state.virtualFs) {
      state.virtualFs = cloneObj(DEFAULT_VIRTUAL_FS);
    }
    if (!state.desktopFolders || !state.desktopFolders.length) {
      state.desktopFolders = [
        { id: 'folder:workspace', label: 'Workspace', items: ['internal:notes', 'internal:calculator', 'internal:calendar'] }
      ];
    }
    if (!bridge && state.localDesktopIds.length === 0) {
      state.localDesktopIds = [
        'internal:file_manager',
        'internal:browser',
        'internal:google_search',
        'internal:youtube_web',
        'internal:gmail_web',
        'internal:drive_web',
        'internal:maps_web',
        'internal:settings'
      ];
    }
    if (!bridge && state.localTaskbarIds.length === 0) {
      state.localTaskbarIds = [
        'internal:calculator',
        'internal:calendar',
        'internal:gallery',
        'internal:music',
        'internal:notes'
      ];
    }
  }

  function saveLocalState() {
    try {
      localStorage.setItem('artdroid_hyperdroid_state_v1', JSON.stringify({
        theme: state.theme,
        accent: state.accent,
        wallpaper: state.wallpaper,
        transparency: state.transparency,
        iconSize: state.iconSize,
        taskbarCompact: state.taskbarCompact,
        taskbarRounded: state.taskbarRounded,
        taskbarHidden: state.taskbarHidden,
        animations: state.animations,
        lowRam: state.lowRam,
        showDesktopWidgets: state.showDesktopWidgets,
        userName: state.userName,
        weatherCity: state.weatherCity,
        weatherTemp: state.weatherTemp,
        notesText: state.notesText,
        widgetOrder: state.widgetOrder,
        localDesktopIds: state.localDesktopIds,
        localTaskbarIds: state.localTaskbarIds,
        localFavoriteIds: state.localFavoriteIds,
        localRecentMap: state.localRecentMap,
        desktopFolders: state.desktopFolders,
        customWebShortcuts: state.customWebShortcuts,
        bookmarks: state.bookmarks,
        browserHistory: state.browserHistory.slice(0, 40),
        downloads: state.downloads.slice(0, 30),
        virtualFs: state.virtualFs
      }));
    } catch (e) {}
  }

  function showToast(msg) {
    var el = $('toastBanner');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      el.classList.add('hidden');
    }, 2400);
  }

  function syncFromNativeBridge() {
    if (!bridge) return;
    try {
      if (typeof bridge.getSystemSnapshotJson === 'function') {
        var snap = JSON.parse(bridge.getSystemSnapshotJson());
        for (var k in snap) {
          if (Object.prototype.hasOwnProperty.call(snap, k)) {
            state.systemInfo[k] = snap[k];
          }
        }
        if (snap.isLowRamDevice && !localStorage.getItem('artdroid_lowram_tuned')) {
          state.lowRam = true;
          state.animations = !snap.isAndroidGo;
          localStorage.setItem('artdroid_lowram_tuned', '1');
        }
      }
      if (typeof bridge.getInstalledAppsJson === 'function') {
        var apps = JSON.parse(bridge.getInstalledAppsJson());
        if (apps && apps.length) {
          state.installedAndroidApps = apps;
        }
      }
      if (typeof bridge.getDetectedRolesJson === 'function') {
        var roles = JSON.parse(bridge.getDetectedRolesJson()) || [];
        var roleMap = {};
        for (var r = 0; r < roles.length; r++) {
          roleMap[roles[r]] = true;
        }
        state.detectedRoles = roleMap;
      }
      if (typeof bridge.getNotificationsJson === 'function') {
        state.notifications = JSON.parse(bridge.getNotificationsJson()) || [];
      }
    } catch (e) {}
  }

  function getAllApps() {
    var list = [];
    var i;

    if (bridge && state.installedAndroidApps.length > 0) {
      for (i = 0; i < state.installedAndroidApps.length; i++) {
        var a = state.installedAndroidApps[i];
        var appId = 'pkg:' + a.packageName + '/' + (a.activityName || '');
        var b64 = a.iconBase64 || '';
        if (!b64 && typeof bridge.getAppIconBase64 === 'function') {
          try {
            b64 = bridge.getAppIconBase64(a.packageName) || '';
            a.iconBase64 = b64;
          } catch (e) {}
        }
        list.push({
          id: appId,
          label: a.label,
          pkg: a.packageName,
          activityName: a.activityName || '',
          iconBase64: b64,
          iconKey: '',
          category: a.category || 'Other',
          lastUsedTimestamp: Math.max(a.lastUsedTimestamp || 0, state.localRecentMap[appId] || 0),
          isFavorite: !!a.isFavorite || !!a.isPinnedToStart || state.localFavoriteIds.indexOf(appId) !== -1,
          isPinnedToDesktop: !!a.isPinnedToDesktop || state.localDesktopIds.indexOf(appId) !== -1,
          isPinnedToTaskbar: !!a.isPinnedToTaskbar || state.localTaskbarIds.indexOf(appId) !== -1,
          isInternal: false
        });
      }

      for (i = 0; i < INTERNAL_APPS.length; i++) {
        var tool = INTERNAL_APPS[i];
        if (tool.alwaysShow || !state.detectedRoles[tool.role]) {
          list.push({
            id: tool.id,
            label: tool.label,
            pkg: '',
            activityName: '',
            iconBase64: '',
            iconKey: tool.iconKey,
            category: tool.category,
            role: tool.role,
            url: tool.url || '',
            lastUsedTimestamp: state.localRecentMap[tool.id] || 0,
            isFavorite: state.localFavoriteIds.indexOf(tool.id) !== -1,
            isPinnedToDesktop: state.localDesktopIds.indexOf(tool.id) !== -1,
            isPinnedToTaskbar: state.localTaskbarIds.indexOf(tool.id) !== -1,
            isInternal: true
          });
        }
      }
    } else {
      for (i = 0; i < INTERNAL_APPS.length; i++) {
        var t = INTERNAL_APPS[i];
        list.push({
          id: t.id,
          label: t.label,
          pkg: '',
          activityName: '',
          iconBase64: '',
          iconKey: t.iconKey,
          category: t.category,
          role: t.role,
          url: t.url || '',
          lastUsedTimestamp: state.localRecentMap[t.id] || 0,
          isFavorite: state.localFavoriteIds.indexOf(t.id) !== -1,
          isPinnedToDesktop: state.localDesktopIds.indexOf(t.id) !== -1,
          isPinnedToTaskbar: state.localTaskbarIds.indexOf(t.id) !== -1,
          isInternal: true
        });
      }
    }

    for (i = 0; i < state.customWebShortcuts.length; i++) {
      var ws = state.customWebShortcuts[i];
      list.push({
        id: ws.id,
        label: ws.label,
        pkg: '',
        activityName: '',
        iconBase64: '',
        iconKey: 'web',
        category: 'Internet',
        role: 'web_app',
        url: ws.url,
        lastUsedTimestamp: state.localRecentMap[ws.id] || 0,
        isFavorite: state.localFavoriteIds.indexOf(ws.id) !== -1,
        isPinnedToDesktop: true,
        isPinnedToTaskbar: state.localTaskbarIds.indexOf(ws.id) !== -1,
        isInternal: true,
        isWebShortcut: true
      });
    }

    list.sort(function (x, y) {
      return x.label.toLowerCase().localeCompare(y.label.toLowerCase());
    });
    return list;
  }

  function findAppById(id) {
    var all = getAllApps();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === id) return all[i];
    }
    return null;
  }

  function renderIconMarkup(app) {
    if (app && app.iconBase64) {
      return '<img src="data:image/png;base64,' + app.iconBase64 + '" alt="" loading="lazy" />';
    }
    var icons = window.ArtDroidIcons || {};
    if (app && app.iconKey && icons[app.iconKey]) {
      return icons[app.iconKey];
    }
    return icons.apps || '';
  }

  function applyThemeAndPersonalization() {
    var body = document.body;
    body.className = '';
    body.classList.add(state.theme === 'light' ? 'theme-light' : 'theme-dark');
    body.classList.add('accent-' + state.accent);
    if (state.lowRam) body.classList.add('low-ram');
    if (!state.animations) body.classList.add('no-anim');

    document.documentElement.style.setProperty('--icon-size', state.iconSize + 'px');
    $('wallpaperLayer').className = 'wallpaper-layer ' + state.wallpaper;
    $('desktopWidgetsColumn').classList.toggle('hidden', !state.showDesktopWidgets);

    var tb = $('taskbar');
    tb.classList.toggle('taskbar-compact', !!state.taskbarCompact);
    tb.classList.toggle('taskbar-rounded', !!state.taskbarRounded);
    if (state.taskbarHidden) {
      tb.classList.add('hidden');
      if (!$('desktopShell').classList.contains('hidden')) {
        $('btnShowTaskbar').classList.remove('hidden');
      }
    } else if (!$('desktopShell').classList.contains('hidden')) {
      tb.classList.remove('hidden');
      $('btnShowTaskbar').classList.add('hidden');
    }

    var dim = Math.max(0, (100 - state.systemInfo.brightnessPct) * 0.0055);
    $('brightnessDimmer').style.opacity = String(dim.toFixed(2));
  }

  function renderDesktopCalendarWidget() {
    var grid = $('widgetCalDaysGrid');
    var titleEl = $('widgetCalMonthTitle');
    if (!grid || !titleEl) return;

    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var year = state.widgetCalYear;
    var month = state.widgetCalMonth;
    titleEl.textContent = months[month] + ' ' + year;

    var firstJsDay = new Date(year, month, 1).getDay();
    var offsetMon = (firstJsDay + 6) % 7;
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var prevDays = new Date(year, month, 0).getDate();
    var now = new Date();

    var html = '';
    var i;
    for (i = offsetMon - 1; i >= 0; i--) {
      html += '<div class="wcal-day muted">' + (prevDays - i) + '</div>';
    }
    for (i = 1; i <= daysInMonth; i++) {
      var isToday = i === now.getDate() && month === now.getMonth() && year === now.getFullYear();
      html += '<div class="wcal-day' + (isToday ? ' today' : '') + '">' + i + '</div>';
    }
    var totalCells = offsetMon + daysInMonth;
    var rem = (7 - (totalCells % 7)) % 7;
    for (i = 1; i <= rem; i++) {
      html += '<div class="wcal-day muted">' + i + '</div>';
    }
    grid.innerHTML = html;
  }

  function updateClocksAndWidgets() {
    var now = new Date();
    var hh = ('0' + now.getHours()).slice(-2);
    var mm = ('0' + now.getMinutes()).slice(-2);
    var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var timeStr = hh + ':' + mm;
    var dateFull = days[now.getDay()] + ', ' + months[now.getMonth()] + ' ' + now.getDate();
    var dateShort = days[now.getDay()].slice(0, 3) + ', ' + now.getDate() + ' ' + months[now.getMonth()].slice(0, 3);

    $('lockTime').textContent = timeStr;
    $('lockDate').textContent = dateFull;
    $('widgetClockTime').textContent = timeStr;
    $('widgetClockDate').textContent = dateShort;
    $('tbTime').textContent = timeStr;
    $('tbDate').textContent = dateShort;
    $('notifDateLabel').textContent = dateFull;

    var info = state.systemInfo;
    $('lockNetworkPill').textContent = info.wifiLabel || 'Wi-Fi';
    $('lockBatteryPill').textContent = info.batteryPct + '%' + (info.charging ? ' ⚡' : '');

    var pct = Math.max(0, Math.min(100, info.batteryPct || 72));
    var ringColor = pct <= 20 ? '#ef4444' : (pct <= 45 ? '#38bdf8' : '#22c55e');
    $('widgetBatteryRing').style.background =
      'conic-gradient(' + ringColor + ' 0% ' + pct + '%, rgba(147, 197, 253, 0.18) ' + pct + '% 100%)';
    $('widgetBatteryPct').textContent = pct + '%';
    $('widgetBatteryStatus').textContent = info.charging ? 'Charging' : 'Remaining Battery';
    $('widgetDeviceModel').textContent = info.model + ' · Android ' + info.release;
    $('tbBatteryText').textContent = pct + '%';

    var usedRamMb = Math.max(0, (info.totalRamMb || 0) - (info.availRamMb || 0));
    var ramPct = info.totalRamMb > 0 ? Math.round((usedRamMb * 100) / info.totalRamMb) : 45;
    var usedGb = (usedRamMb / 1024).toFixed(1);
    var totalGb = ((info.totalRamMb || 4096) / 1024).toFixed(0);
    $('widgetRamFill').style.width = ramPct + '%';
    $('widgetRamValue').textContent = usedGb + ' / ' + totalGb + ' GB';

    var storagePct = typeof info.storageUsedPct === 'number' ? info.storageUsedPct : 50;
    $('widgetStorageFill').style.width = storagePct + '%';
    $('widgetStorageValue').textContent = (info.storageUsed || info.storageFree) + ' / ' + info.storageTotal;

    $('widgetWeatherTemp').textContent = state.weatherTemp;
    $('widgetWeatherValue').textContent = state.weatherCity;

    $('wccWifi').classList.toggle('active', !!info.wifiConnected);
    $('wccWifiSub').textContent = info.wifiConnected ? (info.wifiLabel || 'Connected') : 'Off';
    $('wccBt').classList.toggle('active', !!info.bluetoothOn);
    $('wccBtSub').textContent = info.bluetoothOn ? 'On' : 'Off';
    $('wccAir').classList.toggle('active', !!info.airplaneOn);
    $('wccAirSub').textContent = info.airplaneOn ? 'On' : 'Off';
    $('wccDnd').classList.toggle('active', !!info.dndOn);
    $('wccDndSub').textContent = info.dndOn ? 'On' : 'Off';
    $('wccBrightnessRange').value = String(info.brightnessPct);
    $('wccVolumeRange').value = String(info.volumePct);

    $('ccWifiTile').classList.toggle('active', !!info.wifiConnected);
    $('ccWifiStatus').textContent = info.wifiLabel || 'Wi-Fi';
    $('ccBluetoothTile').classList.toggle('active', !!info.bluetoothOn);
    $('ccBluetoothStatus').textContent = info.bluetoothOn ? 'On · Settings' : 'Off · Settings';
    $('ccAirplaneTile').classList.toggle('active', !!info.airplaneOn);
    $('ccAirplaneStatus').textContent = info.airplaneOn ? 'Enabled' : 'Off';
    $('ccDndTile').classList.toggle('active', !!info.dndOn);
    $('ccDndStatus').textContent = info.dndOn ? 'Active' : 'Off';
    $('ccDarkModeTile').classList.toggle('active', state.theme === 'dark');
    $('ccDarkModeStatus').textContent = state.theme === 'dark' ? 'Dark Active' : 'Light Active';
    $('ccBatteryStatus').textContent = pct + '% · ' + (info.charging ? 'Charging' : 'On Battery');
    $('ccBrightnessRange').value = String(info.brightnessPct);
    $('ccBrightnessVal').textContent = info.brightnessPct + '%';
    $('ccVolumeRange').value = String(info.volumePct);
    $('ccVolumeVal').textContent = info.volumePct + '%';

    var badge = $('tbNotifBadge');
    if (state.notifications.length > 0) {
      badge.textContent = String(state.notifications.length);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    $('startUserName').textContent = state.userName;
    $('startDeviceSub').textContent = info.model + ' · Android ' + info.release;
    var parts = state.userName.split(' ');
    var initials = ((parts[0] ? parts[0][0] : 'U') + (parts[1] ? parts[1][0] : '')).toUpperCase();
    $('startAvatar').textContent = initials || 'U';
  }

  function applyWidgetOrder() {
    var col = $('desktopWidgetsColumn');
    if (!col) return;
    var cards = {};
    var els = col.querySelectorAll('[data-widget-id]');
    var i;
    for (i = 0; i < els.length; i++) {
      cards[els[i].getAttribute('data-widget-id')] = els[i];
    }
    for (i = 0; i < state.widgetOrder.length; i++) {
      var id = state.widgetOrder[i];
      if (cards[id]) col.appendChild(cards[id]);
    }
  }

  function moveWidget(widgetId, dir) {
    var idx = state.widgetOrder.indexOf(widgetId);
    if (idx === -1) return;
    var nextIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (nextIdx < 0 || nextIdx >= state.widgetOrder.length) return;
    var tmp = state.widgetOrder[idx];
    state.widgetOrder[idx] = state.widgetOrder[nextIdx];
    state.widgetOrder[nextIdx] = tmp;
    saveLocalState();
    applyWidgetOrder();
  }

  function setupWidgetReordering() {
    var col = $('desktopWidgetsColumn');
    if (!col) return;
    var dragSrcId = null;
    var cards = col.querySelectorAll('.widget-card[data-widget-id]');
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        var wid = card.getAttribute('data-widget-id');
        card.addEventListener('dragstart', function (e) {
          dragSrcId = wid;
          card.classList.add('dragging');
          if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
        });
        card.addEventListener('dragend', function () {
          card.classList.remove('dragging');
          dragSrcId = null;
        });
        card.addEventListener('dragover', function (e) { e.preventDefault(); });
        card.addEventListener('drop', function (e) {
          e.preventDefault();
          if (!dragSrcId || dragSrcId === wid) return;
          var from = state.widgetOrder.indexOf(dragSrcId);
          var to = state.widgetOrder.indexOf(wid);
          if (from !== -1 && to !== -1) {
            state.widgetOrder.splice(from, 1);
            state.widgetOrder.splice(to, 0, dragSrcId);
            saveLocalState();
            applyWidgetOrder();
          }
        });

        var arrows = card.querySelectorAll('.widget-move-btn');
        for (var j = 0; j < arrows.length; j++) {
          arrows[j].addEventListener('click', function (ev) {
            ev.stopPropagation();
            moveWidget(wid, this.getAttribute('data-move'));
          });
        }
      })(cards[i]);
    }
    applyWidgetOrder();
  }

  /* =========================================================
   * CONTEXT MENU ENGINE
   * ========================================================= */
  function hideContextMenu() {
    var pop = $('contextPopover');
    if (pop) pop.classList.add('hidden');
  }

  function showContextMenu(x, y, items) {
    var pop = $('contextPopover');
    if (!pop || !items || items.length === 0) return;
    pop.innerHTML = '';
    for (var i = 0; i < items.length; i++) {
      (function (it) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ctx-btn' + (it.danger ? ' danger' : '');
        btn.textContent = it.label;
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          hideContextMenu();
          if (typeof it.action === 'function') it.action();
        });
        pop.appendChild(btn);
      })(items[i]);
    }
    pop.classList.remove('hidden');
    var pw = pop.offsetWidth || 185;
    var ph = pop.offsetHeight || 160;
    var safeX = Math.max(8, Math.min(window.innerWidth - pw - 8, x));
    var safeY = Math.max(8, Math.min(window.innerHeight - ph - 60, y));
    pop.style.left = safeX + 'px';
    pop.style.top = safeY + 'px';
  }

  function attachLongPressAndContext(el, buildItemsFn) {
    var timer = null;
    var fired = false;

    el.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      e.stopPropagation();
      showContextMenu(e.clientX, e.clientY, buildItemsFn(e));
    });

    el.addEventListener('touchstart', function (e) {
      fired = false;
      if (!e.touches || !e.touches.length) return;
      var tx = e.touches[0].clientX;
      var ty = e.touches[0].clientY;
      timer = setTimeout(function () {
        fired = true;
        showContextMenu(tx, ty, buildItemsFn(e));
      }, 480);
    }, { passive: true });

    el.addEventListener('touchend', function (e) {
      clearTimeout(timer);
      if (fired) e.preventDefault();
    });

    el.addEventListener('touchmove', function () {
      clearTimeout(timer);
    }, { passive: true });
  }

  function toggleArrayId(arr, id) {
    var idx = arr.indexOf(id);
    if (idx === -1) { arr.push(id); return true; }
    arr.splice(idx, 1);
    return false;
  }

  function toggleAppFavorite(app) {
    var nowFav;
    if (bridge && app.pkg && typeof bridge.toggleFavoriteApp === 'function') {
      nowFav = !!bridge.toggleFavoriteApp(app.pkg);
      syncFromNativeBridge();
    } else {
      nowFav = toggleArrayId(state.localFavoriteIds, app.id);
      saveLocalState();
    }
    app.isFavorite = nowFav;
    renderDesktopGrids();
    showToast((nowFav ? 'Pinned ' : 'Removed ') + app.label + (nowFav ? ' to Favorites' : ' from Favorites'));
    return nowFav;
  }

  function toggleAppDesktopPin(app) {
    var pinned;
    if (bridge && app.pkg && typeof bridge.toggleDesktopPin === 'function') {
      pinned = !!bridge.toggleDesktopPin(app.pkg, app.activityName || '', app.label);
      syncFromNativeBridge();
    } else {
      pinned = toggleArrayId(state.localDesktopIds, app.id);
      saveLocalState();
    }
    app.isPinnedToDesktop = pinned;
    renderDesktopGrids();
    showToast((pinned ? 'Pinned ' : 'Unpinned ') + app.label + ' on Desktop');
    return pinned;
  }

  function toggleAppTaskbarPin(app) {
    var pinned;
    if (bridge && app.pkg && typeof bridge.toggleTaskbarPin === 'function') {
      pinned = !!bridge.toggleTaskbarPin(app.pkg);
      syncFromNativeBridge();
    } else {
      pinned = toggleArrayId(state.localTaskbarIds, app.id);
      saveLocalState();
    }
    app.isPinnedToTaskbar = pinned;
    renderTaskbarItems();
    showToast((pinned ? 'Pinned ' : 'Unpinned ') + app.label + ' on Taskbar');
    return pinned;
  }

  function buildAppContextItems(app) {
    var items = [
      { label: 'Open ' + app.label, action: function () { launchDesktopApp(app); } },
      { label: app.isPinnedToTaskbar ? 'Unpin from Taskbar' : 'Pin to Taskbar', action: function () { toggleAppTaskbarPin(app); } },
      { label: app.isPinnedToDesktop ? 'Remove from Desktop' : 'Pin to Desktop', action: function () { toggleAppDesktopPin(app); } },
      { label: app.isFavorite ? 'Remove Favorite' : 'Add to Favorites', action: function () { toggleAppFavorite(app); } }
    ];
    if (state.desktopFolders.length > 0 && !app.isFolder) {
      items.push({
        label: 'Add to Folder: ' + state.desktopFolders[0].label,
        action: function () {
          var f = state.desktopFolders[0];
          if (f.items.indexOf(app.id) === -1) {
            f.items.push(app.id);
            saveLocalState();
            showToast('Added ' + app.label + ' to ' + f.label);
          }
        }
      });
    }
    if (app.isWebShortcut) {
      items.push({
        label: 'Delete Web Shortcut',
        danger: true,
        action: function () {
          state.customWebShortcuts = state.customWebShortcuts.filter(function (s) { return s.id !== app.id; });
          saveLocalState();
          renderDesktopGrids();
          showToast('Shortcut deleted');
        }
      });
    }
    if (bridge && app.pkg) {
      items.push({
        label: 'App Info',
        action: function () { bridge.openAppDetails(app.pkg); }
      });
    }
    return items;
  }

  function buildAppTile(app, isSelected) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'app-tile' + (isSelected ? ' selected' : '');
    btn.innerHTML =
      '<div class="app-icon-box">' + renderIconMarkup(app) + '</div>' +
      '<div class="app-tile-label"></div>';
    btn.querySelector('.app-tile-label').textContent = app.label;
    attachLongPressAndContext(btn, function () { return buildAppContextItems(app); });
    return btn;
  }

  /* =========================================================
   * DESKTOP FOLDERS & SHORTCUT CREATION WINDOWS
   * ========================================================= */
  function openDesktopFolderWindow(folder) {
    var icons = window.ArtDroidIcons || {};
    createFloatingWindow({
      singletonKey: folder.id,
      title: folder.label,
      iconHtml: icons.folder,
      width: 420,
      height: 360,
      onRender: function (bodyEl, winObj) {
        function drawFolder() {
          var html = '<div class="row-gap" style="justify-content:space-between;margin-bottom:10px">' +
            '<span class="window-sub">' + folder.items.length + ' items inside folder</span>' +
            '<div class="row-gap">' +
              '<button type="button" id="fldAddBtn" class="chip-action primary">+ Add App</button>' +
              '<button type="button" id="fldRenameBtn" class="chip-action">Rename</button>' +
            '</div>' +
          '</div>' +
          '<div id="fldPromptArea"></div>' +
          '<div class="desktop-folder-grid" id="fldGrid"></div>';
          bodyEl.innerHTML = html;

          var grid = bodyEl.querySelector('#fldGrid');
          var i;
          if (folder.items.length === 0) {
            grid.innerHTML = '<div class="setting-desc" style="grid-column:1/-1;text-align:center;padding:18px">Folder is empty. Drag an icon here or tap + Add App.</div>';
          } else {
            for (i = 0; i < folder.items.length; i++) {
              var app = findAppById(folder.items[i]);
              if (!app) continue;
              (function (item) {
                var tile = buildAppTile(item, false);
                tile.addEventListener('click', function () { launchDesktopApp(item); });
                grid.appendChild(tile);
              })(app);
            }
          }

          bodyEl.querySelector('#fldAddBtn').addEventListener('click', function () {
            var all = getAllApps();
            var area = bodyEl.querySelector('#fldPromptArea');
            var opts = '';
            for (var k = 0; k < all.length; k++) {
              opts += '<option value="' + escapeHtml(all[k].id) + '">' + escapeHtml(all[k].label) + '</option>';
            }
            area.innerHTML =
              '<div class="modal-prompt-bar">' +
                '<select id="fldSelApp" class="glass-input" style="flex:1">' + opts + '</select>' +
                '<button type="button" id="fldConfirmAdd" class="chip-action primary">Add</button>' +
              '</div>';
            area.querySelector('#fldConfirmAdd').addEventListener('click', function () {
              var chosen = area.querySelector('#fldSelApp').value;
              if (chosen && folder.items.indexOf(chosen) === -1) {
                folder.items.push(chosen);
                saveLocalState();
                drawFolder();
              }
            });
          });

          bodyEl.querySelector('#fldRenameBtn').addEventListener('click', function () {
            var area = bodyEl.querySelector('#fldPromptArea');
            area.innerHTML =
              '<div class="modal-prompt-bar">' +
                '<input id="fldRenameInp" type="text" class="glass-input" style="flex:1" value="' + escapeHtml(folder.label) + '" />' +
                '<button type="button" id="fldConfirmRename" class="chip-action primary">Save</button>' +
              '</div>';
            area.querySelector('#fldConfirmRename').addEventListener('click', function () {
              var name = (area.querySelector('#fldRenameInp').value || '').trim();
              if (name) {
                folder.label = name;
                winObj.title = name;
                saveLocalState();
                updateFloatingWindowDom(winObj.id);
                renderDesktopGrids();
                renderTaskbarItems();
                drawFolder();
              }
            });
          });
        }
        drawFolder();
      }
    });
  }

  function openNewFolderModal() {
    var icons = window.ArtDroidIcons || {};
    createFloatingWindow({
      singletonKey: 'new_desktop_folder',
      title: 'New Desktop Folder',
      iconHtml: icons.folder,
      width: 340,
      height: 200,
      onRender: function (bodyEl, winObj) {
        bodyEl.innerHTML =
          '<input id="inpNewDeskFolder" type="text" class="glass-input" placeholder="Folder name (e.g. Work, Games)" />' +
          '<div style="margin-top:12px;text-align:right"><button type="button" id="btnCreateDeskFolder" class="chip-action primary">Create Folder</button></div>';
        bodyEl.querySelector('#btnCreateDeskFolder').addEventListener('click', function () {
          var name = (bodyEl.querySelector('#inpNewDeskFolder').value || '').trim() || 'New Folder';
          state.desktopFolders.push({
            id: 'folder:' + Date.now(),
            label: name,
            items: []
          });
          saveLocalState();
          renderDesktopGrids();
          closeFloatingWindow(winObj.id);
          showToast('Created desktop folder "' + name + '"');
        });
      }
    });
  }

  function openNewWebShortcutModal() {
    var icons = window.ArtDroidIcons || {};
    createFloatingWindow({
      singletonKey: 'new_web_shortcut',
      title: 'Add Website Shortcut',
      iconHtml: icons.web,
      width: 360,
      height: 240,
      onRender: function (bodyEl, winObj) {
        bodyEl.innerHTML =
          '<input id="inpWsName" type="text" class="glass-input" placeholder="Shortcut name (e.g. GitHub)" />' +
          '<input id="inpWsUrl" type="url" class="glass-input" style="margin-top:8px" placeholder="https://github.com" />' +
          '<div style="margin-top:12px;text-align:right"><button type="button" id="btnSaveWs" class="chip-action primary">Add to Desktop</button></div>';
        bodyEl.querySelector('#btnSaveWs').addEventListener('click', function () {
          var label = (bodyEl.querySelector('#inpWsName').value || '').trim() || 'Web Shortcut';
          var url = normalizeUrl((bodyEl.querySelector('#inpWsUrl').value || '').trim() || 'https://www.google.com');
          state.customWebShortcuts.push({
            id: 'web:' + Date.now(),
            label: label,
            url: url
          });
          saveLocalState();
          renderDesktopGrids();
          closeFloatingWindow(winObj.id);
          showToast('Added "' + label + '" to Desktop');
        });
      }
    });
  }

  /* =========================================================
   * DESKTOP GRID (DRAG-AND-DROP REORDER + FOLDERS) & TASKBAR
   * ========================================================= */
  function pickPopularInstalledApps(apps, maxCount) {
    var priorityNames = ['chrome', 'google', 'youtube', 'play store', 'maps', 'whatsapp', 'instagram', 'tiktok', 'telegram', 'gallery', 'galeri', 'camera', 'kamera', 'settings', 'setelan', 'files', 'file explorer'];
    var picked = [];
    var seen = {};
    var p, i;
    for (p = 0; p < priorityNames.length; p++) {
      for (i = 0; i < apps.length; i++) {
        if (seen[apps[i].id]) continue;
        if (apps[i].label.toLowerCase().indexOf(priorityNames[p]) !== -1) {
          seen[apps[i].id] = true;
          picked.push(apps[i]);
          break;
        }
      }
      if (picked.length >= maxCount) break;
    }
    for (i = 0; i < apps.length && picked.length < maxCount; i++) {
      if (!seen[apps[i].id]) {
        seen[apps[i].id] = true;
        picked.push(apps[i]);
      }
    }
    return picked;
  }

  function renderDesktopGrids() {
    var apps = getAllApps();
    var icons = window.ArtDroidIcons || {};
    var i;

    var desktopApps = [];
    if (state.localDesktopIds.length > 0 && !bridge) {
      for (i = 0; i < state.localDesktopIds.length; i++) {
        var found = findAppById(state.localDesktopIds[i]);
        if (found) desktopApps.push(found);
      }
      for (i = 0; i < apps.length; i++) {
        if (apps[i].isWebShortcut && desktopApps.indexOf(apps[i]) === -1) {
          desktopApps.push(apps[i]);
        }
      }
    } else {
      for (i = 0; i < apps.length; i++) {
        if (apps[i].isPinnedToDesktop || apps[i].isFavorite || apps[i].isWebShortcut) {
          desktopApps.push(apps[i]);
        }
      }
    }
    if (desktopApps.length === 0) {
      desktopApps = pickPopularInstalledApps(apps, 8);
    }

    var grid1 = $('desktopShortcutsGrid');
    grid1.innerHTML = '';
    var dragId = null;

    // Render Desktop App & Web Shortcut Icons with Drag & Drop reordering
    for (i = 0; i < Math.min(10, desktopApps.length); i++) {
      (function (item) {
        var tile = buildAppTile(item, false);
        tile.draggable = true;
        tile.setAttribute('data-desktop-id', item.id);
        tile.addEventListener('click', function () { launchDesktopApp(item); });

        tile.addEventListener('dragstart', function (e) {
          dragId = item.id;
          tile.classList.add('dragging-icon');
          if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
        });
        tile.addEventListener('dragend', function () {
          tile.classList.remove('dragging-icon');
          dragId = null;
        });
        tile.addEventListener('dragover', function (e) {
          e.preventDefault();
          tile.classList.add('drop-target');
        });
        tile.addEventListener('dragleave', function () {
          tile.classList.remove('drop-target');
        });
        tile.addEventListener('drop', function (e) {
          e.preventDefault();
          tile.classList.remove('drop-target');
          if (!dragId || dragId === item.id) return;
          if (state.localDesktopIds.length === 0) {
            state.localDesktopIds = desktopApps.map(function (d) { return d.id; });
          }
          var from = state.localDesktopIds.indexOf(dragId);
          var to = state.localDesktopIds.indexOf(item.id);
          if (from !== -1 && to !== -1) {
            state.localDesktopIds.splice(from, 1);
            state.localDesktopIds.splice(to, 0, dragId);
            saveLocalState();
            renderDesktopGrids();
          }
        });
        grid1.appendChild(tile);
      })(desktopApps[i]);
    }

    // Render Desktop Folders (also accept dragged icons!)
    for (i = 0; i < state.desktopFolders.length; i++) {
      (function (folder) {
        var fBtn = document.createElement('button');
        fBtn.type = 'button';
        fBtn.className = 'app-tile';
        fBtn.innerHTML =
          '<div class="app-icon-box">' + icons.folder + '</div>' +
          '<div class="app-tile-label"></div>';
        fBtn.querySelector('.app-tile-label').textContent = folder.label;
        fBtn.addEventListener('click', function () { openDesktopFolderWindow(folder); });
        fBtn.addEventListener('dragover', function (e) {
          e.preventDefault();
          fBtn.classList.add('drop-target');
        });
        fBtn.addEventListener('dragleave', function () {
          fBtn.classList.remove('drop-target');
        });
        fBtn.addEventListener('drop', function (e) {
          e.preventDefault();
          fBtn.classList.remove('drop-target');
          if (dragId && folder.items.indexOf(dragId) === -1) {
            folder.items.push(dragId);
            saveLocalState();
            showToast('Moved shortcut into "' + folder.label + '"');
          }
        });
        attachLongPressAndContext(fBtn, function () {
          return [
            { label: 'Open Folder', action: function () { openDesktopFolderWindow(folder); } },
            {
              label: 'Delete Folder',
              danger: true,
              action: function () {
                state.desktopFolders = state.desktopFolders.filter(function (f) { return f.id !== folder.id; });
                saveLocalState();
                renderDesktopGrids();
              }
            }
          ];
        });
        grid1.appendChild(fBtn);
      })(state.desktopFolders[i]);
    }

    var grid2 = $('desktopPage2Grid');
    grid2.innerHTML = '';
    for (i = 0; i < apps.length; i++) {
      (function (item) {
        var tile = buildAppTile(item, false);
        tile.addEventListener('click', function () { launchDesktopApp(item); });
        grid2.appendChild(tile);
      })(apps[i]);
    }
    $('page2AppCount').textContent = apps.length + ' applications';
  }

  function renderTaskbarItems() {
    var apps = getAllApps();
    var pinnedWrap = $('taskbarPinnedApps');
    pinnedWrap.innerHTML = '';
    var i;

    var pinnedList = [];
    for (i = 0; i < apps.length; i++) {
      if (apps[i].isPinnedToTaskbar) pinnedList.push(apps[i]);
    }
    if (pinnedList.length === 0 && bridge) {
      pinnedList = pickPopularInstalledApps(apps, 6);
    }

    for (i = 0; i < pinnedList.length; i++) {
      (function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tb-pinned-btn';
        btn.title = item.label;
        btn.innerHTML = renderIconMarkup(item);
        btn.addEventListener('click', function () { launchDesktopApp(item); });
        attachLongPressAndContext(btn, function () { return buildAppContextItems(item); });
        pinnedWrap.appendChild(btn);
      })(pinnedList[i]);
    }

    var runWrap = $('taskbarRunningWindows');
    runWrap.innerHTML = '';
    for (i = 0; i < state.floatingWindows.length; i++) {
      (function (win) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tb-window-chip' +
          (win.id === state.focusedWindowId && !win.minimized ? ' active' : '') +
          (win.minimized ? ' minimized' : '');
        btn.title = win.title;
        btn.innerHTML =
          '<span class="tb-window-icon">' + win.iconHtml + '</span>' +
          '<span class="tb-window-label"></span>' +
          '<span class="tb-active-dot"></span>';
        btn.querySelector('.tb-window-label').textContent = win.title;

        btn.addEventListener('click', function () {
          if (win.minimized) {
            win.minimized = false;
            updateFloatingWindowDom(win.id);
            focusFloatingWindow(win.id);
          } else if (state.focusedWindowId === win.id) {
            win.minimized = true;
            updateFloatingWindowDom(win.id);
          } else {
            focusFloatingWindow(win.id);
          }
          renderTaskbarItems();
        });

        attachLongPressAndContext(btn, function () {
          return [
            {
              label: win.minimized ? 'Restore Window' : 'Minimize Window',
              action: function () {
                win.minimized = !win.minimized;
                updateFloatingWindowDom(win.id);
                if (!win.minimized) focusFloatingWindow(win.id);
                renderTaskbarItems();
              }
            },
            {
              label: 'Snap Left',
              action: function () { snapFloatingWindow(win.id, 'left'); }
            },
            {
              label: 'Snap Right',
              action: function () { snapFloatingWindow(win.id, 'right'); }
            },
            {
              label: win.maximized ? 'Restore Size' : 'Maximize Window',
              action: function () {
                win.minimized = false;
                win.snapped = null;
                win.maximized = !win.maximized;
                updateFloatingWindowDom(win.id);
                focusFloatingWindow(win.id);
                renderTaskbarItems();
              }
            },
            {
              label: 'Close Window',
              danger: true,
              action: function () { closeFloatingWindow(win.id); }
            }
          ];
        });

        runWrap.appendChild(btn);
      })(state.floatingWindows[i]);
    }
  }

  function recordRecentApp(app) {
    state.localRecentMap[app.id] = Date.now();
    saveLocalState();
  }

  function launchDesktopApp(app) {
    closeAllOverlays();
    hideContextMenu();
    recordRecentApp(app);

    // Real installed Android applications open natively via PackageManager Launch Intent
    if (app.pkg && bridge && typeof bridge.launchPackage === 'function') {
      var launched = false;
      try {
        launched = !!bridge.launchPackage(app.pkg, app.activityName || '');
      } catch (e) {}
      if (launched) return;
    }

    // Google & Web App Shortcuts open in the ArtDroid Multi-Tab Floating Browser
    if (app.role === 'web_app' && app.url) {
      openBrowserWindow(app.url, app);
      return;
    }

    // Internal Floating Windows or Native Android Role Fallbacks
    if (app.role === 'file_manager') { openFileManagerWindow(app); return; }
    if (app.role === 'browser') { openBrowserWindow('about:artdroid', app); return; }
    if (app.role === 'calculator') { openCalculatorWindow(app); return; }
    if (app.role === 'calendar') { openCalendarWindow(app); return; }
    if (app.role === 'clock') { openClockWindow(app); return; }
    if (app.role === 'gallery') { openMediaWindow('gallery', app); return; }
    if (app.role === 'music') { openMediaWindow('music', app); return; }
    if (app.role === 'video_player') { openMediaWindow('video', app); return; }
    if (app.role === 'notes') { openNotesWindow(app); return; }
    if (app.role === 'settings') { openSettingsWindow(app); return; }
    if (app.role === 'downloads') {
      if (bridge && typeof bridge.launchAppRole === 'function' && bridge.launchAppRole('downloads')) return;
      state.explorerRoot = 'downloads';
      openFileManagerWindow(app);
      return;
    }

    if (app.role && bridge && typeof bridge.launchAppRole === 'function') {
      if (bridge.launchAppRole(app.role)) return;
    }
    if (app.role === 'playstore') {
      openBrowserWindow('https://play.google.com/store', app);
      return;
    }
    showToast(app.label + ' uses the native Android ' + (app.role || 'system') + ' app on device');
  }

  function closeAllOverlays() {
    $('startMenuBackdrop').classList.add('hidden');
    $('startPowerMenu').classList.add('hidden');
    $('multitaskBackdrop').classList.add('hidden');
    $('appDrawerBackdrop').classList.add('hidden');
    $('controlCenterBackdrop').classList.add('hidden');
    $('notifBackdrop').classList.add('hidden');
    hideContextMenu();
  }

  function toggleShowDesktop() {
    closeAllOverlays();
    if (state.floatingWindows.length === 0) return;

    var anyVisible = false;
    var i;
    for (i = 0; i < state.floatingWindows.length; i++) {
      if (!state.floatingWindows[i].minimized) {
        anyVisible = true;
        break;
      }
    }

    if (anyVisible) {
      state.showDesktopMinimizedIds = [];
      for (i = 0; i < state.floatingWindows.length; i++) {
        if (!state.floatingWindows[i].minimized) {
          state.floatingWindows[i].minimized = true;
          state.showDesktopMinimizedIds.push(state.floatingWindows[i].id);
          updateFloatingWindowDom(state.floatingWindows[i].id);
        }
      }
      showToast('Showing Desktop');
    } else {
      for (i = 0; i < state.floatingWindows.length; i++) {
        var w = state.floatingWindows[i];
        if (state.showDesktopMinimizedIds.length === 0 || state.showDesktopMinimizedIds.indexOf(w.id) !== -1) {
          w.minimized = false;
          updateFloatingWindowDom(w.id);
        }
      }
      state.showDesktopMinimizedIds = [];
    }
    renderTaskbarItems();
  }

  /* =========================================================
   * FLOATING WINDOW ENGINE (DRAG, RESIZE, MIN/MAX, SNAP L/R)
   * ========================================================= */
  function createFloatingWindow(opts) {
    var existing = null;
    var i;
    if (opts.singletonKey) {
      for (i = 0; i < state.floatingWindows.length; i++) {
        if (state.floatingWindows[i].singletonKey === opts.singletonKey) {
          existing = state.floatingWindows[i];
          break;
        }
      }
    }
    if (existing) {
      existing.minimized = false;
      existing.title = opts.title || existing.title;
      existing.iconHtml = opts.iconHtml || existing.iconHtml;
      updateFloatingWindowDom(existing.id);
      focusFloatingWindow(existing.id);
      renderTaskbarItems();
      return existing;
    }

    state.windowCounter += 1;
    var winId = 'fw_' + state.windowCounter;
    var layer = $('floatingWindowsLayer');
    var lw = layer.clientWidth || window.innerWidth;
    var lh = layer.clientHeight || (window.innerHeight - 60);
    var isPhone = lw < 600;
    var offset = (state.floatingWindows.length % 5) * 16;

    var w = isPhone ? Math.max(270, lw - 14) : Math.min(opts.width || 620, lw - 32);
    var h = isPhone ? Math.min(opts.height || 480, lh - 14) : Math.min(opts.height || 460, lh - 24);
    var x = isPhone ? 7 : Math.max(12, Math.round((lw - w) / 2) + offset);
    var y = isPhone ? 7 : Math.max(12, Math.round((lh - h) / 2) + offset);

    var winObj = {
      id: winId,
      singletonKey: opts.singletonKey || null,
      title: opts.title,
      iconHtml: opts.iconHtml,
      x: x,
      y: y,
      width: w,
      height: h,
      maximized: false,
      minimized: false,
      snapped: null,
      zIndex: ++state.nextZIndex
    };
    state.floatingWindows.push(winObj);
    state.focusedWindowId = winId;

    var el = document.createElement('section');
    el.id = winId;
    el.className = 'fw-window glass-panel focused';
    el.style.left = winObj.x + 'px';
    el.style.top = winObj.y + 'px';
    el.style.width = winObj.width + 'px';
    el.style.height = winObj.height + 'px';
    el.style.zIndex = String(winObj.zIndex);

    el.innerHTML =
      '<header class="fw-header">' +
        '<div class="fw-title-wrap">' +
          '<span class="fw-app-icon">' + winObj.iconHtml + '</span>' +
          '<span class="fw-app-title"></span>' +
        '</div>' +
        '<div class="fw-controls">' +
          '<button type="button" class="fw-ctrl-btn snap-l" title="Snap Left">&#9703;</button>' +
          '<button type="button" class="fw-ctrl-btn snap-r" title="Snap Right">&#9704;</button>' +
          '<button type="button" class="fw-ctrl-btn min" title="Minimize">&#8212;</button>' +
          '<button type="button" class="fw-ctrl-btn max" title="Maximize">&#9633;</button>' +
          '<button type="button" class="fw-ctrl-btn close" title="Close">&#215;</button>' +
        '</div>' +
      '</header>' +
      '<div class="fw-body"></div>' +
      '<div class="fw-resize-handle"></div>';

    el.querySelector('.fw-app-title').textContent = winObj.title;
    layer.appendChild(el);

    var bodyEl = el.querySelector('.fw-body');
    if (typeof opts.onRender === 'function') {
      opts.onRender(bodyEl, winObj, el);
    }

    el.addEventListener('mousedown', function () { focusFloatingWindow(winId); });
    el.addEventListener('touchstart', function () { focusFloatingWindow(winId); }, { passive: true });

    el.querySelector('.fw-ctrl-btn.snap-l').addEventListener('click', function (e) {
      e.stopPropagation();
      snapFloatingWindow(winId, 'left');
    });
    el.querySelector('.fw-ctrl-btn.snap-r').addEventListener('click', function (e) {
      e.stopPropagation();
      snapFloatingWindow(winId, 'right');
    });
    el.querySelector('.fw-ctrl-btn.min').addEventListener('click', function (e) {
      e.stopPropagation();
      winObj.minimized = true;
      updateFloatingWindowDom(winId);
      renderTaskbarItems();
    });
    el.querySelector('.fw-ctrl-btn.max').addEventListener('click', function (e) {
      e.stopPropagation();
      winObj.snapped = null;
      winObj.maximized = !winObj.maximized;
      updateFloatingWindowDom(winId);
    });
    el.querySelector('.fw-ctrl-btn.close').addEventListener('click', function (e) {
      e.stopPropagation();
      closeFloatingWindow(winId);
    });

    attachDragBehavior(el.querySelector('.fw-header'), winObj, el);
    attachResizeBehavior(el.querySelector('.fw-resize-handle'), winObj, el);

    focusFloatingWindow(winId);
    renderTaskbarItems();
    return winObj;
  }

  function findWindowById(winId) {
    for (var i = 0; i < state.floatingWindows.length; i++) {
      if (state.floatingWindows[i].id === winId) return state.floatingWindows[i];
    }
    return null;
  }

  function snapFloatingWindow(winId, side) {
    var winObj = findWindowById(winId);
    if (!winObj) return;
    winObj.minimized = false;
    winObj.maximized = false;
    winObj.snapped = winObj.snapped === side ? null : side;
    updateFloatingWindowDom(winId);
    focusFloatingWindow(winId);
    renderTaskbarItems();
  }

  function updateFloatingWindowDom(winId) {
    var winObj = findWindowById(winId);
    var el = $(winId);
    if (!winObj || !el) return;
    el.classList.toggle('minimized', !!winObj.minimized);
    el.classList.toggle('maximized', !!winObj.maximized);
    el.classList.toggle('snapped-left', winObj.snapped === 'left');
    el.classList.toggle('snapped-right', winObj.snapped === 'right');
    el.classList.toggle('focused', state.focusedWindowId === winObj.id && !winObj.minimized);
    el.querySelector('.fw-app-title').textContent = winObj.title;
    el.querySelector('.fw-app-icon').innerHTML = winObj.iconHtml;
  }

  function focusFloatingWindow(winId) {
    state.focusedWindowId = winId;
    for (var i = 0; i < state.floatingWindows.length; i++) {
      var w = state.floatingWindows[i];
      var el = $(w.id);
      if (!el) continue;
      if (w.id === winId) {
        w.zIndex = ++state.nextZIndex;
        el.style.zIndex = String(w.zIndex);
        el.classList.add('focused');
      } else {
        el.classList.remove('focused');
      }
    }
  }

  function closeFloatingWindow(winId) {
    var next = [];
    for (var i = 0; i < state.floatingWindows.length; i++) {
      if (state.floatingWindows[i].id !== winId) {
        next.push(state.floatingWindows[i]);
      }
    }
    state.floatingWindows = next;
    var el = $(winId);
    if (el && el.parentNode) el.parentNode.removeChild(el);
    if (state.focusedWindowId === winId) {
      state.focusedWindowId = next.length ? next[next.length - 1].id : null;
    }
    renderTaskbarItems();
  }

  function attachDragBehavior(handle, winObj, winEl) {
    var dragging = false;
    var startX = 0;
    var startY = 0;
    var origX = 0;
    var origY = 0;

    function getPoint(e) {
      if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      return { x: e.clientX, y: e.clientY };
    }

    function onStart(e) {
      if (e.target && e.target.closest && e.target.closest('.fw-ctrl-btn')) return;
      if (winObj.maximized) return;
      if (winObj.snapped) {
        winObj.snapped = null;
        updateFloatingWindowDom(winObj.id);
      }
      dragging = true;
      var pt = getPoint(e);
      startX = pt.x;
      startY = pt.y;
      origX = winObj.x;
      origY = winObj.y;
      focusFloatingWindow(winObj.id);
    }

    function onMove(e) {
      if (!dragging) return;
      var pt = getPoint(e);
      var layer = $('floatingWindowsLayer');
      var maxX = Math.max(0, (layer.clientWidth || window.innerWidth) - 80);
      var maxY = Math.max(0, (layer.clientHeight || window.innerHeight) - 44);
      winObj.x = Math.max(-winObj.width + 80, Math.min(maxX, origX + (pt.x - startX)));
      winObj.y = Math.max(0, Math.min(maxY, origY + (pt.y - startY)));
      winEl.style.left = winObj.x + 'px';
      winEl.style.top = winObj.y + 'px';
    }

    function onEnd() { dragging = false; }

    handle.addEventListener('mousedown', onStart);
    handle.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchend', onEnd);
  }

  function attachResizeBehavior(handle, winObj, winEl) {
    var resizing = false;
    var startX = 0;
    var startY = 0;
    var origW = 0;
    var origH = 0;

    function getPoint(e) {
      if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      return { x: e.clientX, y: e.clientY };
    }

    function onStart(e) {
      if (winObj.maximized || winObj.snapped) return;
      e.stopPropagation();
      resizing = true;
      var pt = getPoint(e);
      startX = pt.x;
      startY = pt.y;
      origW = winObj.width;
      origH = winObj.height;
    }

    function onMove(e) {
      if (!resizing) return;
      var pt = getPoint(e);
      winObj.width = Math.max(270, origW + (pt.x - startX));
      winObj.height = Math.max(220, origH + (pt.y - startY));
      winEl.style.width = winObj.width + 'px';
      winEl.style.height = winObj.height + 'px';
    }

    function onEnd() { resizing = false; }

    handle.addEventListener('mousedown', onStart);
    handle.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchend', onEnd);
  }

  /* =========================================================
   * MULTITASKING / TASK SWITCHER & RECENT APPS
   * ========================================================= */
  function openMultitaskingOverlay() {
    closeAllOverlays();
    syncFromNativeBridge();
    $('multitaskBackdrop').classList.remove('hidden');

    var winGrid = $('multitaskWindowsGrid');
    winGrid.innerHTML = '';
    var i;
    if (state.floatingWindows.length === 0) {
      winGrid.innerHTML = '<div class="setting-desc" style="grid-column:1/-1">No floating windows currently open.</div>';
    } else {
      for (i = 0; i < state.floatingWindows.length; i++) {
        (function (w) {
          var card = document.createElement('div');
          card.className = 'multitask-card' + (w.id === state.focusedWindowId && !w.minimized ? ' focused' : '');
          card.innerHTML =
            '<div class="row-gap">' +
              '<span class="fw-app-icon">' + w.iconHtml + '</span>' +
              '<strong class="file-name" style="flex:1">' + escapeHtml(w.title) + '</strong>' +
            '</div>' +
            '<div class="row-gap" style="flex-wrap:wrap">' +
              '<button type="button" class="chip-action primary mt-focus">' + (w.minimized ? 'Restore' : 'Focus') + '</button>' +
              '<button type="button" class="chip-action mt-snap-l">Snap L</button>' +
              '<button type="button" class="chip-action mt-snap-r">Snap R</button>' +
              '<button type="button" class="chip-action mt-close">Close</button>' +
            '</div>';
          card.querySelector('.mt-focus').addEventListener('click', function () {
            closeAllOverlays();
            w.minimized = false;
            updateFloatingWindowDom(w.id);
            focusFloatingWindow(w.id);
            renderTaskbarItems();
          });
          card.querySelector('.mt-snap-l').addEventListener('click', function () {
            closeAllOverlays();
            snapFloatingWindow(w.id, 'left');
          });
          card.querySelector('.mt-snap-r').addEventListener('click', function () {
            closeAllOverlays();
            snapFloatingWindow(w.id, 'right');
          });
          card.querySelector('.mt-close').addEventListener('click', function () {
            closeFloatingWindow(w.id);
            openMultitaskingOverlay();
          });
          winGrid.appendChild(card);
        })(state.floatingWindows[i]);
      }
    }

    var recGrid = $('multitaskRecentGrid');
    recGrid.innerHTML = '';
    var apps = getAllApps();
    var recent = apps.slice().filter(function (a) { return a.lastUsedTimestamp > 0; });
    recent.sort(function (a, b) { return b.lastUsedTimestamp - a.lastUsedTimestamp; });
    if (recent.length === 0) recent = pickPopularInstalledApps(apps, 8);

    for (i = 0; i < Math.min(12, recent.length); i++) {
      (function (item) {
        var row = document.createElement('button');
        row.type = 'button';
        row.className = 'file-row';
        row.innerHTML = '<span class="fw-app-icon">' + renderIconMarkup(item) + '</span>' +
          '<div style="min-width:0"><div class="file-name"></div><div class="file-meta"></div></div>';
        row.querySelector('.file-name').textContent = item.label;
        row.querySelector('.file-meta').textContent = item.pkg ? 'Android App' : 'Desktop Module';
        row.addEventListener('click', function () { launchDesktopApp(item); });
        recGrid.appendChild(row);
      })(recent[i]);
    }
  }

  /* =========================================================
   * UPGRADED FILE EXPLORER (Create Folder, Rename, Copy, Move, Paste, Delete, Details, SAF)
   * ========================================================= */
  function openFileManagerWindow(appOpt) {
    var icons = window.ArtDroidIcons || {};
    var title = (appOpt && appOpt.label) ? appOpt.label : 'File Explorer';
    var iconHtml = appOpt ? renderIconMarkup(appOpt) : icons.file_manager;

    createFloatingWindow({
      singletonKey: 'file_manager',
      title: title,
      iconHtml: iconHtml,
      width: 700,
      height: 470,
      onRender: function (bodyEl) {
        var info = state.systemInfo;
        var storagePct = typeof info.storageUsedPct === 'number' ? info.storageUsedPct : 50;
        var storageText = (info.storageUsed || info.storageFree) + ' / ' + info.storageTotal;

        bodyEl.innerHTML =
          '<div class="explorer-toolbar">' +
            '<button id="fwExpBack" type="button" class="chip-action">Home</button>' +
            '<input id="fwExpSearch" type="search" class="glass-input" placeholder="Search files..." autocomplete="off" />' +
            '<button id="fwExpNewFolder" type="button" class="chip-action">+ Folder</button>' +
            '<button id="fwExpPaste" type="button" class="chip-action hidden">Paste</button>' +
            '<button id="fwExpToggle" type="button" class="chip-action">List</button>' +
            '<button id="fwExpSaf" type="button" class="chip-action primary">Android SAF</button>' +
          '</div>' +
          '<div id="fwExpPromptArea"></div>' +
          '<div class="explorer-body">' +
            '<aside class="explorer-sidebar">' +
              '<button type="button" class="explorer-nav-btn active" data-root="home">Home</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="recent">Recent Files</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="internal">Internal Storage</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="downloads">Downloads</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="documents">Documents</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="pictures">Pictures</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="music">Music</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="movies">Movies</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="apk">APK Files</button>' +
            '</aside>' +
            '<div class="explorer-main-col">' +
              '<div id="fwExpPane" class="explorer-files-pane grid-mode"></div>' +
              '<div id="fwExpDetails" class="explorer-details-bar hidden"></div>' +
              '<div class="explorer-storage-footer">' +
                '<span class="file-meta">Internal Storage</span>' +
                '<div class="widget-bar" style="flex:1"><div class="widget-bar-fill accent-cyan-fill" style="width:' + storagePct + '%"></div></div>' +
                '<span class="file-meta">' + escapeHtml(storageText) + '</span>' +
              '</div>' +
            '</div>' +
          '</div>';

        var pane = bodyEl.querySelector('#fwExpPane');
        var detailsBar = bodyEl.querySelector('#fwExpDetails');
        var promptArea = bodyEl.querySelector('#fwExpPromptArea');
        var searchInp = bodyEl.querySelector('#fwExpSearch');
        var toggleBtn = bodyEl.querySelector('#fwExpToggle');
        var pasteBtn = bodyEl.querySelector('#fwExpPaste');
        var navBtns = bodyEl.querySelectorAll('.explorer-nav-btn');

        function refreshPasteState() {
          if (state.clipboardFile && state.explorerRoot !== 'home' && state.explorerRoot !== 'recent' && state.explorerRoot !== 'apk') {
            pasteBtn.classList.remove('hidden');
            pasteBtn.textContent = (state.clipboardFile.mode === 'move' ? 'Move: ' : 'Paste: ') + state.clipboardFile.item.name.slice(0, 12);
          } else {
            pasteBtn.classList.add('hidden');
          }
        }

        function setSidebarActive(rootKey) {
          state.explorerRoot = rootKey;
          for (var k = 0; k < navBtns.length; k++) {
            navBtns[k].classList.toggle('active', navBtns[k].getAttribute('data-root') === rootKey);
          }
          refreshPasteState();
        }

        function getVirtualBucketKey(rootKey) {
          if (rootKey === 'videos') return 'movies';
          return state.virtualFs[rootKey] ? rootKey : 'internal';
        }

        function showInlineRename(item) {
          promptArea.innerHTML =
            '<div class="modal-prompt-bar">' +
              '<input id="fwExpRenameInp" type="text" class="glass-input" style="flex:1" value="' + escapeHtml(item.name) + '" />' +
              '<button type="button" id="fwExpRenameSave" class="chip-action primary">Rename</button>' +
              '<button type="button" id="fwExpRenameCancel" class="chip-action">Cancel</button>' +
            '</div>';
          promptArea.querySelector('#fwExpRenameCancel').addEventListener('click', function () { promptArea.innerHTML = ''; });
          promptArea.querySelector('#fwExpRenameSave').addEventListener('click', function () {
            var newName = (promptArea.querySelector('#fwExpRenameInp').value || '').trim();
            if (!newName) return;
            if (bridge && item.path && typeof bridge.renameFile === 'function') {
              var ok = !!bridge.renameFile(item.path, newName);
              showToast(ok ? 'Renamed to ' + newName : 'Rename requires SAF write permission');
            } else {
              item.name = newName;
              saveLocalState();
              showToast('Renamed to ' + newName);
            }
            promptArea.innerHTML = '';
            detailsBar.classList.add('hidden');
            drawFiles();
          });
        }

        function showDetails(item) {
          state.explorerSelectedFile = item;
          detailsBar.classList.remove('hidden');
          detailsBar.innerHTML =
            '<div style="min-width:0">' +
              '<strong>' + escapeHtml(item.name) + '</strong> ' +
              '<span class="file-meta">· ' + escapeHtml(item.mimeType || (item.isDirectory ? 'Folder' : 'File')) +
              ' · ' + escapeHtml(item.sizeLabel || '') + ' · ' + escapeHtml(item.date || '') + '</span>' +
            '</div>' +
            '<div class="row-gap" style="flex-wrap:wrap">' +
              '<button type="button" id="fwActOpen" class="chip-action primary">Open</button>' +
              '<button type="button" id="fwActRename" class="chip-action">Rename</button>' +
              '<button type="button" id="fwActCopy" class="chip-action">Copy</button>' +
              '<button type="button" id="fwActMove" class="chip-action">Move</button>' +
              '<button type="button" id="fwActDel" class="chip-action">Delete</button>' +
            '</div>';

          detailsBar.querySelector('#fwActOpen').addEventListener('click', function () {
            if (item.isDirectory && item.rootNav) {
              setSidebarActive(item.rootNav);
              detailsBar.classList.add('hidden');
              drawFiles();
            } else if (item.isDirectory && item.path && bridge) {
              state.explorerRoot = item.path;
              detailsBar.classList.add('hidden');
              drawFiles();
            } else if (bridge && item.path && typeof bridge.openLocalFile === 'function') {
              if (!bridge.openLocalFile(item.path)) {
                bridge.openNativeFileExplorer(state.explorerRoot);
              }
            } else {
              showToast('Opened ' + item.name);
            }
          });
          detailsBar.querySelector('#fwActRename').addEventListener('click', function () { showInlineRename(item); });
          detailsBar.querySelector('#fwActCopy').addEventListener('click', function () {
            state.clipboardFile = { mode: 'copy', item: cloneObj(item), fromRoot: state.explorerRoot };
            refreshPasteState();
            showToast('Copied "' + item.name + '" — open destination folder and tap Paste');
          });
          detailsBar.querySelector('#fwActMove').addEventListener('click', function () {
            state.clipboardFile = { mode: 'move', item: cloneObj(item), fromRoot: state.explorerRoot };
            refreshPasteState();
            showToast('Ready to move "' + item.name + '" — open destination folder and tap Move');
          });
          detailsBar.querySelector('#fwActDel').addEventListener('click', function () {
            if (bridge && item.path && typeof bridge.deleteFile === 'function') {
              var ok = !!bridge.deleteFile(item.path);
              showToast(ok ? 'Deleted ' + item.name : 'Delete requires SAF write permission');
            } else {
              var bucket = state.virtualFs[getVirtualBucketKey(state.explorerRoot)] || [];
              state.virtualFs[getVirtualBucketKey(state.explorerRoot)] = bucket.filter(function (x) { return x.name !== item.name; });
              saveLocalState();
              showToast('Deleted ' + item.name);
            }
            detailsBar.classList.add('hidden');
            drawFiles();
          });
        }

        function drawFiles() {
          refreshPasteState();
          var files = [];
          if (state.explorerRoot === 'home') {
            files = [
              { name: 'Downloads', isDirectory: true, rootNav: 'downloads', sizeLabel: 'Folder', date: 'Device Storage', mimeType: 'Directory' },
              { name: 'Documents', isDirectory: true, rootNav: 'documents', sizeLabel: 'Folder', date: 'Device Storage', mimeType: 'Directory' },
              { name: 'Pictures', isDirectory: true, rootNav: 'pictures', sizeLabel: 'Folder', date: 'Device Storage', mimeType: 'Directory' },
              { name: 'Music', isDirectory: true, rootNav: 'music', sizeLabel: 'Folder', date: 'Device Storage', mimeType: 'Directory' },
              { name: 'Movies', isDirectory: true, rootNav: 'movies', sizeLabel: 'Folder', date: 'Device Storage', mimeType: 'Directory' },
              { name: 'APK Files', isDirectory: false, rootNav: 'apk', iconKey: 'apk', sizeLabel: 'Installers', date: 'Packages', mimeType: 'APK Archive' }
            ];
          } else {
            if (bridge && typeof bridge.listFilesJson === 'function') {
              try { files = JSON.parse(bridge.listFilesJson(state.explorerRoot)) || []; } catch (e) {}
            }
            if (!bridge) {
              if (state.explorerRoot === 'recent') {
                files = (state.virtualFs.downloads || []).concat(state.virtualFs.documents || []);
              } else {
                files = state.virtualFs[getVirtualBucketKey(state.explorerRoot)] || [];
              }
            }
          }

          var q = (state.explorerQuery || '').toLowerCase().trim();
          pane.className = 'explorer-files-pane ' + (state.explorerGrid ? 'grid-mode' : 'list-mode');
          toggleBtn.textContent = state.explorerGrid ? 'List View' : 'Grid View';
          pane.innerHTML = '';

          if (files.length === 0) {
            pane.innerHTML = '<div class="setting-desc" style="grid-column:1/-1;text-align:center;padding:24px">No files shown here yet. Tap <strong>Android SAF</strong> for scoped Android folder access or create a new folder.</div>';
            return;
          }

          for (var i = 0; i < files.length; i++) {
            var f = files[i];
            if (q && f.name.toLowerCase().indexOf(q) === -1) continue;
            (function (item) {
              var row = document.createElement('button');
              row.type = 'button';
              row.className = state.explorerGrid ? 'file-grid-card' : 'file-row';
              var svgIcon = item.iconKey && icons[item.iconKey]
                ? icons[item.iconKey]
                : (item.isDirectory ? icons.folder : icons.file);
              row.innerHTML = '<span class="file-svg">' + svgIcon + '</span>' +
                '<div style="min-width:0"><div class="file-name"></div><div class="file-meta"></div></div>';
              row.querySelector('.file-name').textContent = item.name;
              row.querySelector('.file-meta').textContent = (item.sizeLabel || 'File');
              row.addEventListener('click', function () {
                if (item.rootNav && state.explorerRoot === 'home') {
                  setSidebarActive(item.rootNav);
                  detailsBar.classList.add('hidden');
                  drawFiles();
                } else {
                  showDetails(item);
                }
              });
              attachLongPressAndContext(row, function () {
                return [
                  { label: 'Details & Actions', action: function () { showDetails(item); } },
                  { label: 'Rename', action: function () { showInlineRename(item); } },
                  {
                    label: 'Copy',
                    action: function () {
                      state.clipboardFile = { mode: 'copy', item: cloneObj(item), fromRoot: state.explorerRoot };
                      refreshPasteState();
                      showToast('Copied "' + item.name + '"');
                    }
                  },
                  {
                    label: 'Move',
                    action: function () {
                      state.clipboardFile = { mode: 'move', item: cloneObj(item), fromRoot: state.explorerRoot };
                      refreshPasteState();
                      showToast('Ready to move "' + item.name + '"');
                    }
                  }
                ];
              });
              pane.appendChild(row);
            })(f);
          }
        }

        for (var j = 0; j < navBtns.length; j++) {
          navBtns[j].addEventListener('click', function () {
            setSidebarActive(this.getAttribute('data-root'));
            detailsBar.classList.add('hidden');
            promptArea.innerHTML = '';
            drawFiles();
          });
        }
        bodyEl.querySelector('#fwExpBack').addEventListener('click', function () {
          setSidebarActive('home');
          detailsBar.classList.add('hidden');
          drawFiles();
        });
        bodyEl.querySelector('#fwExpNewFolder').addEventListener('click', function () {
          if (state.explorerRoot === 'home' || state.explorerRoot === 'recent' || state.explorerRoot === 'apk') {
            setSidebarActive('downloads');
          }
          promptArea.innerHTML =
            '<div class="modal-prompt-bar">' +
              '<input id="fwExpNewFldInp" type="text" class="glass-input" style="flex:1" placeholder="New folder name..." />' +
              '<button type="button" id="fwExpNewFldCreate" class="chip-action primary">Create</button>' +
              '<button type="button" id="fwExpNewFldCancel" class="chip-action">Cancel</button>' +
            '</div>';
          promptArea.querySelector('#fwExpNewFldCancel').addEventListener('click', function () { promptArea.innerHTML = ''; });
          promptArea.querySelector('#fwExpNewFldCreate').addEventListener('click', function () {
            var name = (promptArea.querySelector('#fwExpNewFldInp').value || '').trim();
            if (!name) return;
            if (bridge && typeof bridge.createFolder === 'function') {
              var ok = !!bridge.createFolder(state.explorerRoot, name);
              showToast(ok ? 'Folder created: ' + name : 'Folder creation requires storage permission / SAF');
            } else {
              var bucket = getVirtualBucketKey(state.explorerRoot);
              state.virtualFs[bucket].unshift({
                name: name,
                isDirectory: true,
                sizeLabel: 'Folder',
                date: 'Just now',
                path: '/virtual/' + bucket + '/' + name,
                mimeType: 'Directory'
              });
              saveLocalState();
              showToast('Created folder "' + name + '"');
            }
            promptArea.innerHTML = '';
            drawFiles();
          });
        });

        pasteBtn.addEventListener('click', function () {
          if (!state.clipboardFile) return;
          var clip = state.clipboardFile;
          if (bridge && clip.item.path) {
            var ok = clip.mode === 'move'
              ? !!bridge.moveFile(clip.item.path, state.explorerRoot)
              : !!bridge.copyFile(clip.item.path, state.explorerRoot);
            showToast(ok ? (clip.mode === 'move' ? 'Moved ' : 'Copied ') + clip.item.name : 'Operation requires storage permission / SAF');
          } else {
            var destBucket = getVirtualBucketKey(state.explorerRoot);
            var copyObj = cloneObj(clip.item);
            copyObj.path = '/virtual/' + destBucket + '/' + copyObj.name;
            state.virtualFs[destBucket].unshift(copyObj);
            if (clip.mode === 'move' && clip.fromRoot) {
              var srcBucket = getVirtualBucketKey(clip.fromRoot);
              state.virtualFs[srcBucket] = (state.virtualFs[srcBucket] || []).filter(function (x) { return x.name !== clip.item.name; });
            }
            saveLocalState();
            showToast((clip.mode === 'move' ? 'Moved ' : 'Pasted ') + clip.item.name);
          }
          if (clip.mode === 'move') state.clipboardFile = null;
          drawFiles();
        });

        toggleBtn.addEventListener('click', function () {
          state.explorerGrid = !state.explorerGrid;
          drawFiles();
        });
        searchInp.addEventListener('input', function () {
          state.explorerQuery = this.value;
          drawFiles();
        });
        bodyEl.querySelector('#fwExpSaf').addEventListener('click', function () {
          if (bridge && typeof bridge.openNativeFileExplorer === 'function') bridge.openNativeFileExplorer('saf');
          else showToast('Android Storage Access Framework picker runs on Android device');
        });
        setSidebarActive(state.explorerRoot || 'home');
        drawFiles();
      }
    });
  }

  /* =========================================================
   * GOOGLE & WEB BROWSER (Multi-Tab, Search, Bookmarks, History, Downloads)
   * ========================================================= */
  function normalizeUrl(raw) {
    var u = (raw || '').trim();
    if (!u || u === 'about:artdroid') return 'about:artdroid';
    if (u.indexOf('http://') === 0 || u.indexOf('https://') === 0) return u;
    if (looksLikeUrl(u)) return 'https://' + u;
    return 'https://www.google.com/search?q=' + encodeURIComponent(u);
  }

  function looksLikeUrl(text) {
    return /^https?:\/\//i.test(text) || /^[a-z0-9-]+\.[a-z]{2,}(\/.*)?$/i.test(text);
  }

  function extractHostTitle(url) {
    if (url === 'about:artdroid') return 'ArtDroid Browser';
    try {
      var m = url.match(/^https?:\/\/([^\/:?#]+)/i);
      return m ? m[1].replace(/^www\./, '') : 'Web';
    } catch (e) {
      return 'Web';
    }
  }

  function openBrowserWindow(initialUrl, appOpt) {
    var icons = window.ArtDroidIcons || {};
    var startUrl = normalizeUrl(initialUrl || 'about:artdroid');
    var winTitle = appOpt ? appOpt.label : 'Browser';
    var iconHtml = appOpt ? renderIconMarkup(appOpt) : (icons.browser || icons.web);

    createFloatingWindow({
      title: winTitle,
      iconHtml: iconHtml,
      width: 720,
      height: 490,
      onRender: function (bodyEl, winObj) {
        var tabs = [{ url: startUrl, title: extractHostTitle(startUrl), history: [startUrl], histIdx: 0 }];
        var activeIdx = 0;
        var drawerMode = null;

        bodyEl.innerHTML =
          '<div class="fw-browser-tabs" id="fwTabsStrip"></div>' +
          '<div class="fw-browser-bar">' +
            '<button type="button" class="chip-action fw-url-back" title="Back">&lsaquo;</button>' +
            '<button type="button" class="chip-action fw-url-home" title="Home">Home</button>' +
            '<input type="text" class="glass-input fw-url-inp" value="" placeholder="Search Google or enter URL..." />' +
            '<button type="button" class="chip-action primary fw-url-go">Go</button>' +
            '<button type="button" class="chip-action fw-btn-bm" title="Save Bookmark">&#9733;</button>' +
            '<button type="button" class="chip-action fw-btn-hist" title="History">History</button>' +
            '<button type="button" class="chip-action fw-btn-dl" title="Downloads">DL</button>' +
            '<button type="button" class="chip-action fw-url-ext" title="Open in Chrome / External">Chrome</button>' +
          '</div>' +
          '<div id="fwBrowserDrawer" class="fw-browser-drawer hidden"></div>' +
          '<div id="fwBrowserHome" class="fw-browser-home">' +
            '<div class="fw-browser-logo">' + (icons.artdroid || '') + '</div>' +
            '<h2 class="fw-browser-title">ArtDroid</h2>' +
            '<p class="fw-browser-sub">Your Desktop, Your World · Powered by Google Search</p>' +
            '<div class="fw-browser-bar" style="width:100%;max-width:420px;margin-bottom:12px">' +
              '<input type="search" id="fwHomeGoogleInp" class="glass-input" placeholder="Search Google or enter URL..." />' +
              '<button type="button" id="fwHomeGoogleGo" class="chip-action primary">Google</button>' +
            '</div>' +
            '<div class="chip-strip" style="justify-content:center;flex-wrap:wrap">' +
              '<button type="button" class="chip-action primary" data-bm="https://www.google.com">Google</button>' +
              '<button type="button" class="chip-action" data-bm="https://m.youtube.com">YouTube</button>' +
              '<button type="button" class="chip-action" data-bm="https://mail.google.com">Gmail</button>' +
              '<button type="button" class="chip-action" data-bm="https://drive.google.com">Drive</button>' +
              '<button type="button" class="chip-action" data-bm="https://maps.google.com">Maps</button>' +
              '<button type="button" class="chip-action" data-bm="https://en.m.wikipedia.org/wiki/Android_(operating_system)">Wikipedia</button>' +
            '</div>' +
          '</div>' +
          '<iframe class="fw-browser-frame hidden" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>';

        var tabsStrip = bodyEl.querySelector('#fwTabsStrip');
        var urlInp = bodyEl.querySelector('.fw-url-inp');
        var drawer = bodyEl.querySelector('#fwBrowserDrawer');
        var homeView = bodyEl.querySelector('#fwBrowserHome');
        var frame = bodyEl.querySelector('.fw-browser-frame');

        function renderDrawer() {
          if (!drawerMode) {
            drawer.classList.add('hidden');
            return;
          }
          drawer.classList.remove('hidden');
          var html = '<div class="row-gap" style="justify-content:space-between;margin-bottom:4px">' +
            '<strong>' + (drawerMode === 'bookmarks' ? 'Bookmarks' : (drawerMode === 'history' ? 'Browser History' : 'Download Manager')) + '</strong>' +
            '<button type="button" id="fwCloseDrawer" class="widget-mini-btn">Close</button>' +
          '</div>';
          var i;
          if (drawerMode === 'bookmarks') {
            for (i = 0; i < state.bookmarks.length; i++) {
              html += '<div class="row-gap"><button type="button" class="ctx-btn" style="flex:1" data-nav="' + escapeHtml(state.bookmarks[i].url) + '">' +
                escapeHtml(state.bookmarks[i].title) + ' <span class="file-meta">(' + escapeHtml(state.bookmarks[i].url) + ')</span></button>' +
                '<button type="button" class="widget-mini-btn" data-del-bm="' + i + '">×</button></div>';
            }
          } else if (drawerMode === 'history') {
            if (state.browserHistory.length === 0) html += '<div class="file-meta">No browsing history yet.</div>';
            for (i = 0; i < state.browserHistory.length; i++) {
              html += '<button type="button" class="ctx-btn" data-nav="' + escapeHtml(state.browserHistory[i].url) + '">' +
                escapeHtml(state.browserHistory[i].title) + ' · <span class="file-meta">' + escapeHtml(state.browserHistory[i].time) + '</span></button>';
            }
          } else if (drawerMode === 'downloads') {
            html += '<div class="row-gap"><input id="fwDlUrlInp" type="url" class="glass-input" placeholder="Direct file URL to download..." />' +
              '<button type="button" id="fwDlStartBtn" class="chip-action primary">Download</button></div>';
            if (state.downloads.length === 0) html += '<div class="file-meta">No downloads queued yet.</div>';
            for (i = 0; i < state.downloads.length; i++) {
              html += '<div class="file-meta">' + escapeHtml(state.downloads[i].name) + ' · ' + escapeHtml(state.downloads[i].status) + '</div>';
            }
          }
          drawer.innerHTML = html;

          drawer.querySelector('#fwCloseDrawer').addEventListener('click', function () {
            drawerMode = null;
            renderDrawer();
          });
          var navs = drawer.querySelectorAll('[data-nav]');
          for (i = 0; i < navs.length; i++) {
            navs[i].addEventListener('click', function () {
              drawerMode = null;
              renderDrawer();
              navigateTo(this.getAttribute('data-nav'), true);
            });
          }
          var dels = drawer.querySelectorAll('[data-del-bm]');
          for (i = 0; i < dels.length; i++) {
            dels[i].addEventListener('click', function () {
              var idx = parseInt(this.getAttribute('data-del-bm'), 10);
              state.bookmarks.splice(idx, 1);
              saveLocalState();
              renderDrawer();
            });
          }
          var dlBtn = drawer.querySelector('#fwDlStartBtn');
          if (dlBtn) {
            dlBtn.addEventListener('click', function () {
              var u = (drawer.querySelector('#fwDlUrlInp').value || '').trim();
              if (!u) return;
              var fname = u.split('/').pop().split('?')[0] || 'download_file';
              var status = 'Queued';
              if (bridge && typeof bridge.downloadWebFile === 'function') {
                status = bridge.downloadWebFile(u, fname) ? 'Downloading to Android Downloads' : 'Failed';
              } else {
                status = 'Queued (Android DownloadManager runs on device)';
              }
              state.downloads.unshift({ name: fname, url: u, status: status });
              saveLocalState();
              renderDrawer();
            });
          }
        }

        function renderTabs() {
          var html = '';
          for (var i = 0; i < tabs.length; i++) {
            html += '<button type="button" class="fw-tab-pill' + (i === activeIdx ? ' active' : '') + '" data-tab-idx="' + i + '">' +
              escapeHtml(tabs[i].title.slice(0, 20)) +
              (tabs.length > 1 ? '<span class="fw-tab-close" data-close-tab="' + i + '">×</span>' : '') +
              '</button>';
          }
          html += '<button type="button" class="fw-tab-pill" id="fwNewTabBtn">+</button>';
          tabsStrip.innerHTML = html;

          var pills = tabsStrip.querySelectorAll('[data-tab-idx]');
          for (var j = 0; j < pills.length; j++) {
            pills[j].addEventListener('click', function () {
              activeIdx = parseInt(this.getAttribute('data-tab-idx'), 10);
              navigateTo(tabs[activeIdx].url, false);
            });
          }
          var closes = tabsStrip.querySelectorAll('[data-close-tab]');
          for (j = 0; j < closes.length; j++) {
            closes[j].addEventListener('click', function (e) {
              e.stopPropagation();
              var cIdx = parseInt(this.getAttribute('data-close-tab'), 10);
              tabs.splice(cIdx, 1);
              if (activeIdx >= tabs.length) activeIdx = tabs.length - 1;
              navigateTo(tabs[activeIdx].url, false);
            });
          }
          tabsStrip.querySelector('#fwNewTabBtn').addEventListener('click', function () {
            tabs.push({ url: 'about:artdroid', title: 'New Tab', history: ['about:artdroid'], histIdx: 0 });
            activeIdx = tabs.length - 1;
            navigateTo('about:artdroid', false);
          });
        }

        function navigateTo(rawInput, pushHist) {
          var clean = normalizeUrl(rawInput);
          var tab = tabs[activeIdx];
          tab.url = clean;
          tab.title = extractHostTitle(clean);
          if (pushHist) {
            tab.history = tab.history.slice(0, tab.histIdx + 1);
            tab.history.push(clean);
            tab.histIdx = tab.history.length - 1;
          }
          urlInp.value = clean === 'about:artdroid' ? '' : clean;

          if (clean === 'about:artdroid') {
            homeView.classList.remove('hidden');
            frame.classList.add('hidden');
            frame.src = 'about:blank';
          } else {
            homeView.classList.add('hidden');
            frame.classList.remove('hidden');
            frame.src = clean;

            var now = new Date();
            var tm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
            state.browserHistory.unshift({ title: extractHostTitle(clean), url: clean, time: tm });
            if (state.browserHistory.length > 40) state.browserHistory.length = 40;
            saveLocalState();
          }

          winObj.title = tab.title;
          updateFloatingWindowDom(winObj.id);
          renderTaskbarItems();
          renderTabs();
        }

        bodyEl.querySelector('.fw-url-back').addEventListener('click', function () {
          var tab = tabs[activeIdx];
          if (tab.histIdx > 0) {
            tab.histIdx -= 1;
            navigateTo(tab.history[tab.histIdx], false);
          }
        });
        bodyEl.querySelector('.fw-url-home').addEventListener('click', function () {
          navigateTo('about:artdroid', true);
        });
        bodyEl.querySelector('.fw-url-go').addEventListener('click', function () {
          navigateTo(urlInp.value || 'about:artdroid', true);
        });
        urlInp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') navigateTo(urlInp.value || 'about:artdroid', true);
        });
        bodyEl.querySelector('#fwHomeGoogleGo').addEventListener('click', function () {
          var q = (bodyEl.querySelector('#fwHomeGoogleInp').value || '').trim();
          navigateTo(q || 'https://www.google.com', true);
        });
        bodyEl.querySelector('#fwHomeGoogleInp').addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            var q = (this.value || '').trim();
            navigateTo(q || 'https://www.google.com', true);
          }
        });
        bodyEl.querySelector('.fw-btn-bm').addEventListener('click', function () {
          var cur = tabs[activeIdx].url;
          if (cur && cur !== 'about:artdroid') {
            state.bookmarks.unshift({ title: extractHostTitle(cur), url: cur });
            saveLocalState();
            showToast('Bookmarked ' + extractHostTitle(cur));
          }
          drawerMode = drawerMode === 'bookmarks' ? null : 'bookmarks';
          renderDrawer();
        });
        bodyEl.querySelector('.fw-btn-hist').addEventListener('click', function () {
          drawerMode = drawerMode === 'history' ? null : 'history';
          renderDrawer();
        });
        bodyEl.querySelector('.fw-btn-dl').addEventListener('click', function () {
          drawerMode = drawerMode === 'downloads' ? null : 'downloads';
          renderDrawer();
        });
        bodyEl.querySelector('.fw-url-ext').addEventListener('click', function () {
          var cur = tabs[activeIdx].url === 'about:artdroid' ? 'https://www.google.com' : tabs[activeIdx].url;
          if (bridge && typeof bridge.openUrl === 'function') bridge.openUrl(cur);
          else showToast('External Chrome launch runs on Android device');
        });

        var bms = bodyEl.querySelectorAll('[data-bm]');
        for (var i = 0; i < bms.length; i++) {
          bms[i].addEventListener('click', function () {
            navigateTo(this.getAttribute('data-bm'), true);
          });
        }
        navigateTo(startUrl, false);
      }
    });
  }

  /* =========================================================
   * SAFE ES5 ARITHMETIC PARSER & CALCULATOR
   * ========================================================= */
  function safeEvaluateExpr(rawExpr) {
    var s = String(rawExpr || '')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')
      .replace(/\s+/g, '');
    if (!s || !/^[0-9+\-*/().]+$/.test(s)) return 'Error';
    var pos = 0;

    function parseExpr() {
      var val = parseTerm();
      while (pos < s.length && (s.charAt(pos) === '+' || s.charAt(pos) === '-')) {
        var op = s.charAt(pos++);
        var rhs = parseTerm();
        val = op === '+' ? val + rhs : val - rhs;
      }
      return val;
    }

    function parseTerm() {
      var val = parseFactor();
      while (pos < s.length && (s.charAt(pos) === '*' || s.charAt(pos) === '/')) {
        var op = s.charAt(pos++);
        var rhs = parseFactor();
        val = op === '*' ? val * rhs : (rhs === 0 ? NaN : val / rhs);
      }
      return val;
    }

    function parseFactor() {
      if (s.charAt(pos) === '-') {
        pos += 1;
        return -parseFactor();
      }
      if (s.charAt(pos) === '(') {
        pos += 1;
        var inner = parseExpr();
        if (s.charAt(pos) === ')') pos += 1;
        return inner;
      }
      var start = pos;
      while (pos < s.length && /[0-9.]/.test(s.charAt(pos))) pos += 1;
      if (pos === start) return NaN;
      return parseFloat(s.slice(start, pos));
    }

    var res = parseExpr();
    if (pos !== s.length || isNaN(res) || !isFinite(res)) return 'Error';
    return String(Math.round(res * 100000000) / 100000000);
  }

  function openCalculatorWindow(appOpt) {
    var icons = window.ArtDroidIcons || {};
    createFloatingWindow({
      singletonKey: 'calculator',
      title: (appOpt && appOpt.label) || 'Calculator',
      iconHtml: appOpt ? renderIconMarkup(appOpt) : icons.calculator,
      width: 310,
      height: 410,
      onRender: function (bodyEl) {
        var expr = '0';
        var keys = [
          'C', '()', '%', '÷',
          '7', '8', '9', '×',
          '4', '5', '6', '-',
          '1', '2', '3', '+',
          '0', '.', '←', '='
        ];
        var html = '<div class="calc-display" id="fwCalcDisp">0</div><div class="calc-grid">';
        for (var k = 0; k < keys.length; k++) {
          var ch = keys[k];
          var cls = ch === '=' ? 'calc-btn eq' : ('C () % ÷ × - +'.indexOf(ch) !== -1 ? 'calc-btn op' : 'calc-btn');
          html += '<button type="button" class="' + cls + '" data-calc="' + ch + '">' + ch + '</button>';
        }
        html += '</div>';
        bodyEl.innerHTML = html;

        var disp = bodyEl.querySelector('#fwCalcDisp');
        var btns = bodyEl.querySelectorAll('[data-calc]');
        for (var i = 0; i < btns.length; i++) {
          btns[i].addEventListener('click', function () {
            var key = this.getAttribute('data-calc');
            if (key === 'C') {
              expr = '0';
            } else if (key === '←') {
              expr = expr.length > 1 ? expr.slice(0, -1) : '0';
            } else if (key === '()') {
              var openCount = (expr.match(/\(/g) || []).length;
              var closeCount = (expr.match(/\)/g) || []).length;
              var paren = openCount > closeCount && /[0-9)]$/.test(expr) ? ')' : '(';
              expr = expr === '0' ? paren : expr + paren;
            } else if (key === '=') {
              expr = safeEvaluateExpr(expr);
            } else {
              if (expr === 'Error') expr = '0';
              expr = expr === '0' && key !== '.' && '÷×-+%'.indexOf(key) === -1 ? key : expr + key;
            }
            disp.textContent = expr;
          });
        }
      }
    });
  }

  function openCalendarWindow(appOpt) {
    var icons = window.ArtDroidIcons || {};
    createFloatingWindow({
      singletonKey: 'calendar',
      title: (appOpt && appOpt.label) || 'Calendar',
      iconHtml: appOpt ? renderIconMarkup(appOpt) : icons.calendar,
      width: 380,
      height: 390,
      onRender: function (bodyEl) {
        var now = new Date();
        var viewYear = now.getFullYear();
        var viewMonth = now.getMonth();
        var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

        function drawCal() {
          var firstDay = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
          var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
          var cells = '';
          var d;
          for (d = 0; d < firstDay; d++) cells += '<div></div>';
          for (d = 1; d <= daysInMonth; d++) {
            var isToday = d === now.getDate() && viewMonth === now.getMonth() && viewYear === now.getFullYear();
            cells += '<div style="padding:8px;border-radius:8px;text-align:center;font-size:12px;' +
              (isToday ? 'background:var(--accent);color:#fff;font-weight:700;' : 'background:var(--card-bg);') + '">' + d + '</div>';
          }
          bodyEl.innerHTML =
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">' +
              '<button type="button" class="chip-action" id="calPrev">&lsaquo;</button>' +
              '<strong>' + months[viewMonth] + ' ' + viewYear + '</strong>' +
              '<button type="button" class="chip-action" id="calNext">&rsaquo;</button>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;font-size:11px;text-align:center;margin-bottom:6px;color:var(--text-muted)">' +
              '<div>M</div><div>T</div><div>W</div><div>T</div><div>F</div><div>S</div><div>S</div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">' + cells + '</div>';
          bodyEl.querySelector('#calPrev').addEventListener('click', function () {
            viewMonth -= 1;
            if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
            drawCal();
          });
          bodyEl.querySelector('#calNext').addEventListener('click', function () {
            viewMonth += 1;
            if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
            drawCal();
          });
        }
        drawCal();
      }
    });
  }

  function openClockWindow(appOpt) {
    var icons = window.ArtDroidIcons || {};
    createFloatingWindow({
      singletonKey: 'clock',
      title: (appOpt && appOpt.label) || 'Clock',
      iconHtml: appOpt ? renderIconMarkup(appOpt) : icons.clock,
      width: 360,
      height: 360,
      onRender: function (bodyEl) {
        var swRunning = false;
        var swSec = 0;
        bodyEl.innerHTML =
          '<div class="setting-card" style="text-align:center">' +
            '<div class="widget-label">LOCAL TIME</div>' +
            '<div id="fwClockBig" class="clock-big-readout">--:--:--</div>' +
            '<div id="fwClockDate" class="setting-desc"></div>' +
          '</div>' +
          '<div class="setting-card" style="margin-top:10px;text-align:center">' +
            '<div class="widget-label">STOPWATCH</div>' +
            '<div id="fwSwDisp" style="font-size:24px;font-weight:700;margin:8px 0">00:00</div>' +
            '<div class="row-gap" style="justify-content:center">' +
              '<button type="button" id="fwSwToggle" class="chip-action primary">Start</button>' +
              '<button type="button" id="fwSwReset" class="chip-action">Reset</button>' +
            '</div>' +
          '</div>';

        function tick() {
          var el = bodyEl.querySelector('#fwClockBig');
          if (!el) return;
          var d = new Date();
          el.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2);
          bodyEl.querySelector('#fwClockDate').textContent = d.toDateString();
          if (swRunning) {
            swSec += 1;
            bodyEl.querySelector('#fwSwDisp').textContent = ('0' + Math.floor(swSec / 60)).slice(-2) + ':' + ('0' + (swSec % 60)).slice(-2);
          }
        }
        tick();
        var tmr = setInterval(function () {
          if (!document.body.contains(bodyEl)) { clearInterval(tmr); return; }
          tick();
        }, 1000);

        bodyEl.querySelector('#fwSwToggle').addEventListener('click', function () {
          swRunning = !swRunning;
          this.textContent = swRunning ? 'Pause' : 'Start';
        });
        bodyEl.querySelector('#fwSwReset').addEventListener('click', function () {
          swRunning = false;
          swSec = 0;
          bodyEl.querySelector('#fwSwToggle').textContent = 'Start';
          bodyEl.querySelector('#fwSwDisp').textContent = '00:00';
        });
      }
    });
  }

  function openMediaWindow(mediaType, appOpt) {
    var icons = window.ArtDroidIcons || {};
    var defaults = {
      gallery: { title: 'Gallery', icon: icons.gallery },
      music: { title: 'Music Player', icon: icons.music },
      video: { title: 'Video Player', icon: icons.video_player }
    };
    var cfg = defaults[mediaType] || defaults.gallery;

    createFloatingWindow({
      singletonKey: 'media_' + mediaType,
      title: (appOpt && appOpt.label) || cfg.title,
      iconHtml: appOpt ? renderIconMarkup(appOpt) : cfg.icon,
      width: 520,
      height: 430,
      onRender: function (bodyEl) {
        var list = [];
        if (bridge && typeof bridge.listMediaFilesJson === 'function') {
          try { list = JSON.parse(bridge.listMediaFilesJson(mediaType)) || []; } catch (e) {}
        }
        var controls = mediaType === 'music'
          ? '<div class="setting-card" style="margin-bottom:10px"><div class="widget-label">AUDIO CONTROLS</div>' +
            '<div class="widget-media-controls" style="margin-top:8px">' +
              '<button type="button" class="media-btn" id="fwMusPrev">Prev</button>' +
              '<button type="button" class="media-btn primary" id="fwMusPlay">Play / Pause</button>' +
              '<button type="button" class="media-btn" id="fwMusNext">Next</button>' +
            '</div></div>'
          : '';
        var rowsHtml = '';
        if (list.length === 0) {
          rowsHtml = '<div class="setting-card"><p class="setting-desc">No local media items indexed yet. Tap Open Android SAF to browse device storage.</p>' +
            '<button type="button" class="chip-action primary" id="fwMedSaf">Open Android SAF</button></div>';
        } else {
          for (var i = 0; i < list.length; i++) {
            rowsHtml += '<div class="file-row"><span class="file-svg">' + cfg.icon + '</span><div><div class="file-name">' +
              escapeHtml(list[i].name) + '</div><div class="file-meta">' + escapeHtml(list[i].sizeLabel) + ' · ' + escapeHtml(list[i].date) + '</div></div></div>';
          }
        }
        bodyEl.innerHTML = controls + '<div style="display:flex;flex-direction:column;gap:6px">' + rowsHtml + '</div>';

        if (mediaType === 'music') {
          bodyEl.querySelector('#fwMusPrev').addEventListener('click', function () { if (bridge) bridge.sendMediaKey('prev'); });
          bodyEl.querySelector('#fwMusPlay').addEventListener('click', function () { if (bridge) bridge.sendMediaKey('play'); });
          bodyEl.querySelector('#fwMusNext').addEventListener('click', function () { if (bridge) bridge.sendMediaKey('next'); });
        }
        var safBtn = bodyEl.querySelector('#fwMedSaf');
        if (safBtn) {
          safBtn.addEventListener('click', function () {
            if (bridge) bridge.openNativeFileExplorer(mediaType);
            else showToast('Available on Android device');
          });
        }
      }
    });
  }

  function openNotesWindow(appOpt) {
    var icons = window.ArtDroidIcons || {};
    createFloatingWindow({
      singletonKey: 'notes',
      title: (appOpt && appOpt.label) || 'Notes',
      iconHtml: appOpt ? renderIconMarkup(appOpt) : icons.notes,
      width: 420,
      height: 360,
      onRender: function (bodyEl) {
        bodyEl.innerHTML =
          '<textarea id="fwNotesEditor" class="glass-input" style="flex:1;resize:none"></textarea>' +
          '<div style="margin-top:10px;text-align:right"><button type="button" id="fwSaveNotes" class="chip-action primary">Save Notes</button></div>';
        var editor = bodyEl.querySelector('#fwNotesEditor');
        editor.value = state.notesText;
        bodyEl.querySelector('#fwSaveNotes').addEventListener('click', function () {
          state.notesText = editor.value;
          saveLocalState();
          showToast('Notes saved');
        });
      }
    });
  }

  /* =========================================================
   * CONTROL PANEL / SETTINGS WINDOW
   * ========================================================= */
  function openSettingsWindow(appOpt) {
    var icons = window.ArtDroidIcons || {};
    createFloatingWindow({
      singletonKey: 'settings',
      title: (appOpt && appOpt.label) || 'Control Panel · Settings',
      iconHtml: appOpt ? renderIconMarkup(appOpt) : icons.settings,
      width: 760,
      height: 490,
      onRender: function (bodyEl) {
        bodyEl.innerHTML =
          '<div class="settings-body">' +
            '<aside class="settings-sidebar">' +
              '<button type="button" class="settings-nav-btn active" data-tab="personalization">Personalization</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="wallpaper">Wallpaper</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="themes">Theme (Dark/Light)</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="display">Display &amp; Desktop</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="taskbar">Taskbar</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="sound">Sound</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="network">Wi-Fi &amp; Bluetooth</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="datetime">Date &amp; Time</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="language">Language</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="apps">Apps &amp; Home Role</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="about">About ArtDroid</button>' +
            '</aside>' +
            '<div class="settings-content" id="fwSettingsContent"></div>' +
          '</div>';

        var navBtns = bodyEl.querySelectorAll('.settings-nav-btn');
        var contentEl = bodyEl.querySelector('#fwSettingsContent');

        function drawSettingsPane() {
          var i;
          for (i = 0; i < navBtns.length; i++) {
            navBtns[i].classList.toggle('active', navBtns[i].getAttribute('data-tab') === state.settingsTab);
          }
          var tab = state.settingsTab;
          contentEl.innerHTML = '';

          if (tab === 'personalization') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Accent Color</h3><p class="setting-desc">Choose your system highlight palette.</p>' +
              '<div class="row-gap" style="flex-wrap:wrap">' +
                '<button type="button" class="chip-action ' + (state.accent === 'blue' ? 'active' : '') + '" data-accent="blue">Electric Blue</button>' +
                '<button type="button" class="chip-action ' + (state.accent === 'purple' ? 'active' : '') + '" data-accent="purple">Neon Purple</button>' +
                '<button type="button" class="chip-action ' + (state.accent === 'cyan' ? 'active' : '') + '" data-accent="cyan">Cyber Cyan</button>' +
                '<button type="button" class="chip-action ' + (state.accent === 'white' ? 'active' : '') + '" data-accent="white">Frost White</button>' +
              '</div></div>' +
              '<div class="setting-card"><h3>Start Menu User Profile</h3>' +
              '<input id="inpProfileName" type="text" class="glass-input" value="" />' +
              '<div style="margin-top:8px"><button type="button" id="btnSaveProfile" class="chip-action primary">Save Profile Name</button></div></div>';
            var accentBtns = contentEl.querySelectorAll('[data-accent]');
            for (i = 0; i < accentBtns.length; i++) {
              accentBtns[i].addEventListener('click', function () {
                state.accent = this.getAttribute('data-accent');
                saveLocalState();
                applyThemeAndPersonalization();
                drawSettingsPane();
              });
            }
            contentEl.querySelector('#inpProfileName').value = state.userName;
            contentEl.querySelector('#btnSaveProfile').addEventListener('click', function () {
              var v = (contentEl.querySelector('#inpProfileName').value || '').trim();
              if (v) { state.userName = v; saveLocalState(); updateClocksAndWidgets(); showToast('Profile updated'); }
            });
          } else if (tab === 'wallpaper') {
            var html = '<div class="setting-card"><h3>Wallpaper Collection</h3><div class="wp-picker-grid">';
            for (i = 0; i < WALLPAPERS.length; i++) {
              var w = WALLPAPERS[i];
              html += '<button type="button" class="wp-choice ' + (state.wallpaper === w.key ? 'active' : '') + '" data-wp="' + w.key + '">' +
                '<div class="wp-swatch ' + w.key + '"></div><div class="wp-choice-label">' + w.title + ' · ' + w.cat + '</div></button>';
            }
            html += '</div><div style="margin-top:10px"><button type="button" id="btnPickNativeWp" class="chip-action primary">Pick Custom Photo (Android)</button></div></div>';
            contentEl.innerHTML = html;
            var wpChoices = contentEl.querySelectorAll('[data-wp]');
            for (i = 0; i < wpChoices.length; i++) {
              wpChoices[i].addEventListener('click', function () {
                state.wallpaper = this.getAttribute('data-wp');
                saveLocalState();
                applyThemeAndPersonalization();
                drawSettingsPane();
              });
            }
            contentEl.querySelector('#btnPickNativeWp').addEventListener('click', function () {
              if (bridge && typeof bridge.openNativeSettings === 'function') bridge.openNativeSettings();
              else showToast('Custom photo picker available on Android device');
            });
          } else if (tab === 'themes') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Theme Mode</h3><div class="row-gap">' +
                '<button type="button" class="chip-action ' + (state.theme === 'dark' ? 'active' : '') + '" data-theme="dark">Dark Mode</button>' +
                '<button type="button" class="chip-action ' + (state.theme === 'light' ? 'active' : '') + '" data-theme="light">Light Mode</button>' +
              '</div></div>';
            var tBtns = contentEl.querySelectorAll('[data-theme]');
            for (i = 0; i < tBtns.length; i++) {
              tBtns[i].addEventListener('click', function () {
                state.theme = this.getAttribute('data-theme');
                saveLocalState();
                applyThemeAndPersonalization();
                updateClocksAndWidgets();
                drawSettingsPane();
              });
            }
          } else if (tab === 'display') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Desktop &amp; Display</h3>' +
              '<div class="toggle-row"><span>Desktop Icon Size</span><div class="row-gap">' +
                '<button type="button" class="chip-action ' + (state.iconSize === 40 ? 'active' : '') + '" data-isize="40">Small</button>' +
                '<button type="button" class="chip-action ' + (state.iconSize === 46 ? 'active' : '') + '" data-isize="46">Medium</button>' +
                '<button type="button" class="chip-action ' + (state.iconSize === 54 ? 'active' : '') + '" data-isize="54">Large</button>' +
              '</div></div>' +
              '<div class="toggle-row"><span>Show Desktop Widgets Sidebar</span><input id="chkShowWidgets" type="checkbox" ' + (state.showDesktopWidgets ? 'checked' : '') + ' /></div>' +
              '<div class="toggle-row"><span>Smooth 60FPS Animations</span><input id="chkAnim" type="checkbox" ' + (state.animations ? 'checked' : '') + ' /></div>' +
              '<div class="toggle-row"><span>Low RAM Mode (API 21+ optimization)</span><input id="chkLowRam" type="checkbox" ' + (state.lowRam ? 'checked' : '') + ' /></div>' +
              '<div style="margin-top:8px"><button type="button" id="btnSysDisp" class="chip-action">Open Android Display Settings</button></div></div>';
            var iBtns = contentEl.querySelectorAll('[data-isize]');
            for (i = 0; i < iBtns.length; i++) {
              iBtns[i].addEventListener('click', function () {
                state.iconSize = parseInt(this.getAttribute('data-isize'), 10);
                saveLocalState();
                applyThemeAndPersonalization();
                drawSettingsPane();
              });
            }
            contentEl.querySelector('#chkShowWidgets').addEventListener('change', function () { state.showDesktopWidgets = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
            contentEl.querySelector('#chkAnim').addEventListener('change', function () { state.animations = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
            contentEl.querySelector('#chkLowRam').addEventListener('change', function () { state.lowRam = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
            contentEl.querySelector('#btnSysDisp').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('display'); else showToast('Opens Android Display Settings'); });
          } else if (tab === 'taskbar') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Taskbar Behavior</h3>' +
              '<div class="toggle-row"><span>Compact Taskbar Height</span><input id="chkTbCompact" type="checkbox" ' + (state.taskbarCompact ? 'checked' : '') + ' /></div>' +
              '<div class="toggle-row"><span>Floating Rounded Dock</span><input id="chkTbRound" type="checkbox" ' + (state.taskbarRounded ? 'checked' : '') + ' /></div>' +
              '<div class="toggle-row"><span>Auto-Hide Taskbar</span><input id="chkTbHide" type="checkbox" ' + (state.taskbarHidden ? 'checked' : '') + ' /></div></div>';
            contentEl.querySelector('#chkTbCompact').addEventListener('change', function () { state.taskbarCompact = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
            contentEl.querySelector('#chkTbRound').addEventListener('change', function () { state.taskbarRounded = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
            contentEl.querySelector('#chkTbHide').addEventListener('change', function () { state.taskbarHidden = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
          } else if (tab === 'sound') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Sound &amp; Media Volume</h3>' +
              '<label class="slider-row"><span>Volume</span><input id="setSoundVol" type="range" min="0" max="100" value="' + state.systemInfo.volumePct + '" /><span class="slider-val">' + state.systemInfo.volumePct + '%</span></label>' +
              '<div style="margin-top:10px"><button type="button" id="btnOpenSysSound" class="chip-action primary">Android Sound Settings</button></div></div>';
            contentEl.querySelector('#setSoundVol').addEventListener('input', function () {
              var p = parseInt(this.value, 10);
              state.systemInfo.volumePct = p;
              updateClocksAndWidgets();
              if (bridge && typeof bridge.setMediaVolume === 'function') bridge.setMediaVolume(p);
            });
            contentEl.querySelector('#btnOpenSysSound').addEventListener('click', function () {
              if (bridge) bridge.openSystemSettings('sound'); else showToast('Opens Android Sound Settings');
            });
          } else if (tab === 'network') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Wi-Fi &amp; Bluetooth Shortcuts</h3>' +
              '<p class="setting-desc">Wi-Fi: ' + escapeHtml(state.systemInfo.wifiLabel) + ' · Bluetooth: ' + (state.systemInfo.bluetoothOn ? 'On' : 'Off') + '</p>' +
              '<div class="row-gap">' +
                '<button type="button" id="btnNetWifi" class="chip-action primary">Open Wi-Fi Panel</button>' +
                '<button type="button" id="btnNetBt" class="chip-action">Open Bluetooth Settings</button>' +
              '</div></div>';
            contentEl.querySelector('#btnNetWifi').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('wifi'); else showToast('Opens Android Wi-Fi Panel'); });
            contentEl.querySelector('#btnNetBt').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('bluetooth'); else showToast('Opens Android Bluetooth Settings'); });
          } else if (tab === 'datetime') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Date &amp; Time</h3>' +
              '<p class="setting-desc">Current System Time: ' + new Date().toLocaleString() + '</p>' +
              '<button type="button" id="btnOpenSysDt" class="chip-action primary">Android Date &amp; Time Settings</button></div>';
            contentEl.querySelector('#btnOpenSysDt').addEventListener('click', function () {
              if (bridge) bridge.openSystemSettings('datetime'); else showToast('Opens Android Date & Time Settings');
            });
          } else if (tab === 'language') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>System Language</h3><p class="setting-desc">Active Locale: ' + escapeHtml(state.systemInfo.locale) + '</p>' +
              '<button type="button" id="btnOpenLocale" class="chip-action primary">Open Android Language Settings</button></div>';
            contentEl.querySelector('#btnOpenLocale').addEventListener('click', function () {
              if (bridge) bridge.openSystemSettings('language'); else showToast('Opens Android Language Settings');
            });
          } else if (tab === 'apps') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Default Home Launcher &amp; Android Apps</h3>' +
              '<p class="setting-desc">Status: ' + (state.systemInfo.isDefaultHome ? 'ArtDroid is active as your default Android Home Launcher.' : 'Set ArtDroid as your default Home app so pressing Home returns to ArtDroid PC Desktop.') + '</p>' +
              '<div class="row-gap" style="flex-wrap:wrap">' +
                '<button type="button" id="btnSetDefaultHomeBridge" class="chip-action primary">Set Default Home Launcher</button>' +
                '<button type="button" id="btnOpenAndroidApps" class="chip-action">Android App Settings</button>' +
              '</div></div>';
            contentEl.querySelector('#btnSetDefaultHomeBridge').addEventListener('click', function () {
              if (bridge) bridge.openDefaultHomeSetup(); else showToast('Runs on Android device');
            });
            contentEl.querySelector('#btnOpenAndroidApps').addEventListener('click', function () {
              if (bridge) bridge.openSystemSettings('apps'); else showToast('Runs on Android device');
            });
          } else if (tab === 'about') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>ARTDROID PC LAUNCHER · HYPERDROID EDITION</h3>' +
              '<p class="setting-desc"><strong>YOUR DESKTOP, YOUR WORLD</strong><br/>' +
              'Version 1.0.0 · Minimum Android 5.0 (API 21) to Android 15+ (API 35)<br/>' +
              'Device: ' + escapeHtml(state.systemInfo.model) + ' · Android ' + escapeHtml(state.systemInfo.release) + ' (API ' + state.systemInfo.sdkInt + ')<br/>' +
              'Detected Apps &amp; Modules: ' + getAllApps().length + ' · Memory: ' + state.systemInfo.availRamMb + ' MB free / ' + state.systemInfo.totalRamMb + ' MB</p></div>';
          }
        }

        for (var n = 0; n < navBtns.length; n++) {
          navBtns[n].addEventListener('click', function () {
            state.settingsTab = this.getAttribute('data-tab');
            drawSettingsPane();
          });
        }
        drawSettingsPane();
      }
    });
  }

  /* =========================================================
   * TWO-COLUMN START MENU & APP DRAWER
   * ========================================================= */
  function renderStartMenu() {
    var queryRaw = ($('startSearchInput').value || '').trim();
    var query = queryRaw.toLowerCase();
    var apps = getAllApps();
    var filtered = [];
    var i;

    for (i = 0; i < apps.length; i++) {
      var matchQ = !query || apps[i].label.toLowerCase().indexOf(query) !== -1;
      var matchCat = state.startNav !== 'all' || state.startCategory === 'All' || apps[i].category === state.startCategory;
      if (matchQ && matchCat) filtered.push(apps[i]);
    }

    var urlWrap = $('startUrlLaunchWrap');
    if (queryRaw) {
      urlWrap.classList.remove('hidden');
      $('btnStartOpenUrl').textContent = looksLikeUrl(queryRaw)
        ? 'Open "' + queryRaw + '" in Floating Browser'
        : 'Search Google for "' + queryRaw + '"';
      $('btnStartOpenUrl').onclick = function () {
        closeAllOverlays();
        openBrowserWindow(queryRaw, null);
      };
    } else {
      urlWrap.classList.add('hidden');
    }

    var catStrip = $('startCategoriesStrip');
    var showCats = state.startNav === 'all';
    catStrip.classList.toggle('hidden', !showCats);
    if (showCats) {
      var cats = ['All', 'Communication', 'Internet', 'Media', 'Productivity', 'Utilities', 'Other'];
      catStrip.innerHTML = '';
      for (i = 0; i < cats.length; i++) {
        (function (c) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'chip-action' + (state.startCategory === c ? ' active' : '');
          b.textContent = c;
          b.addEventListener('click', function () {
            state.startCategory = c;
            renderStartMenu();
          });
          catStrip.appendChild(b);
        })(cats[i]);
      }
    }

    var pinnedApps = [];
    for (i = 0; i < filtered.length; i++) {
      if (filtered[i].isPinnedToDesktop || filtered[i].isFavorite || filtered[i].isPinnedToTaskbar) {
        pinnedApps.push(filtered[i]);
      }
    }
    if (pinnedApps.length === 0) pinnedApps = filtered;

    var showAll = state.startAllApps || state.startNav === 'all' || query.length > 0;
    $('startPinnedTitle').textContent = query
      ? 'Matching Applications (' + filtered.length + ')'
      : (showAll ? 'All Applications (' + filtered.length + ')' : 'Pinned Applications');
    $('btnStartAllApps').textContent = showAll ? 'Pinned <' : 'View All >';
    $('startRecentHeader').classList.toggle('hidden', showAll);
    $('startRecentGrid').classList.toggle('hidden', showAll);

    var pinnedWrap = $('startPinnedGrid');
    pinnedWrap.innerHTML = '';
    var displayList = showAll ? filtered : pinnedApps.slice(0, 10);
    for (i = 0; i < displayList.length; i++) {
      (function (item) {
        var tile = buildAppTile(item, false);
        tile.addEventListener('click', function () { launchDesktopApp(item); });
        pinnedWrap.appendChild(tile);
      })(displayList[i]);
    }

    var recentApps = apps.slice().filter(function (a) { return a.lastUsedTimestamp > 0; });
    recentApps.sort(function (a, b) { return b.lastUsedTimestamp - a.lastUsedTimestamp; });
    if (recentApps.length === 0) recentApps = pickPopularInstalledApps(apps, 5);

    var recWrap = $('startRecentGrid');
    recWrap.innerHTML = '';
    for (i = 0; i < Math.min(5, recentApps.length); i++) {
      (function (item) {
        var tile = buildAppTile(item, false);
        tile.addEventListener('click', function () { launchDesktopApp(item); });
        recWrap.appendChild(tile);
      })(recentApps[i]);
    }
  }

  function renderAppDrawer() {
    var apps = getAllApps();
    var usedCats = {};
    var i;
    for (i = 0; i < apps.length; i++) usedCats[apps[i].category] = true;

    var cats = ['All', 'Favorites', 'Recent'];
    var possible = ['Communication', 'Internet', 'Media', 'Productivity', 'Utilities', 'Other'];
    for (i = 0; i < possible.length; i++) {
      if (usedCats[possible[i]]) cats.push(possible[i]);
    }

    var catWrap = $('drawerCategories');
    catWrap.innerHTML = '';
    for (i = 0; i < cats.length; i++) {
      (function (cat) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip-action' + (state.drawerCategory === cat ? ' active' : '');
        b.textContent = cat;
        b.addEventListener('click', function () {
          state.drawerCategory = cat;
          renderAppDrawer();
        });
        catWrap.appendChild(b);
      })(cats[i]);
    }

    var q = ($('drawerSearchInput').value || '').toLowerCase().trim();
    var filtered = [];
    for (i = 0; i < apps.length; i++) {
      var a = apps[i];
      var matchQ = !q || a.label.toLowerCase().indexOf(q) !== -1 || (a.pkg && a.pkg.toLowerCase().indexOf(q) !== -1);
      var matchC = state.drawerCategory === 'All' ||
        (state.drawerCategory === 'Favorites' && a.isFavorite) ||
        (state.drawerCategory === 'Recent' && a.lastUsedTimestamp > 0) ||
        a.category === state.drawerCategory;
      if (matchQ && matchC) filtered.push(a);
    }

    if (state.drawerSort === 'recent') {
      filtered.sort(function (x, y) {
        if (y.lastUsedTimestamp !== x.lastUsedTimestamp) return y.lastUsedTimestamp - x.lastUsedTimestamp;
        return x.label.toLowerCase().localeCompare(y.label.toLowerCase());
      });
    } else if (state.drawerSort === 'favorites') {
      filtered.sort(function (x, y) {
        if (x.isFavorite !== y.isFavorite) return x.isFavorite ? -1 : 1;
        return x.label.toLowerCase().localeCompare(y.label.toLowerCase());
      });
    } else {
      filtered.sort(function (x, y) {
        return x.label.toLowerCase().localeCompare(y.label.toLowerCase());
      });
    }

    $('drawerCountLabel').textContent = filtered.length + ' apps' + (bridge ? ' · Original Android PackageManager' : ' · PC Desktop Modules');
    var grid = $('drawerAppsGrid');
    grid.innerHTML = '';
    for (i = 0; i < filtered.length; i++) {
      (function (item) {
        var isSel = state.selectedDrawerAppId === item.id;
        var tile = buildAppTile(item, isSel);
        tile.addEventListener('click', function () {
          if (state.selectedDrawerAppId === item.id) launchDesktopApp(item);
          else {
            state.selectedDrawerAppId = item.id;
            updateSelectedDrawerBar(item);
            renderAppDrawer();
          }
        });
        grid.appendChild(tile);
      })(filtered[i]);
    }
  }

  function updateSelectedDrawerBar(app) {
    var bar = $('drawerSelectedBar');
    if (!app) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    $('selectedAppIcon').innerHTML = renderIconMarkup(app);
    $('selectedAppTitle').textContent = app.label + ' · ' + app.category;
    $('btnSelectedFavorite').textContent = app.isFavorite ? 'Unfavorite' : 'Favorite';
    $('btnSelectedPinDesktop').textContent = app.isPinnedToDesktop ? 'Unpin Desktop' : 'Pin Desktop';
    $('btnSelectedPinTaskbar').textContent = app.isPinnedToTaskbar ? 'Unpin Taskbar' : 'Pin Taskbar';

    $('btnSelectedLaunch').onclick = function () { launchDesktopApp(app); };
    $('btnSelectedFavorite').onclick = function () {
      toggleAppFavorite(app);
      updateSelectedDrawerBar(app);
      renderAppDrawer();
    };
    $('btnSelectedPinDesktop').onclick = function () {
      toggleAppDesktopPin(app);
      updateSelectedDrawerBar(app);
      renderAppDrawer();
    };
    $('btnSelectedPinTaskbar').onclick = function () {
      toggleAppTaskbarPin(app);
      updateSelectedDrawerBar(app);
      renderAppDrawer();
    };
    $('btnSelectedAppInfo').onclick = function () {
      if (bridge && app.pkg) bridge.openAppDetails(app.pkg);
      else showToast(app.label + ' · Built-in desktop module');
    };
  }

  function renderNotifications() {
    $('notifPermPrompt').classList.toggle('hidden', !!state.systemInfo.notifAccess || !bridge);
    var list = $('notifList');
    list.innerHTML = '';
    if (state.notifications.length === 0) {
      list.innerHTML = '<div class="setting-desc" style="text-align:center;padding:16px">No active notifications.</div>';
      return;
    }
    for (var i = 0; i < state.notifications.length; i++) {
      (function (item, idx) {
        var card = document.createElement('div');
        card.className = 'notif-item';
        card.innerHTML = '<div><div class="file-meta"></div><div class="file-name"></div><div class="file-meta"></div></div>' +
          '<button type="button" class="chip-action">Dismiss</button>';
        var metas = card.querySelectorAll('.file-meta');
        metas[0].textContent = item.appName + ' · ' + (item.time || '');
        card.querySelector('.file-name').textContent = item.title;
        metas[1].textContent = item.text;
        card.querySelector('button').addEventListener('click', function () {
          if (bridge && typeof bridge.clearNotification === 'function') bridge.clearNotification(item.key);
          state.notifications.splice(idx, 1);
          updateClocksAndWidgets();
          renderNotifications();
        });
        list.appendChild(card);
      })(state.notifications[i], i);
    }
  }

  function setDesktopPage(pageIndex) {
    state.currentPage = pageIndex;
    $('desktopAllAppsPane').classList.toggle('hidden', pageIndex !== 1);
    var tabs = document.querySelectorAll('.page-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('active', parseInt(tabs[i].getAttribute('data-page'), 10) === pageIndex);
    }
  }

  function enterDesktop() {
    $('lockScreen').classList.add('unlocking');
    setTimeout(function () {
      $('lockScreen').classList.add('hidden');
      $('lockScreen').classList.remove('unlocking');
      $('desktopShell').classList.remove('hidden');
      applyThemeAndPersonalization();
    }, state.animations ? 240 : 0);
  }

  function showLockScreen() {
    closeAllOverlays();
    $('desktopShell').classList.add('hidden');
    $('taskbar').classList.add('hidden');
    $('btnShowTaskbar').classList.add('hidden');
    $('lockScreen').classList.remove('hidden');
    $('lockSecurityHint').textContent = state.systemInfo.deviceSecure
      ? 'Android System Lock active — verify with device credentials to unlock'
      : 'Tap Unlock to enter your PC desktop';
  }

  function runBootSequence() {
    var splash = $('splashScreen');
    splash.classList.remove('hidden', 'fade-out');
    setTimeout(function () {
      splash.classList.add('fade-out');
      setTimeout(function () {
        splash.classList.add('hidden');
        showLockScreen();
      }, 360);
    }, 800);
  }

  function openDesktopContextMenu(x, y) {
    showContextMenu(x, y, [
      { label: 'Refresh Desktop', action: function () { syncFromNativeBridge(); renderDesktopGrids(); renderTaskbarItems(); showToast('Desktop refreshed'); } },
      { label: 'New Desktop Folder', action: openNewFolderModal },
      { label: 'Add Website Shortcut', action: openNewWebShortcutModal },
      { label: 'Change Wallpaper', action: function () { state.settingsTab = 'wallpaper'; openSettingsWindow(null); } },
      { label: 'Display & Desktop Settings', action: function () { state.settingsTab = 'display'; openSettingsWindow(null); } },
      { label: 'Multitasking View', action: openMultitaskingOverlay },
      { label: 'Lock Desktop', action: showLockScreen }
    ]);
  }

  function wireEvents() {
    var icons = window.ArtDroidIcons || {};
    $('splashLogo').innerHTML = icons.artdroid || '';
    $('topbarBrandIcon').innerHTML = icons.artdroid || '';
    $('widgetWeatherSvg').innerHTML = icons.weather_sun || '';
    $('startBtnIcon').innerHTML = icons.artdroid || '';
    $('tbSearchIcon').innerHTML = icons.search || '';
    $('tbGoogleIcon').innerHTML = icons.google || '';
    $('tbBrowserIcon').innerHTML = icons.browser || '';
    $('tbMultitaskIcon').innerHTML = icons.multitask || '';
    $('tbDrawerIcon').innerHTML = icons.apps || '';
    $('tbExplorerIcon').innerHTML = icons.file_manager || '';
    $('tbSettingsIcon').innerHTML = icons.settings || '';
    $('tbWifiIcon').innerHTML = icons.wifi || '';
    $('tbVolumeIcon').innerHTML = icons.volume || '';
    $('tbBatteryIcon').innerHTML = icons.battery || '';
    $('lockUnlockIcon').innerHTML = icons.lock || '';

    document.addEventListener('click', function (e) {
      var pop = $('contextPopover');
      if (pop && !pop.classList.contains('hidden') && !pop.contains(e.target)) {
        hideContextMenu();
      }
    });

    attachLongPressAndContext($('desktopCenterCanvas'), function (e) {
      var x = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 180);
      var y = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 160);
      openDesktopContextMenu(x, y);
      return [];
    });

    $('desktopCenterCanvas').addEventListener('contextmenu', function (e) {
      if (e.target === this) {
        e.preventDefault();
        openDesktopContextMenu(e.clientX, e.clientY);
      }
    });

    $('btnUnlockScreen').addEventListener('click', function () {
      if (bridge && state.systemInfo.deviceSecure && typeof bridge.requestSystemUnlock === 'function') {
        bridge.requestSystemUnlock();
      } else {
        enterDesktop();
      }
    });

    var pageTabs = document.querySelectorAll('.page-tab');
    var i;
    for (i = 0; i < pageTabs.length; i++) {
      pageTabs[i].addEventListener('click', function () {
        setDesktopPage(parseInt(this.getAttribute('data-page'), 10));
      });
    }

    $('btnDesktopMenuQuick').addEventListener('click', function (e) {
      e.stopPropagation();
      var r = this.getBoundingClientRect();
      openDesktopContextMenu(r.left, r.bottom + 4);
    });

    $('btnOpenDrawerFromAllPane').addEventListener('click', function () {
      $('appDrawerBackdrop').classList.remove('hidden');
      renderAppDrawer();
    });

    $('btnEditWeather').addEventListener('click', function () {
      createFloatingWindow({
        singletonKey: 'weather_city',
        title: 'Weather Location',
        iconHtml: icons.weather_sun || icons.web,
        width: 340,
        height: 220,
        onRender: function (bodyEl, winObj) {
          bodyEl.innerHTML =
            '<input id="fwWeatherCity" type="text" class="glass-input" value="" placeholder="City or condition" />' +
            '<input id="fwWeatherTemp" type="text" class="glass-input" style="margin-top:8px" value="" placeholder="Temperature e.g. 28°C" />' +
            '<div style="margin-top:12px;text-align:right"><button type="button" id="fwSaveWeather" class="chip-action primary">Update</button></div>';
          var cityInp = bodyEl.querySelector('#fwWeatherCity');
          var tempInp = bodyEl.querySelector('#fwWeatherTemp');
          cityInp.value = state.weatherCity;
          tempInp.value = state.weatherTemp;
          bodyEl.querySelector('#fwSaveWeather').addEventListener('click', function () {
            var c = (cityInp.value || '').trim();
            var t = (tempInp.value || '').trim();
            if (c) state.weatherCity = c;
            if (t) state.weatherTemp = t;
            saveLocalState();
            updateClocksAndWidgets();
            closeFloatingWindow(winObj.id);
          });
        }
      });
    });

    $('btnWidgetCalPrev').addEventListener('click', function (e) {
      e.stopPropagation();
      state.widgetCalMonth -= 1;
      if (state.widgetCalMonth < 0) { state.widgetCalMonth = 11; state.widgetCalYear -= 1; }
      renderDesktopCalendarWidget();
    });
    $('btnWidgetCalNext').addEventListener('click', function (e) {
      e.stopPropagation();
      state.widgetCalMonth += 1;
      if (state.widgetCalMonth > 11) { state.widgetCalMonth = 0; state.widgetCalYear += 1; }
      renderDesktopCalendarWidget();
    });

    // Embedded Quick Control Center Widget
    $('btnWidgetLock').addEventListener('click', showLockScreen);
    $('wccWifi').addEventListener('click', function () {
      if (bridge) bridge.openSystemSettings('wifi');
      else {
        state.systemInfo.wifiConnected = !state.systemInfo.wifiConnected;
        state.systemInfo.wifiLabel = state.systemInfo.wifiConnected ? 'Connected' : 'Off';
        updateClocksAndWidgets();
      }
    });
    $('wccBt').addEventListener('click', function () {
      if (bridge) bridge.openSystemSettings('bluetooth');
      else {
        state.systemInfo.bluetoothOn = !state.systemInfo.bluetoothOn;
        updateClocksAndWidgets();
      }
    });
    $('wccAir').addEventListener('click', function () {
      if (bridge) bridge.openSystemSettings('airplane');
      else {
        state.systemInfo.airplaneOn = !state.systemInfo.airplaneOn;
        updateClocksAndWidgets();
      }
    });
    $('wccDnd').addEventListener('click', function () {
      if (bridge) bridge.openSystemSettings('dnd');
      else {
        state.systemInfo.dndOn = !state.systemInfo.dndOn;
        updateClocksAndWidgets();
      }
    });
    $('wccBrightnessRange').addEventListener('input', function () {
      state.systemInfo.brightnessPct = parseInt(this.value, 10);
      applyThemeAndPersonalization();
      updateClocksAndWidgets();
    });
    $('wccVolumeRange').addEventListener('input', function () {
      var pct = parseInt(this.value, 10);
      state.systemInfo.volumePct = pct;
      updateClocksAndWidgets();
      if (bridge && typeof bridge.setMediaVolume === 'function') bridge.setMediaVolume(pct);
    });
    $('wccNotifBtn').addEventListener('click', function () {
      closeAllOverlays();
      syncFromNativeBridge();
      renderNotifications();
      $('notifBackdrop').classList.remove('hidden');
    });
    $('wccSettingsBtn').addEventListener('click', function () { openSettingsWindow(null); });

    // Taskbar Controls
    $('btnTaskbarHide').addEventListener('click', function () {
      state.taskbarHidden = true;
      saveLocalState();
      applyThemeAndPersonalization();
    });
    $('btnShowTaskbar').addEventListener('click', function () {
      state.taskbarHidden = false;
      saveLocalState();
      applyThemeAndPersonalization();
    });
    $('btnShowDesktop').addEventListener('click', toggleShowDesktop);

    $('btnTaskbarGoogle').addEventListener('click', function () {
      closeAllOverlays();
      openBrowserWindow('https://www.google.com', { label: 'Google Search', iconKey: 'google' });
    });
    $('btnTaskbarBrowser').addEventListener('click', function () {
      closeAllOverlays();
      openBrowserWindow('about:artdroid', { label: 'Browser', iconKey: 'browser' });
    });
    $('btnTaskbarMultitask').addEventListener('click', openMultitaskingOverlay);
    $('btnCloseMultitask').addEventListener('click', closeAllOverlays);
    $('btnCloseAllWindows').addEventListener('click', function () {
      var copy = state.floatingWindows.slice();
      for (var k = 0; k < copy.length; k++) closeFloatingWindow(copy[k].id);
      openMultitaskingOverlay();
    });

    $('tbSearchInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var q = (this.value || '').trim();
        if (!q) return;
        if (looksLikeUrl(q)) {
          openBrowserWindow(q, null);
        } else {
          closeAllOverlays();
          $('startMenuBackdrop').classList.remove('hidden');
          $('startSearchInput').value = q;
          renderStartMenu();
        }
      }
    });

    // Start Menu
    $('btnStartMenu').addEventListener('click', function () {
      var hidden = $('startMenuBackdrop').classList.contains('hidden');
      closeAllOverlays();
      if (hidden) {
        state.startNav = 'home';
        $('startMenuBackdrop').classList.remove('hidden');
        renderStartMenu();
      }
    });
    $('btnCloseStart').addEventListener('click', closeAllOverlays);
    $('startMenuBackdrop').addEventListener('click', function (e) {
      if (e.target === this) closeAllOverlays();
    });
    $('startSearchInput').addEventListener('input', renderStartMenu);
    $('btnStartAllApps').addEventListener('click', function () {
      state.startAllApps = !state.startAllApps;
      renderStartMenu();
    });

    var railBtns = document.querySelectorAll('.start-rail-btn[data-start-nav]');
    for (i = 0; i < railBtns.length; i++) {
      railBtns[i].addEventListener('click', function () {
        var nav = this.getAttribute('data-start-nav');
        for (var j = 0; j < railBtns.length; j++) {
          railBtns[j].classList.toggle('active', railBtns[j] === this);
        }
        if (nav === 'home' || nav === 'all') {
          state.startNav = nav;
          state.startAllApps = nav === 'all';
          renderStartMenu();
        } else if (nav === 'multitask') {
          openMultitaskingOverlay();
        } else if (nav === 'explorer') {
          closeAllOverlays();
          openFileManagerWindow(null);
        } else if (nav === 'browser') {
          closeAllOverlays();
          openBrowserWindow('about:artdroid', { label: 'Browser', iconKey: 'browser' });
        } else if (nav === 'google') {
          closeAllOverlays();
          openBrowserWindow('https://www.google.com', { label: 'Google Search', iconKey: 'google' });
        } else if (nav === 'settings') {
          closeAllOverlays();
          state.settingsTab = 'personalization';
          openSettingsWindow(null);
        } else if (nav === 'theme') {
          closeAllOverlays();
          state.settingsTab = 'themes';
          openSettingsWindow(null);
        } else if (nav === 'about') {
          closeAllOverlays();
          state.settingsTab = 'about';
          openSettingsWindow(null);
        }
      });
    }

    $('btnStartPower').addEventListener('click', function () {
      $('startPowerMenu').classList.toggle('hidden');
    });
    var pItems = document.querySelectorAll('.power-item');
    for (i = 0; i < pItems.length; i++) {
      pItems[i].addEventListener('click', function () {
        var action = this.getAttribute('data-power');
        closeAllOverlays();
        if (action === 'lock') showLockScreen();
        else if (action === 'reboot') runBootSequence();
        else if (action === 'home') { if (bridge) bridge.openDefaultHomeSetup(); else showToast('Home Launcher Setup opens on Android'); }
        else if (action === 'display') { if (bridge) bridge.openSystemSettings('display'); else showToast('Display settings open on Android'); }
      });
    }

    $('btnTaskbarDrawer').addEventListener('click', function () {
      closeAllOverlays();
      $('appDrawerBackdrop').classList.remove('hidden');
      renderAppDrawer();
    });
    $('btnCloseDrawer').addEventListener('click', closeAllOverlays);
    $('drawerSearchInput').addEventListener('input', renderAppDrawer);
    var sortPills = document.querySelectorAll('[data-sort]');
    for (i = 0; i < sortPills.length; i++) {
      sortPills[i].addEventListener('click', function () {
        state.drawerSort = this.getAttribute('data-sort');
        for (var j = 0; j < sortPills.length; j++) {
          sortPills[j].classList.toggle('active', sortPills[j] === this);
        }
        renderAppDrawer();
      });
    }

    $('btnTaskbarExplorer').addEventListener('click', function () {
      closeAllOverlays();
      openFileManagerWindow(null);
    });
    $('btnTaskbarSettings').addEventListener('click', function () {
      closeAllOverlays();
      openSettingsWindow(null);
    });

    $('btnControlCenter').addEventListener('click', function () {
      closeAllOverlays();
      syncFromNativeBridge();
      updateClocksAndWidgets();
      $('controlCenterBackdrop').classList.remove('hidden');
    });
    $('btnCloseControlCenter').addEventListener('click', closeAllOverlays);
    $('ccWifiTile').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('wifi'); else { state.systemInfo.wifiConnected = !state.systemInfo.wifiConnected; state.systemInfo.wifiLabel = state.systemInfo.wifiConnected ? 'Connected' : 'Off'; updateClocksAndWidgets(); } });
    $('ccBluetoothTile').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('bluetooth'); else { state.systemInfo.bluetoothOn = !state.systemInfo.bluetoothOn; updateClocksAndWidgets(); } });
    $('ccAirplaneTile').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('airplane'); else { state.systemInfo.airplaneOn = !state.systemInfo.airplaneOn; updateClocksAndWidgets(); } });
    $('ccDndTile').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('dnd'); else { state.systemInfo.dndOn = !state.systemInfo.dndOn; updateClocksAndWidgets(); } });
    $('ccBatteryTile').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('battery'); else showToast('Battery: ' + state.systemInfo.batteryPct + '%'); });
    $('ccDarkModeTile').addEventListener('click', function () {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      saveLocalState();
      applyThemeAndPersonalization();
      updateClocksAndWidgets();
    });
    $('ccBrightnessRange').addEventListener('input', function () {
      state.systemInfo.brightnessPct = parseInt(this.value, 10);
      applyThemeAndPersonalization();
      updateClocksAndWidgets();
    });
    $('ccVolumeRange').addEventListener('input', function () {
      var pct = parseInt(this.value, 10);
      state.systemInfo.volumePct = pct;
      updateClocksAndWidgets();
      if (bridge && typeof bridge.setMediaVolume === 'function') bridge.setMediaVolume(pct);
    });
    $('btnOpenDisplaySettings').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('display'); });
    $('btnGrantNotifAccess').addEventListener('click', function () { if (bridge) bridge.openNotificationAccessSettings(); else showToast('Opens Android Notification Access'); });
    $('btnOpenLauncherSettingsFromCC').addEventListener('click', function () { closeAllOverlays(); openSettingsWindow(null); });
    $('btnOpenAndroidSettings').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('main'); else showToast('Opens Android Settings'); });

    $('btnNotificationCenter').addEventListener('click', function () {
      closeAllOverlays();
      syncFromNativeBridge();
      renderNotifications();
      $('notifBackdrop').classList.remove('hidden');
    });
    $('btnCloseNotifCenter').addEventListener('click', closeAllOverlays);
    $('btnOpenNotifPerm').addEventListener('click', function () { if (bridge) bridge.openNotificationAccessSettings(); });
    $('btnClearAllNotifs').addEventListener('click', function () {
      if (bridge && typeof bridge.clearAllNotifications === 'function') bridge.clearAllNotifications();
      state.notifications = [];
      updateClocksAndWidgets();
      renderNotifications();
    });
  }

  window.onArtDroidSystemUnlocked = function () {
    enterDesktop();
  };

  window.onArtDroidNativeSync = function () {
    syncFromNativeBridge();
    updateClocksAndWidgets();
    renderDesktopGrids();
    renderTaskbarItems();
  };

  window.onArtDroidBackPressed = function () {
    var ids = [
      'notifBackdrop',
      'controlCenterBackdrop',
      'appDrawerBackdrop',
      'multitaskBackdrop',
      'startMenuBackdrop'
    ];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el && !el.classList.contains('hidden')) {
        closeAllOverlays();
        return true;
      }
    }
    if (state.focusedWindowId) {
      closeFloatingWindow(state.focusedWindowId);
      return true;
    }
    return false;
  };

  function init() {
    loadLocalState();
    syncFromNativeBridge();
    wireEvents();
    setupWidgetReordering();
    renderDesktopCalendarWidget();
    applyThemeAndPersonalization();
    updateClocksAndWidgets();
    renderDesktopGrids();
    renderTaskbarItems();
    runBootSequence();
    setInterval(function () {
      syncFromNativeBridge();
      updateClocksAndWidgets();
    }, 15000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
