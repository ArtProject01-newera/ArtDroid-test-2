(function (global) {
  'use strict';

  var ARTDROID_LOGO_SVG =
    '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<linearGradient id="adGradL" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#60A5FA"/><stop offset="100%" stop-color="#2563EB"/></linearGradient>' +
        '<linearGradient id="adGradR" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#A78BFA"/><stop offset="100%" stop-color="#7C3AED"/></linearGradient>' +
      '</defs>' +
      '<polygon points="32,7 10,55 20,55 32,27" fill="url(#adGradL)"/>' +
      '<polygon points="32,7 54,55 44,55 32,27" fill="url(#adGradR)"/>' +
      '<polygon points="23,41 41,41 38,47 26,47" fill="#F8FAFC"/>' +
      '<polygon points="32,4 35,9 32,14 29,9" fill="#FFFFFF"/>' +
    '</svg>';

  var ICONS = {
    artdroid: ARTDROID_LOGO_SVG,
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>',
    apps: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="5" height="5" rx="1.5"/><rect x="10" y="3" width="5" height="5" rx="1.5"/><rect x="17" y="3" width="4" height="5" rx="1.5"/><rect x="3" y="10" width="5" height="5" rx="1.5"/><rect x="10" y="10" width="5" height="5" rx="1.5"/><rect x="17" y="10" width="4" height="5" rx="1.5"/><rect x="3" y="17" width="5" height="4" rx="1.5"/><rect x="10" y="17" width="5" height="4" rx="1.5"/><rect x="17" y="17" width="4" height="4" rx="1.5"/></svg>',
    wifi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 8.5a15 15 0 0 1 20 0"/><path d="M5.5 12.5a10 10 0 0 1 13 0"/><path d="M9 16.5a5 5 0 0 1 6 0"/><circle cx="12" cy="19.5" r="1.2" fill="currentColor"/></svg>',
    battery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="18" height="10" rx="2"/><rect x="4.5" y="9.5" width="11" height="5" rx="1" fill="currentColor" stroke="none"/><line x1="22" y1="10" x2="22" y2="14" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    file_manager: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z" fill="#3B82F6"/><path d="M3 9h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9z" fill="#60A5FA"/></svg>',
    browser: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#2563EB"/><ellipse cx="12" cy="12" rx="4" ry="9" stroke="#E0F2FE" stroke-width="1.6"/><line x1="3.5" y1="9" x2="20.5" y2="9" stroke="#E0F2FE" stroke-width="1.6"/><line x1="3.5" y1="15" x2="20.5" y2="15" stroke="#E0F2FE" stroke-width="1.6"/></svg>',
    web: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#0EA5E9"/><ellipse cx="12" cy="12" rx="4.2" ry="9" stroke="#F8FAFC" stroke-width="1.5"/><line x1="3.5" y1="12" x2="20.5" y2="12" stroke="#F8FAFC" stroke-width="1.5"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8" fill="#8B5CF6"/><circle cx="12" cy="12" r="3.2" fill="#F8FAFC"/></svg>',
    gallery: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="3" fill="#0EA5E9"/><circle cx="8.5" cy="9" r="1.8" fill="#FEF08A"/><path d="M4 17l5-5 3.5 3.5L16 11l4 6H4z" fill="#E0F2FE"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="18" height="18" rx="5" fill="#7C3AED"/><path d="M10 15.5V8l7-1.5V14" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/><circle cx="8.5" cy="16" r="2" fill="#FFFFFF"/><circle cx="15.5" cy="14.5" r="2" fill="#FFFFFF"/></svg>',
    video_player: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="3.5" fill="#EC4899"/><polygon points="10,8.5 16.5,12 10,15.5" fill="#FFFFFF"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#1E293B" stroke="#60A5FA" stroke-width="1.8"/><path d="M12 7v5.2l3.5 2.1" stroke="#F8FAFC" stroke-width="2" stroke-linecap="round"/></svg>',
    calculator: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="2.5" width="16" height="19" rx="3" fill="#1E293B"/><rect x="6.5" y="5" width="11" height="4" rx="1" fill="#93C5FD"/><circle cx="8" cy="12.5" r="1.2" fill="#F8FAFC"/><circle cx="12" cy="12.5" r="1.2" fill="#F8FAFC"/><circle cx="16" cy="12.5" r="1.2" fill="#60A5FA"/><circle cx="8" cy="16.5" r="1.2" fill="#F8FAFC"/><circle cx="12" cy="16.5" r="1.2" fill="#F8FAFC"/><circle cx="16" cy="16.5" r="1.2" fill="#8B5CF6"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="17" rx="3" fill="#F8FAFC"/><rect x="3" y="4" width="18" height="5" rx="2" fill="#2563EB"/><rect x="7" y="12" width="4" height="4" rx="1" fill="#8B5CF6"/><rect x="13" y="12" width="4" height="4" rx="1" fill="#CBD5E1"/></svg>',
    notes: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="3" fill="#FDE047"/><line x1="7.5" y1="9" x2="16.5" y2="9" stroke="#1E293B" stroke-width="1.8" stroke-linecap="round"/><line x1="7.5" y1="13" x2="16.5" y2="13" stroke="#1E293B" stroke-width="1.8" stroke-linecap="round"/><line x1="7.5" y1="17" x2="13" y2="17" stroke="#1E293B" stroke-width="1.8" stroke-linecap="round"/></svg>',
    folder: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z" fill="#60A5FA"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none"><path d="M6 3h8l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" fill="#94A3B8"/><path d="M14 3v4h4" fill="#E2E8F0"/></svg>'
  };

  global.ArtDroidIcons = ICONS;
})(window);
