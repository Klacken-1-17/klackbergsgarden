/**
 * Tar emot formulären på klackbergsgarden.se:
 * sparar i ett Google Sheet och mejlar hotellet. Gästen får inget automatiskt mejl.
 * Installation: se README.md i samma mapp.
 *
 * Skriptegenskaper (Projektinställningar > Skriptegenskaper):
 *   NOTIFY_EMAIL  dit inskickade formulär mejlas
 *   SHEET_ID      skapas av setup()
 */
// Fältnamn i HTML-formulären -> rubrik i mejl och kalkylark.
var FORMS = {
  booking: {
    sheet: 'Bokningar',
    subject: 'Onlinebokning',
    fields: {
      namn: 'Namn', epost: 'E-post', incheckning: 'Incheckning', utcheckning: 'Utcheckning',
      gaster: 'Antal gäster', rumstyp: 'Rumstyp', meddelande: 'Specialönskemål'
    },
    required: ['namn', 'epost', 'incheckning', 'utcheckning', 'gaster', 'rumstyp']
  },
  contact: {
    sheet: 'Kontakt',
    subject: 'Meddelande från webbplatsen',
    fields: { namn: 'Namn', epost: 'E-post', telefon: 'Telefon', meddelande: 'Meddelande' },
    required: ['namn', 'epost', 'meddelande']
  }
};
var ROOMS = ['Enkelrum', 'Tvåbäddsrum', 'Familjerum'];

/** Kör en gång från redigeraren. Formulären mejlas till ditt eget konto tills NOTIFY_EMAIL ändras. */
function setup() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SHEET_ID')) {
    props.setProperty('SHEET_ID', SpreadsheetApp.create('Klackbergsgården – formulär').getId());
  }
  if (!props.getProperty('NOTIFY_EMAIL')) {
    props.setProperty('NOTIFY_EMAIL', Session.getEffectiveUser().getEmail());
  }
  Logger.log('Formulär mejlas till: ' + props.getProperty('NOTIFY_EMAIL'));
  Logger.log('Mejl kvar idag: ' + MailApp.getRemainingDailyQuota());
  Logger.log(SpreadsheetApp.openById(props.getProperty('SHEET_ID')).getUrl());
}

function doGet() {
  return reply({ ok: true });
}

function doPost(e) {
  var params = (e && e.parameter) || {};
  if (params._honey) return reply({ ok: true }); // robot: låtsas att det gick bra

  var type = params._form;
  if (type !== 'booking' && type !== 'contact') return reply({ ok: false, error: 'invalid' });
  var form = FORMS[type];
  var data = readFields(form, params);
  if (!isValid(type, form, data)) return reply({ ok: false, error: 'invalid' });

  // Det räcker att antingen kalkylarket eller mejlet fungerar för att inget ska gå förlorat.
  var saved = attempt('save', function () { save(form, data); });
  var notified = attempt('notify', function () { notify(form, data); });
  if (!saved && !notified) return reply({ ok: false, error: 'failed' });
  return reply({ ok: true });
}

function readFields(form, params) {
  var data = {};
  Object.keys(form.fields).forEach(function (key) {
    var value = String(params[key] || '').trim();
    data[key] = key === 'meddelande'
      ? value.slice(0, 5000)
      : value.replace(/[\r\n]+/g, ' ').slice(0, 200);
  });
  return data;
}

function isValid(type, form, data) {
  if (!form.required.every(function (key) { return data[key]; })) return false;
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(data.epost)) return false;
  if (type !== 'booking') return true;
  var date = /^\d{4}-\d{2}-\d{2}$/;
  return date.test(data.incheckning) && date.test(data.utcheckning) &&
    data.utcheckning > data.incheckning &&
    /^[1-9]\d{0,2}$/.test(data.gaster) &&
    ROOMS.indexOf(data.rumstyp) !== -1;
}

function save(form, data) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
    var book = SpreadsheetApp.openById(id);
    var keys = Object.keys(form.fields);
    var sheet = book.getSheetByName(form.sheet);
    if (!sheet) {
      sheet = book.insertSheet(form.sheet);
      sheet.appendRow(['Mottaget'].concat(keys.map(function (key) { return form.fields[key]; })));
    }
    sheet.appendRow([new Date()].concat(keys.map(function (key) {
      // Apostrofen hindrar att text som börjar med t.ex. "=" tolkas som en formel.
      return /^[=+\-@]/.test(data[key]) ? "'" + data[key] : data[key];
    })));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}

function notify(form, data) {
  var to = PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAIL');
  var body = Object.keys(form.fields).map(function (key) {
    return form.fields[key] + ': ' + (data[key] || '-');
  }).join('\n');
  MailApp.sendEmail({
    to: to,
    replyTo: data.epost,
    name: 'Klackbergsgården webbplats',
    subject: form.subject + ': ' + data.namn,
    body: body
  });
}

function attempt(label, fn) {
  try {
    fn();
    return true;
  } catch (err) {
    console.error(label + ': ' + err);
    return false;
  }
}

function reply(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
