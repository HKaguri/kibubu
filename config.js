/* Kibubu built-in settings. Henry fills these in once on GitHub; every phone then connects by itself,
   including after clearing app data. Only change them if you set up a new Google Sheet or script. */
window.KIBUBU_CONFIG = {
  // Apps Script web app address (Deploy > Manage deployments > Web app URL), ending in /exec
  syncUrl: 'https://script.google.com/macros/s/AKfycby0epNva33J41vA13hBxylKvSBHb_z9ffEVHllWlMcp7_hNhzBK6o7KXQePMpg9bn2J/exec',
  // Family code from the Apps Script log. Leave as '' to have each phone ask for it once when it is set up
  // (safer: config.js is a public file on GitHub, so anyone who finds it could read it).
  familyCode: ''
};
