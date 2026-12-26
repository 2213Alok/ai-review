var SHEET_NAME = 'Businesses';
var QR_SHEET_NAME = 'QR Mappings';
var ANALYTICS_SHEET_NAME = 'Analytics Events';
var HEADERS = [
  'Business ID',
  'Business Name',
  'Business Type',
  'Location / Area',
  'Google Review URL',
  'Services',
  'Instagram URL',
  'YouTube URL',
  'WhatsApp Number',
  'Website URL',
  'Facebook URL',
  'Brand Color',
  'Short Link Slug',
  'Review Page URL',
  'QR Color',
  'Poster Heading',
  'Poster Instruction',
  'Logo Drive URL',
  'Created At'
];

function doGet(e) {
  var query = e && e.parameter ? e.parameter : {};
  if (query.action === 'getQrMapping' && query.slug) {
    var mapping = getQrMapping_(String(query.slug));
    return jsonOutput_(mapping ? { success: true, mapping: mapping } : { success: false, message: 'Mapping not found.' });
  }
  return jsonOutput_({ success: true, message: 'Review Assistant Sheet endpoint is ready.' });
}

function doPost(e) {
  var data;
  try {
    var contents = e && e.postData && e.postData.contents;
    if (!contents || contents.length > 100000) {
      return jsonOutput_({ success: false, message: 'Request body is missing or too large.' });
    }
    data = JSON.parse(contents);
  } catch (error) {
    return jsonOutput_({ success: false, message: 'Invalid JSON request.' });
  }

  if (!data) return jsonOutput_({ success: false, message: 'Invalid request.' });
  if (data.action === 'saveQrMapping') return saveQrMapping_(data);
  if (data.action === 'addAnalyticsEvent') return addAnalyticsEvent_(data);
  if (data.action === 'saveCampaign') return saveCampaign_(data);
  if (data.action === 'listCampaigns') return jsonOutput_({ success: true, campaigns: listCampaigns_(String(data.businessId || '')) });
  if (data.action !== 'addBusiness') return jsonOutput_({ success: false, message: 'Unsupported action.' });
  if (!String(data['Business Name'] || '').trim() || !String(data['Google Review URL'] || '').trim()) {
    return jsonOutput_({ success: false, message: 'Business Name and Google Review URL are required.' });
  }

  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var sheet = getBusinessesSheet_();
    var businessId = String(data['Business ID'] || Utilities.getUuid()).trim();
    var lastRow = sheet.getLastRow();
    var targetRow = lastRow + 1;
    var createdAt = String(data['Created At'] || new Date().toISOString());

    if (lastRow > 1) {
      var rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getDisplayValues();
      var idColumn = HEADERS.indexOf('Business ID');
      for (var i = 0; i < rows.length; i++) {
        if (rows[i][idColumn] === businessId) {
          targetRow = i + 2;
          createdAt = rows[i][HEADERS.indexOf('Created At')] || createdAt;
          break;
        }
      }
    }

    data['Business ID'] = businessId;
    data['Created At'] = createdAt;
    var values = HEADERS.map(function (header) {
      return safeCellValue_(data[header]);
    });
    var range = sheet.getRange(targetRow, 1, 1, HEADERS.length);
    range.setNumberFormat('@');
    range.setValues([values]);
    return jsonOutput_({
      success: true,
      message: targetRow <= lastRow ? 'Business updated in Google Sheet.' : 'Business added to Google Sheet.',
      businessId: businessId
    });
  } catch (error) {
    console.error('Google Sheet save failed:', error);
    return jsonOutput_({ success: false, message: error.message || 'Google Sheet save failed.' });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function saveQrMapping_(data) {
  var slug = String(data.slug || '').replace(/^\/+|\/+$/g, '');
  var mapping = data.mapping || {};
  if (!/^[a-z0-9_-]{1,80}$/i.test(slug) || !/^https?:\/\//i.test(String(mapping.destination || ''))) {
    return jsonOutput_({ success: false, message: 'Valid QR mapping required.' });
  }
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var sheet = getQrMappingsSheet_();
    var headers = ['Slug', 'Source URL', 'Destination', 'Previous Destination', 'Status', 'Updated At', 'History'];
    var lastRow = sheet.getLastRow();
    var targetRow = lastRow + 1;
    if (lastRow > 1) {
      var rows = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
      for (var i = 0; i < rows.length; i++) {
        if (rows[i][0] === slug) { targetRow = i + 2; break; }
      }
    }
    var values = [
      slug,
      safeCellValue_(mapping.sourceUrl),
      safeCellValue_(mapping.destination),
      safeCellValue_(mapping.previousDestination),
      'Connected',
      mapping.updatedAt || new Date().toISOString(),
      JSON.stringify(mapping.history || [])
    ];
    sheet.getRange(targetRow, 1, 1, headers.length).setValues([values]);
    return jsonOutput_({ success: true, message: 'QR mapping saved.', slug: slug });
  } catch (error) {
    return jsonOutput_({ success: false, message: error.message || 'QR mapping save failed.' });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function getQrMappingsSheet_() {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(QR_SHEET_NAME) || ss.insertSheet(QR_SHEET_NAME);
  var headers = ['Slug', 'Source URL', 'Destination', 'Previous Destination', 'Status', 'Updated At', 'History'];
  if (sheet.getLastRow() === 0) sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.setFrozenRows(1);
  return sheet;
}

function getQrMapping_(slug) {
  var sheet = getQrMappingsSheet_();
  if (sheet.getLastRow() <= 1) return null;
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 7).getDisplayValues();
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][0] === slug) {
      return { slug: rows[i][0], sourceUrl: rows[i][1], destination: rows[i][2], previousDestination: rows[i][3], status: rows[i][4], updatedAt: rows[i][5], history: rows[i][6] };
    }
  }
  return null;
}

