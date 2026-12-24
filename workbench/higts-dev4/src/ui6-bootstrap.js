/* Application-only bootstrap: explicitly inject the legacy GHI filter into the HIGTS UI.
   This file is intentionally separate from ui2.js (legacy V2 source, protected by SHA tests). */
if (typeof GTS3.initGhiUI === 'function' && GTS3.ghi) GTS3.initGhiUI(GTS3.ghi);
