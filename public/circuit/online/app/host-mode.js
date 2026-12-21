// Browser-only hosting adapter; preserves Circuit’s built-in browser persistence.
globalThis.SLOTFORGE_BROWSER_ONLY=true;
// The website always starts with these piece list options.
try {
  localStorage.setItem('slotforge.catalogue-all.v1', 'true');
  localStorage.setItem('slotforge.mirror-new.v1', 'false');
  localStorage.setItem('slotforge.piece-colours.v1', 'false');
} catch {}
