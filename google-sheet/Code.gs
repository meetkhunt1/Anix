/**
 * Anix Industries — website form collector.
 *
 * One Apps Script Web App receives BOTH website forms and appends each
 * submission as a row on its own tab:
 *
 *   { "form": "contact",  ... }  ->  "Contact Enquiries"
 *   { "form": "brochure", ... }  ->  "Brochure Downloads"
 *
 * The tabs and their header rows are created automatically on the first
 * submission (or by running setup() by hand), so nothing has to be imported
 * before you go live. Anix-Website-Leads.xlsx next to this script is the same
 * two tabs ready-made, if you would rather see the columns up front.
 *
 * Deployment steps are in SETUP.md.
 */

/* Leave blank when this script is bound to the spreadsheet (Extensions >
   Apps Script). Set it to a spreadsheet ID to write to a different file. */
var SHEET_ID = '';

/* Optional shared token. If you set it here you MUST set the same value in
   assets/js/main.js (SHEET_TOKEN). It stops drive-by posting, but note it
   travels in the page source — it is a speed bump, not a secret. */
var TOKEN = '';

/* Column order per form: [payload key, column heading].
   'timestamp' is filled in by this script; every other key comes from the
   form field of the same name. Reorder or add rows here and the headers
   follow — just delete the tab (or clear row 1) so it rebuilds. */
var FORMS = {
  contact: {
    tab: 'Contact Enquiries',
    fields: [
      ['timestamp',    'Timestamp'],
      ['subject',      'Subject'],
      ['salutation',   'Salutation'],
      ['first_name',   'First Name'],
      ['last_name',    'Last Name'],
      ['company',      'Company'],
      ['company_type', 'Company Type'],
      ['job',          'Job Responsibilities'],
      ['email',        'Email'],
      ['phone_code',   'Phone Country Code'],
      ['phone',        'Phone'],
      ['mobile_code',  'Mobile Country Code'],
      ['mobile',       'Mobile'],
      ['website',      'Website'],
      ['street',       'Street'],
      ['street_no',    'Street No.'],
      ['zip',          'Zip Code'],
      ['city',         'City'],
      ['country',      'Country'],
      ['language',     'Language'],
      ['division',     'Division'],
      ['brands',       'Brands'],
      ['message',      'Message'],
      ['consent',      'Consent'],
      ['page',         'Page URL']
    ]
  },
  brochure: {
    tab: 'Brochure Downloads',
    fields: [
      ['timestamp', 'Timestamp'],
      ['name',      'Name'],
      ['email',     'Email'],
      ['phone',     'Phone'],
      ['file',      'File'],
      ['page',      'Page URL']
    ]
  }
};

/* -------------------------------------------------------------- endpoint -- */

function doPost(e) {
  /* Two people can submit at the same moment; appendRow is not atomic across
     invocations, so serialise the write. */
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);

    var payload = parseBody(e);
    if (TOKEN && payload.token !== TOKEN) return json({ ok: false, error: 'bad token' });

    var conf = FORMS[payload.form];
    if (!conf) return json({ ok: false, error: 'unknown form: ' + payload.form });

    var sheet = ensureTab(conf);
    sheet.appendRow(conf.fields.map(function (f) {
      if (f[0] === 'timestamp') return new Date();
      var v = payload[f[0]];
      if (v === null || v === undefined) return '';
      /* Leading +, = or - would be read as a formula/number — keep phone
         numbers and country codes exactly as they were typed. */
      v = String(v);
      return /^[=+\-@]/.test(v) ? "'" + v : v;
    }));

    return json({ ok: true, tab: conf.tab });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

/* Open the deployment URL in a browser to confirm it is live. */
function doGet() {
  return json({ ok: true, service: 'Anix form collector', forms: Object.keys(FORMS) });
}

/* -------------------------------------------------------------- internals -- */

function parseBody(e) {
  /* The site posts JSON as text/plain (that keeps it a "simple" CORS request,
     so the browser never sends a preflight Apps Script cannot answer).
     Form-encoded posts are accepted too, which makes curl testing easy. */
  if (e && e.postData && e.postData.contents) {
    try { return JSON.parse(e.postData.contents); } catch (ignore) {}
  }
  return (e && e.parameter) || {};
}

function ensureTab(conf) {
  var ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(conf.tab) || ss.insertSheet(conf.tab);

  if (sheet.getLastRow() === 0) {
    var headers = conf.fields.map(function (f) { return f[1]; });
    sheet.getRange(1, 1, 1, headers.length).setValues([headers])
      .setFontWeight('bold').setBackground('#1c62a0').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 150);
  }
  return sheet;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* Run once from the editor if you want both tabs to exist before the first
   real submission. Safe to re-run — it never touches existing rows. */
function setup() {
  Object.keys(FORMS).forEach(function (k) { ensureTab(FORMS[k]); });
}
