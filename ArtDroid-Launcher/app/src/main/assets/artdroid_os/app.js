(function () {
  'use strict';

  var bridge = window.ArtDroidBridge || null;

  var WALLPAPERS = [
    { key: 'wp-futuristic-aurora', title: 'Aurora Cyber', cat: 'Futuristic' },
    { key: 'wp-gradient-prism', title: 'Prism Azure', cat: 'Gradient' },
    { key: 'wp-abstract-nebula', title: 'Nebula Violet', cat: 'Abstract' },
    { key: 'wp-nature-horizon', title: 'Midnight Horizon', cat: 'Nature' },
    { key: 'wp-dark-obsidian', title: 'Obsidian Core', cat: 'Dark' }
  ];

  // Built-in functional modules using generic functional names (no "ArtDroid" prefix).
  // On Android devices, roles already provided by installed device apps are automatically omitted to avoid duplicates.
  var INTERNAL_APPS = [
    { id: 'internal:browser', label: 'Browser', iconKey: 'browser', category: 'Internet', role: 'browser', isInternal: true },
    { id: 'internal:calculator', label: 'Calculator', iconKey: 'calculator', category: 'Utilities', role: 'calculator', isInternal: true },
    { id: 'internal:calendar', label: 'Calendar', iconKey: 'calendar', category: 'Productivity', role: 'calendar', isInternal: true },
    { id: 'internal:clock', label: 'Clock', iconKey: 'clock', category: 'Utilities', role: 'clock', isInternal: true },
    { id: 'internal:file_manager', label: 'File Manager', iconKey: 'file_manager', category: 'Utilities', role: 'file_manager', isInternal: true },
    { id: 'internal:gallery', label: 'Gallery', iconKey: 'gallery', category: 'Media', role: 'gallery', isInternal: true },
    { id: 'internal:music', label: 'Music', iconKey: 'music', category: 'Media', role: 'music', isInternal: true },
    { id: 'internal:notes', label: 'Notes', iconKey: 'notes', category: 'Productivity', role: 'notes', isInternal: true },
    { id: 'internal:settings', label: 'Settings', iconKey: 'settings', category: 'Utilities', role: 'settings', isInternal: true },
    { id: 'internal:video_player', label: 'Video Player', iconKey: 'video_player', category: 'Media', role: 'video_player', isInternal: true }
  ];

  var state = {
    theme: 'dark',
    accent: 'blue',
    wallpaper: 'wp-futuristic-aurora',
    transparency: 82,
    iconSize: 52,
    taskbarCompact: false,
    taskbarRounded: true,
    taskbarHidden: false,
    animations: true,
    lowRam: false,
    userName: 'Desktop User',
    weatherCity: 'Local Sky',
    notesText: 'Welcome to your Android Desktop workspace.\nWrite notes here and tap Save.',
    currentPage: 0,
    localDesktopIds: [],
    localTaskbarIds: [],
    localFavoriteIds: [],
    localRecentMap: {},
    selectedDrawerAppId: null,
    drawerCategory: 'All',
    drawerSort: 'az',
    startAllApps: false,
    explorerRoot: 'recent',
    explorerGrid: false,
    explorerQuery: '',
    settingsTab: 'personalization',
    installedAndroidApps: [],
    detectedRoles: {},
    floatingWindows: [],
    focusedWindowId: null,
    nextZIndex: 100,
    windowCounter: 0,
    clockTimerInterval: null,
    systemInfo: {
      model: 'Android Device',
      release: '15',
      sdkInt: 35,
      batteryPct: 92,
      charging: false,
      wifiConnected: true,
      wifiLabel: 'Wi-Fi',
      bluetoothOn: false,
      airplaneOn: false,
      availRamMb: 2048,
      totalRamMb: 4096,
      storageFree: '42 GB',
      storageTotal: '128 GB',
      volumePct: 65,
      brightnessPct: 85,
      isLowRamDevice: false,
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

  function loadLocalState() {
    try {
      var raw = localStorage.getItem('artdroid_os_state_v2');
      if (raw) {
        var parsed = JSON.parse(raw);
        for (var k in parsed) {
          if (Object.prototype.hasOwnProperty.call(parsed, k)) {
            state[k] = parsed[k];
          }
        }
      }
    } catch (e) {}

    if (!bridge && state.localDesktopIds.length === 0) {
      state.localDesktopIds = ['internal:file_manager', 'internal:browser', 'internal:notes', 'internal:calculator', 'internal:calendar', 'internal:settings'];
    }
    if (!bridge && state.localTaskbarIds.length === 0) {
      state.localTaskbarIds = ['internal:file_manager', 'internal:browser', 'internal:notes'];
    }
  }

  function saveLocalState() {
    try {
      localStorage.setItem('artdroid_os_state_v2', JSON.stringify({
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
        userName: state.userName,
        weatherCity: state.weatherCity,
        notesText: state.notesText,
        localDesktopIds: state.localDesktopIds,
        localTaskbarIds: state.localTaskbarIds,
        localFavoriteIds: state.localFavoriteIds,
        localRecentMap: state.localRecentMap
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

      // Add internal tools ONLY when the Android device has no installed app for that function
      for (i = 0; i < INTERNAL_APPS.length; i++) {
        var tool = INTERNAL_APPS[i];
        if (!state.detectedRoles[tool.role]) {
          list.push({
            id: tool.id,
            label: tool.label,
            pkg: '',
            activityName: '',
            iconBase64: '',
            iconKey: tool.iconKey,
            category: tool.category,
            role: tool.role,
            lastUsedTimestamp: state.localRecentMap[tool.id] || 0,
            isFavorite: state.localFavoriteIds.indexOf(tool.id) !== -1,
            isPinnedToDesktop: state.localDesktopIds.indexOf(tool.id) !== -1,
            isPinnedToTaskbar: state.localTaskbarIds.indexOf(tool.id) !== -1,
            isInternal: true
          });
        }
      }
    } else {
      // Web preview (no Android PackageManager): show clean functional internal apps only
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
          lastUsedTimestamp: state.localRecentMap[t.id] || 0,
          isFavorite: state.localFavoriteIds.indexOf(t.id) !== -1,
          isPinnedToDesktop: state.localDesktopIds.indexOf(t.id) !== -1,
          isPinnedToTaskbar: state.localTaskbarIds.indexOf(t.id) !== -1,
          isInternal: true
        });
      }
    }

    list.sort(function (x, y) {
      return x.label.toLowerCase().localeCompare(y.label.toLowerCase());
    });
    return list;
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

    var wp = $('wallpaperLayer');
    wp.className = 'wallpaper-layer ' + state.wallpaper;

    var tb = $('taskbar');
    tb.classList.toggle('taskbar-compact', !!state.taskbarCompact);
    tb.classList.toggle('taskbar-square', !state.taskbarRounded);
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

  function updateClocksAndWidgets() {
    var now = new Date();
    var hh = ('0' + now.getHours()).slice(-2);
    var mm = ('0' + now.getMinutes()).slice(-2);
    var dd = ('0' + now.getDate()).slice(-2);
    var mo = ('0' + (now.getMonth() + 1)).slice(-2);
    var yy = String(now.getFullYear()).slice(-2);
    var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var timeStr = hh + ':' + mm;
    var dateStr = days[now.getDay()] + ', ' + months[now.getMonth()] + ' ' + now.getDate();

    $('lockTime').textContent = timeStr;
    $('lockDate').textContent = dateStr;
    $('widgetClockTime').textContent = timeStr;
    $('widgetClockDate').textContent = days[now.getDay()].slice(0, 3) + ', ' + months[now.getMonth()].slice(0, 3) + ' ' + now.getDate();
    $('widgetCalDay').textContent = now.getDate() + ' ' + months[now.getMonth()];
    $('tbTime').textContent = timeStr;
    $('tbDate').textContent = dd + '/' + mo + '/' + yy;
    $('notifDateLabel').textContent = dateStr;

    var info = state.systemInfo;
    $('topbarSystemInfo').textContent = info.model + ' · Android ' + info.release + ' (API ' + info.sdkInt + ')';
    $('lockNetworkPill').textContent = info.wifiLabel;
    $('lockBatteryPill').textContent = info.batteryPct + '%' + (info.charging ? ' ⚡' : '');
    $('widgetBatteryPct').textContent = info.batteryPct + '%';
    $('widgetBatteryFill').style.width = info.batteryPct + '%';
    $('widgetBatteryStatus').textContent = info.charging ? 'Charging' : 'On Battery';
    $('tbBatteryText').textContent = info.batteryPct + '%';

    var usedRam = Math.max(0, info.totalRamMb - info.availRamMb);
    var ramPct = info.totalRamMb > 0 ? Math.round((usedRam * 100) / info.totalRamMb) : 45;
    $('widgetRamValue').textContent = info.availRamMb + ' MB free';
    $('widgetRamFill').style.width = ramPct + '%';
    $('widgetRamSub').textContent = 'Used ' + usedRam + ' / ' + info.totalRamMb + ' MB';

    $('widgetDeviceModel').textContent = info.model;
    $('widgetDeviceMeta').textContent = 'API ' + info.sdkInt + ' · ' + info.storageFree + ' free';
    $('widgetWeatherValue').textContent = state.weatherCity;

    $('ccWifiStatus').textContent = info.wifiLabel;
    $('ccBluetoothStatus').textContent = info.bluetoothOn ? 'On · Settings' : 'Off · Settings';
    $('ccAirplaneStatus').textContent = info.airplaneOn ? 'Enabled' : 'Off';
    $('ccDarkModeStatus').textContent = state.theme === 'dark' ? 'Dark Active' : 'Light Active';
    $('ccDarkModeTile').classList.toggle('active', state.theme === 'dark');
    $('ccWifiTile').classList.toggle('active', !!info.wifiConnected);
    $('ccVolumeRange').value = String(info.volumePct);
    $('ccVolumeVal').textContent = info.volumePct + '%';
    $('ccBrightnessRange').value = String(info.brightnessPct);
    $('ccBrightnessVal').textContent = info.brightnessPct + '%';
    $('ccNotifStatus').textContent = info.notifAccess ? state.notifications.length + ' active' : 'Needs Permission';

    var badge = $('tbNotifBadge');
    if (state.notifications.length > 0) {
      badge.textContent = String(state.notifications.length);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }

    $('startUserName').textContent = state.userName;
    var parts = state.userName.split(' ');
    var initials = ((parts[0] ? parts[0][0] : 'D') + (parts[1] ? parts[1][0] : 'U')).toUpperCase();
    $('startAvatar').textContent = initials;
  }

  function buildAppTile(app, isSelected) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'app-tile' + (isSelected ? ' selected' : '');
    btn.innerHTML =
      '<div class="app-icon-box">' + renderIconMarkup(app) + '</div>' +
      '<div class="app-tile-label"></div>';
    btn.querySelector('.app-tile-label').textContent = app.label;
    return btn;
  }

  function renderDesktopGrids() {
    var apps = getAllApps();
    var i;

    var desktopApps = [];
    for (i = 0; i < apps.length; i++) {
      if (apps[i].isPinnedToDesktop || apps[i].isFavorite) {
        desktopApps.push(apps[i]);
      }
    }
    if (desktopApps.length === 0) {
      desktopApps = apps.slice(0, Math.min(12, apps.length));
    }

    var grid1 = $('desktopShortcutsGrid');
    grid1.innerHTML = '';
    for (i = 0; i < desktopApps.length; i++) {
      (function (item) {
        var tile = buildAppTile(item, false);
        tile.addEventListener('click', function () { launchDesktopApp(item); });
        grid1.appendChild(tile);
      })(desktopApps[i]);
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

    for (i = 0; i < apps.length; i++) {
      if (!apps[i].isPinnedToTaskbar) continue;
      (function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tb-pinned-btn';
        btn.title = item.label;
        btn.innerHTML = renderIconMarkup(item);
        btn.addEventListener('click', function () { launchDesktopApp(item); });
        pinnedWrap.appendChild(btn);
      })(apps[i]);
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
            focusFloatingWindow(win.id);
          } else if (state.focusedWindowId === win.id) {
            win.minimized = true;
            updateFloatingWindowDom(win.id);
          } else {
            focusFloatingWindow(win.id);
          }
          renderTaskbarItems();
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
    recordRecentApp(app);

    if (app.pkg && bridge && typeof bridge.launchPackage === 'function') {
      var launched = false;
      try {
        launched = !!bridge.launchPackage(app.pkg, app.activityName || '');
      } catch (e) {}
      if (launched) return;
    }

    // Internal functional modules open in Floating Windows with exact functional name & icon
    if (app.role === 'file_manager') { openFileManagerWindow(app); return; }
    if (app.role === 'browser') { openBrowserWindow('https://en.m.wikipedia.org/wiki/Android_(operating_system)', app); return; }
    if (app.role === 'calculator') { openCalculatorWindow(app); return; }
    if (app.role === 'calendar') { openCalendarWindow(app); return; }
    if (app.role === 'clock') { openClockWindow(app); return; }
    if (app.role === 'gallery') { openMediaWindow('gallery', app); return; }
    if (app.role === 'music') { openMediaWindow('music', app); return; }
    if (app.role === 'video_player') { openMediaWindow('video', app); return; }
    if (app.role === 'notes') { openNotesWindow(app); return; }
    if (app.role === 'settings') { openSettingsWindow(app); return; }

    showToast('Unable to launch ' + app.label);
  }

  function closeAllOverlays() {
    $('startMenuBackdrop').classList.add('hidden');
    $('startPowerMenu').classList.add('hidden');
    $('appDrawerBackdrop').classList.add('hidden');
    $('controlCenterBackdrop').classList.add('hidden');
    $('notifBackdrop').classList.add('hidden');
  }

  /* =========================================================
   * FLOATING WINDOW ENGINE (Draggable, Resizable, Taskbar-synced)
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
    var lh = layer.clientHeight || (window.innerHeight - 72);
    var isPhone = lw < 600;
    var offset = (state.floatingWindows.length % 5) * 18;

    var w = isPhone ? Math.max(280, lw - 16) : Math.min(opts.width || 620, lw - 32);
    var h = isPhone ? Math.min(opts.height || 500, lh - 16) : Math.min(opts.height || 460, lh - 28);
    var x = isPhone ? 8 : Math.max(12, Math.round((lw - w) / 2) + offset);
    var y = isPhone ? 8 : Math.max(12, Math.round((lh - h) / 2) + offset);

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

    el.querySelector('.fw-ctrl-btn.min').addEventListener('click', function (e) {
      e.stopPropagation();
      winObj.minimized = true;
      updateFloatingWindowDom(winId);
      renderTaskbarItems();
    });
    el.querySelector('.fw-ctrl-btn.max').addEventListener('click', function (e) {
      e.stopPropagation();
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

  function updateFloatingWindowDom(winId) {
    var winObj = null;
    for (var i = 0; i < state.floatingWindows.length; i++) {
      if (state.floatingWindows[i].id === winId) {
        winObj = state.floatingWindows[i];
        break;
      }
    }
    var el = $(winId);
    if (!winObj || !el) return;
    el.classList.toggle('minimized', !!winObj.minimized);
    el.classList.toggle('maximized', !!winObj.maximized);
    el.classList.toggle('focused', state.focusedWindowId === winObj.id && !winObj.minimized);
    el.querySelector('.fw-app-title').textContent = winObj.title;
    el.querySelector('.fw-app-icon').innerHTML = winObj.iconHtml;
  }

  function focusFloatingWindow(winId) {
    state.focusedWindowId = winId;
    var i;
    for (i = 0; i < state.floatingWindows.length; i++) {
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
      var maxX = Math.max(0, (layer.clientWidth || window.innerWidth) - 100);
      var maxY = Math.max(0, (layer.clientHeight || window.innerHeight) - 50);
      winObj.x = Math.max(-winObj.width + 100, Math.min(maxX, origX + (pt.x - startX)));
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
      if (winObj.maximized) return;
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
      winObj.width = Math.max(280, origW + (pt.x - startX));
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
   * FLOATING WINDOW APPS & WEBSITE VIEWER
   * ========================================================= */
  function openFileManagerWindow(appOpt) {
    var icons = window.ArtDroidIcons || {};
    var title = (appOpt && appOpt.label) ? appOpt.label : 'File Manager';
    var iconHtml = appOpt ? renderIconMarkup(appOpt) : icons.file_manager;

    createFloatingWindow({
      singletonKey: 'file_manager',
      title: title,
      iconHtml: iconHtml,
      width: 760,
      height: 500,
      onRender: function (bodyEl) {
        bodyEl.innerHTML =
          '<div class="explorer-toolbar">' +
            '<input id="fwExpSearch" type="search" class="glass-input" placeholder="Search files..." autocomplete="off" />' +
            '<button id="fwExpToggle" type="button" class="chip-action">Grid View</button>' +
            '<button id="fwExpSaf" type="button" class="chip-action primary">Android SAF</button>' +
          '</div>' +
          '<div class="explorer-body">' +
            '<aside class="explorer-sidebar">' +
              '<button type="button" class="explorer-nav-btn active" data-root="recent">Recent Files</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="downloads">Downloads</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="documents">Documents</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="pictures">Pictures</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="music">Music</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="videos">Videos</button>' +
              '<button type="button" class="explorer-nav-btn" data-root="internal">Internal Storage</button>' +
            '</aside>' +
            '<div id="fwExpPane" class="explorer-files-pane list-mode"></div>' +
          '</div>';

        var pane = bodyEl.querySelector('#fwExpPane');
        var searchInp = bodyEl.querySelector('#fwExpSearch');
        var toggleBtn = bodyEl.querySelector('#fwExpToggle');
        var navBtns = bodyEl.querySelectorAll('.explorer-nav-btn');

        function drawFiles() {
          var files = [];
          if (bridge && typeof bridge.listFilesJson === 'function') {
            try { files = JSON.parse(bridge.listFilesJson(state.explorerRoot)) || []; } catch (e) {}
          }
          if (files.length === 0) {
            files = [
              { name: 'Documents', isDirectory: true, sizeLabel: 'Folder', date: 'Android SAF' },
              { name: 'Downloads', isDirectory: true, sizeLabel: 'Folder', date: 'Android SAF' },
              { name: 'Pictures', isDirectory: true, sizeLabel: 'Folder', date: 'Android SAF' }
            ];
          }
          var q = (state.explorerQuery || '').toLowerCase().trim();
          pane.className = 'explorer-files-pane ' + (state.explorerGrid ? 'grid-mode' : 'list-mode');
          toggleBtn.textContent = state.explorerGrid ? 'List View' : 'Grid View';
          pane.innerHTML = '';

          for (var i = 0; i < files.length; i++) {
            var f = files[i];
            if (q && f.name.toLowerCase().indexOf(q) === -1) continue;
            (function (item) {
              var row = document.createElement('button');
              row.type = 'button';
              row.className = state.explorerGrid ? 'file-grid-card' : 'file-row';
              row.innerHTML = '<span class="file-svg">' + (item.isDirectory ? icons.folder : icons.file) + '</span>' +
                '<div><div class="file-name"></div><div class="file-meta"></div></div>';
              row.querySelector('.file-name').textContent = item.name;
              row.querySelector('.file-meta').textContent = (item.sizeLabel || 'File') + ' · ' + (item.date || '');
              row.addEventListener('click', function () {
                if (bridge && typeof bridge.openNativeFileExplorer === 'function') {
                  bridge.openNativeFileExplorer(state.explorerRoot);
                } else {
                  showToast('Tap Android SAF on device to browse ' + item.name);
                }
              });
              pane.appendChild(row);
            })(f);
          }
        }

        for (var j = 0; j < navBtns.length; j++) {
          navBtns[j].addEventListener('click', function () {
            state.explorerRoot = this.getAttribute('data-root');
            for (var k = 0; k < navBtns.length; k++) {
              navBtns[k].classList.toggle('active', navBtns[k] === this);
            }
            drawFiles();
          });
        }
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
        drawFiles();
      }
    });
  }

  function normalizeUrl(raw) {
    var u = (raw || '').trim();
    if (!u) return 'https://example.org';
    if (u.indexOf('http://') === 0 || u.indexOf('https://') === 0) return u;
    return 'https://' + u;
  }

  function extractHostTitle(url) {
    try {
      var m = url.match(/^https?:\/\/([^\/:?#]+)/i);
      return m ? m[1].replace(/^www\./, '') : 'Web Window';
    } catch (e) {
      return 'Web Window';
    }
  }

  function openBrowserWindow(initialUrl, appOpt) {
    var icons = window.ArtDroidIcons || {};
    var startUrl = normalizeUrl(initialUrl);
    var isCustomWeb = !appOpt;
    var winTitle = appOpt ? appOpt.label : extractHostTitle(startUrl);
    var iconHtml = appOpt ? renderIconMarkup(appOpt) : (icons.web || icons.browser);

    createFloatingWindow({
      title: winTitle,
      iconHtml: iconHtml,
      width: 720,
      height: 500,
      onRender: function (bodyEl, winObj) {
        bodyEl.innerHTML =
          '<div class="fw-browser-bar">' +
            '<input type="url" class="glass-input fw-url-inp" value="" placeholder="Enter website URL..." />' +
            '<button type="button" class="chip-action primary fw-url-go">Go</button>' +
            '<button type="button" class="chip-action fw-url-ext">External</button>' +
          '</div>' +
          '<div class="chip-strip" style="padding-top:0;margin-bottom:8px">' +
            '<button type="button" class="chip-action" data-bm="https://en.m.wikipedia.org/wiki/Android_(operating_system)">Wikipedia</button>' +
            '<button type="button" class="chip-action" data-bm="https://www.openstreetmap.org">OpenStreetMap</button>' +
            '<button type="button" class="chip-action" data-bm="https://example.org">Example</button>' +
          '</div>' +
          '<iframe class="fw-browser-frame" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>';

        var urlInp = bodyEl.querySelector('.fw-url-inp');
        var frame = bodyEl.querySelector('.fw-browser-frame');
        urlInp.value = startUrl;
        frame.src = startUrl;

        function navigateTo(u) {
          var clean = normalizeUrl(u);
          urlInp.value = clean;
          frame.src = clean;
          if (isCustomWeb) {
            winObj.title = extractHostTitle(clean);
            updateFloatingWindowDom(winObj.id);
            renderTaskbarItems();
          }
        }

        bodyEl.querySelector('.fw-url-go').addEventListener('click', function () {
          navigateTo(urlInp.value);
        });
        urlInp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') navigateTo(urlInp.value);
        });
        bodyEl.querySelector('.fw-url-ext').addEventListener('click', function () {
          var target = normalizeUrl(urlInp.value);
          if (bridge && typeof bridge.openUrl === 'function') bridge.openUrl(target);
          else {
            navigateTo(target);
            showToast('Opened inside Floating Window (external Android browser runs on device)');
          }
        });
        var bms = bodyEl.querySelectorAll('[data-bm]');
        for (var i = 0; i < bms.length; i++) {
          bms[i].addEventListener('click', function () {
            navigateTo(this.getAttribute('data-bm'));
          });
        }
      }
    });
  }

  function openCalculatorWindow(appOpt) {
    var icons = window.ArtDroidIcons || {};
    createFloatingWindow({
      singletonKey: 'calculator',
      title: (appOpt && appOpt.label) || 'Calculator',
      iconHtml: appOpt ? renderIconMarkup(appOpt) : icons.calculator,
      width: 340,
      height: 410,
      onRender: function (bodyEl) {
        var expr = '0';
        bodyEl.innerHTML =
          '<div class="calc-display" id="fwCalcDisp">0</div>' +
          '<div class="calc-grid">' +
            ['7','8','9','/','4','5','6','*','1','2','3','-','C','0','=','+'].map(function (k) {
              var cls = '/ * - + ='.indexOf(k) !== -1 ? 'calc-btn op' : 'calc-btn';
              return '<button type="button" class="' + cls + '" data-calc="' + k + '">' + k + '</button>';
            }).join('') +
          '</div>';
        var disp = bodyEl.querySelector('#fwCalcDisp');
        var btns = bodyEl.querySelectorAll('[data-calc]');
        for (var i = 0; i < btns.length; i++) {
          btns[i].addEventListener('click', function () {
            var k = this.getAttribute('data-calc');
            if (k === 'C') expr = '0';
            else if (k === '=') {
              try {
                if (/^[0-9+\-*/. ]+$/.test(expr)) expr = String(Function('return (' + expr + ')')());
              } catch (e) { expr = 'Error'; }
            } else {
              expr = expr === '0' ? k : expr + k;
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
          var firstDay = new Date(viewYear, viewMonth, 1).getDay();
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
              '<div>S</div><div>M</div><div>T</div><div>W</div><div>T</div><div>F</div><div>S</div>' +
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
      music: { title: 'Music', icon: icons.music },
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

  function openSettingsWindow(appOpt) {
    var icons = window.ArtDroidIcons || {};
    createFloatingWindow({
      singletonKey: 'settings',
      title: (appOpt && appOpt.label) || 'Settings',
      iconHtml: appOpt ? renderIconMarkup(appOpt) : icons.settings,
      width: 780,
      height: 520,
      onRender: function (bodyEl) {
        bodyEl.innerHTML =
          '<div class="settings-body">' +
            '<aside class="settings-sidebar">' +
              '<button type="button" class="settings-nav-btn active" data-tab="personalization">Personalization</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="wallpaper">Wallpaper</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="themes">Themes</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="display">Display</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="taskbar">Taskbar</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="startmenu">Start Menu</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="apps">App Management</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="notifications">Notifications</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="language">Language</button>' +
              '<button type="button" class="settings-nav-btn" data-tab="about">About</button>' +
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
              '<div class="row-gap">' +
                '<button type="button" class="chip-action ' + (state.accent === 'blue' ? 'active' : '') + '" data-accent="blue">Electric Blue</button>' +
                '<button type="button" class="chip-action ' + (state.accent === 'purple' ? 'active' : '') + '" data-accent="purple">Neon Purple</button>' +
                '<button type="button" class="chip-action ' + (state.accent === 'cyan' ? 'active' : '') + '" data-accent="cyan">Cyber Cyan</button>' +
                '<button type="button" class="chip-action ' + (state.accent === 'white' ? 'active' : '') + '" data-accent="white">Frost White</button>' +
              '</div></div>' +
              '<div class="setting-card"><h3>Glass Transparency</h3>' +
              '<label class="slider-row"><span>Opacity</span><input id="setTransparency" type="range" min="45" max="95" value="' + state.transparency + '" /><span class="slider-val">' + state.transparency + '%</span></label></div>';
            var accentBtns = contentEl.querySelectorAll('[data-accent]');
            for (i = 0; i < accentBtns.length; i++) {
              accentBtns[i].addEventListener('click', function () {
                state.accent = this.getAttribute('data-accent');
                saveLocalState();
                applyThemeAndPersonalization();
                drawSettingsPane();
              });
            }
            contentEl.querySelector('#setTransparency').addEventListener('input', function () {
              state.transparency = parseInt(this.value, 10);
              saveLocalState();
            });
          } else if (tab === 'wallpaper') {
            var html = '<div class="setting-card"><h3>Wallpaper Collection</h3><div class="wp-picker-grid">';
            for (i = 0; i < WALLPAPERS.length; i++) {
              var w = WALLPAPERS[i];
              html += '<button type="button" class="wp-choice ' + (state.wallpaper === w.key ? 'active' : '') + '" data-wp="' + w.key + '">' +
                '<div class="wp-swatch ' + w.key + '"></div><div class="wp-choice-label">' + w.title + ' · ' + w.cat + '</div></button>';
            }
            html += '</div><div style="margin-top:12px"><button type="button" id="btnPickNativeWp" class="chip-action primary">Pick Custom Photo (Android)</button></div></div>';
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
              '<div class="setting-card"><h3>Desktop Layout &amp; Performance</h3>' +
              '<div class="toggle-row"><span>Desktop Icon Size</span><div class="row-gap">' +
                '<button type="button" class="chip-action ' + (state.iconSize === 44 ? 'active' : '') + '" data-isize="44">Small</button>' +
                '<button type="button" class="chip-action ' + (state.iconSize === 52 ? 'active' : '') + '" data-isize="52">Medium</button>' +
                '<button type="button" class="chip-action ' + (state.iconSize === 62 ? 'active' : '') + '" data-isize="62">Large</button>' +
              '</div></div>' +
              '<div class="toggle-row"><span>Smooth 60FPS Animations</span><input id="chkAnim" type="checkbox" ' + (state.animations ? 'checked' : '') + ' /></div>' +
              '<div class="toggle-row"><span>Low RAM Mode (2–3 GB optimization)</span><input id="chkLowRam" type="checkbox" ' + (state.lowRam ? 'checked' : '') + ' /></div></div>';
            var iBtns = contentEl.querySelectorAll('[data-isize]');
            for (i = 0; i < iBtns.length; i++) {
              iBtns[i].addEventListener('click', function () {
                state.iconSize = parseInt(this.getAttribute('data-isize'), 10);
                saveLocalState();
                applyThemeAndPersonalization();
                drawSettingsPane();
              });
            }
            contentEl.querySelector('#chkAnim').addEventListener('change', function () { state.animations = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
            contentEl.querySelector('#chkLowRam').addEventListener('change', function () { state.lowRam = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
          } else if (tab === 'taskbar') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Taskbar Behavior</h3>' +
              '<div class="toggle-row"><span>Compact Taskbar Height</span><input id="chkTbCompact" type="checkbox" ' + (state.taskbarCompact ? 'checked' : '') + ' /></div>' +
              '<div class="toggle-row"><span>Rounded Glass Corners</span><input id="chkTbRound" type="checkbox" ' + (state.taskbarRounded ? 'checked' : '') + ' /></div>' +
              '<div class="toggle-row"><span>Hide Taskbar</span><input id="chkTbHide" type="checkbox" ' + (state.taskbarHidden ? 'checked' : '') + ' /></div></div>';
            contentEl.querySelector('#chkTbCompact').addEventListener('change', function () { state.taskbarCompact = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
            contentEl.querySelector('#chkTbRound').addEventListener('change', function () { state.taskbarRounded = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
            contentEl.querySelector('#chkTbHide').addEventListener('change', function () { state.taskbarHidden = !!this.checked; saveLocalState(); applyThemeAndPersonalization(); });
          } else if (tab === 'startmenu') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Start Menu Profile</h3>' +
              '<input id="inpProfileName" type="text" class="glass-input" value="" />' +
              '<div style="margin-top:10px"><button type="button" id="btnSaveProfile" class="chip-action primary">Save Profile Name</button></div></div>';
            contentEl.querySelector('#inpProfileName').value = state.userName;
            contentEl.querySelector('#btnSaveProfile').addEventListener('click', function () {
              var v = (contentEl.querySelector('#inpProfileName').value || '').trim();
              if (v) { state.userName = v; saveLocalState(); updateClocksAndWidgets(); showToast('Profile updated'); }
            });
          } else if (tab === 'apps') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Default Home Launcher &amp; Android Apps</h3>' +
              '<p class="setting-desc">Status: ' + (state.systemInfo.isDefaultHome ? 'ArtDroid Launcher is active as default Home.' : 'Not yet set as default Android Home Launcher.') + '</p>' +
              '<div class="row-gap">' +
                '<button type="button" id="btnSetDefaultHomeBridge" class="chip-action primary">Set Default Home Launcher</button>' +
                '<button type="button" id="btnOpenAndroidApps" class="chip-action">Android App Settings</button>' +
              '</div></div>';
            contentEl.querySelector('#btnSetDefaultHomeBridge').addEventListener('click', function () {
              if (bridge) bridge.openDefaultHomeSetup(); else showToast('Runs on Android device');
            });
            contentEl.querySelector('#btnOpenAndroidApps').addEventListener('click', function () {
              if (bridge) bridge.openSystemSettings('apps'); else showToast('Runs on Android device');
            });
          } else if (tab === 'notifications') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>Notification Access</h3>' +
              '<p class="setting-desc">Status: ' + (state.systemInfo.notifAccess ? 'Granted · Live notifications enabled.' : 'Requires user approval in Android Notification Access settings.') + '</p>' +
              '<button type="button" id="btnGrantNotifFromSettings" class="chip-action primary">Configure Notification Access</button></div>';
            contentEl.querySelector('#btnGrantNotifFromSettings').addEventListener('click', function () {
              if (bridge) bridge.openNotificationAccessSettings(); else showToast('Runs on Android device');
            });
          } else if (tab === 'language') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>System Language</h3><p class="setting-desc">Active Locale: ' + escapeHtml(state.systemInfo.locale) + '</p>' +
              '<button type="button" id="btnOpenLocale" class="chip-action primary">Open Android Language Settings</button></div>';
            contentEl.querySelector('#btnOpenLocale').addEventListener('click', function () {
              if (bridge) bridge.openSystemSettings('language'); else showToast('Runs on Android device');
            });
          } else if (tab === 'about') {
            contentEl.innerHTML =
              '<div class="setting-card"><h3>ARTDROID LAUNCHER</h3>' +
              '<p class="setting-desc"><strong>YOUR DESKTOP, YOUR WORLD</strong><br/>' +
              'Version 1.0.0 · Android 5.0 (API 21) to Android 15+ (API 35)<br/>' +
              'Device: ' + escapeHtml(state.systemInfo.model) + ' · Android ' + escapeHtml(state.systemInfo.release) + ' (API ' + state.systemInfo.sdkInt + ')<br/>' +
              'Detected Apps: ' + getAllApps().length + ' · Memory: ' + state.systemInfo.availRamMb + ' MB free / ' + state.systemInfo.totalRamMb + ' MB</p></div>';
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
   * START MENU & APP DRAWER (Real Names, Real Icons, Search, Sort, Pinning)
   * ========================================================= */
  function looksLikeUrl(text) {
    return /^https?:\/\//i.test(text) || /^[a-z0-9-]+\.[a-z]{2,}(\/.*)?$/i.test(text);
  }

  function renderStartMenu() {
    var queryRaw = ($('startSearchInput').value || '').trim();
    var query = queryRaw.toLowerCase();
    var apps = getAllApps();
    var filtered = [];
    var i;
    for (i = 0; i < apps.length; i++) {
      if (!query || apps[i].label.toLowerCase().indexOf(query) !== -1) {
        filtered.push(apps[i]);
      }
    }

    var urlWrap = $('startUrlLaunchWrap');
    if (queryRaw && looksLikeUrl(queryRaw)) {
      urlWrap.classList.remove('hidden');
      $('btnStartOpenUrl').textContent = 'Open "' + queryRaw + '" in Floating Window';
      $('btnStartOpenUrl').onclick = function () {
        closeAllOverlays();
        openBrowserWindow(queryRaw, null);
      };
    } else {
      urlWrap.classList.add('hidden');
    }

    var pinnedApps = [];
    for (i = 0; i < filtered.length; i++) {
      if (filtered[i].isPinnedToDesktop || filtered[i].isFavorite || filtered[i].isPinnedToTaskbar) {
        pinnedApps.push(filtered[i]);
      }
    }
    if (pinnedApps.length === 0) pinnedApps = filtered;

    var showAll = state.startAllApps || query.length > 0;
    $('startPinnedTitle').textContent = query ? 'Search Results (' + filtered.length + ')' : (showAll ? 'All Applications (' + filtered.length + ')' : 'Pinned Applications');
    $('btnStartAllApps').textContent = showAll ? 'Pinned <' : 'All Apps >';
    $('startRecentHeader').classList.toggle('hidden', showAll);
    $('startRecentGrid').classList.toggle('hidden', showAll);

    var pinnedWrap = $('startPinnedGrid');
    pinnedWrap.innerHTML = '';
    var displayList = showAll ? filtered : pinnedApps.slice(0, 8);
    for (i = 0; i < displayList.length; i++) {
      (function (item) {
        var tile = buildAppTile(item, false);
        tile.addEventListener('click', function () { launchDesktopApp(item); });
        pinnedWrap.appendChild(tile);
      })(displayList[i]);
    }

    var recentApps = apps.slice().filter(function (a) { return a.lastUsedTimestamp > 0; });
    recentApps.sort(function (a, b) { return b.lastUsedTimestamp - a.lastUsedTimestamp; });
    if (recentApps.length === 0) recentApps = apps.slice(0, 4);

    var recWrap = $('startRecentGrid');
    recWrap.innerHTML = '';
    for (i = 0; i < Math.min(4, recentApps.length); i++) {
      (function (item) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rec-item';
        btn.innerHTML = '<span class="rec-icon">' + renderIconMarkup(item) + '</span><span class="rec-label"></span>';
        btn.querySelector('.rec-label').textContent = item.label;
        btn.addEventListener('click', function () { launchDesktopApp(item); });
        recWrap.appendChild(btn);
      })(recentApps[i]);
    }
  }

  function renderAppDrawer() {
    var apps = getAllApps();
    var usedCats = {};
    var i;
    for (i = 0; i < apps.length; i++) {
      usedCats[apps[i].category] = true;
    }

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

    $('drawerCountLabel').textContent = filtered.length + ' apps' + (bridge ? ' · Original Android PackageManager' : ' · Built-in Modules');
    var grid = $('drawerAppsGrid');
    grid.innerHTML = '';
    for (i = 0; i < filtered.length; i++) {
      (function (item) {
        var isSel = state.selectedDrawerAppId === item.id;
        var tile = buildAppTile(item, isSel);
        tile.addEventListener('click', function () {
          if (state.selectedDrawerAppId === item.id) {
            launchDesktopApp(item);
          } else {
            state.selectedDrawerAppId = item.id;
            updateSelectedDrawerBar(item);
            renderAppDrawer();
          }
        });
        grid.appendChild(tile);
      })(filtered[i]);
    }
  }

  function toggleArrayId(arr, id) {
    var idx = arr.indexOf(id);
    if (idx === -1) { arr.push(id); return true; }
    arr.splice(idx, 1);
    return false;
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
      var nowFav;
      if (bridge && app.pkg && typeof bridge.toggleFavoriteApp === 'function') {
        nowFav = !!bridge.toggleFavoriteApp(app.pkg);
        syncFromNativeBridge();
      } else {
        nowFav = toggleArrayId(state.localFavoriteIds, app.id);
        saveLocalState();
      }
      app.isFavorite = nowFav;
      updateSelectedDrawerBar(app);
      renderDesktopGrids();
      renderAppDrawer();
      showToast((nowFav ? 'Added ' : 'Removed ') + app.label + (nowFav ? ' to Favorites' : ' from Favorites'));
    };
    $('btnSelectedPinDesktop').onclick = function () {
      var pinned;
      if (bridge && app.pkg && typeof bridge.toggleDesktopPin === 'function') {
        pinned = !!bridge.toggleDesktopPin(app.pkg, app.activityName || '', app.label);
        syncFromNativeBridge();
      } else {
        pinned = toggleArrayId(state.localDesktopIds, app.id);
        saveLocalState();
      }
      app.isPinnedToDesktop = pinned;
      updateSelectedDrawerBar(app);
      renderDesktopGrids();
      renderAppDrawer();
      showToast((pinned ? 'Pinned ' : 'Unpinned ') + app.label + ' on Desktop');
    };
    $('btnSelectedPinTaskbar').onclick = function () {
      var pinned;
      if (bridge && app.pkg && typeof bridge.toggleTaskbarPin === 'function') {
        pinned = !!bridge.toggleTaskbarPin(app.pkg);
        syncFromNativeBridge();
      } else {
        pinned = toggleArrayId(state.localTaskbarIds, app.id);
        saveLocalState();
      }
      app.isPinnedToTaskbar = pinned;
      updateSelectedDrawerBar(app);
      renderTaskbarItems();
      renderAppDrawer();
      showToast((pinned ? 'Pinned ' : 'Unpinned ') + app.label + ' on Taskbar');
    };
    $('btnSelectedAppInfo').onclick = function () {
      if (bridge && app.pkg) bridge.openAppDetails(app.pkg);
      else showToast(app.label + ' · Built-in functional module');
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
    $('desktopTrack').style.transform = 'translateX(' + (pageIndex === 0 ? '0%' : '-50%') + ')';
    var tabs = document.querySelectorAll('.page-tab');
    var dots = document.querySelectorAll('.dot');
    var i;
    for (i = 0; i < tabs.length; i++) tabs[i].classList.toggle('active', i === pageIndex);
    for (i = 0; i < dots.length; i++) dots[i].classList.toggle('active', i === pageIndex);
  }

  function enterDesktop() {
    $('lockScreen').classList.add('unlocking');
    setTimeout(function () {
      $('lockScreen').classList.add('hidden');
      $('lockScreen').classList.remove('unlocking');
      $('desktopShell').classList.remove('hidden');
      applyThemeAndPersonalization();
    }, state.animations ? 260 : 0);
  }

  function showLockScreen() {
    closeAllOverlays();
    $('desktopShell').classList.add('hidden');
    $('taskbar').classList.add('hidden');
    $('btnShowTaskbar').classList.add('hidden');
    $('lockScreen').classList.remove('hidden');
    $('lockSecurityHint').textContent = state.systemInfo.deviceSecure
      ? 'Android System Lock active — verify with device credentials to unlock'
      : 'Tap Unlock to enter your desktop workspace';
  }

  function runBootSequence() {
    var splash = $('splashScreen');
    splash.classList.remove('hidden', 'fade-out');
    setTimeout(function () {
      splash.classList.add('fade-out');
      setTimeout(function () {
        splash.classList.add('hidden');
        showLockScreen();
      }, 420);
    }, 1000);
  }

  function wireEvents() {
    var icons = window.ArtDroidIcons || {};
    $('splashLogo').innerHTML = icons.artdroid || '';
    $('topbarBrandIcon').innerHTML = icons.artdroid || '';
    $('startBtnIcon').innerHTML = icons.artdroid || '';
    $('tbSearchIcon').innerHTML = icons.search || '';
    $('tbDrawerIcon').innerHTML = icons.apps || '';
    $('tbExplorerIcon').innerHTML = icons.file_manager || '';
    $('tbSettingsIcon').innerHTML = icons.settings || '';
    $('tbWifiIcon').innerHTML = icons.wifi || '';
    $('tbBatteryIcon').innerHTML = icons.battery || '';
    $('lockUnlockIcon').innerHTML = icons.lock || '';

    $('btnUnlockScreen').addEventListener('click', function () {
      if (bridge && state.systemInfo.deviceSecure && typeof bridge.requestSystemUnlock === 'function') {
        bridge.requestSystemUnlock();
      } else {
        enterDesktop();
      }
    });

    $('btnOpenWebWindowTop').addEventListener('click', function () {
      openBrowserWindow('https://en.m.wikipedia.org/wiki/Android_(operating_system)', null);
    });
    $('btnLockFromTop').addEventListener('click', showLockScreen);
    $('btnTopPersonalize').addEventListener('click', function () {
      state.settingsTab = 'personalization';
      openSettingsWindow(null);
    });

    var pageTabs = document.querySelectorAll('.page-tab');
    var i;
    for (i = 0; i < pageTabs.length; i++) {
      pageTabs[i].addEventListener('click', function () {
        setDesktopPage(parseInt(this.getAttribute('data-page'), 10));
      });
    }

    var touchStartX = 0;
    $('desktopViewport').addEventListener('touchstart', function (e) {
      if (e.touches && e.touches.length) touchStartX = e.touches[0].clientX;
    }, { passive: true });
    $('desktopViewport').addEventListener('touchend', function (e) {
      if (e.changedTouches && e.changedTouches.length) {
        var dx = e.changedTouches[0].clientX - touchStartX;
        if (dx < -60) setDesktopPage(1);
        else if (dx > 60) setDesktopPage(0);
      }
    }, { passive: true });

    $('btnEditWeather').addEventListener('click', function () {
      createFloatingWindow({
        singletonKey: 'weather_city',
        title: 'Weather Location',
        iconHtml: icons.web,
        width: 340,
        height: 210,
        onRender: function (bodyEl, winObj) {
          bodyEl.innerHTML =
            '<input id="fwWeatherCity" type="text" class="glass-input" value="" placeholder="City or condition" />' +
            '<div style="margin-top:12px;text-align:right"><button type="button" id="fwSaveWeather" class="chip-action primary">Update</button></div>';
          var inp = bodyEl.querySelector('#fwWeatherCity');
          inp.value = state.weatherCity;
          bodyEl.querySelector('#fwSaveWeather').addEventListener('click', function () {
            var v = (inp.value || '').trim();
            if (v) { state.weatherCity = v; saveLocalState(); updateClocksAndWidgets(); }
            closeFloatingWindow(winObj.id);
          });
        }
      });
    });

    $('widgetCalendar').addEventListener('click', function () { openCalendarWindow(null); });
    $('btnMusicPrev').addEventListener('click', function () { if (bridge) bridge.sendMediaKey('prev'); showToast('Previous track'); });
    $('btnMusicPlay').addEventListener('click', function () { if (bridge) bridge.sendMediaKey('play'); showToast('Play / Pause'); });
    $('btnMusicNext').addEventListener('click', function () { if (bridge) bridge.sendMediaKey('next'); showToast('Next track'); });

    $('btnOpenDrawerFromDesktop').addEventListener('click', function () {
      $('appDrawerBackdrop').classList.remove('hidden');
      renderAppDrawer();
    });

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

    $('btnStartMenu').addEventListener('click', function () {
      var hidden = $('startMenuBackdrop').classList.contains('hidden');
      closeAllOverlays();
      if (hidden) {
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
    $('btnStartOpenSettings').addEventListener('click', function () {
      closeAllOverlays();
      openSettingsWindow(null);
    });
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

    $('btnTaskbarSearch').addEventListener('click', function () {
      closeAllOverlays();
      $('appDrawerBackdrop').classList.remove('hidden');
      renderAppDrawer();
      $('drawerSearchInput').focus();
    });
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
    $('ccWifiTile').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('wifi'); else showToast('Wi-Fi panel opens on Android'); });
    $('ccBluetoothTile').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('bluetooth'); else showToast('Bluetooth settings open on Android'); });
    $('ccAirplaneTile').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('airplane'); else showToast('Airplane settings open on Android'); });
    $('ccBatterySaverTile').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('battery'); else showToast('Battery Saver opens on Android'); });
    $('ccDarkModeTile').addEventListener('click', function () {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      saveLocalState();
      applyThemeAndPersonalization();
      updateClocksAndWidgets();
    });
    $('ccNotifCenterTile').addEventListener('click', function () {
      closeAllOverlays();
      renderNotifications();
      $('notifBackdrop').classList.remove('hidden');
    });
    $('ccBrightnessRange').addEventListener('input', function () {
      state.systemInfo.brightnessPct = parseInt(this.value, 10);
      applyThemeAndPersonalization();
      updateClocksAndWidgets();
    });
    $('ccVolumeRange').addEventListener('input', function () {
      var pct = parseInt(this.value, 10);
      state.systemInfo.volumePct = pct;
      $('ccVolumeVal').textContent = pct + '%';
      if (bridge && typeof bridge.setMediaVolume === 'function') bridge.setMediaVolume(pct);
    });
    $('btnOpenDisplaySettings').addEventListener('click', function () { if (bridge) bridge.openSystemSettings('display'); });
    $('btnGrantNotifAccess').addEventListener('click', function () { if (bridge) bridge.openNotificationAccessSettings(); else showToast('Opens Android Notification Access'); });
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