function saveCampaign_(data) {
  var campaign = data.campaign || {};
  var campaignId = String(campaign.campaignId || Utilities.getUuid()).trim();
  var businessId = String(campaign.businessId || '').trim();
  var name = String(campaign.name || '').trim().slice(0, 80);
  if (!businessId || !name) return jsonOutput_({ success: false, message: 'Campaign name and business ID are required.' });
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    var ss = getSpreadsheet_();
    var sheet = ss.getSheetByName('QR Campaigns') || ss.insertSheet('QR Campaigns');
    var headers = ['Campaign ID', 'Business ID', 'Name', 'QR ID', 'Destination', 'Status', 'Created At', 'Updated At'];
    if (sheet.getLastRow() === 0) sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
    var targetRow = sheet.getLastRow() + 1;
    if (sheet.getLastRow() > 1) {
      var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getDisplayValues();
      for (var i = 0; i < rows.length; i++) {
        if (rows[i][0] === campaignId) { targetRow = i + 2; break; }
      }
    }
    var now = new Date().toISOString();
    var createdAt = campaign.createdAt || now;
    sheet.getRange(targetRow, 1, 1, headers.length).setValues([[
      campaignId, businessId, name, String(campaign.qrId || ''),
      safeCellValue_(campaign.destination), campaign.status === 'paused' ? 'paused' : 'active',
      createdAt, now
    ]]);
    return jsonOutput_({ success: true, campaignId: campaignId, campaign: campaign });
  } catch (error) {
    return jsonOutput_({ success: false, message: error.message || 'Campaign save failed.' });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function listCampaigns_(businessId) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName('QR Campaigns');
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 8).getDisplayValues();
  var result = [];
  for (var i = 0; i < rows.length; i++) {
    if (businessId && rows[i][1] !== businessId) continue;
    result.push({ campaignId: rows[i][0], businessId: rows[i][1], name: rows[i][2], qrId: rows[i][3], destination: rows[i][4], status: rows[i][5], createdAt: rows[i][6], updatedAt: rows[i][7] });
  }
  return result;
}

function addAnalyticsEvent_(data) {
  var event = String(data.event || '');
  var businessId = String(data.businessId || '').trim();
  var allowed = ['qr_scan', 'page_view', 'rating', 'ai_request', 'copy', 'google_click'];
  if (!businessId || allowed.indexOf(event) < 0) return jsonOutput_({ success: false, message: 'Valid analytics event required.' });
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(ANALYTICS_SHEET_NAME) || ss.insertSheet(ANALYTICS_SHEET_NAME);
  var headers = ['Event ID', 'Business ID', 'Campaign ID', 'Event', 'Timestamp'];
  if (sheet.getLastRow() === 0) sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.setFrozenRows(1);
  sheet.appendRow([Utilities.getUuid(), businessId, String(data.campaignId || ''), event, data.timestamp || new Date().toISOString()]);
  return jsonOutput_({ success: true, message: 'Analytics event saved.' });
}

function getSpreadsheet_() {
  var properties = PropertiesService.getScriptProperties();
  var spreadsheetId = properties.getProperty('SPREADSHEET_ID');
  var spreadsheet = spreadsheetId ? SpreadsheetApp.openById(spreadsheetId) : SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error('No spreadsheet is linked. Set the SPREADSHEET_ID script property.');
  return spreadsheet;
}

function getBusinessesSheet_() {
  var properties = PropertiesService.getScriptProperties();
  var spreadsheetId = properties.getProperty('SPREADSHEET_ID');
  var spreadsheet = spreadsheetId
    ? SpreadsheetApp.openById(spreadsheetId)
    : SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error('No spreadsheet is linked. Set the SPREADSHEET_ID script property.');
  }

  var sheet = spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    return sheet;
  }

  var currentHeaders = sheet.getRange(1, 1, 1, HEADERS.length).getDisplayValues()[0];
  var matches = HEADERS.every(function (header, index) {
    return String(currentHeaders[index] || '').trim() === header;
  });
  if (!matches) {
    throw new Error('Businesses sheet row 1 does not match the required column headings.');
  }
  return sheet;
}

function safeCellValue_(value) {
  var text = value == null ? '' : String(value).slice(0, 10000);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function jsonOutput_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
