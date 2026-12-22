/* Kibubu built-in settings. Henry fills these in once on GitHub; every phone then connects by itself,
   including after clearing app data. Only change them if you set up a new Google Sheet or script. */
window.KIBUBU_CONFIG = {
  // Apps Script web app address (Deploy > Manage deployments > Web app URL), ending in /exec
  syncUrl: 'PASTE-YOUR-APPS-SCRIPT-WEB-APP-URL-HERE',
  // Family code from the Apps Script log. Leave as '' to have each phone ask for it once when it is set up
  // (safer: config.js is a public file on GitHub, so anyone who finds it could read it).
  familyCode: ''
};
