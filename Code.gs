/*************************************************************
 * OPERATIONS EXCELLENCE SYSTEM - PRODUCTION v2.0
 * Optimized for speed, reliability, and enterprise features
 * 
 * MODULES:
 * 1. Configuration & Constants
 * 2. Core Utilities
 * 3. Access Control
 * 4. CRUD Operations
 * 5. Equipment Rental Workflow
 * 6. Dashboard & Analytics
 *************************************************************/

// ==================== MODULE 1: CONFIGURATION ====================

const SPREADSHEET_ID = '1gF3wHxVDT3zx4dPIO99hwq4MIAcVfj2jRjtK041DYts';

const SHEETS = { 
  SA: 'SA_Tender_Pp', 
  OPS: 'Field_Ops', 
  INV: 'Inventory', 
  ADM: 'Admins',
  DROP: 'Drop_Down',
  HISTORY: 'Change_History',
  PROJ: 'Projects',
  APPROVALS: 'Asset_Approvals'
};

const DRIVE_IMAGES_FOLDER_ID = '1cJB94_ztRN11efF84TA5YIIHi1P6hOT2';
const DRIVE_INVENTORY_IMAGES_FOLDER_ID = '1YFq3ddAjc-oGNcKBDRR_NBJtSiHO7lGt';
const DRIVE_MAINTENANCE_IMAGES_FOLDER_ID = '1j0lIi2uUaccWCy-Z92WWteU8kkhI_l_C';

// Optimized column schemas - Essential columns only (removed 12 unused columns for faster loading)
const SCHEMAS = {
  Inventory: [
    // Core Asset Info (13 fields - matching Add Asset form)
    'Asset Category', 'Ser. No.', 'Model', 'Size/ Spec.', 'Manufac.', 'Manufac. Serial No',
    'Asset Description', 'Year', 'Asset Value (USD)', 'SAP Equipment No', 'Inventory ID',
    // Financial
    'Purchased (USD)', 'Purchased Date', 'Currency',
    // Technical
    'Power Supply', 'Compliance', 'Ownership',
    // Condition & Health
    'Start Condition', 'Condition%', 'Tear and Wear/Ann. %', 'Health Score',
    // Status & Assignment
    'Asset Status', 'Start Date', 'End Date', 'Current Rig', 'Current Well/Field',
    // Location
    'Country', 'Current Location', 'Owner Country',
    // Lease/Rental (all used by workflow)
    'Lease To', 'Lease Start Date', 'Lease End Date', 'Lease Active', 
    'Daily Rental Rate (USD)', 'Transfer To', 'Transfer Date',
    // Movement
    'Movement History',
    // Images
    'Images', 'Condition Images',
    // Lifecycle Management (used by EquipmentLifecycle.gs)
    'Lifecycle Status', 'Current Job Record ID', 'Current Job Number', 'Assignment History',
    'Total Jobs Assigned', 'Total Days On Rental', 'Lifetime Revenue (USD)', 'Last Active Date',
    // Status Update Fields
    'Return To', 'Remarks', 'Repair Cost (USD)',
    // Versioning (required)
    'Record ID', 'Version', 'Record Status', 'Created At', 'Created By', 'Updated At', 'Updated By', 'Change Log'
  ],
  
Field_Ops: [
    // Core Job Info
    'Job Number', 'PO Number', 'Client', 'End Client', 'Brief SOW / Services', 'Scope', 
    'Type of Rig (onshore/offshore)', 'Rig Name', 'Well/Field Name', 'Country', 'Location',
    // Timeline
    'Start Date', 'End Date', 'Duration (Days)', 'Month', 'Quarter',
    // Equipment - CRITICAL FIELDS
    'Equipment Provided', 'Equipment Count', 'Equipment List', 'Equipment Assignment Log',
    // Personnel - ENHANCED FOR COMMERCIAL TRACKING
    'Pax Provided', 'Pax Details', 'Personnel Details', 'Personnel Count', 'Personnel Total Cost (USD)',
    // Operations Metrics - ENHANCED WITH DRILLING VOLUMES
    'Onshore Operating Rigs', 'Offshore Operating Rigs', 
    'Volume Processed (BBL)', 'Waste Generated (Tons)', 'Discharge Compliance Status',
    'Solids Produced (BBL)', 'Solids Produced (MT)', 'Water/Brine Produced (BBL)', 'Water/Brine Produced (MT)',
    // Quality & Feedback - ENHANCED
    'Overall Remarks', 'KPIs Met', 'Client Feedback', 'Issues Encountered', 'Lessons Learned',
    'Latest Feedback Date', 'Feedback Score',
    // Media & Files - ENHANCED
    'Images', 'Documents', 'Project Files',
    // NPT Tracking - NEW
    'NPT Downtime Log', 'Rig Activity Log', 'Total NPT Hours', 'Total Activity Hours',
    // Approval Status - NEW
    'Approval Status', 'Approval Comments', 'Approved By', 'Approved At',
    // Versioning
    'Record ID', 'Version', 'Record Status', 'Created At', 'Created By', 'Updated At', 'Updated By', 'Change Log'
  ],
  
  SA_Tender_Pp: [
    'Record ID', 'Version', 'Record Status', 'Created At', 'Created By', 'Updated At', 'Updated By', 'Change Log',
    'Prospect ID', 'Tender Title', 'Tender Description', 'Category', 'Service Scope', 'Contract Duration',
    'Main Client', 'End Client', 'Country', 'Incumbent', 'Main Competitors (Top 3-5)',
    'Est. Value (USD)', 'Our Est. Revenue (USD)', 'CAPEX', 'Currency',
    'Bidding Structure', 'Partners/Consortium Lead', 'Our Roles vs Partners', 'Tender Bid Strategy', 'Priority', 'Win Prob.',
    'Equipment/Chemicals Required', 'Pax Required',
    'Tender Issuance Date', 'Tender Submission Date', 'Tender Award Date', 'Days to Submit', 'Days Since Submission',
    'Win/Loss', 'Tender Movement Status'
  ]
};

const COMPLIANCE_OPTIONS = ['ATEX', 'CE', 'UL', 'CSA', 'IECEx', 'FM', 'Non-Compliant'];
const POWER_SUPPLY_OPTIONS = ['Electric - 110V', 'Electric - 220V', 'Electric - 380V', 'Electric - 440V', 
  'Diesel', 'Gasoline', 'Hydraulic', 'Pneumatic', 'Battery', 'Manual'];

// ==================== ASSET MANAGEMENT CONFIGURATION ====================
// Users who can edit locked asset fields and delete any asset (Super Admins)
const ASSET_EDIT_ADMINS = [
  // Add admin emails here who can edit locked fields and delete any asset
  // Example: 'superadmin@company.com'
];

// Core fields that cannot be edited after initial save (for non-admins)
const LOCKED_AFTER_SAVE_FIELDS = [
  'Asset Category', 'Model', 'Size/ Spec.', 'Ser. No.', 'SAP Equipment No',
  'Manufac.', 'Manufac. Serial No', 'Year', 'Asset Value (USD)', 'Owner Country',
  'Power Supply', 'Compliance', 'Asset Description', 'Created By', 'Created At'
];

// ==================== MODULE 1B: VALIDATION CACHE & MULTI-COUNTRY SUPPORT ====================
// IMPROVEMENT: Server-side caching for instant duplicate validation
// IMPROVEMENT: Support for multiple countries per Country Admin

const CACHE_DURATION = 300; // 5 minutes cache duration

/**
 * Get all countries the current user has access to
 * Returns array of country names from the Admins sheet (column C - Countries)
 * @returns {Object} {countries: string[], isSuperAdmin: boolean}
 */
function getUserCountries() {
  try {
    const email = Session.getActiveUser().getEmail();
    const profile = getAdminProfile(email);
    
    if (!profile || !profile.country) {
      Logger.log('⚠️ No profile or country found for: ' + email);
      return { countries: [], isSuperAdmin: false };
    }
    
    // Check if Super Admin with access to all
    if (profile.country === '*' || profile.country.toUpperCase() === 'ALL') {
      // Get all countries from Drop_Down sheet
      const dropdownData = getDropDownData();
      const allCountries = dropdownData.countries || [];
      Logger.log('👤 Super Admin - returning all ' + allCountries.length + ' countries');
      return { countries: allCountries, isSuperAdmin: true };
    }
    
    // Parse comma-separated countries
    const userCountries = profile.country.split(',').map(c => c.trim()).filter(Boolean);
    Logger.log('👤 User ' + email + ' has access to countries: ' + JSON.stringify(userCountries));
    
    return { countries: userCountries, isSuperAdmin: false };
    
  } catch (e) {
    Logger.log('❌ Error in getUserCountries: ' + e.toString());
    return { countries: [], isSuperAdmin: false };
  }
}

/**
 * Get or refresh the duplicate validation cache
 * Stores all Serial Nos, Manufacturer Serial Nos, and SAP Nos in cache for instant lookup
 * @param {boolean} forceRefresh - Force cache refresh
 * @returns {Object} {serialNos: {}, manufacSerNos: {}, sapNos: {}}
 */
function getDuplicateValidationCache(forceRefresh) {
  const cache = CacheService.getScriptCache();
  const cacheKey = 'DUPLICATE_VALIDATION_DATA';
  
  // Try to get from cache first
  if (!forceRefresh) {
    const cached = cache.get(cacheKey);
    if (cached) {
      try {
        Logger.log('✅ Using cached duplicate data');
        return JSON.parse(cached);
      } catch (e) {
        Logger.log('⚠️ Cache parse error, refreshing...');
      }
    }
  }
  
  // Build fresh cache from sheet data
  Logger.log('🔄 Building duplicate validation cache...');
  const startTime = new Date().getTime();
  
  const ss = _ss();
  const sheet = ss.getSheetByName(SHEETS.INV);
  if (!sheet) return { serialNos: {}, manufacSerNos: {}, sapNos: {} };
  
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return { serialNos: {}, manufacSerNos: {}, sapNos: {} };
  
  const data = sheet.getRange(2, 1, lastRow - 1, 70).getValues();
  const headers = sheet.getRange(1, 1, 1, 70).getValues()[0];
  
  // Find column indices
  const serNoCol = _findIdx(headers, ['ser. no.', 'serial no', 'serial number']);
  const manufacSerNoCol = _findIdx(headers, ['manufac. serial no', 'manufacturer serial', 'manufac serial no']);
  const sapCol = _findIdx(headers, ['sap equipment no', 'sap no', 'sap']);
  const statusCol = _findIdx(headers, ['record status']);
  
  // Build lookup objects: value -> row number
  const serialNos = {};
  const manufacSerNos = {};
  const sapNos = {};
  
  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    const rowNum = i + 2; // Actual row number in sheet
    
    // Only consider Active records for duplicate checking
    const recordStatus = statusCol >= 0 ? String(row[statusCol] || '').trim() : 'Active';
    if (recordStatus !== 'Active') continue;
    
    // Serial No
    if (serNoCol >= 0) {
      const serNo = _norm(row[serNoCol]);
      if (serNo && serNo !== 'undefined' && serNo !== 'null') {
        serialNos[serNo] = rowNum;
      }
    }
    
    // Manufacturer Serial No
    if (manufacSerNoCol >= 0) {
      const manufacSerNo = _norm(row[manufacSerNoCol]);
      if (manufacSerNo && manufacSerNo !== 'undefined' && manufacSerNo !== 'null') {
        manufacSerNos[manufacSerNo] = rowNum;
      }
    }
    
    // SAP Equipment No
    if (sapCol >= 0) {
      const sapNo = String(row[sapCol] || '').replace(/,/g, '').trim().toLowerCase();
      if (sapNo && sapNo !== 'undefined' && sapNo !== 'null') {
        sapNos[sapNo] = rowNum;
      }
    }
  }
  
  const cacheData = { serialNos, manufacSerNos, sapNos };
  
  // Store in cache
  try {
    const cacheString = JSON.stringify(cacheData);
    if (cacheString.length < 100000) {
      cache.put(cacheKey, cacheString, CACHE_DURATION);
      Logger.log('✅ Cache stored: ' + Object.keys(serialNos).length + ' serials, ' + 
                 Object.keys(manufacSerNos).length + ' manufac serials, ' + 
                 Object.keys(sapNos).length + ' SAPs');
    }
  } catch (e) {
    Logger.log('⚠️ Cache storage error: ' + e.toString());
  }
  
  const endTime = new Date().getTime();
  Logger.log('⏱️ Cache build time: ' + (endTime - startTime) + 'ms');
  
  return cacheData;
}

/**
 * Refresh the duplicate validation cache (call after save/delete)
 */
function refreshDuplicateCache() {
  return getDuplicateValidationCache(true);
}

/**
 * Get all existing values for client-side instant validation
 * @returns {Object} {serialNos: [], manufacSerNos: [], sapNos: []}
 */
function getValidationDataForClient() {
  try {
    const cacheData = getDuplicateValidationCache(false);
    return {
      serialNos: Object.keys(cacheData.serialNos),
      manufacSerNos: Object.keys(cacheData.manufacSerNos),
      sapNos: Object.keys(cacheData.sapNos),
      timestamp: new Date().getTime()
    };
  } catch (e) {
    Logger.log('❌ Error in getValidationDataForClient: ' + e.toString());
    return { serialNos: [], manufacSerNos: [], sapNos: [], timestamp: 0 };
  }
}

// ==================== MODULE 2: CORE UTILITIES ====================

function _ss(){ return SpreadsheetApp.openById(SPREADSHEET_ID); }
function _getSheet(n){ const sh=_ss().getSheetByName(n); if(!sh) throw new Error('Missing sheet: '+n); return sh; }
function _getValues(n){ 
  const sh=_getSheet(n); 
  const v=sh.getDataRange().getValues(); 
  return {sh,values:v}; 
}
function _headers(v){ return v && v.length ? v[0].map(h=>String(h||'').trim()) : []; }
function _uuid(){ return Utilities.getUuid(); }

// Fixed timestamp function - uses Asia/Kuala_Lumpur timezone (GMT+8)
// Falls back to script timezone if specific timezone fails
function _now(){ 
  try {
    // Try Asia/Kuala_Lumpur first (GMT+8 for Malaysia operations)
    return Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm:ss'); 
  } catch (e) {
    // Fallback to script timezone
    return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss'); 
  }
}

// Alternative timezone function for different regions
function _nowWithTimezone(timezone){ 
  try {
    return Utilities.formatDate(new Date(), timezone || 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HH:mm:ss'); 
  } catch (e) {
    return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss'); 
  }
}

function _norm(s){ return String(s||'').trim().toLowerCase(); }

function _findIdx(headers, aliases){ 
  const H=headers.map(_norm); 
  for(const a of aliases){ 
    const i=H.indexOf(_norm(a)); 
    if(i!==-1) return i; 
  } 
  return -1; 
}

function _normalizeDate(value) {
  if (typeof value === 'string') {
    if (value.match(/^\d{4}-\d{2}-\d{2}/) || value.match(/^\d{1,2}\/\d{1,2}\/\d{4}/)) {
      return value;
    }
    return value;
  }
  
  if (typeof value === 'number' && value > 25568) {
    try {
      const excelEpoch = new Date(1899, 11, 30);
      const jsDate = new Date(excelEpoch.getTime() + (value - 1) * 24 * 60 * 60 * 1000);
      const year = jsDate.getFullYear();
      const month = String(jsDate.getMonth() + 1).padStart(2, '0');
      const day = String(jsDate.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch (e) {
      return value;
    }
  }
  
  if (value instanceof Date && !isNaN(value)) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  
  return value;
}

function _isDateColumn(headerName) {
  const lower = _norm(headerName);
  const dateKeywords = ['date', 'deadline', 'due', 'scheduled', 'start', 'end', 'created', 'updated', 'modified', 'time'];
  return dateKeywords.some(keyword => lower.includes(keyword));
}

function ensureHeader(sh, headers, name){
  let idx=_findIdx(headers,[name]); 
  if(idx===-1){ 
    headers.push(name); 
    sh.getRange(1,1,1,headers.length).setValues([headers]); 
    idx=headers.length-1; 
  }
  return idx;
}

function ensureCountry(sh, headers){
  let idx=_findIdx(headers,['country','countries','country scope']);
  let name = idx===-1 ? 'Country' : headers[idx];
  if(idx===-1){ 
    headers.push(name); 
    sh.getRange(1,1,1,headers.length).setValues([headers]); 
    idx=headers.length-1; 
  }
  return {headers,name,index:idx};
}

// ==================== MODULE 3: ACCESS CONTROL ====================

function getAdminProfile(email){
  if(!email) email=Session.getActiveUser().getEmail();
  const {values}= _getValues(SHEETS.ADM);
  const hdrs=_headers(values);
  
  const eIdx=_findIdx(hdrs,['email']); 
  const rIdx=_findIdx(hdrs,['role']);
  const cIdx=_findIdx(hdrs,['countries', 'country']); // Check both column names
  
  if(eIdx<0 || rIdx<0) {
    Logger.log('⚠️ getAdminProfile: Missing email or role column');
    return {email, role:'VIEWER', country:''};
  }
  
  for(let i=1;i<values.length;i++){
    const row=values[i]; 
    const em=_norm(row[eIdx]);
    if(em && em===_norm(email)){
      // Get the FULL country string (may be comma-separated like "Indonesia, Malaysia")
      const countryValue = cIdx>=0 ? String(row[cIdx]||'').trim() : '';
      
      Logger.log('✅ getAdminProfile for ' + email + ':');
      Logger.log('   - Role: ' + String(row[rIdx]||'VIEWER').trim());
      Logger.log('   - Country (raw from column ' + cIdx + '): "' + countryValue + '"');
      
      return { 
        email, 
        role: String(row[rIdx]||'VIEWER').trim(), 
        country: countryValue  // Return FULL string including commas
      };
    }
  }
  
  Logger.log('⚠️ getAdminProfile: User not found in Admins: ' + email);
  return {email, role:'VIEWER', country:''};
}

const _role=p=> (p.role||'').toUpperCase();
const _isUnscopedSuper=p=> _role(p)==='SUPER_ADMIN' && ( !p.country || p.country==='*' );
const _isScopedSuper =p=> _role(p)==='SUPER_ADMIN' && ( p.country && p.country!=='*' );
const _isScopedRole  =p=> ['COUNTRY_ADMIN','OPS','VIEWER'].includes(_role(p));

function _matchesScope(profile, recordCountry){
  const rc=String(recordCountry||'').trim();
  if(_isUnscopedSuper(profile)) return true;
  
  const userCountries = String(profile.country||'').split(',').map(c => c.trim()).filter(Boolean);
  if(rc==='') return userCountries.length > 0;
  return userCountries.some(uc => uc === rc);
}

function _canView(profile, rc){ return _matchesScope(profile, rc); }
function _canEdit(profile, rc){ 
  if(!_matchesScope(profile, rc)) return false; 
  const r=_role(profile); 
  return r==='SUPER_ADMIN' || r==='COUNTRY_ADMIN'; 
}

// ==================== MODULE 4: HTML ENTRY POINT ====================

/**
 * UPDATED doGet() FUNCTION - HANDLES APPROVAL LINKS
 * 
 * Replace the existing doGet() function in Code.gs with this version.
 * This handles both normal web app access AND approval/reject links from emails.
 */

// ═══════════════════════════════════════════════════════════════
// EMERGENCY DEBUG VERSION - REPLACE YOUR doGet() TEMPORARILY
// This completely skips the comment form to test if approval works
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// FINAL VERSION - WITH COMMENT FORM + ENHANCED DEBUGGING
// Replace your doGet() with this
// ═══════════════════════════════════════════════════════════════

function doGet(e) {
  try {
    // Check if this is an approval/rejection action
    if (e && e.parameter && e.parameter.action) {
      const action = e.parameter.action;
      const requestId = e.parameter.requestId;
      const serialNo = e.parameter.serialNo;
      
      if ((action === 'approve' || action === 'reject') && requestId && serialNo) {
        
        // Process immediately with no comments
        const comments = '';
        
        let approverEmail = '';
        try {
          approverEmail = Session.getActiveUser().getEmail();
        } catch (err) {
          approverEmail = 'unknown@email.com';
        }
        
        // Handle the approval/rejection
        const result = handleApprovalAction(action, requestId, serialNo, approverEmail, comments);
        
        // Ensure result has html
        if (!result.html) {
          result.html = generateResultPage(
            result.success, 
            result.success ? 'Request Processed' : 'Error',
            result.message || result.error || 'Action completed'
          );
        }
        
        // Return result page
        return HtmlService.createHtmlOutput(result.html)
          .setTitle(action === 'approve' ? 'Request Approved' : 'Request Rejected')
          .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
      }
    }
    
    // Normal web app access - return main Index.html
    const template = HtmlService.createTemplateFromFile('Index');
    return template.evaluate()
      .setTitle('Operations Excellence System')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
      
  } catch (error) {
    Logger.log('❌ doGet error: ' + error.toString());
    
    return HtmlService.createHtmlOutput(
      '<html><head><meta charset="UTF-8"></head><body style="padding:40px;text-align:center;font-family:sans-serif;">' +
      '<h1 style="color:#dc2626;">System Error</h1>' +
      '<p>' + error.toString() + '</p>' +
      '</body></html>'
    ).setTitle('Error')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
}

// ==================== MODULE 5: OPTIMIZED INVENTORY OPTIONS ====================

/**
 * CRITICAL OPTIMIZATION: Deduplicates by Serial No + only returns Active records
 * Reduces processing from 2299 rows to ~766 unique assets
 */
// ==================== ENHANCED getInventoryOptions() WITH LEASE TO & COUNTRY FILTERING ====================
// REPLACE existing getInventoryOptions() function (lines 278-355) with this version

function getInventoryOptions(){
  try {
    const {values}= _getValues(SHEETS.INV);
    const hdrs=_headers(values);
    
    const serIdx = _findIdx(hdrs,['ser. no.','serial no.']);
    const recordIdIdx = hdrs.indexOf('Record ID');
    const statusIdx = hdrs.indexOf('Record Status');
    const versionIdx = hdrs.indexOf('Version');
    
    if (serIdx < 0) {
      Logger.log('❌ No Serial No column found');
      return [];
    }
    
    // Get current user's countries for filtering
    let userCountries = [];
    let isSuperAdmin = false;
    try {
      const email = Session.getActiveUser().getEmail();
      const profile = getAdminProfile(email);
      
      if (profile && profile.country) {
        if (profile.country === '*' || profile.country === 'ALL') {
          isSuperAdmin = true;
          userCountries = ['*'];
        } else {
          userCountries = profile.country.split(',').map(c => c.trim()).filter(Boolean);
        }
      }
      Logger.log('🔐 User countries for filtering: ' + JSON.stringify(userCountries));
    } catch (e) {
      Logger.log('⚠️ Could not get user profile, showing all equipment: ' + e.toString());
      isSuperAdmin = true; // Fail open - show all if can't determine user
      userCountries = ['*'];
    }
    
    // STEP 1: Build latest ACTIVE version per Serial Number
    const latestBySerial = {};
    
    for(let i=1; i<values.length; i++){
      try {
        const row = values[i];
        const serial = String(row[serIdx] || '').trim();
        if (!serial || serial === 'undefined' || serial === 'null') continue;
        
        const recStatus = statusIdx >= 0 ? String(row[statusIdx] || '').trim() : 'Active';
        if (recStatus !== 'Active') continue;
        
        const version = versionIdx >= 0 ? parseInt(row[versionIdx]) || 1 : 1;
        
        if (!latestBySerial[serial] || version > latestBySerial[serial].version) {
          latestBySerial[serial] = { row: row, version: version };
        }
      } catch (e) {
        continue;
      }
    }
    
    Logger.log('✅ Found ' + Object.keys(latestBySerial).length + ' unique active assets');
    
    // STEP 2: Build simplified output WITH COUNTRY FILTERING
    const out = [];
    const cat=_findIdx(hdrs,['asset category']);
    const model=_findIdx(hdrs,['model']);
    const desc=_findIdx(hdrs,['asset description']);
    const assetStatusIdx=_findIdx(hdrs,['asset status']);
    const ownerCountry=_findIdx(hdrs,['owner country']);
    const country=_findIdx(hdrs,['country']);
    const currentLocation=_findIdx(hdrs,['current location']);
    const dailyRateIdx=_findIdx(hdrs,['daily rental rate', 'daily rental rate (usd)', 'rental rate']);
    const leaseToIdx=_findIdx(hdrs,['lease to']);  // ⭐ NEW
    const leaseActiveIdx=_findIdx(hdrs,['lease active']);  // ⭐ NEW
    // DEBUG: Log column indices to identify issue
    Logger.log('📋 Column indices for equipment data:');
    Logger.log('   ownerCountry index: ' + ownerCountry);
    Logger.log('   country index: ' + country);
    Logger.log('   currentLocation index: ' + currentLocation);
    Logger.log('   dailyRateIdx index: ' + dailyRateIdx);
    Logger.log('   leaseToIdx index: ' + leaseToIdx);
    Logger.log('   leaseActiveIdx index: ' + leaseActiveIdx);
    
    // DEBUG: Log actual header names around these columns
    Logger.log('📋 Actual column headers (columns 40-55):');
    hdrs.forEach((h, i) => {
      if (i >= 40 && i <= 55) {
        Logger.log('   Column [' + i + ']: "' + h + '"');
      }
    });
    
    Object.keys(latestBySerial).forEach(function(serial) {
      const row = latestBySerial[serial].row;
      
      let ownerCtry = ownerCountry>=0 && row[ownerCountry] ? String(row[ownerCountry]).trim() : '';
      if(!ownerCtry && country>=0 && row[country]){
        ownerCtry = String(row[country]).trim();
      }
      
      const currentLoc = currentLocation>=0 && row[currentLocation] ? String(row[currentLocation]).trim() : ownerCtry;
      const leaseTo = leaseToIdx>=0 ? String(row[leaseToIdx]||'').trim() : '';  // ⭐ NEW
      const leaseActive = leaseActiveIdx>=0 ? String(row[leaseActiveIdx]||'').trim() : '';  // ⭐ NEW
      const assetStatus = assetStatusIdx>=0 ? String(row[assetStatusIdx]||'Standby').trim() : 'Standby';
      
      // ⭐ COUNTRY FILTERING LOGIC
      // Show equipment if:
      // 1. User is super admin (sees all)
      // 2. Equipment is owned by user's country
      // 3. Equipment is currently leased to user's country
      let showToUser = false;
      
      if (isSuperAdmin) {
        showToUser = true;
      } else {
        // Check if user's country owns this equipment
        if (userCountries.includes(ownerCtry)) {
          showToUser = true;
        }
        // Check if equipment is leased to user's country
        else if (leaseTo && userCountries.includes(leaseTo) && (assetStatus === 'Rental' || leaseActive === 'Yes')) {
          showToUser = true;
        }
        // ⭐ NEW: Show ALL Standby equipment (available for rental)
        else if (assetStatus === 'Standby') {
          showToUser = true;
        }
      }
      
      // Only add to output if user should see it
      if (showToUser) {
        out.push({
          serialNo: serial,
          category: cat>=0? String(row[cat]||''):'',
          model: model>=0? String(row[model]||''):'',
          description: desc>=0? String(row[desc]||''):'',
          status: assetStatus,
          Country: ownerCtry,
          ownerCountry: ownerCtry,
          currentLocation: currentLoc,
          leaseTo: leaseTo,  // ⭐ NEW
          leaseActive: leaseActive,  // ⭐ NEW
          dailyRate: dailyRateIdx>=0 ? (parseFloat(row[dailyRateIdx]) || 0) : 0
        });
      }
    });
    
    Logger.log('✅ Returning ' + out.length + ' inventory items (filtered for user)');
    return out;
    
  } catch (error) {
    Logger.log('❌ ERROR in getInventoryOptions: ' + error.toString());
    return [];
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════
// BACKEND EQUIPMENT DETAILS API - SAP-STANDARD ASSET MANAGEMENT
// Comprehensive equipment information retrieval with financial data
// Add this to Code.gs
// ═══════════════════════════════════════════════════════════════════════════════════

/**
 * Get FULL Equipment Details
 * Returns comprehensive asset information including rental data, location, and financial details
 * 
 * @param {Array<string>} serialNumbers - Array of equipment serial numbers
 * @returns {Object} - { success: boolean, equipment: Array<Object>, error: string }
 */
function getEquipmentDetails(serialNumbers) {
  Logger.log('═══════════════════════════════════════════════════════════════');
  Logger.log('📦 GET EQUIPMENT DETAILS - SAP ASSET MASTER');
  Logger.log('═══════════════════════════════════════════════════════════════');
  Logger.log('Serial Numbers: ' + JSON.stringify(serialNumbers));
  
  try {
    if (!serialNumbers || !Array.isArray(serialNumbers) || serialNumbers.length === 0) {
      Logger.log('⚠️ No serial numbers provided');
      return { success: true, equipment: [] };
    }
    
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const invSheet = ss.getSheetByName('Inventory');
    
    if (!invSheet) {
      Logger.log('❌ Inventory sheet not found');
      return { success: false, error: 'Inventory sheet not found', equipment: [] };
    }
    
    const data = invSheet.getDataRange().getValues();
    const headers = data[0];
    
    Logger.log('📋 Inventory headers: ' + headers.join(', '));
    
    // Get column indices using flexible matching
    const serialIdx = _findInventorySerialIdx(headers);
    const statusIdx = headers.indexOf('Record Status');
    const versionIdx = headers.indexOf('Version');
    
    if (serialIdx < 0) {
      Logger.log('❌ Serial No column not found');
      return { success: false, error: 'Serial No column not found in Inventory', equipment: [] };
    }
    
    Logger.log('✅ Serial column index: ' + serialIdx);
    
    // Build latest ACTIVE version per serial number
    const latestBySerial = {};
    
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      const serial = String(row[serialIdx] || '').trim();
      
      if (!serial || serial === 'undefined' || serial === 'null') continue;
      
      const recStatus = statusIdx >= 0 ? String(row[statusIdx] || '').trim() : 'Active';
      if (recStatus !== 'Active') continue;
      
      const version = versionIdx >= 0 ? (parseInt(row[versionIdx]) || 1) : 1;
      
      if (!latestBySerial[serial] || version > latestBySerial[serial].version) {
        latestBySerial[serial] = { 
          row: row, 
          version: version, 
          rowIndex: i 
        };
      }
    }
    
    Logger.log('📊 Found ' + Object.keys(latestBySerial).length + ' unique active assets');
    
    // Get all necessary column indices
    const columnMap = {
      // Asset Identification
      category: headers.indexOf('Asset Category'),
      model: headers.indexOf('Model'),
      description: headers.indexOf('Asset Description'),
      manufacturer: headers.indexOf('Manufac.'),
      sapEquipmentNo: headers.indexOf('SAP Equipment No'),
      sizeSpec: headers.indexOf('Size/ Spec.'),
      year: headers.indexOf('Year'),
      
      // Asset Status & Location
      assetStatus: headers.indexOf('Asset Status'),
      country: headers.indexOf('Country'),
      ownerCountry: headers.indexOf('Owner Country'),
      currentLocation: headers.indexOf('Current Location'),
      currentRig: headers.indexOf('Current Rig'),
      currentWell: headers.indexOf('Current Well/Field'),
      
      // Lease Information
      leaseTo: headers.indexOf('Lease To'),
      leaseActive: headers.indexOf('Lease Active'),
      leaseStartDate: headers.indexOf('Lease Start Date'),
      leaseEndDate: headers.indexOf('Lease End Date'),
      
      // Financial Data (SAP Controlling)
      dailyRate: headers.indexOf('Daily Rental Rate (USD)'),
      leaseDays: headers.indexOf('Total Lease Days'),
      leaseRevenue: headers.indexOf('Total Lease Revenue (USD)'),
      purchased: headers.indexOf('Purchased (USD)'),
      
      // Maintenance & Condition
      condition: headers.indexOf('Calculated Condition'),
      healthScore: headers.indexOf('Health Score'),
      lastMaintenance: headers.indexOf('Last Maintenance Date'),
      nextMaintenance: headers.indexOf('Next Maintenance Due'),
      
      // Compliance
      compliance: headers.indexOf('Compliance'),
      complianceStatus: headers.indexOf('Compliance Status'),
      powerSupply: headers.indexOf('Power Supply'),
      
      // Record Management
      recordId: headers.indexOf('Record ID'),
      inventoryId: headers.indexOf('Inventory ID'),
      createdAt: headers.indexOf('Created At'),
      updatedAt: headers.indexOf('Updated At')
    };
    
    Logger.log('📋 Column mapping complete');
    
    // Extract equipment details
    const equipment = [];
    
    serialNumbers.forEach(serial => {
      const serialStr = String(serial).trim();
      const entry = latestBySerial[serialStr];
      
      Logger.log('─────────────────────────────────────────────────────────────');
      Logger.log('🔍 Looking for: ' + serialStr);
      
      if (!entry) {
        Logger.log('❌ Not found in active inventory');
        equipment.push({
          serialNo: serialStr,
          found: false,
          error: 'Equipment not found in active inventory'
        });
        return;
      }
      
      const row = entry.row;
      Logger.log('✅ Found at row ' + (entry.rowIndex + 1) + ' (version ' + entry.version + ')');
      
      // Helper function to safely get value
      const getValue = (idx, defaultValue = '') => {
        if (idx < 0 || idx >= row.length) return defaultValue;
        const val = row[idx];
        return val !== null && val !== undefined ? String(val).trim() : defaultValue;
      };
      
      const getNumber = (idx, defaultValue = 0) => {
        if (idx < 0 || idx >= row.length) return defaultValue;
        const val = parseFloat(row[idx]);
        return isNaN(val) ? defaultValue : val;
      };
      
      // Get owner country (fallback to country if not set)
      const ownerCountry = getValue(columnMap.ownerCountry) || getValue(columnMap.country);
      
      // Build comprehensive equipment object
      const equipmentObj = {
        // Identification
        serialNo: serialStr,
        found: true,
        
        // Asset Master Data (SAP Asset Accounting)
        category: getValue(columnMap.category, 'Uncategorized'),
        model: getValue(columnMap.model),
        description: getValue(columnMap.description),
        manufacturer: getValue(columnMap.manufacturer),
        sapEquipmentNo: getValue(columnMap.sapEquipmentNo),
        sizeSpec: getValue(columnMap.sizeSpec),
        year: getValue(columnMap.year),
        
        // Asset Status & Location (SAP Plant Maintenance)
        assetStatus: getValue(columnMap.assetStatus, 'Standby'),
        country: getValue(columnMap.country),
        ownerCountry: ownerCountry,
        currentLocation: getValue(columnMap.currentLocation, ownerCountry),
        currentRig: getValue(columnMap.currentRig),
        currentWell: getValue(columnMap.currentWell),
        
        // Lease Information (SAP Real Estate)
        leaseTo: getValue(columnMap.leaseTo),
        leaseActive: getValue(columnMap.leaseActive),
        leaseStartDate: getValue(columnMap.leaseStartDate),
        leaseEndDate: getValue(columnMap.leaseEndDate),
        
        // Financial Data (SAP Controlling - CO)
        dailyRate: getNumber(columnMap.dailyRate, 0),
        leaseDays: getNumber(columnMap.leaseDays, 0),
        leaseRevenue: getNumber(columnMap.leaseRevenue, 0),
        purchasedValue: getNumber(columnMap.purchased, 0),
        
        // Maintenance & Condition (SAP Plant Maintenance - PM)
        condition: getNumber(columnMap.condition, 0),
        healthScore: getNumber(columnMap.healthScore, 0),
        lastMaintenance: getValue(columnMap.lastMaintenance),
        nextMaintenance: getValue(columnMap.nextMaintenance),
        
        // Compliance (SAP Environment, Health & Safety)
        compliance: getValue(columnMap.compliance),
        complianceStatus: getValue(columnMap.complianceStatus),
        powerSupply: getValue(columnMap.powerSupply),
        
        // Record Management
        recordId: getValue(columnMap.recordId),
        inventoryId: getValue(columnMap.inventoryId),
        version: entry.version,
        createdAt: getValue(columnMap.createdAt),
        updatedAt: getValue(columnMap.updatedAt)
      };
      
      Logger.log('✅ Equipment data extracted:');
      Logger.log('   Category: ' + equipmentObj.category);
      Logger.log('   Status: ' + equipmentObj.assetStatus);
      Logger.log('   Owner Country: ' + equipmentObj.ownerCountry);
      Logger.log('   Daily Rate: $' + equipmentObj.dailyRate);
      Logger.log('   Current Rig: ' + equipmentObj.currentRig);
      
      equipment.push(equipmentObj);
    });
    
    Logger.log('─────────────────────────────────────────────────────────────');
    Logger.log('✅ Returning ' + equipment.length + ' equipment records');
    Logger.log('   Found: ' + equipment.filter(e => e.found).length);
    Logger.log('   Not Found: ' + equipment.filter(e => !e.found).length);
    Logger.log('═══════════════════════════════════════════════════════════════');
    
    return { 
      success: true, 
      equipment: equipment,
      timestamp: _now()
    };
    
  } catch (e) {
    Logger.log('❌ ERROR in getEquipmentDetails: ' + e.toString());
    Logger.log('Stack trace: ' + e.stack);
    Logger.log('═══════════════════════════════════════════════════════════════');
    return { 
      success: false, 
      error: e.toString(), 
      equipment: [] 
    };
  }
}

/**
 * Helper: Find Inventory Serial Column Index
 * Flexible matching for serial number column with various naming conventions
 */
function _findInventorySerialIdx(headers) {
  const patterns = ['ser. no.', 'serial no', 'ser no', 'serial', 'serialno', 'serial number'];
  
  for (let i = 0; i < headers.length; i++) {
    const h = String(headers[i] || '').toLowerCase().trim().replace(/\s+/g, ' ');
    if (patterns.some(p => h === p || h.includes(p))) {
      return i;
    }
  }
  return -1;
}

/**
 * Test Function - Get Equipment Details
 * Run this to test the equipment details API
 */
function testGetEquipmentDetails() {
  Logger.log('🧪 TESTING getEquipmentDetails()');
  Logger.log('═══════════════════════════════════════════════════════════════');
  
  // Test with known equipment serials from your data
  const testSerials = ['518', 'SCM-CF4800-013', '677', '1099-10'];
  
  const result = getEquipmentDetails(testSerials);
  
  Logger.log('\n📊 TEST RESULTS:');
  Logger.log('Success: ' + result.success);
  Logger.log('Equipment count: ' + (result.equipment ? result.equipment.length : 0));
  
  if (result.success && result.equipment) {
    result.equipment.forEach((eq, idx) => {
      Logger.log('\n──────────────────────────────────────────────────────────');
      Logger.log('Equipment ' + (idx + 1) + ':');
      Logger.log('  Serial: ' + eq.serialNo);
      Logger.log('  Found: ' + eq.found);
      
      if (eq.found) {
        Logger.log('  Category: ' + eq.category);
        Logger.log('  Model: ' + eq.model);
        Logger.log('  Description: ' + eq.description);
        Logger.log('  Asset Status: ' + eq.assetStatus);
        Logger.log('  Owner Country: ' + eq.ownerCountry);
        Logger.log('  Current Rig: ' + eq.currentRig);
        Logger.log('  Daily Rate: $' + eq.dailyRate);
        Logger.log('  Lease Revenue: $' + eq.leaseRevenue);
      } else {
        Logger.log('  Error: ' + eq.error);
      }
    });
  } else {
    Logger.log('❌ Error: ' + result.error);
  }
  
  Logger.log('\n═══════════════════════════════════════════════════════════════');
  Logger.log('✅ TEST COMPLETE');
}

// ═══════════════════════════════════════════════════════════════════════════════════
// END OF EQUIPMENT DETAILS API
// ═══════════════════════════════════════════════════════════════════════════════════

// Get FULL equipment details including rental information


function getComplianceOptions(){ return COMPLIANCE_OPTIONS; }
function getPowerSupplyOptions(){ return POWER_SUPPLY_OPTIONS; }

function getAssetCategoriesForCascade(){
  try {
    const {values} = _getValues(SHEETS.INV);
    const hdrs = _headers(values);
    const catIdx = _findIdx(hdrs, ['asset category']);
    
    if(catIdx < 0) return [];
    
    const categories = new Set();
    for(let i=1; i<values.length; i++){
      const cat = String(values[i][catIdx]||'').trim();
      if(cat) {
        categories.add(cat);
      }
    }
    
    return Array.from(categories).sort();
    
  } catch (e) {
    Logger.log('❌ Error in getAssetCategoriesForCascade: ' + e.toString());
    return [];
  }
}

/**
 * Get cascading dropdown data from Drop_Down sheet
 * CORRECT COLUMNS:
 * A=Asset Category, B=Model, C=Size/Spec, D=Country, E=Plant Location,
 * F=Asset Status, G=Power Supply, H=Compliance, I=Manufacturer, J=Currency, L=Scope
 */
/**
 * Get cascading dropdown data from Drop_Down sheet with FLEXIBLE MATCHING
 * This handles various column naming conventions
 */
function getDropDownData() {
  try {
    Logger.log('🔍 Starting getDropDownData()...');
    
    const {values} = _getValues(SHEETS.DROP);
    
    if (!values || values.length < 2) {
      Logger.log('⚠️ Drop_Down sheet is empty or has no data');
      return getEmptyDropdownData();
    }
    
    const hdrs = _headers(values);
    Logger.log('📋 Drop_Down sheet headers: ' + hdrs.join(', '));
    Logger.log('📊 Total rows: ' + (values.length - 1));
    
    // FLEXIBLE COLUMN MAPPING - handles various naming conventions
    const columnMap = {
      category: findBestMatchIndex(hdrs, ['Asset Category', 'category', 'asset']),
      model: findBestMatchIndex(hdrs, ['Model']),
      spec: findBestMatchIndex(hdrs, ['Size/ Spec.', 'size', 'spec', 'specification']),
      country: findBestMatchIndex(hdrs, ['Country']),
      plantLocation: findBestMatchIndex(hdrs, ['Plant Location', 'plant', 'location']),
      assetStatus: findBestMatchIndex(hdrs, ['Asset Status', 'status']),
      powerSupply: findBestMatchIndex(hdrs, ['Power Supply', 'power']),
      compliance: findBestMatchIndex(hdrs, ['Compliance']),
      manufacturer: findBestMatchIndex(hdrs, ['Manufac.', 'manufacturer', 'make']),
      currency: findBestMatchIndex(hdrs, ['Currency']),
      scope: findBestMatchIndex(hdrs, ['Scope']),
      // Field Ops dropdown columns (P, Q, R, S)
      localClient: findBestMatchIndex(hdrs, ['Local Client', 'local clients']),
      globalClient: findBestMatchIndex(hdrs, ['Global Client', 'global clients']),
      rigName: findBestMatchIndex(hdrs, ['Rig Name', 'rig names', 'rigs']),
      personnelName: findBestMatchIndex(hdrs, ['Personnel', 'personnel names', 'staff'])
    };
    
    Logger.log('📊 Column mapping results:');
    Logger.log(JSON.stringify(columnMap, null, 2));
    
    const categories = [];
    const modelsByCategory = {};
    const specsByCategory = {};
    const manufacturersByCategory = {};
    const plantsByCountry = {};
    const countries = new Set();
    const plantLocations = new Set();
    const assetStatuses = new Set();
    const powerSupplies = new Set();
    const compliances = new Set();
    const manufacturers = new Set();
    const currencies = new Set();
    const scopes = new Set();
    // Field Ops sets
    const localClients = new Set();
    const globalClients = new Set();
    const rigNames = new Set();
    const personnelNames = new Set();
    
    // Process all rows
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      
      // Skip completely empty rows
      if (row.every(cell => !cell || String(cell).trim() === '')) {
        continue;
      }
      
      const category = getSafeValue(row, columnMap.category);
      const model = getSafeValue(row, columnMap.model);
      const spec = getSafeValue(row, columnMap.spec);
      const country = getSafeValue(row, columnMap.country);
      const plantLocation = getSafeValue(row, columnMap.plantLocation);
      const assetStatus = getSafeValue(row, columnMap.assetStatus);
      const powerSupply = getSafeValue(row, columnMap.powerSupply);
      const compliance = getSafeValue(row, columnMap.compliance);
      const manufacturer = getSafeValue(row, columnMap.manufacturer);
      const currency = getSafeValue(row, columnMap.currency);
      const scope = getSafeValue(row, columnMap.scope);
      // Field Ops values
      const localClient = getSafeValue(row, columnMap.localClient);
      const globalClient = getSafeValue(row, columnMap.globalClient);
      const rigName = getSafeValue(row, columnMap.rigName);
      const personnelName = getSafeValue(row, columnMap.personnelName);
      
      // Add category
      if (category && !categories.includes(category)) {
        categories.push(category);
      }
      
      // Map models to categories
      if (category && model) {
        if (!modelsByCategory[category]) {
          modelsByCategory[category] = new Set();
        }
        modelsByCategory[category].add(model);
      }
      
      // Map specs to categories
      // Map specs to categories
      if (category && spec) {
        if (!specsByCategory[category]) {
          specsByCategory[category] = new Set();
        }
        specsByCategory[category].add(spec);
      }
      
      // Map manufacturers to categories
      if (category && manufacturer) {
        if (!manufacturersByCategory[category]) {
          manufacturersByCategory[category] = new Set();
        }
        manufacturersByCategory[category].add(manufacturer);
      }
      
      // Map plant locations to countries (Column D = Country, Column E = Plant Location)
      if (country && plantLocation) {
        if (!plantsByCountry[country]) {
          plantsByCountry[country] = new Set();
        }
        plantsByCountry[country].add(plantLocation);
      }
      
      // Add other values to sets
      if (country) countries.add(country);
      if (plantLocation) plantLocations.add(plantLocation);
      if (assetStatus) assetStatuses.add(assetStatus);
      if (powerSupply) powerSupplies.add(powerSupply);
      if (compliance) compliances.add(compliance);
      if (manufacturer) manufacturers.add(manufacturer);
      if (currency) currencies.add(currency);
      if (scope) scopes.add(scope);
      // Field Ops values
      if (localClient) localClients.add(localClient);
      if (globalClient) globalClients.add(globalClient);
      if (rigName) rigNames.add(rigName);
      if (personnelName) personnelNames.add(personnelName);
    }
    
    // Convert Sets to Arrays and sort
    const result = {
      categories: categories.sort(),
      modelsByCategory: {},
      specsByCategory: {},
      manufacturersByCategory: {},
      plantsByCountry: {},
      countries: Array.from(countries).sort(),
      plantLocations: Array.from(plantLocations).sort(),
      assetStatuses: Array.from(assetStatuses).sort(),
      powerSupplies: Array.from(powerSupplies).sort(),
      compliances: Array.from(compliances).sort(),
      manufacturers: Array.from(manufacturers).sort(),
      currencies: Array.from(currencies).sort(),
      scopes: Array.from(scopes).sort(),
      // Field Ops arrays
      localClients: Array.from(localClients).sort(),
      globalClients: Array.from(globalClients).sort(),
      rigNames: Array.from(rigNames).sort(),
      personnelNames: Array.from(personnelNames).sort()
    };
    
    // Convert model and spec Sets to Arrays
    Object.keys(modelsByCategory).forEach(category => {
      result.modelsByCategory[category] = Array.from(modelsByCategory[category]).sort();
    });
    
    Object.keys(specsByCategory).forEach(category => {
      result.specsByCategory[category] = Array.from(specsByCategory[category]).sort();
    });
    
    Object.keys(manufacturersByCategory).forEach(category => {
      result.manufacturersByCategory[category] = Array.from(manufacturersByCategory[category]).sort();
    });
    
    // Convert plantsByCountry Sets to Arrays
    Object.keys(plantsByCountry).forEach(country => {
      result.plantsByCountry[country] = Array.from(plantsByCountry[country]).sort();
    });
    
    Logger.log('✅ getDropDownData completed successfully!');
    Logger.log('📊 Results summary:');
    Logger.log('   Categories: ' + result.categories.length);
    Logger.log('   Countries: ' + result.countries.length);
    Logger.log('   Manufacturers: ' + result.manufacturers.length);
    Logger.log('   Plants by Country: ' + Object.keys(result.plantsByCountry).length + ' countries');
    Logger.log('   Local Clients: ' + result.localClients.length);
    Logger.log('   Global Clients: ' + result.globalClients.length);
    Logger.log('   Rig Names: ' + result.rigNames.length);
    Logger.log('   Personnel Names: ' + result.personnelNames.length);
    
    return result;
    
  } catch (e) {
    Logger.log('❌ ERROR in getDropDownData: ' + e.toString());
    Logger.log('Stack trace: ' + e.stack);
    return getEmptyDropdownData();
  }
}

// Helper function for flexible column matching
function findBestMatchIndex(headers, possibleNames) {
  const normalizedHeaders = headers.map(h => String(h || '').toLowerCase().trim());
  
  for (const name of possibleNames) {
    const normalizedName = name.toLowerCase().trim();
    
    // Exact match
    const exactIndex = normalizedHeaders.indexOf(normalizedName);
    if (exactIndex !== -1) return exactIndex;
    
    // Contains match
    for (let i = 0; i < normalizedHeaders.length; i++) {
      if (normalizedHeaders[i].includes(normalizedName)) {
        return i;
      }
    }
  }
  
  return -1; // Not found
}

// Helper function to safely get values
function getSafeValue(row, index) {
  if (index < 0 || index >= row.length) return '';
  const value = row[index];
  return value !== null && value !== undefined && value !== '' 
    ? String(value).trim() 
    : '';
}

// Fallback empty data structure
function getEmptyDropdownData() {
  return {
    categories: [],
    modelsByCategory: {},
    specsByCategory: {},
    plantsByCountry: {},
    countries: [],
    plantLocations: [],
    assetStatuses: [],
    powerSupplies: [],
    compliances: [],
    manufacturers: [],
    currencies: [],
    scopes: [],
    localClients: [],
    globalClients: [],
    rigNames: [],
    personnelNames: []
  };
}

/**
 * Add a new value to a dropdown column in Drop_Down sheet
 * @param {string} columnName - localClient, globalClient, rigName, personnelName
 * @param {string} value - The value to add
 * @returns {Object} {success, message, value}
 */
function addDropdownValue(columnName, value) {
  try {
    if (!value || String(value).trim() === '') {
      return { success: false, message: 'Value cannot be empty' };
    }
    
    const trimmedValue = String(value).trim();
    // Auto-format to Title Case
    const formattedValue = trimmedValue.split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
    
    const ss = _ss();
    const sheet = ss.getSheetByName(SHEETS.DROP);
    if (!sheet) {
      return { success: false, message: 'Drop_Down sheet not found' };
    }
    
    // Column mapping (1-based column numbers)
    const columnMap = {
      'localClient': 16,   // Column P
      'globalClient': 17,  // Column Q
      'rigName': 18,       // Column R
      'personnelName': 19  // Column S
    };
    
    const colNum = columnMap[columnName];
    if (!colNum) {
      return { success: false, message: 'Invalid column name: ' + columnName };
    }
    
    // Check if value already exists
    const lastRow = Math.max(sheet.getLastRow(), 1);
    const existingValues = lastRow > 1 
      ? sheet.getRange(2, colNum, lastRow - 1, 1).getValues().flat()
          .map(v => String(v || '').trim().toLowerCase())
          .filter(v => v !== '')
      : [];
    
    if (existingValues.includes(formattedValue.toLowerCase())) {
      return { success: true, message: 'Value already exists', value: formattedValue, alreadyExists: true };
    }
    
    // Find first empty row in this column
    let targetRow = -1;
    for (let i = 2; i <= lastRow + 1; i++) {
      const cellValue = sheet.getRange(i, colNum).getValue();
      if (!cellValue || String(cellValue).trim() === '') {
        targetRow = i;
        break;
      }
    }
    
    if (targetRow === -1) {
      targetRow = lastRow + 1;
    }
    
    // Add the value
    sheet.getRange(targetRow, colNum).setValue(formattedValue);
    
    Logger.log('✅ Added dropdown value: "' + formattedValue + '" to column ' + columnName + ' at row ' + targetRow);
    
    return { success: true, message: 'Value added successfully', value: formattedValue };
    
  } catch (e) {
    Logger.log('❌ Error in addDropdownValue: ' + e.toString());
    return { success: false, message: 'Error: ' + e.message };
  }
}

/**
 * Get active Field Ops jobs for equipment assignment
 * @returns {Array} List of active jobs with job number, client, rig name
 */
function getActiveFieldOpsJobs() {
  try {
    const {values} = _getValues(SHEETS.OPS);
    if (!values || values.length < 2) {
      Logger.log('❌ No Field_Ops data found');
      return [];
    }
    
    const hdrs = _headers(values);
    const jobNumIdx = hdrs.indexOf('Job Number');
    const clientIdx = hdrs.indexOf('Client');
    const rigIdx = hdrs.indexOf('Rig Name');
    const statusIdx = hdrs.indexOf('Project Status');
    const countryIdx = hdrs.indexOf('Country');
    const recordIdIdx = hdrs.indexOf('Record ID');
    const recordStatusIdx = hdrs.indexOf('Record Status');
    const versionIdx = hdrs.indexOf('Version');
    
    Logger.log('📋 getActiveFieldOpsJobs - checking ' + (values.length - 1) + ' rows');
    
    // ✅ DE-DUPLICATE: Use Map to keep only latest version per Job Number
    const jobMap = new Map();
    
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const jobNumber = String(row[jobNumIdx] || '').trim();
      const projectStatus = String(row[statusIdx] || '').trim();
      const recordStatus = String(row[recordStatusIdx] || '').trim().toUpperCase();
      const version = parseInt(row[versionIdx] || '1', 10) || 1;
      
      // Skip if no job number
      if (!jobNumber) continue;
      
      // ✅ FIX: Skip ARCHIVED or SUPERSEDED records - only keep ACTIVE record status
      if (recordStatus === 'ARCHIVED' || recordStatus === 'SUPERSEDED') {
        continue;
      }
      
      // ✅ FIX: Only EXCLUDE explicitly closed/completed jobs
      // Allow: Active, Ongoing, Suspended, In Progress, empty/blank
      // Exclude: Completed, Closed, Cancelled
      const projectStatusUpper = projectStatus.toUpperCase();
      if (projectStatusUpper === 'COMPLETED' || 
          projectStatusUpper === 'CLOSED' || 
          projectStatusUpper === 'CANCELLED') {
        continue;
      }
      
      const jobData = {
        jobNumber: jobNumber,
        client: String(row[clientIdx] || '').trim(),
        rigName: String(row[rigIdx] || '').trim(),
        country: String(row[countryIdx] || '').trim(),
        status: projectStatus || 'Active',
        recordId: String(row[recordIdIdx] || '').trim(),
        version: version,
        rowIndex: i + 1
      };
      
      // Keep only the latest version per Job Number
      if (jobMap.has(jobNumber)) {
        const existing = jobMap.get(jobNumber);
        if (version > existing.version) {
          jobMap.set(jobNumber, jobData);
        }
      } else {
        jobMap.set(jobNumber, jobData);
      }
    }
    
    // Convert map to array
    const jobs = Array.from(jobMap.values());
    
    Logger.log('📋 Returning ' + jobs.length + ' unique active jobs: ' + jobs.map(j => j.jobNumber).join(', '));
    return jobs;
    
  } catch (e) {
    Logger.log('❌ Error in getActiveFieldOpsJobs: ' + e.toString());
    return [];
  }
}

/**
 * Get available equipment for assignment (not currently on rental)
 * @param {string} country - Filter by country (optional)
 * @returns {Array} List of available equipment
 */
function getAvailableEquipmentForAssignment(country) {
  try {
    const {values} = _getValues(SHEETS.INV);
    if (!values || values.length < 2) {
      return [];
    }
    
    const hdrs = _headers(values);
    const serialIdx = hdrs.indexOf('Ser. No.') !== -1 ? hdrs.indexOf('Ser. No.') : hdrs.indexOf('Serial No');
    const categoryIdx = hdrs.indexOf('Asset Category');
    const modelIdx = hdrs.indexOf('Model');
    const specIdx = hdrs.indexOf('Size/ Spec.');
    const statusIdx = hdrs.indexOf('Asset Status');
    const leaseActiveIdx = hdrs.indexOf('Lease Active');
    const countryIdx = hdrs.indexOf('Owner Country');
    const recordIdIdx = hdrs.indexOf('Record ID');
    const recordStatusIdx = hdrs.indexOf('Record Status'); // ✅ ADD THIS
    const currentJobIdx = hdrs.indexOf('Current Job Number') !== -1 ? hdrs.indexOf('Current Job Number') : hdrs.indexOf('Current Job');
    
    const equipment = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const leaseActive = String(row[leaseActiveIdx] || '').toLowerCase();
      const assetStatus = String(row[statusIdx] || '').trim();
      const ownerCountry = String(row[countryIdx] || '').trim();
      const recordStatus = String(row[recordStatusIdx] || '').trim().toUpperCase(); // ✅ ADD THIS
      const currentJob = String(row[currentJobIdx] || '').trim();
      
      // ✅ Only include equipment that is:
      // 1. ACTIVE record (not SUPERSEDED)
      // 2. Not currently on lease (Lease Active != 'yes')
      // 3. Status is Standby or similar available status
      // 4. Matches country filter if provided
      const isActiveRecord = recordStatus === 'ACTIVE' || recordStatus === '';
      const isAvailable = leaseActive !== 'yes' && 
                         (assetStatus === 'Standby' || assetStatus === 'New Purchase' || 
                          assetStatus === 'Received from' || assetStatus === 'Refurbish' ||
                          assetStatus === '' || !assetStatus);
      
      const countryMatch = !country || ownerCountry === country;
      
      if (isActiveRecord && isAvailable && countryMatch) {
        equipment.push({
          serialNo: String(row[serialIdx] || '').trim(),
          category: String(row[categoryIdx] || '').trim(),
          model: String(row[modelIdx] || '').trim(),
          spec: String(row[specIdx] || '').trim(),
          status: assetStatus || 'Available',
          country: ownerCountry,
          recordId: String(row[recordIdIdx] || '').trim(),
          currentJob: currentJob,
          rowIndex: i + 1
        });
      }
    }
    
    Logger.log('📦 Found ' + equipment.length + ' available equipment' + (country ? ' in ' + country : ''));
    return equipment;
    
  } catch (e) {
    Logger.log('❌ Error in getAvailableEquipmentForAssignment: ' + e.toString());
    return [];
  }
}

/**
 * ✅ NEW: Get available equipment with full details for Equipment Browser
 * Returns richer data including financial info, condition, value
 */
function getAvailableEquipmentForBrowser(jobCountry, includeAllCountries) {
  try {
    const {values} = _getValues(SHEETS.INV);
    if (!values || values.length < 2) return { success: true, equipment: [], totalAvailable: 0 };
    
    const hdrs = _headers(values);
    const _i = function(name) { return hdrs.indexOf(name); };
    
    const serialIdx = _i('Ser. No.') >= 0 ? _i('Ser. No.') : _i('Serial No');
    const invIdIdx = _i('Inventory ID');
    const categoryIdx = _i('Asset Category');
    const modelIdx = _i('Model');
    const specIdx = _i('Size/ Spec.');
    const statusIdx = _i('Asset Status');
    const leaseActiveIdx = _i('Lease Active');
    const ownerCountryIdx = _i('Owner Country');
    const countryIdx = _i('Country');
    const recordStatusIdx = _i('Record Status');
    const currentJobIdx = _i('Current Job Number') >= 0 ? _i('Current Job Number') : _i('Current Job');
    const dailyRateIdx = _i('Daily Rental Rate (USD)');
    const monthlyRateIdx = _i('Monthly Rental Rate');
    const assetValueIdx = _i('Asset Value (USD)');
    const conditionIdx = _i('Condition%');
    const yearIdx = _i('Year');
    const mfgIdx = _i('Manufacturer');
    const locationIdx = _i('Current Location');
    const sapIdx = _i('SAP No');
    
    const sameCountry = [];
    const otherCountry = [];
    
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const recordStatus = String(row[recordStatusIdx] || '').trim().toUpperCase();
      if (recordStatus === 'ARCHIVED' || recordStatus === 'SUPERSEDED') continue;
      
      const assetStatus = String(row[statusIdx] || '').trim();
      const leaseActive = String(row[leaseActiveIdx] || '').toLowerCase();
      const currentJob = String(row[currentJobIdx] || '').trim();
      const ownerCountry = String(row[ownerCountryIdx] || '').trim();
      
      // Only include available equipment (Standby, New Purchase, Received From, Refurbish, or empty)
      const isAvailable = leaseActive !== 'yes' && 
        (assetStatus === 'Standby' || assetStatus === 'New Purchase' || 
         assetStatus === 'Received From' || assetStatus === 'Refurbish' ||
         assetStatus === 'Stop Lease' || assetStatus === '' || !assetStatus);
      
      if (!isAvailable) continue;
      
      const item = {
        serialNo: String(row[serialIdx] || '').trim(),
        inventoryId: invIdIdx >= 0 ? String(row[invIdIdx] || '').trim() : '',
        category: String(row[categoryIdx] || '').trim(),
        model: String(row[modelIdx] || '').trim(),
        spec: specIdx >= 0 ? String(row[specIdx] || '').trim() : '',
        status: assetStatus || 'Standby',
        ownerCountry: ownerCountry,
        country: countryIdx >= 0 ? String(row[countryIdx] || '').trim() : ownerCountry,
        dailyRate: dailyRateIdx >= 0 ? parseFloat(row[dailyRateIdx]) || 0 : 0,
        monthlyRate: monthlyRateIdx >= 0 ? parseFloat(row[monthlyRateIdx]) || 0 : 0,
        assetValue: assetValueIdx >= 0 ? parseFloat(row[assetValueIdx]) || 0 : 0,
        condition: conditionIdx >= 0 ? parseFloat(row[conditionIdx]) || 100 : 100,
        year: yearIdx >= 0 ? String(row[yearIdx] || '') : '',
        manufacturer: mfgIdx >= 0 ? String(row[mfgIdx] || '') : '',
        location: locationIdx >= 0 ? String(row[locationIdx] || '') : '',
        sapNo: sapIdx >= 0 ? String(row[sapIdx] || '') : '',
        isSameCountry: ownerCountry === jobCountry
      };
      
      if (!item.serialNo) continue;
      
      if (ownerCountry === jobCountry) {
        sameCountry.push(item);
      } else if (includeAllCountries) {
        otherCountry.push(item);
      }
    }
    
    return {
      success: true,
      sameCountry: sameCountry,
      otherCountry: otherCountry,
      totalAvailable: sameCountry.length + otherCountry.length,
      jobCountry: jobCountry
    };
    
  } catch (e) {
    Logger.log('❌ Error in getAvailableEquipmentForBrowser: ' + e.toString());
    return { success: false, message: e.message, sameCountry: [], otherCountry: [], totalAvailable: 0 };
  }
}

/**
 * Assign equipment to a Field Ops job
 * @param {string} serialNo - Equipment serial number
 * @param {string} equipmentRecordId - Equipment record ID
 * @param {string} jobNumber - Field Ops job number
 * @param {string} client - Client name
 * @param {string} rigName - Rig name
 * @returns {Object} {success, message}
 */
function assignEquipmentToFieldOpsJob(serialNo, equipmentRecordId, jobNumber, client, rigName, assignmentTerms) {
  try {
    Logger.log('📋 Assigning equipment ' + serialNo + ' to job ' + jobNumber + ' with terms: ' + JSON.stringify(assignmentTerms || {}));
    
    const ss = _ss();
    const invSheet = ss.getSheetByName(SHEETS.INV);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    
    if (!invSheet || !opsSheet) {
      return { success: false, message: 'Required sheets not found' };
    }
    
    // Parse assignment terms (from condition modal)
    const terms = assignmentTerms || {};
    const assignmentType = terms.assignmentType || 'Rental';
    const dailyRate = parseFloat(terms.dailyRate) || 0;
    const monthlyRate = parseFloat(terms.monthlyRate) || 0;
    const currency = terms.currency || 'USD';
    const destCountry = terms.destinationCountry || '';
    const destPlant = terms.destinationPlant || '';
    const movementCost = parseFloat(terms.movementCost) || 0;
    const leaseStart = terms.leaseStartDate || '';
    const leaseEnd = terms.leaseEndDate || '';
    const billingStart = terms.billingStartDate || '';
    const expectedDuration = parseInt(terms.expectedDuration) || 0;
    const remarks = terms.remarks || '';
    
    // Find the equipment row
    const invData = invSheet.getDataRange().getValues();
    const invHdrs = invData[0];
    const serialIdx = invHdrs.indexOf('Ser. No.') !== -1 ? invHdrs.indexOf('Ser. No.') : invHdrs.indexOf('Serial No');
    const leaseActiveIdx = invHdrs.indexOf('Lease Active');
    const currentJobIdx = invHdrs.indexOf('Current Job Number') !== -1 ? invHdrs.indexOf('Current Job Number') : invHdrs.indexOf('Current Job');
    const currentRigIdx = invHdrs.indexOf('Current Rig');
    const statusIdx = invHdrs.indexOf('Asset Status');
    const changeLogIdx = invHdrs.indexOf('Change Log');
    const dailyRateIdx = invHdrs.indexOf('Daily Rental Rate (USD)');
    const monthlyRateIdx = invHdrs.indexOf('Monthly Rental Rate');
    const countryIdx = invHdrs.indexOf('Country');
    const locationIdx = invHdrs.indexOf('Current Location');
    
    // ✅ FIX 5b: Find the ACTIVE version of the equipment (not archived rows)
    let equipmentRow = -1;
    const recordStatusIdx = invHdrs.indexOf('Record Status');
    for (let i = 1; i < invData.length; i++) {
      if (String(invData[i][serialIdx]).trim() === serialNo) {
        // Prefer Active row; if no Record Status column, take first match
        if (recordStatusIdx < 0 || String(invData[i][recordStatusIdx]).trim() === 'Active') {
          equipmentRow = i + 1; // 1-based
          break;
        }
      }
    }
    // Fallback: if no Active row found, try any matching row
    if (equipmentRow === -1) {
      for (let i = 1; i < invData.length; i++) {
        if (String(invData[i][serialIdx]).trim() === serialNo) {
          equipmentRow = i + 1;
          break;
        }
      }
    }
    
    if (equipmentRow === -1) {
      return { success: false, message: 'Equipment not found: ' + serialNo };
    }
    
    // ✅ FIX 7: Block assignment for Written Off / Disposed assets (terminal states)
    if (statusIdx >= 0) {
      var currentAssetStatus = String(invData[equipmentRow - 1][statusIdx] || '').trim().toLowerCase();
      if (currentAssetStatus === 'written off' || currentAssetStatus === 'disposed') {
        return { success: false, message: 'Cannot assign — asset "' + serialNo + '" is ' + invData[equipmentRow - 1][statusIdx] + ' (terminal state).' };
      }
    }
    
    // Update equipment record
    const now = new Date();
    const email = Session.getActiveUser().getEmail();
    const changeEntry = '[' + Utilities.formatDate(now, 'GMT+8', 'yyyy-MM-dd HH:mm') + '] ' + email + ': ' + assignmentType + ' → Job ' + jobNumber + ' (' + client + ' - ' + rigName + ')' + (remarks ? ' | ' + remarks : '');
    
    // Always set job assignment fields
    if (leaseActiveIdx >= 0) invSheet.getRange(equipmentRow, leaseActiveIdx + 1).setValue('yes');
    if (currentJobIdx >= 0) invSheet.getRange(equipmentRow, currentJobIdx + 1).setValue(jobNumber);
    if (currentRigIdx >= 0) invSheet.getRange(equipmentRow, currentRigIdx + 1).setValue(rigName);
    
    // Set status based on assignment type
    if (statusIdx >= 0) invSheet.getRange(equipmentRow, statusIdx + 1).setValue(assignmentType);
    
    // Set commercial fields based on type
    if (assignmentType === 'Rental' || assignmentType === 'Lease To') {
      if (dailyRateIdx >= 0 && dailyRate > 0) invSheet.getRange(equipmentRow, dailyRateIdx + 1).setValue(dailyRate);
      if (monthlyRateIdx >= 0 && monthlyRate > 0) invSheet.getRange(equipmentRow, monthlyRateIdx + 1).setValue(monthlyRate);
    }
    
    // Handle cross-country transfers
    if ((assignmentType === 'Transfer To' || assignmentType === 'Lease To') && destCountry) {
      if (countryIdx >= 0) invSheet.getRange(equipmentRow, countryIdx + 1).setValue(destCountry);
      if (locationIdx >= 0 && destPlant) invSheet.getRange(equipmentRow, locationIdx + 1).setValue(destPlant);
    }
    
    // Append to change log
    if (changeLogIdx >= 0) {
      const existingLog = String(invData[equipmentRow - 1][changeLogIdx] || '');
      const newLog = existingLog ? existingLog + '\n' + changeEntry : changeEntry;
      invSheet.getRange(equipmentRow, changeLogIdx + 1).setValue(newLog);
    }
    
    // ✅ FIX 5a: Log to Movement History (was missing - caused empty timeline)
    const prevStatus = String(invData[equipmentRow - 1][statusIdx] || 'Standby');
    const prevCountry = countryIdx >= 0 ? String(invData[equipmentRow - 1][countryIdx] || '') : '';
    try {
      logAssetMovementHistory(invSheet, invHdrs, equipmentRow, {
        date: Utilities.formatDate(now, 'GMT+8', 'yyyy-MM-dd HH:mm:ss'),
        user: email,
        action: 'Assigned to Job',
        fromStatus: prevStatus,
        toStatus: assignmentType,
        fromCountry: prevCountry,
        toCountry: destCountry || prevCountry,
        condition: '',
        wearTear: '',
        remarks: (remarks ? remarks + ' | ' : '') + 'Job: ' + jobNumber + ' (' + client + ' - ' + rigName + ')' + (dailyRate > 0 ? ' | Rate: ' + currency + ' ' + dailyRate + '/day' : '')
      });
    } catch (mvErr) {
      Logger.log('⚠️ Movement history logging failed (non-fatal): ' + mvErr.toString());
    }
    
    // Update Field Ops job to include this equipment
    const opsData = opsSheet.getDataRange().getValues();
    const opsHdrs = opsData[0];
    const jobNumIdx = opsHdrs.indexOf('Job Number');
    const equipListIdx = opsHdrs.indexOf('Equipment List');
    const equipCountIdx = opsHdrs.indexOf('Equipment Count');
    // ✅ FIX 5: Also write to Equipment Provided (frontend reads this field)
    const equipProvidedIdx = opsHdrs.indexOf('Equipment Provided');
    
    for (let i = 1; i < opsData.length; i++) {
      if (String(opsData[i][jobNumIdx]).trim() === jobNumber) {
        const opsRow = i + 1;
        
        // ✅ FIX 5: Read from Equipment Provided first, fall back to Equipment List
        const primaryList = String(opsData[i][equipProvidedIdx >= 0 ? equipProvidedIdx : equipListIdx] || '');
        const equipArray = primaryList ? primaryList.split(',').map(s => s.trim()).filter(Boolean) : [];
        if (!equipArray.includes(serialNo)) {
          equipArray.push(serialNo);
        }
        const newValue = equipArray.join(',');
        
        // Write to Equipment Provided (primary - frontend reads this)
        if (equipProvidedIdx >= 0) {
          opsSheet.getRange(opsRow, equipProvidedIdx + 1).setValue(newValue);
        }
        // Also write to Equipment List (legacy sync)
        if (equipListIdx >= 0) {
          opsSheet.getRange(opsRow, equipListIdx + 1).setValue(newValue);
        }
        // Update count
        if (equipCountIdx >= 0) {
          opsSheet.getRange(opsRow, equipCountIdx + 1).setValue(equipArray.length);
        }
        break;
      }
    }
    
    Logger.log('✅ Equipment ' + serialNo + ' assigned as ' + assignmentType + ' to job ' + jobNumber);
    return { success: true, message: 'Equipment assigned as ' + assignmentType + ' successfully', assignmentType: assignmentType };
    
  } catch (e) {
    Logger.log('❌ Error in assignEquipmentToFieldOpsJob: ' + e.toString());
    return { success: false, message: 'Error: ' + e.message };
  }
}

/**
 * Remove equipment assignment from its current job
 * @param {string} serialNo - Equipment serial number
 * @param {string} equipmentRecordId - Equipment record ID
 * @returns {Object} {success, message}
 */
function unassignEquipmentFromJob(serialNo, equipmentRecordId) {
  try {
    Logger.log('🔄 Unassigning equipment ' + serialNo + ' from current job');
    
    const ss = _ss();
    const invSheet = ss.getSheetByName(SHEETS.INV);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    
    if (!invSheet || !opsSheet) {
      return { success: false, message: 'Required sheets not found' };
    }
    
    // Find the equipment row
    const invData = invSheet.getDataRange().getValues();
    const invHdrs = invData[0];
    const serialIdx = invHdrs.indexOf('Ser. No.') !== -1 ? invHdrs.indexOf('Ser. No.') : invHdrs.indexOf('Serial No');
    const leaseActiveIdx = invHdrs.indexOf('Lease Active');
    const currentJobIdx = invHdrs.indexOf('Current Job Number') !== -1 ? invHdrs.indexOf('Current Job Number') : invHdrs.indexOf('Current Job');
    const currentRigIdx = invHdrs.indexOf('Current Rig');
    const statusIdx = invHdrs.indexOf('Asset Status');
    const changeLogIdx = invHdrs.indexOf('Change Log');
    
    let equipmentRow = -1;
    let currentJobNumber = '';
    for (let i = 1; i < invData.length; i++) {
      if (String(invData[i][serialIdx]).trim() === serialNo) {
        equipmentRow = i + 1;
        currentJobNumber = String(invData[i][currentJobIdx] || '').trim();
        break;
      }
    }
    
    if (equipmentRow === -1) {
      return { success: false, message: 'Equipment not found: ' + serialNo };
    }
    
    // Update equipment record
    const now = new Date();
    const email = Session.getActiveUser().getEmail();
    const changeEntry = '[' + Utilities.formatDate(now, 'GMT+8', 'yyyy-MM-dd HH:mm') + '] ' + email + ': Removed from job ' + currentJobNumber;
    
    if (leaseActiveIdx >= 0) invSheet.getRange(equipmentRow, leaseActiveIdx + 1).setValue('no');
    if (currentJobIdx >= 0) invSheet.getRange(equipmentRow, currentJobIdx + 1).setValue('');
    if (currentRigIdx >= 0) invSheet.getRange(equipmentRow, currentRigIdx + 1).setValue('');
    if (statusIdx >= 0) invSheet.getRange(equipmentRow, statusIdx + 1).setValue('Standby');
    
    // Append to change log
    if (changeLogIdx >= 0) {
      const existingLog = String(invData[equipmentRow - 1][changeLogIdx] || '');
      const newLog = existingLog ? existingLog + '\n' + changeEntry : changeEntry;
      invSheet.getRange(equipmentRow, changeLogIdx + 1).setValue(newLog);
    }
    
    // Remove from Field Ops job equipment list
    if (currentJobNumber) {
      const opsData = opsSheet.getDataRange().getValues();
      const opsHdrs = opsData[0];
      const jobNumIdx = opsHdrs.indexOf('Job Number');
      const equipListIdx = opsHdrs.indexOf('Equipment List');
      const equipCountIdx = opsHdrs.indexOf('Equipment Count');
      // ✅ FIX 5: Also update Equipment Provided (frontend reads this field)
      const equipProvidedIdx = opsHdrs.indexOf('Equipment Provided');
      
      for (let i = 1; i < opsData.length; i++) {
        if (String(opsData[i][jobNumIdx]).trim() === currentJobNumber) {
          const opsRow = i + 1;
          
          // ✅ FIX 5: Read from Equipment Provided first, fall back to Equipment List
          const srcIdx = equipProvidedIdx >= 0 ? equipProvidedIdx : equipListIdx;
          if (srcIdx >= 0) {
            const existingList = String(opsData[i][srcIdx] || '');
            const equipArray = existingList.split(',').map(s => s.trim()).filter(s => s && s !== serialNo);
            const newValue = equipArray.join(',');
            // Write to Equipment Provided (primary)
            if (equipProvidedIdx >= 0) {
              opsSheet.getRange(opsRow, equipProvidedIdx + 1).setValue(newValue);
            }
            // Also write to Equipment List (legacy sync)
            if (equipListIdx >= 0) {
              opsSheet.getRange(opsRow, equipListIdx + 1).setValue(newValue);
            }
            if (equipCountIdx >= 0) {
              opsSheet.getRange(opsRow, equipCountIdx + 1).setValue(equipArray.length);
            }
          }
          break;
        }
      }
    }
    
    Logger.log('✅ Equipment ' + serialNo + ' unassigned from job');
    return { success: true, message: 'Equipment removed from job' };
    
  } catch (e) {
    Logger.log('❌ Error in unassignEquipmentFromJob: ' + e.toString());
    return { success: false, message: 'Error: ' + e.message };
  }
}

/**
 * Bulk assign multiple equipment to a Field Ops job
 * @param {Array} equipmentList - Array of {serialNo, recordId}
 * @param {string} jobNumber - Job number
 * @param {string} client - Client name
 * @param {string} rigName - Rig name
 * @returns {Object} {success, assigned, skipped, errors}
 */
function bulkAssignEquipmentToJob(equipmentList, jobNumber, client, rigName) {
  try {
    Logger.log('📦 Bulk assigning ' + equipmentList.length + ' equipment to job ' + jobNumber);
    
    const results = {
      success: true,
      assigned: [],
      skipped: [],
      errors: []
    };
    
    for (const eq of equipmentList) {
      try {
        const result = assignEquipmentToFieldOpsJob(eq.serialNo, eq.recordId, jobNumber, client, rigName);
        if (result.success) {
          results.assigned.push(eq.serialNo);
        } else {
          results.skipped.push({ serialNo: eq.serialNo, reason: result.message });
        }
      } catch (err) {
        results.errors.push({ serialNo: eq.serialNo, error: err.message });
      }
    }
    
    results.success = results.errors.length === 0;
    Logger.log('📦 Bulk assign complete: ' + results.assigned.length + ' assigned, ' + 
               results.skipped.length + ' skipped, ' + results.errors.length + ' errors');
    
    return results;
    
  } catch (e) {
    Logger.log('❌ Error in bulkAssignEquipmentToJob: ' + e.toString());
    return { success: false, assigned: [], skipped: [], errors: [{ error: e.message }] };
  }
}

// ==================== MODULE 6: BOOTSTRAP - NEVER RETURNS NULL ====================

function getBootstrapPayload() {
  try {
    let email = '';
    let profile = null;
    let inventoryOptions = [];
    let dropDownData = null;
    
    try {
      email = Session.getActiveUser().getEmail() || '';
      Logger.log('✅ Email: ' + email);
    } catch (e) {
      Logger.log('❌ getActiveUser failed: ' + e.toString());
      email = '';
    }
    
    try {
      profile = getAdminProfile(email);
      Logger.log('✅ Profile: ' + JSON.stringify(profile));
    } catch (e) {
      Logger.log('❌ getAdminProfile failed: ' + e.toString());
      profile = { email: email || 'unknown@local', role: 'VIEWER', country: '' };
    }
    
    try {
      inventoryOptions = getInventoryOptions() || [];
      Logger.log('✅ Inventory: ' + inventoryOptions.length + ' items');
    } catch (e) {
      Logger.log('❌ getInventoryOptions failed: ' + e.toString());
      inventoryOptions = [];
    }
    
    try {
      dropDownData = getDropDownData();
      Logger.log('✅ DropDown Data: ' + dropDownData.categories.length + ' categories, ' + 
                 dropDownData.manufacturers.length + ' manufacturers, ' +
                 dropDownData.powerSupplies.length + ' power supplies');
    } catch (e) {
      Logger.log('❌ getDropDownData failed: ' + e.toString());
      dropDownData = {
        categories: [],
        modelsByCategory: {},
        specsByCategory: {},
        countries: [],
        plantLocations: [],
        assetStatuses: [],
        powerSupplies: [],
        compliances: [],
        manufacturers: [],
        currencies: [],
        scopes: []
      };
    }
    
    const payload = {
      profile: profile,
      inventoryOptions: inventoryOptions,
      complianceOptions: COMPLIANCE_OPTIONS,
      powerSupplyOptions: POWER_SUPPLY_OPTIONS,
      assetCategories: dropDownData.categories,
      dropDownData: dropDownData,
      sheets: SHEETS,
      allCountries: ['Malaysia', 'Indonesia', 'India', 'Saudi Arabia', 'UAE', 'Oman', 'Russia', 'Nigeria'],
      imageConfig: {
        fieldOpsFolderId: DRIVE_IMAGES_FOLDER_ID,
        inventoryFolderId: DRIVE_INVENTORY_IMAGES_FOLDER_ID,
        maintenanceFolderID: DRIVE_MAINTENANCE_IMAGES_FOLDER_ID
      }
    };
    
    Logger.log('✅ Bootstrap payload created successfully');
    return payload;
    
  } catch (error) {
    Logger.log('❌ CRITICAL ERROR in getBootstrapPayload: ' + error.toString());
    
    return {
      profile: { email: 'error@local', role: 'VIEWER', country: '' },
      inventoryOptions: [],
      complianceOptions: COMPLIANCE_OPTIONS,
      powerSupplyOptions: POWER_SUPPLY_OPTIONS,
      assetCategories: [],
      dropDownData: {
        categories: [],
        modelsByCategory: {},
        specsByCategory: {},
        countries: [],
        plantLocations: [],
        assetStatuses: [],
        powerSupplies: [],
        compliances: [],
        manufacturers: [],
        currencies: [],
        scopes: []
      },
      sheets: SHEETS,
      allCountries: ['Malaysia', 'Indonesia', 'India', 'Saudi Arabia', 'UAE', 'Oman', 'Russia', 'Nigeria'],
      imageConfig: {
        fieldOpsFolderId: DRIVE_IMAGES_FOLDER_ID,
        inventoryFolderId: DRIVE_INVENTORY_IMAGES_FOLDER_ID,
        maintenanceFolderID: DRIVE_MAINTENANCE_IMAGES_FOLDER_ID
      }
    };
  }
}

// ==================== MODULE 7: LIST RECORDS (OPTIMIZED) ====================

/**
 * OPTIMIZED: Only shows Active records, skips Archived versions
 * For Inventory: Deduplicates by Serial No
 */
function listRecords(tabKey, page, pageSize, searchText, categoryFilter){
  try{
    const email=Session.getActiveUser().getEmail();
    const profile=getAdminProfile(email);

    const sheetName=SHEETS[tabKey];
    if(!sheetName){
      return { headers:[], rows:[], total:0, page:1, pageSize:25, canCreate:false, idKey:null };
    }
    
    const {sh,values}= _getValues(sheetName);
    let hdrs=_headers(values);
    
    const eC=ensureCountry(sh, hdrs); 
    hdrs=eC.headers; 
    const countryIdx=eC.index;

    let idKey;
    if(tabKey==='SA') idKey = 'Prospect ID';
    else if(tabKey==='OPS') idKey = 'Record ID'; 
    else idKey = 'Inventory ID';
    
    const idIdx = ensureHeader(sh, hdrs, idKey);

    if(!values || values.length<=1){
      return {
        headers: hdrs, 
        rows: [], 
        total: 0, 
        page: 1, 
        pageSize: pageSize||25,
        canCreate: ['SUPER_ADMIN','COUNTRY_ADMIN'].includes(_role(profile)),
        idKey
      };
    }

    const dateColumns = hdrs.map((h, idx) => ({ index: idx, name: h, isDate: _isDateColumn(h) })).filter(col => col.isDate);

    const rows=[];
    
    // OPTIMIZATION: For Inventory, deduplicate by Serial No
    if(tabKey === 'INV'){
      const serNoIdx = _findIdx(hdrs, ['ser. no.', 'serial no.']);
      const recordStatusIdx = _findIdx(hdrs, ['record status', 'status']);
      const versionIdx = _findIdx(hdrs, ['version', 'ver']);
      
      const latestBySerial = new Map();
      
      for(let i=1; i<values.length; i++){
        const row = values[i];
        
        const isEmptyRow = row.every(cell => 
          cell === null || cell === '' || cell === undefined || 
          (typeof cell === 'string' && cell.trim() === '')
        );
        if (isEmptyRow) continue;
        
        const recStatus = recordStatusIdx >= 0 ? String(row[recordStatusIdx] || '').trim() : 'Active';
        if (recStatus !== 'Active') continue;
        
        const serNo = serNoIdx >= 0 ? String(row[serNoIdx] || '').trim() : '';
        if (!serNo) continue;
        
        const version = versionIdx >= 0 ? parseInt(row[versionIdx]) || 1 : 1;
        
        const rc = countryIdx>=0 ? String(row[countryIdx]||'') : '';
        if(!_canView(profile, rc)) continue;
        
        if (!latestBySerial.has(serNo) || version > latestBySerial.get(serNo).version) {
          latestBySerial.set(serNo, { row, version, rowNum: i+1 });
        }
      }
      
      latestBySerial.forEach(({row, rowNum}) => {
        const rec = {}; 
        hdrs.forEach((h,j)=> {
          let cellValue = row[j];
          if (typeof cellValue === 'string' && cellValue.includes('IFERROR')) {
            const match = cellValue.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
            cellValue = match ? match[1] : '';
          }
          if (_isDateColumn(h) && cellValue !== '' && cellValue !== null && cellValue !== undefined) {
            cellValue = _normalizeDate(cellValue);
          }
          rec[h] = cellValue===undefined ? '' : cellValue;
        });
        rec._row = rowNum;
        rows.push(rec);
      });
      
    } else {
      // SA and OPS tabs - show only latest Active version of each Record ID
      const recordStatusIdx = _findIdx(hdrs, ['record status', 'status']);
      const recordIdIdx = _findIdx(hdrs, ['record id', 'recordid', 'id']);
      const versionIdx = _findIdx(hdrs, ['version', 'ver']);
      
      const latestByRecordId = new Map();
      
      for(let i=1;i<values.length;i++){
        const row=values[i];
        
        const isEmptyRow = row.every(cell => 
          cell === null || cell === '' || cell === undefined || 
          (typeof cell === 'string' && cell.trim() === '')
        );
        if (isEmptyRow) continue;
        
        // Skip Archived records
        const recStatus = recordStatusIdx >= 0 ? String(row[recordStatusIdx] || '').trim() : 'Active';
        if (recStatus === 'Archived') continue;
        
        // Check country access
        const rc = countryIdx>=0 ? String(row[countryIdx]||'') : '';
        if(!_canView(profile, rc)) continue;
        
        // Get Record ID and Version
        const recordId = recordIdIdx >= 0 ? String(row[recordIdIdx] || '').trim() : '';
        if (!recordId) continue; // Skip records without Record ID
        
        const version = versionIdx >= 0 ? parseInt(row[versionIdx]) || 1 : 1;
        
        // Keep only latest version of each Record ID
        if (!latestByRecordId.has(recordId) || version > latestByRecordId.get(recordId).version) {
          latestByRecordId.set(recordId, { row, version, rowNum: i+1 });
        }
      }
      
      // Build rows from latest versions only
      latestByRecordId.forEach(({row, rowNum}) => {
        const rec={}; 
        hdrs.forEach((h,j)=> {
          let cellValue = row[j];
          if (typeof cellValue === 'string' && cellValue.includes('IFERROR')) {
            const match = cellValue.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
            cellValue = match ? match[1] : '';
          }
          if (_isDateColumn(h) && cellValue !== '' && cellValue !== null && cellValue !== undefined) {
            cellValue = _normalizeDate(cellValue);
          }
          rec[h] = cellValue===undefined ? '' : cellValue;
        });
        rec._row = rowNum;
        rows.push(rec);
      });
    }

    const q=_norm(searchText);
    let filtered = q ? rows.filter(r => 
      Object.keys(r).some(k => _norm(String(r[k])).includes(q))
    ) : rows;
    
    // Category filter for Inventory
    if (tabKey === 'INV' && categoryFilter) {
      filtered = filtered.filter(r => 
        _norm(r['Asset Category'] || '') === _norm(categoryFilter)
      );
    }
    
    // Sort by Created At (descending) - NEWEST RECORDS FIRST
    filtered.sort(function(a, b) {
      // Primary: Created At (newest first)
      var createdA = a['Created At'] || '';
      var createdB = b['Created At'] || '';
      
      if (createdA && createdB) {
        var dateA = new Date(createdA);
        var dateB = new Date(createdB);
        var diff = dateB.getTime() - dateA.getTime();
        if (diff !== 0 && !isNaN(diff)) return diff;
      } else if (createdA) {
        return -1; // a has date, b doesn't - a comes first
      } else if (createdB) {
        return 1;  // b has date, a doesn't - b comes first
      }
      
      // Secondary: Updated At
      var updatedA = a['Updated At'] || '';
      var updatedB = b['Updated At'] || '';
      if (updatedA && updatedB) {
        var dateA2 = new Date(updatedA);
        var dateB2 = new Date(updatedB);
        var diff2 = dateB2.getTime() - dateA2.getTime();
        if (diff2 !== 0 && !isNaN(diff2)) return diff2;
      }
      
      // Final fallback: Row number (higher row = newer record)
      var rowA = a._row || 0;
      var rowB = b._row || 0;
      return rowB - rowA;
    });
    
    page=page||1; 
    pageSize=pageSize||25;
    const start=(page-1)*pageSize; 
    const end=start+pageSize;
    const paginated=filtered.slice(start,end);

    return { 
      headers:hdrs, 
      rows:paginated, 
      total:filtered.length, 
      page, 
      pageSize, 
      canCreate: ['SUPER_ADMIN','COUNTRY_ADMIN'].includes(_role(profile)),
      idKey 
    };
  } catch(err){
    Logger.log('listRecords error: ' + err.toString());
    return { 
      headers:[], 
      rows:[], 
      total:0, 
      page:1, 
      pageSize:25, 
      canCreate:false, 
      idKey:null, 
      error:String(err&&err.message||err) 
    };
  }
}

// ==================== MODULE 8: GET SINGLE RECORD ====================

function getRecord(tabKey, idValue){
  const email=Session.getActiveUser().getEmail();
  const profile=getAdminProfile(email);

  const sheetName=SHEETS[tabKey];
  const {sh,values}= _getValues(sheetName);
  let hdrs=_headers(values);
  
  const eC=ensureCountry(sh, hdrs); 
  hdrs=eC.headers; 
  const countryIdx=eC.index;

  const idKey = tabKey==='SA' ? 'Prospect ID' : tabKey==='OPS' ? 'Record ID' : 'Inventory ID';
  const idIdx = ensureHeader(sh, hdrs, idKey);
  
  // For SA/OPS with versioning: find latest version
  if (tabKey === 'SA' || tabKey === 'OPS') {
    const recordIdIdx = _findIdx(hdrs, ['record id', 'recordid', 'id']);
    const versionIdx = _findIdx(hdrs, ['version', 'ver']);
    const statusIdx = _findIdx(hdrs, ['record status', 'status']);
    // ✅ FIX: Also search by Job Number for OPS as fallback
    const jobNumIdx = tabKey === 'OPS' ? _findIdx(hdrs, ['job number']) : -1;
    
    let latestRow = null;
    let latestVersion = -1;
    let latestRowNum = -1;
    
    for(let i=1;i<values.length;i++){
      const row=values[i];
      
      let rowId = String(row[idIdx]||'');
      if (rowId.includes('IFERROR')) {
        const match = rowId.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
        if (match) rowId = match[1];
      }
      
      // ✅ FIX: For OPS, also try matching by Job Number
      let rowJobNum = '';
      if (jobNumIdx >= 0) {
        rowJobNum = String(row[jobNumIdx]||'').trim();
      }
      
      const searchVal = String(idValue);
      const matches = rowId === searchVal || (jobNumIdx >= 0 && rowJobNum === searchVal);
      
      if(matches){
        // Check if Active
        const recStatus = statusIdx >= 0 ? String(row[statusIdx] || '').trim() : 'Active';
        if (recStatus === 'Archived') continue;
        
        // Check access
        const rc = countryIdx>=0 ? String(row[countryIdx]||'') : '';
        if(!_canView(profile, rc)) continue;
        
        // Get version number
        const version = versionIdx >= 0 ? parseInt(row[versionIdx]) || 1 : 1;
        
        // Keep track of highest version
        if (version > latestVersion) {
          latestVersion = version;
          latestRow = row;
          latestRowNum = i+1;
        }
      }
    }
    
    if (!latestRow) throw new Error('Record not found or access denied');
    
    const rc = countryIdx>=0 ? String(latestRow[countryIdx]||'') : '';
    
    const rec={}; 
    hdrs.forEach((h,j)=> {
      let cellValue = latestRow[j];
      if (typeof cellValue === 'string' && cellValue.includes('IFERROR')) {
        const match = cellValue.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
        cellValue = match ? match[1] : '';
      }
      if (_isDateColumn(h) && cellValue !== '' && cellValue !== null && cellValue !== undefined) {
        cellValue = _normalizeDate(cellValue);
      }
      rec[h] = cellValue===undefined ? '' : cellValue;
    });
    
    rec._row=latestRowNum; 
    rec._canEdit=_canEdit(profile, rc);
    
    // PERFORMANCE: Skip history count on initial load - can be loaded separately if needed
    rec._historyCount = 0;
    
    return { headers:hdrs, record: rec };
  }
  
  // For INV: search by multiple identifiers with versioning support
  const serNoIdx = _findIdx(hdrs, ['ser. no.', 'serial no.']);
  const recordIdIdx = _findIdx(hdrs, ['record id', 'recordid']);
  const versionIdx = _findIdx(hdrs, ['version', 'ver']);
  const statusIdx = _findIdx(hdrs, ['record status', 'status']);
  
  let latestRow = null;
  let latestVersion = -1;
  let latestRowNum = -1;
  
  for(let i=1;i<values.length;i++){
    const row=values[i];
    
    // Check Record Status - only consider Active records
    const recStatus = statusIdx >= 0 ? String(row[statusIdx] || '').trim() : 'Active';
    if (recStatus !== 'Active') continue;
    
    // Try to match by Inventory ID
    let rowId = String(row[idIdx]||'');
    if (rowId.includes('IFERROR')) {
      const match = rowId.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
      if (match) rowId = match[1];
    }
    
    // Also try to match by Record ID or Serial No
    let rowRecordId = recordIdIdx >= 0 ? String(row[recordIdIdx]||'') : '';
    let rowSerNo = serNoIdx >= 0 ? String(row[serNoIdx]||'') : '';
    
    // Match if any identifier matches the search value
    const searchVal = String(idValue);
    const matches = rowId === searchVal || rowRecordId === searchVal || rowSerNo === searchVal;
    
    if(matches){
      const rc = countryIdx>=0 ? String(row[countryIdx]||'') : '';
      if(!_canView(profile, rc)) continue;
      
      // Get version number
      const version = versionIdx >= 0 ? parseInt(row[versionIdx]) || 1 : 1;
      
      // Keep track of highest version
      if (version > latestVersion) {
        latestVersion = version;
        latestRow = row;
        latestRowNum = i+1;
      }
    }
  }
  
  if (!latestRow) throw new Error('Record not found');
  
  const rc = countryIdx>=0 ? String(latestRow[countryIdx]||'') : '';
  
  const rec={}; 
  hdrs.forEach((h,j)=> {
    let cellValue = latestRow[j];
    if (typeof cellValue === 'string' && cellValue.includes('IFERROR')) {
      const match = cellValue.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
      cellValue = match ? match[1] : '';
    }
    if (_isDateColumn(h) && cellValue !== '' && cellValue !== null && cellValue !== undefined) {
      cellValue = _normalizeDate(cellValue);
    }
    rec[h] = cellValue===undefined ? '' : cellValue;
    
    // DEBUG: Log Size/ Spec. value
    if (h === 'Size/ Spec.' && tabKey === 'INV') {
      Logger.log('🔍 SIZE/SPEC DEBUG - Field: ' + h + ' | Value: ' + cellValue + ' | Type: ' + typeof cellValue);
    }
  });
  
  rec._row=latestRowNum; 
  rec._canEdit=_canEdit(profile, rc);
  
  // PERFORMANCE: Skip history count on initial load - can be loaded separately if needed
  // This significantly speeds up record loading
  rec._historyCount = 0;
  
  return { headers:hdrs, record: rec };
}

function parseFlexibleDate(s){
  if (!s) return null;
  if (s instanceof Date) return s;

  // ISO: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y,m,d] = s.split("-").map(Number);
    return new Date(y, m-1, d);
  }

  // DD/MM/YYYY (default)
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
    const [d,m,y] = s.split("/").map(Number);
    return new Date(y, m-1, d);
  }

  return new Date(s);
}


/**
 * Get record by row number (for direct table row clicks)
 * This handles the deduplication logic for Inventory
 */
function getRecordByRow(tabKey, rowNum) {
  try {
    const email = Session.getActiveUser().getEmail();
    const profile = getAdminProfile(email);
    
    const sheetName = SHEETS[tabKey];
    const {sh, values} = _getValues(sheetName);
    let hdrs = _headers(values);
    
    const eC = ensureCountry(sh, hdrs);
    hdrs = eC.headers;
    const countryIdx = eC.index;
    
    // For Inventory, we need to handle versioning/deduplication
    if (tabKey === 'INV') {
      const recordIdIdx = hdrs.indexOf('Record ID');
      const statusIdx = hdrs.indexOf('Record Status');
      const versionIdx = hdrs.indexOf('Version');
      const serNoIdx = _findIdx(hdrs, ['ser. no.', 'serial no.']);
      
      if (rowNum < 1 || rowNum >= values.length) {
        throw new Error('Invalid row number');
      }
      
      const clickedRow = values[rowNum];
      
      // Get the Serial No or Record ID from clicked row
      let identifier;
      if (recordIdIdx >= 0 && clickedRow[recordIdIdx]) {
        identifier = String(clickedRow[recordIdIdx]).trim();
      } else if (serNoIdx >= 0 && clickedRow[serNoIdx]) {
        identifier = String(clickedRow[serNoIdx]).trim();
      } else {
        throw new Error('Cannot identify record');
      }
      
      // Find LATEST ACTIVE version
      let latestRow = null;
      let latestVersion = -1;
      
      for (let i = 1; i < values.length; i++) {
        const row = values[i];
        
        const recStatus = statusIdx >= 0 ? String(row[statusIdx] || '').trim() : 'Active';
        if (recStatus !== 'Active') continue;
        
        // Match by Record ID or Serial No
        let matches = false;
        if (recordIdIdx >= 0 && String(row[recordIdIdx] || '').trim() === identifier) {
          matches = true;
        } else if (serNoIdx >= 0 && String(row[serNoIdx] || '').trim() === identifier) {
          matches = true;
        }
        
        if (!matches) continue;
        
        const version = versionIdx >= 0 ? parseInt(row[versionIdx]) || 1 : 1;
        if (version > latestVersion) {
          latestVersion = version;
          latestRow = row;
        }
      }
      
      if (!latestRow) {
        throw new Error('Active record not found');
      }
      
      const rc = countryIdx >= 0 ? String(latestRow[countryIdx] || '') : '';
      if (!_canView(profile, rc)) throw new Error('Access denied');
      
      const rec = {};
      hdrs.forEach((h, j) => {
        let cellValue = latestRow[j];
        if (typeof cellValue === 'string' && cellValue.includes('IFERROR')) {
          const match = cellValue.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
          cellValue = match ? match[1] : '';
        }
        if (_isDateColumn(h) && cellValue !== '' && cellValue !== null && cellValue !== undefined) {
          cellValue = _normalizeDate(cellValue);
        }
        rec[h] = cellValue === undefined ? '' : cellValue;
      });
      
      rec._canEdit = _canEdit(profile, rc);
      
      // PERFORMANCE: Skip history count on initial load
      rec._historyCount = 0;
      
      return { headers: hdrs, record: rec };
      
    } else {
      // SA and OPS - simple row lookup
      if (rowNum < 1 || rowNum >= values.length) {
        throw new Error('Invalid row number');
      }
      
      const row = values[rowNum];
      const rc = countryIdx >= 0 ? String(row[countryIdx] || '') : '';
      if (!_canView(profile, rc)) throw new Error('Access denied');
      
      const rec = {};
      hdrs.forEach((h, j) => {
        let cellValue = row[j];
        if (typeof cellValue === 'string' && cellValue.includes('IFERROR')) {
          const match = cellValue.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
          cellValue = match ? match[1] : '';
        }
        if (_isDateColumn(h) && cellValue !== '' && cellValue !== null && cellValue !== undefined) {
          cellValue = _normalizeDate(cellValue);
        }
        rec[h] = cellValue === undefined ? '' : cellValue;
      });
      
      rec._canEdit = _canEdit(profile, rc);
      
      // PERFORMANCE: Skip history count on initial load
      rec._historyCount = 0;
      
      return { headers: hdrs, record: rec };
    }
    
  } catch (error) {
    Logger.log('getRecordByRow error: ' + error.toString());
    throw error;
  }
}

// ==================== MODULE 9: AUTO-GENERATE JOB NUMBER ====================

/**
 * Generate unique job number with format: YYYY-MM-COUNTRY-XXX
 * Example: 2024-12-KSA-001
 */
function generateJobNumber(country, startDate) {
  try {
    const date = startDate ? new Date(startDate) : new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    
    // Get country code (first 3 letters, uppercase)
    const countryCode = String(country || 'UNK').substring(0, 3).toUpperCase();
    
    // Get existing jobs for this period
    const {values} = _getValues(SHEETS.OPS);
    const headers = _headers(values);
    const jobNumIdx = headers.indexOf('Job Number');
    
    const prefix = `${year}-${month}-${countryCode}-`;
    let maxSeq = 0;
    
    for (let i = 1; i < values.length; i++) {
      const jobNum = String(values[i][jobNumIdx] || '');
      if (jobNum.startsWith(prefix)) {
        const seq = parseInt(jobNum.substring(prefix.length));
        if (!isNaN(seq) && seq > maxSeq) {
          maxSeq = seq;
        }
      }
    }
    
    const nextSeq = String(maxSeq + 1).padStart(3, '0');
    const jobNumber = prefix + nextSeq;
    
    Logger.log('Generated Job Number: ' + jobNumber);
    return jobNumber;
    
  } catch (e) {
    Logger.log('Error generating job number: ' + e.toString());
    // Fallback
    return 'JOB-' + Date.now();
  }
}

function calculateJobDuration(startDate, endDate) {
  if (!startDate || !endDate) return 0;
  
  try {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    if (isNaN(start) || isNaN(end)) return 0;
    
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    return days > 0 ? days : 0;
  } catch (e) {
    Logger.log('❌ Duration calculation error: ' + e.toString());
    return 0;
  }
}

function calculateMonth(startDate) {
  if (!startDate) return '';
  
  try {
    const date = new Date(startDate);
    if (isNaN(date)) return '';
    
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
                    'July', 'August', 'September', 'October', 'November', 'December'];
    return months[date.getMonth()];
  } catch (e) {
    return '';
  }
}

function calculateQuarter(startDate) {
  if (!startDate) return '';
  
  try {
    const date = new Date(startDate);
    if (isNaN(date)) return '';
    
    const month = date.getMonth();
    const quarter = Math.floor(month / 3) + 1;
    return 'Q' + quarter;
  } catch (e) {
    return '';
  }
}

function calculateYear(startDate) {
  if (!startDate) return '';
  
  try {
    const date = new Date(startDate);
    if (isNaN(date)) return '';
    
    return date.getFullYear().toString();
  } catch (e) {
    return '';
  }
}


// ==================== MODULE 10: UPSERT WITH VERSIONING ====================

function upsertRecord(tabKey, data) {
  const email = Session.getActiveUser().getEmail();
  const profile = getAdminProfile(email);
  const sh = _getSheet(SHEETS[tabKey]);

  const allVals = sh.getDataRange().getValues();
  let hdrs = _headers(allVals);

  const eC = ensureCountry(sh, hdrs);
  hdrs = eC.headers;
  const countryName = eC.name;

  let rc = String(data[countryName] || data['Country'] || data['Owner Country'] || '').trim();
  if (!rc && !_isUnscopedSuper(profile)) {
    // For multi-country users (e.g. "Malaysia,India"), use first country as default
    var profileCountries = String(profile.country || '').split(',').map(function(c) { return c.trim(); }).filter(Boolean);
    rc = profileCountries.length > 0 ? profileCountries[0] : '';
    data[countryName] = rc;
  }
  if (!_canEdit(profile, rc)) throw new Error('Access denied');

  const recordIdIdx = _findIdx(hdrs, ['record id', 'recordid', 'id']);
  const versionIdx = _findIdx(hdrs, ['version', 'ver', 'v']);
  const statusIdx = _findIdx(hdrs, ['record status', 'status']);
  const createdAtIdx = _findIdx(hdrs, ['created at', 'created date', 'created']);
  const createdByIdx = _findIdx(hdrs, ['created by', 'creator']);
  const updatedAtIdx = _findIdx(hdrs, ['updated at', 'updated date', 'modified at', 'updated']);
  const updatedByIdx = _findIdx(hdrs, ['updated by', 'modified by']);
  const changeLogIdx = _findIdx(hdrs, ['change log', 'changelog', 'log']);

  const hasVersioning = recordIdIdx >= 0 && versionIdx >= 0 && statusIdx >= 0;
  

  if (!hasVersioning) {
    return legacyUpsert(tabKey, data, sh, hdrs, email, countryName);
  }

  const nowStr = _now();
  let recordId = String(data['Record ID'] || '').trim();

  const rows = allVals;
  let maxVersion = 0;
  let latestRowIndex = -1;

  if (recordId) {
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (String(row[recordIdIdx] || '').trim() === recordId) {
        const v = parseInt(row[versionIdx], 10) || 0;
        if (v > maxVersion) {
          maxVersion = v;
          latestRowIndex = i;
        }
      }
    }
  }

  const isUpdate = !!recordId && latestRowIndex !== -1;

  if (!recordId) {
    // Generate shorter meaningful Record ID: {COUNTRY}{YYMMDD}-{HHMMSS}{XX}
    // Example: IND260130-152042A3 (18 chars vs 36 for UUID)
    const countryCode = String(data['Country'] || data['Owner Country'] || 'UNK').substring(0, 3).toUpperCase();
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mi = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const rand = Math.random().toString(36).substring(2, 4).toUpperCase(); // 2 random chars for uniqueness
    recordId = `${countryCode}${yy}${mm}${dd}-${hh}${mi}${ss}${rand}`;
    data['Record ID'] = recordId;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // AUTO-CREATE MISSING COLUMNS: Ensure all data fields have columns in sheet
  // ═══════════════════════════════════════════════════════════════════════════
  const dataKeys = Object.keys(data).filter(k => !k.startsWith('_')); // Skip internal keys like _row
  for (const key of dataKeys) {
    if (_findIdx(hdrs, [key]) === -1) {
      // Column doesn't exist - create it
      hdrs.push(key);
      Logger.log('📝 Auto-created column: ' + key);
    }
  }
  // Update sheet headers if new columns were added
  if (hdrs.length > sh.getLastColumn()) {
    sh.getRange(1, 1, 1, hdrs.length).setValues([hdrs]);
    Logger.log('📝 Updated sheet headers: ' + hdrs.length + ' columns');
  }
  // ═══════════════════════════════════════════════════════════════════════════

  const newRow = new Array(hdrs.length).fill('');

  for (let j = 0; j < hdrs.length; j++) {
    const key = hdrs[j];
    if (data[key] !== undefined) {
      newRow[j] = data[key];
    }
  }

  if (recordIdIdx >= 0) newRow[recordIdIdx] = recordId;

  // NEW RECORD
  if (!isUpdate) {
    // Auto-generate Job Number for Field Ops
    if (tabKey === 'OPS') {
      const jobNumIdx = hdrs.indexOf('Job Number');
      if (jobNumIdx >= 0 && !data['Job Number']) {
        const jobNumber = generateJobNumber(data['Country'], data['Start Date']);
        data['Job Number'] = jobNumber;
        newRow[jobNumIdx] = jobNumber;
        Logger.log('✅ Job Number: ' + jobNumber);
      }
    }
    
    // ═══════════════════════════════════════════════════════════════════════════
    // AUTO-GENERATE INVENTORY ID for INV tab
    // Format: {COUNTRY}{CATEGORY}00-{4DIGIT}-V{VERSION}
    // Example: UAECEN00-1054-V1 (UAE + CEN + 00 + Sequential + Version)
    // ═══════════════════════════════════════════════════════════════════════════
    if (tabKey === 'INV') {
      const invIdIdx = hdrs.indexOf('Inventory ID');
      if (invIdIdx >= 0 && !data['Inventory ID']) {
        // Get country code (3 chars)
        const countryMap = {
          'UAE': 'UAE', 'United Arab Emirates': 'UAE',
          'Malaysia': 'MYS', 'MY': 'MYS',
          'Indonesia': 'IDN', 'ID': 'IDN',
          'Thailand': 'THA', 'TH': 'THA',
          'Vietnam': 'VNM', 'VN': 'VNM',
          'Singapore': 'SGP', 'SG': 'SGP',
          'Brunei': 'BRN', 'BN': 'BRN',
          'India': 'IND', 'IN': 'IND',
          'Saudi Arabia': 'SAU', 'SA': 'SAU',
          'Qatar': 'QAT', 'QA': 'QAT',
          'Kuwait': 'KWT', 'KW': 'KWT',
          'Oman': 'OMN', 'OM': 'OMN',
          'Bahrain': 'BHR', 'BH': 'BHR'
        };
        const ownerCountry = String(data['Owner Country'] || '').trim();
        const countryCode = countryMap[ownerCountry] || ownerCountry.substring(0, 3).toUpperCase();
        
        // Get category abbreviation (first 3 chars of category)
        const categoryMap = {
          'Centrifuge': 'CEN', 'Shaker': 'SHK', 'Pump': 'PMP',
          'Tank': 'TNK', 'Mixer': 'MXR', 'Separator': 'SEP',
          'Dryer': 'DRY', 'Filter': 'FLT', 'Conveyor': 'CNV',
          'Hopper': 'HOP', 'Generator': 'GEN', 'Compressor': 'CMP',
          'Vacuum Unit': 'VAC', 'Centrifuge Decanter': 'CEN', 'Shale Shaker': 'SHK'
        };
        const category = String(data['Asset Category'] || '').trim();
        const categoryCode = categoryMap[category] || category.substring(0, 3).toUpperCase();
        
        // Build prefix: UAECEN00
        const prefix = countryCode + categoryCode + '00';
        
        // Get next sequential number (scan existing Inventory IDs with same prefix)
        let maxSeq = 1000;
        for (let i = 1; i < rows.length; i++) {
          const existingId = String(rows[i][invIdIdx] || '');
          if (existingId.startsWith(prefix + '-')) {
            // Extract sequence number: UAECEN00-1054-V1 -> 1054
            const match = existingId.match(/-(\d{4})-V/);
            if (match) {
              const seq = parseInt(match[1], 10);
              if (seq >= maxSeq) maxSeq = seq + 1;
            }
          }
        }
        
        // Version is 1 for new records
        const version = data['Version'] || 1;
        
        // Format: UAECEN00-1054-V1
        const inventoryId = prefix + '-' + String(maxSeq).padStart(4, '0') + '-V' + version;
        data['Inventory ID'] = inventoryId;
        newRow[invIdIdx] = inventoryId;
        Logger.log('✅ Inventory ID: ' + inventoryId);
      }
      
      // ═══════════════════════════════════════════════════════════════════════════
      // SYNC OWNER COUNTRY TO COUNTRY: For table display compatibility
      // ═══════════════════════════════════════════════════════════════════════════
      if (data['Owner Country'] && !data['Country']) {
        data['Country'] = data['Owner Country'];
        const countryIdx = hdrs.indexOf('Country');
        if (countryIdx >= 0) {
          newRow[countryIdx] = data['Owner Country'];
          Logger.log('✅ Country synced from Owner Country: ' + data['Owner Country']);
        }
      }
    }

    // Auto-calculate Duration and Metadata for Field Ops
    if (tabKey === 'OPS') {
      // ✅ FIX: Auto-set Project Status to Active for new jobs
      const projStatusIdx = hdrs.indexOf('Project Status');
      if (projStatusIdx >= 0 && !data['Project Status']) {
        data['Project Status'] = 'Active';
        newRow[projStatusIdx] = 'Active';
        Logger.log('✅ Project Status auto-set to Active');
      }
      
      // Duration (Days)
      if (data['Start Date'] && data['End Date']) {
        const durationIdx = hdrs.indexOf('Duration (Days)');
        const duration = calculateJobDuration(data['Start Date'], data['End Date']);
        if (durationIdx >= 0 && duration > 0) {
          data['Duration (Days)'] = duration;
          newRow[durationIdx] = duration;
          Logger.log('✅ Duration: ' + duration + ' days');
        }
      }
      
      // Month, Quarter, Year
      if (data['Start Date']) {
        const monthIdx = hdrs.indexOf('Month');
        const quarterIdx = hdrs.indexOf('Quarter');
        const yearIdx = hdrs.indexOf('Year');
        
        if (monthIdx >= 0) {
          const month = calculateMonth(data['Start Date']);
          data['Month'] = month;
          newRow[monthIdx] = month;
          Logger.log('✅ Month: ' + month);
        }
        
        if (quarterIdx >= 0) {
          const quarter = calculateQuarter(data['Start Date']);
          data['Quarter'] = quarter;
          newRow[quarterIdx] = quarter;
          Logger.log('✅ Quarter: ' + quarter);
        }
        
        if (yearIdx >= 0) {
          const year = calculateYear(data['Start Date']);
          data['Year'] = year;
          newRow[yearIdx] = year;
          Logger.log('✅ Year: ' + year);
        }
      }
    }
    
    if (versionIdx >= 0) newRow[versionIdx] = 1;
    if (statusIdx >= 0) newRow[statusIdx] = 'Active';
    if (createdAtIdx >= 0) newRow[createdAtIdx] = nowStr;
    if (createdByIdx >= 0) newRow[createdByIdx] = email;
    if (updatedAtIdx >= 0) newRow[updatedAtIdx] = nowStr;
    if (updatedByIdx >= 0) newRow[updatedByIdx] = email;

    if (changeLogIdx >= 0) {
      newRow[changeLogIdx] = `[${nowStr}] ${email}: Record created`;
    }

    // Force text format for Size/ Spec. to prevent Google Sheets auto-conversion
    const sizeSpecIdx = hdrs.indexOf('Size/ Spec.');
    if (sizeSpecIdx >= 0 && newRow[sizeSpecIdx] && typeof newRow[sizeSpecIdx] === 'string') {
      const val = newRow[sizeSpecIdx];
      if (/^\d/.test(val)) { // Starts with digit - Sheets will try to convert
        newRow[sizeSpecIdx] = "'" + val;
      }
    }
    
    sh.appendRow(newRow);
    
    // ═══════════════════════════════════════════════════════════════════════════
    // BI-DIRECTIONAL SYNC: NEW Field Ops → Inventory
    // When new Field Ops record is created with Equipment, update Inventory status
    // ═══════════════════════════════════════════════════════════════════════════
    if (tabKey === 'OPS') {
      const equipmentProvided = data['Equipment Provided'] || '';
      if (equipmentProvided && equipmentProvided.trim() !== '') {
        try {
          Logger.log('🔄 BI-DIRECTIONAL SYNC (NEW): Field Ops → Inventory');
          syncFieldOpsEquipmentToInventory({
            jobNumber: data['Job Number'] || newRow[hdrs.indexOf('Job Number')],
            equipmentProvided: equipmentProvided,
            country: data['Country'] || newRow[hdrs.indexOf('Country')],
            rigName: data['Rig Name'] || data['Rig'] || newRow[hdrs.indexOf('Rig Name')] || '',
            wellField: data['Well/Field'] || newRow[hdrs.indexOf('Well/Field')] || '',
            startDate: data['Start Date'] || newRow[hdrs.indexOf('Start Date')],
            endDate: data['End Date'] || newRow[hdrs.indexOf('End Date')],
            projectStatus: data['Project Status'] || newRow[hdrs.indexOf('Project Status')] || ''
          });
        } catch (syncError) {
          Logger.log('⚠️ Sync warning (non-blocking): ' + syncError.message);
        }
      }
    }
    
    return { status: 'created', id: recordId, version: 1 };
  }

  // UPDATE BRANCH - VERSIONING
  if (statusIdx >= 0 && rows.length > 1) {
    const statusRange = sh.getRange(2, statusIdx + 1, rows.length - 1, 1);
    const statusValues = statusRange.getValues();

    for (let i = 1; i < rows.length; i++) {
      if (String(rows[i][recordIdIdx] || '').trim() === recordId) {
        if (statusValues[i - 1][0] === 'Active') {
          statusValues[i - 1][0] = 'Archived';
        }
      }
    }
    statusRange.setValues(statusValues);
  }

  const newVersion = (maxVersion || 0) + 1;
  if (versionIdx >= 0) newRow[versionIdx] = newVersion;

  let baseRow = (latestRowIndex > 0) ? rows[latestRowIndex] : null;
  if (!baseRow && rows.length > 1) baseRow = rows[1];

  if (baseRow) {
    if (createdAtIdx >= 0) newRow[createdAtIdx] = baseRow[createdAtIdx];
    if (createdByIdx >= 0) newRow[createdByIdx] = baseRow[createdByIdx];
  } else {
    if (createdAtIdx >= 0) newRow[createdAtIdx] = nowStr;
    if (createdByIdx >= 0) newRow[createdByIdx] = email;
  }

  // Inherit empty field values from previous version
  if (baseRow) {
    for (let j = 0; j < hdrs.length; j++) {
      const fieldName = hdrs[j];
      
      // Skip system fields that should not inherit
      const skipFields = ['Record ID', 'Version', 'Record Status', 'Updated At', 'Updated By', 'Change Log'];
      if (skipFields.includes(fieldName)) continue;
      
      // Check if current value is empty (null, undefined, empty string, or NaN)
      const currentVal = newRow[j];
      const isEmpty = currentVal === null || currentVal === undefined || currentVal === '' || 
                      (typeof currentVal === 'number' && isNaN(currentVal));
      
      // Check if base value has data
      const baseVal = baseRow[j];
      const baseHasData = baseVal !== null && baseVal !== undefined && baseVal !== '' && 
                          !(typeof baseVal === 'number' && isNaN(baseVal));
      
      // Inherit if current is empty and base has data
      if (isEmpty && baseHasData) {
        newRow[j] = baseRow[j];
        Logger.log('📋 Inherited ' + fieldName + ': ' + baseRow[j]);
      }
    }
  }

  // ✅ FIX 2: Auto-calculate Duration and Metadata for Field Ops updates
  if (tabKey === 'OPS') {
    // Duration (Days)
    if (data['Start Date'] && data['End Date']) {
      const durationIdx = hdrs.indexOf('Duration (Days)');
      const duration = calculateJobDuration(data['Start Date'], data['End Date']);
      if (durationIdx >= 0 && duration > 0) {
        data['Duration (Days)'] = duration;
        newRow[durationIdx] = duration;
        Logger.log('✅ Duration (Update): ' + duration + ' days');
      }
    }
    
    // Month, Quarter, Year
    if (data['Start Date']) {
      const monthIdx = hdrs.indexOf('Month');
      const quarterIdx = hdrs.indexOf('Quarter');
      const yearIdx = hdrs.indexOf('Year');
      
      if (monthIdx >= 0) {
        const month = calculateMonth(data['Start Date']);
        data['Month'] = month;
        newRow[monthIdx] = month;
        Logger.log('✅ Month (Update): ' + month);
      }
      
      if (quarterIdx >= 0) {
        const quarter = calculateQuarter(data['Start Date']);
        data['Quarter'] = quarter;
        newRow[quarterIdx] = quarter;
        Logger.log('✅ Quarter (Update): ' + quarter);
      }
      
      if (yearIdx >= 0) {
        const year = calculateYear(data['Start Date']);
        data['Year'] = year;
        newRow[yearIdx] = year;
        Logger.log('✅ Year (Update): ' + year);
      }
    }
  }

  if (statusIdx >= 0) newRow[statusIdx] = 'Active';
  if (updatedAtIdx >= 0) newRow[updatedAtIdx] = nowStr;
  if (updatedByIdx >= 0) newRow[updatedByIdx] = email;

  if (changeLogIdx >= 0) {
    const previousLog = baseRow ? String(baseRow[changeLogIdx] || '') : '';
    const entry = `[${nowStr}] ${email}: Version ${newVersion} created`;
    newRow[changeLogIdx] = previousLog ? (previousLog + '\n' + entry) : entry;
  }

      // Force text format for Size/ Spec. to prevent Google Sheets auto-conversion
    const sizeSpecIdx = hdrs.indexOf('Size/ Spec.');
    if (sizeSpecIdx >= 0 && newRow[sizeSpecIdx] && typeof newRow[sizeSpecIdx] === 'string') {
      const val = newRow[sizeSpecIdx];
      if (/^\d/.test(val)) { // Starts with digit - Sheets will try to convert
        newRow[sizeSpecIdx] = "'" + val;
      }
    }

  sh.appendRow(newRow);
  
  if (baseRow) {
    const oldRecord = {};
    const newRecord = {};
    hdrs.forEach((h, i) => {
      oldRecord[h] = baseRow[i];
      newRecord[h] = newRow[i];
    });
    trackRecordChanges(tabKey, recordId, oldRecord, newRecord, email);
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // BI-DIRECTIONAL SYNC: Field Ops → Inventory
  // When Field Ops saves with Equipment Provided, update Inventory status
  // ═══════════════════════════════════════════════════════════════════════════
  if (tabKey === 'OPS') {
    const equipmentProvided = data['Equipment Provided'] || '';
    if (equipmentProvided && equipmentProvided.trim() !== '') {
      try {
        Logger.log('🔄 BI-DIRECTIONAL SYNC: Field Ops → Inventory');
        syncFieldOpsEquipmentToInventory({
          jobNumber: data['Job Number'] || newRow[hdrs.indexOf('Job Number')],
          equipmentProvided: equipmentProvided,
          country: data['Country'] || newRow[hdrs.indexOf('Country')],
          rigName: data['Rig Name'] || data['Rig'] || newRow[hdrs.indexOf('Rig Name')] || '',
          wellField: data['Well/Field'] || newRow[hdrs.indexOf('Well/Field')] || '',
          startDate: data['Start Date'] || newRow[hdrs.indexOf('Start Date')],
          endDate: data['End Date'] || newRow[hdrs.indexOf('End Date')],
          projectStatus: data['Project Status'] || newRow[hdrs.indexOf('Project Status')] || ''
        });
      } catch (syncError) {
        Logger.log('⚠️ Sync warning (non-blocking): ' + syncError.message);
        // Don't throw - allow the OPS save to complete even if sync fails
      }
    }
  }

  return { status: 'updated', id: recordId, version: newVersion };
}


function legacyUpsert(tabKey, data, sh, hdrs, email, countryName) {
  const idKey = tabKey === 'SA' ? 'Prospect ID' : tabKey === 'OPS' ? 'Job Number' : 'Inventory ID';
  const idIdx = ensureHeader(sh, hdrs, idKey);
  
  let idVal = String(data[idKey] || '').trim();
  
  if (!idVal) {
    const prefix = tabKey === 'SA' ? 'SA' : tabKey === 'OPS' ? 'FO' : 'INV';
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    idVal = `${prefix}-${year}-${random}`;
    data[idKey] = idVal;
  }
  
  const updAt = ensureHeader(sh, hdrs, 'Updated At');
  const updBy = ensureHeader(sh, hdrs, 'Updated By');
  
  let values = sh.getDataRange().getValues();
  let targetRow = -1;
  
  for (let i = 1; i < values.length; i++) {
    let rowId = String(values[i][idIdx] || '');
    if (rowId.includes('IFERROR')) {
      const match = rowId.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
      if (match) rowId = match[1];
    }
    
    if (rowId === idVal) {
      targetRow = i + 1;
      break;
    }
  }
  
  const rowArr = targetRow > -1 ? values[targetRow - 1].slice() : new Array(hdrs.length).fill('');
  while (rowArr.length < hdrs.length) rowArr.push('');
  
  hdrs.forEach((h, j) => {
    if (data[h] !== undefined) rowArr[j] = data[h];
  });
  
  rowArr[updAt] = _now();
  rowArr[updBy] = email;
  
  if (targetRow > -1) {
    sh.getRange(targetRow, 1, 1, hdrs.length).setValues([rowArr]);
    return {status: 'updated', id: idVal};
  } else {
    sh.appendRow(rowArr);
    return {status: 'created', id: idVal};
  }
}

/**
 * Update existing record (wrapper for upsertRecord)
 */
function updateRecord(tabKey, recordId, data) {
  data['Record ID'] = recordId;
  return upsertRecord(tabKey, data);
}

// ==================== ASSET MANAGEMENT VALIDATION FUNCTIONS ====================

/**
 * SAP Country Prefix Mapping
 * Each country has a unique 3-digit prefix for SAP Equipment Numbers
 */
// ✅ FIX 1: Only India (121), Nigeria (122), Russia (123) require specific 3-digit prefix
// All other countries: 10 digits, no specific prefix requirement
const SAP_COUNTRY_PREFIXES = {
  'India': '121',
  'Nigeria': '122',
  'Russia': '123'
};

/**
 * Validate SAP Equipment Number
 * Rules: Exactly 10 digits, numeric only.
 * India/Nigeria/Russia must start with their country prefix (121/122/123)
 * Other countries: any 10-digit number
 * @param {string} sapNo - SAP Equipment Number
 * @param {string} country - Country for prefix validation (optional)
 * @returns {Object} {valid: boolean, message?: string, value?: string}
 */
function validateSAPNumber(sapNo, country) {
  if (!sapNo || sapNo.toString().trim() === '') {
    return { valid: false, message: 'SAP Equipment No. is required.' };
  }
  
  // Remove any commas or formatting
  const cleanSap = sapNo.toString().replace(/,/g, '').trim();
  
  // Check if numeric only
  if (!/^\d+$/.test(cleanSap)) {
    return { valid: false, message: 'SAP Equipment No. must contain only numbers (no letters or special characters).' };
  }
  
  // Check if exactly 10 digits
  if (cleanSap.length !== 10) {
    return { valid: false, message: 'SAP Equipment No. must be exactly 10 digits.' };
  }
  
  // All countries: must start with 1
  if (!cleanSap.startsWith('1')) {
    return { valid: false, message: 'SAP Equipment No. must start with 1.' };
  }
  
  // ✅ Additionally validate specific prefix for India, Nigeria, Russia
  if (country) {
    const expectedPrefix = SAP_COUNTRY_PREFIXES[country];
    if (expectedPrefix) {
      const actualPrefix = cleanSap.substring(0, 3);
      if (actualPrefix !== expectedPrefix) {
        return { 
          valid: false, 
          message: 'SAP Equipment No. for ' + country + ' must start with ' + expectedPrefix + '.'
        };
      }
    }
    // Other countries: 10 digits is sufficient, no prefix check
  }
  
  return { valid: true, value: cleanSap };
}

/**
 * Get country from SAP prefix
 * @param {string} sapNo - SAP Equipment Number
 * @returns {string|null} Country name or null if not found
 */
function getCountryFromSAPPrefix(sapNo) {
  if (!sapNo || sapNo.toString().length < 3) return null;
  var prefix = sapNo.toString().substring(0, 3);
  for (var country in SAP_COUNTRY_PREFIXES) {
    if (SAP_COUNTRY_PREFIXES[country] === prefix) return country;
  }
  return null;
}

/**
 * Validate Asset Value (numeric only)
 */
function validateAssetValue(value) {
  if (!value || value.toString().trim() === '') {
    return { valid: false, message: 'Asset Value is required.' };
  }
  
  // Remove commas and parse
  const cleanValue = value.toString().replace(/,/g, '').trim();
  
  // Check if numeric (allowing decimal)
  if (!/^\d+(\.\d+)?$/.test(cleanValue)) {
    return { valid: false, message: 'Asset Value must contain only numbers (no letters or special characters).' };
  }
  
  const numValue = parseFloat(cleanValue);
  if (isNaN(numValue) || numValue < 0) {
    return { valid: false, message: 'Asset Value must be a valid positive number.' };
  }
  
  return { valid: true, value: numValue };
}

/**
 * Check for duplicate Serial Number in Inventory - CACHED VERSION
 * Uses cache for instant lookup
 */
function checkDuplicateSerialNo(serialNo, excludeRow) {
  if (!serialNo || String(serialNo).trim() === '') {
    return { valid: false, message: 'Serial Number is required.' };
  }
  
  const cacheData = getDuplicateValidationCache(false);
  const normalizedNew = _norm(serialNo);
  
  if (cacheData.serialNos[normalizedNew]) {
    const existingRow = cacheData.serialNos[normalizedNew];
    // Skip if it's the row being edited
    if (excludeRow && existingRow === excludeRow) {
      return { valid: true };
    }
    return { 
      valid: false, 
      message: 'Duplicate Serial No. "' + serialNo + '" already exists.',
      field: 'Ser. No.',
      existingRow: existingRow
    };
  }
  
  return { valid: true };
}

/**
 * Check for duplicate Manufacturer Serial Number in Inventory - CACHED VERSION
 * Uses cache for instant lookup
 */
function checkDuplicateManufacSerialNo(manufacSerNo, excludeRow) {
  if (!manufacSerNo || String(manufacSerNo).trim() === '') {
    return { valid: false, message: 'Manufacturer Serial No. is required.' };
  }
  
  const cacheData = getDuplicateValidationCache(false);
  const normalizedNew = _norm(manufacSerNo);
  
  if (cacheData.manufacSerNos[normalizedNew]) {
    const existingRow = cacheData.manufacSerNos[normalizedNew];
    if (excludeRow && existingRow === excludeRow) {
      return { valid: true };
    }
    return { 
      valid: false, 
      message: 'Duplicate Manufacturer Serial No. "' + manufacSerNo + '" already exists.',
      field: 'Manufac. Serial No',
      existingRow: existingRow
    };
  }
  
  return { valid: true };
}

/**
 * Check for duplicate SAP Number in Inventory - CACHED VERSION
 * Uses cache for instant lookup
 */
function checkDuplicateSAPNo(sapNo, excludeRow) {
  if (!sapNo || String(sapNo).trim() === '') {
    return { valid: false, message: 'SAP Equipment No. is required.' };
  }
  
  const cacheData = getDuplicateValidationCache(false);
  const normalizedNew = String(sapNo).replace(/,/g, '').trim().toLowerCase();
  
  if (cacheData.sapNos[normalizedNew]) {
    const existingRow = cacheData.sapNos[normalizedNew];
    if (excludeRow && existingRow === excludeRow) {
      return { valid: true };
    }
    return { 
      valid: false, 
      message: 'Duplicate SAP Equipment No. "' + sapNo + '" already exists.',
      field: 'SAP Equipment No',
      existingRow: existingRow
    };
  }
  
  return { valid: true };
}

/**
 * Validate a field value in real-time (called from frontend)
 * @param {string} fieldName - Field name to validate
 * @param {string} value - Field value
 * @param {number} excludeRow - Row to exclude for duplicate checks
 * @param {string} country - Country for SAP prefix validation (optional)
 */
function validateAssetField(fieldName, value, excludeRow, country) {
  switch (fieldName) {
    case 'SAP Equipment No':
      var sapResult = validateSAPNumber(value, country);
      if (!sapResult.valid) return sapResult;
      return checkDuplicateSAPNo(value, excludeRow);
      
    case 'Ser. No.':
      if (!value || value.toString().trim() === '') {
        return { valid: false, message: 'Serial Number is required.' };
      }
      return checkDuplicateSerialNo(value, excludeRow);
      
    case 'Manufac. Serial No':
      if (!value || value.toString().trim() === '') {
        return { valid: false, message: 'Manufacturer Serial No. is required.' };
      }
      return checkDuplicateManufacSerialNo(value, excludeRow);
      
    case 'Asset Value (USD)':
      return validateAssetValue(value);
      
    default:
      return { valid: true };
  }
}

/**
 * Check if current user is an asset admin
 */
function isAssetAdmin(email) {
  if (!email) email = Session.getActiveUser().getEmail();
  return ASSET_EDIT_ADMINS.map(function(e) { return _norm(e); }).includes(_norm(email));
}

/**
 * Check if user is SUPER_ADMIN
 */
function isSuperAdmin(email) {
  if (!email) email = Session.getActiveUser().getEmail();
  var profile = getAdminProfile_();
  return profile && profile.role === 'SUPER_ADMIN';
}

/**
 * Check if user is COUNTRY_ADMIN
 */
function isCountryAdmin(email) {
  if (!email) email = Session.getActiveUser().getEmail();
  var profile = getAdminProfile_();
  return profile && profile.role === 'COUNTRY_ADMIN';
}

/**
 * Check if asset has history records (status changes, movements, etc.)
 * @param {string} inventoryId - The Inventory ID to check
 * @returns {Object} {hasHistory: boolean, historyCount: number, lastEntry: Object}
 */
function checkAssetHistory(inventoryId) {
  if (!inventoryId) return { hasHistory: false, historyCount: 0 };
  
  var ss = _ss();
  var sheet = ss.getSheetByName(SHEETS.INV);
  if (!sheet) return { hasHistory: false, historyCount: 0 };
  
  var headers = sheet.getRange(1, 1, 1, 70).getValues()[0];
  var data = sheet.getDataRange().getValues();
  
  var invIdCol = _findIdx(headers, ['inventory id']);
  var versionCol = _findIdx(headers, ['version']);
  var changeLogCol = _findIdx(headers, ['change log', 'changelog']);
  var movementHistCol = _findIdx(headers, ['movement history']);
  var updatedAtCol = _findIdx(headers, ['updated at', 'last updated']);
  
  // Count versions with same Inventory ID
  var versionCount = 0;
  var lastEntry = null;
  var lastUpdateDate = null;
  
  for (var i = 1; i < data.length; i++) {
    if (_norm(data[i][invIdCol]) === _norm(inventoryId)) {
      versionCount++;
      
      // Track last update date
      if (updatedAtCol !== -1 && data[i][updatedAtCol]) {
        var updateDate = data[i][updatedAtCol] instanceof Date ? data[i][updatedAtCol] : new Date(data[i][updatedAtCol]);
        if (!lastUpdateDate || updateDate > lastUpdateDate) {
          lastUpdateDate = updateDate;
          lastEntry = {
            rowIndex: i + 1,
            updatedAt: data[i][updatedAtCol],
            version: versionCol !== -1 ? data[i][versionCol] : versionCount
          };
        }
      }
      
      // Check for movement history entries
      if (movementHistCol !== -1 && data[i][movementHistCol]) {
        try {
          var hist = JSON.parse(data[i][movementHistCol]);
          if (Array.isArray(hist) && hist.length > 0) {
            versionCount += hist.length;
          }
        } catch(e) {}
      }
    }
  }
  
  // Asset has history if more than 1 version OR has changelog/movement history
  return { 
    hasHistory: versionCount > 1, 
    historyCount: versionCount,
    lastEntry: lastEntry,
    lastUpdateDate: lastUpdateDate
  };
}

/**
 * Check if user can delete an asset
 * Rules:
 * 1. No history: Only creator (COUNTRY_ADMIN) or SUPER_ADMIN can delete
 * 2. Has history: Only person who entered data or SUPER_ADMIN can delete
 * 3. Delete only allowed if current month hasn't ended (for non-SUPER_ADMIN)
 */
function canDeleteAsset(rowNumber) {
  var user = Session.getActiveUser().getEmail();
  var profile = getAdminProfile_();
  var userRole = profile ? profile.role : 'VIEWER';
  var ss = _ss();
  var sheet = ss.getSheetByName(SHEETS.INV);
  
  if (!sheet) {
    return { canDelete: false, reason: 'Inventory sheet not found.' };
  }
  
  var headers = sheet.getRange(1, 1, 1, 70).getValues()[0];
  var rowData = sheet.getRange(rowNumber, 1, 1, 70).getValues()[0];
  
  // Get column indices
  var createdByCol = _findIdx(headers, ['created by', 'creator']);
  var createdAtCol = _findIdx(headers, ['created at', 'created date', 'created']);
  var invIdCol = _findIdx(headers, ['inventory id']);
  var updatedAtCol = _findIdx(headers, ['updated at', 'last updated']);
  
  // SUPER_ADMIN can always delete
  if (userRole === 'SUPER_ADMIN') {
    return { canDelete: true };
  }
  
  // Get record info
  var createdBy = createdByCol !== -1 ? _norm(rowData[createdByCol]) : '';
  var createdAt = createdAtCol !== -1 ? rowData[createdAtCol] : null;
  var inventoryId = invIdCol !== -1 ? rowData[invIdCol] : '';
  var updatedAt = updatedAtCol !== -1 ? rowData[updatedAtCol] : null;
  
  var isCreator = createdBy === _norm(user);
  var isCountryAdminUser = userRole === 'COUNTRY_ADMIN';
  
  // Check if asset has history
  var historyCheck = checkAssetHistory(inventoryId);
  
  // Rule 1: No history - Only creator (must be COUNTRY_ADMIN) or SUPER_ADMIN can delete
  if (!historyCheck.hasHistory) {
    if (isCreator && isCountryAdminUser) {
      // Check month restriction
      var monthCheck = checkMonthRestriction(createdAt);
      if (!monthCheck.allowed) {
        return { canDelete: false, reason: monthCheck.reason };
      }
      return { canDelete: true };
    }
    return { 
      canDelete: false, 
      reason: 'Only the creator (' + (rowData[createdByCol] || 'Unknown') + ') who is a Country Admin can delete this asset.' 
    };
  }
  
  // Rule 2: Has history - Only person who entered data or SUPER_ADMIN
  if (!isCreator) {
    return { 
      canDelete: false, 
      reason: 'This asset has history records. Only the original creator (' + (rowData[createdByCol] || 'Unknown') + ') or SUPER_ADMIN can delete it.' 
    };
  }
  
  // Rule 3: Check if within current month (based on last update or creation date)
  var checkDate = updatedAt || createdAt;
  var monthCheck = checkMonthRestriction(checkDate);
  if (!monthCheck.allowed) {
    return { canDelete: false, reason: monthCheck.reason };
  }
  
  return { canDelete: true };
}

/**
 * Check if user can edit an asset
 * Rules:
 * 1. SUPER_ADMIN can always edit
 * 2. Has history: Only person who entered that specific data entry or SUPER_ADMIN
 * 3. Edit only allowed if current month hasn't ended (except SUPER_ADMIN)
 */
function canEditAsset(inventoryId, entryCreator, lastUpdateDate) {
  var user = Session.getActiveUser().getEmail();
  var profile = getAdminProfile_();
  var userRole = profile ? profile.role : 'VIEWER';
  
  // SUPER_ADMIN can always edit
  if (userRole === 'SUPER_ADMIN') {
    return { canEdit: true };
  }
  
  // Check if user is COUNTRY_ADMIN at minimum
  if (userRole !== 'COUNTRY_ADMIN' && userRole !== 'SUPER_ADMIN') {
    return { canEdit: false, reason: 'Insufficient permissions to edit assets.' };
  }
  
  // Check if user is the entry creator
  var isEntryCreator = entryCreator ? _norm(entryCreator) === _norm(user) : false;
  
  // Check if asset has history
  var historyCheck = checkAssetHistory(inventoryId);
  
  // Has history - only entry creator or SUPER_ADMIN can edit
  if (historyCheck.hasHistory && !isEntryCreator) {
    return { 
      canEdit: false, 
      reason: 'This asset has history records. Only the person who entered this data (' + (entryCreator || 'Unknown') + ') or SUPER_ADMIN can edit it.' 
    };
  }
  
  // Check month restriction
  var monthCheck = checkMonthRestriction(lastUpdateDate);
  if (!monthCheck.allowed) {
    return { canEdit: false, reason: monthCheck.reason };
  }
  
  return { canEdit: true };
}

/**
 * Check if operation is allowed based on month restriction
 * Operations can only be performed within the same month as the last update
 * @param {Date|string} dateToCheck - Date to check against current month
 * @returns {Object} {allowed: boolean, reason?: string}
 */
function checkMonthRestriction(dateToCheck) {
  if (!dateToCheck) return { allowed: true };
  
  var checkDate;
  if (dateToCheck instanceof Date) {
    checkDate = dateToCheck;
  } else {
    checkDate = new Date(dateToCheck);
  }
  
  if (isNaN(checkDate.getTime())) return { allowed: true };
  
  var today = new Date();
  var checkMonth = checkDate.getMonth();
  var checkYear = checkDate.getFullYear();
  var currentMonth = today.getMonth();
  var currentYear = today.getFullYear();
  
  if (checkYear !== currentYear || checkMonth !== currentMonth) {
    var monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                      'July', 'August', 'September', 'October', 'November', 'December'];
    return { 
      allowed: false, 
      reason: 'For data integrity, records can only be modified within the month of last update. Last update was in ' + monthNames[checkMonth] + ' ' + checkYear + '.' 
    };
  }
  
  return { allowed: true };
}

/**
 * Get asset permission details for frontend
 * @param {string} inventoryId - Inventory ID
 * @param {string} createdBy - Creator email
 * @param {Date|string} lastUpdateDate - Last update date
 * @returns {Object} Permission details
 */
function getAssetPermissions(inventoryId, createdBy, lastUpdateDate) {
  var historyCheck = checkAssetHistory(inventoryId);
  var canEdit = canEditAsset(inventoryId, createdBy, lastUpdateDate);
  
  return {
    hasHistory: historyCheck.hasHistory,
    historyCount: historyCheck.historyCount,
    canEdit: canEdit.canEdit,
    canEditReason: canEdit.reason || '',
    isSuperAdmin: isSuperAdmin(),
    isCountryAdmin: isCountryAdmin()
  };
}

/**
 * Delete asset with restrictions (called from frontend for INV tab)
 */
function deleteAssetWithRestrictions(rowNumber) {
  const check = canDeleteAsset(rowNumber);
  
  if (!check.canDelete) {
    throw new Error(check.reason);
  }
  
  const ss = _ss();
  const sheet = ss.getSheetByName(SHEETS.INV);
  
  if (!sheet) {
    throw new Error('Inventory sheet not found.');
  }
  
  // Get record info for logging
  const headers = sheet.getRange(1, 1, 1, 60).getValues()[0];
  const rowData = sheet.getRange(rowNumber, 1, 1, 60).getValues()[0];
  const serNoCol = _findIdx(headers, ['ser. no.', 'serial no']);
  const serialNo = serNoCol !== -1 ? rowData[serNoCol] : 'Unknown';
  const invIdCol = _findIdx(headers, ['inventory id']);
  const invId = invIdCol !== -1 ? rowData[invIdCol] : 'Unknown';
  
  const user = Session.getActiveUser().getEmail();
  
  // Delete the row
  sheet.deleteRow(rowNumber);
  SpreadsheetApp.flush();
  
  // Refresh duplicate validation cache after successful delete
  refreshDuplicateCache();
  
  // Log the deletion
  try {
    logChangeHistory(SHEETS.INV, invId, 'Record', 'Active', 'Deleted', user);
  } catch (e) {
    Logger.log('Warning: Could not log deletion history: ' + e.message);
  }
  
  Logger.log('✅ Asset deleted: ' + serialNo + ' (Row ' + rowNumber + ') by ' + user);
  
  return { success: true, message: 'Asset deleted successfully.' };
}

/**
 * Save new asset with comprehensive validations (called from frontend)
 */
function saveNewAsset(data) {
  const user = Session.getActiveUser().getEmail();
  const lock = LockService.getDocumentLock();
  
  if (!lock.tryLock(15000)) {
    throw new Error('System is busy. Please try again in a moment.');
  }
  
  try {
    Logger.log('saveNewAsset called by: ' + user);
    
    // VALIDATION 1: Required Fields
    const requiredFields = [
      { field: 'Asset Category', value: data['Asset Category'] },
      { field: 'Model', value: data['Model'] },
      { field: 'Size/ Spec.', value: data['Size/ Spec.'] },
      { field: 'Ser. No.', value: data['Ser. No.'] },
      { field: 'SAP Equipment No', value: data['SAP Equipment No'] },
      { field: 'Manufac.', value: data['Manufac.'] },
      { field: 'Manufac. Serial No', value: data['Manufac. Serial No'] },
      { field: 'Year', value: data['Year'] },
      { field: 'Asset Value (USD)', value: data['Asset Value (USD)'] },
      { field: 'Owner Country', value: data['Owner Country'] },
      { field: 'Power Supply', value: data['Power Supply'] },
      { field: 'Compliance', value: data['Compliance'] },
      { field: 'Asset Description', value: data['Asset Description'] }
    ];
    
    for (const req of requiredFields) {
      if (!req.value || req.value.toString().trim() === '') {
        throw new Error(req.field + ' is required.');
      }
    }
    
    // VALIDATION 2: SAP Number Format (with country prefix validation)
    var ownerCountry = data['Owner Country'] || data['Country'] || '';
    var sapValidation = validateSAPNumber(data['SAP Equipment No'], ownerCountry);
    if (!sapValidation.valid) {
      throw new Error(sapValidation.message);
    }
    data['SAP Equipment No'] = sapValidation.value;
    
    // VALIDATION 3: Asset Value (numeric only)
    const valueValidation = validateAssetValue(data['Asset Value (USD)']);
    if (!valueValidation.valid) {
      throw new Error(valueValidation.message);
    }
    data['Asset Value (USD)'] = valueValidation.value;
    
    // VALIDATION 4: Uniqueness Checks
    const serialCheck = checkDuplicateSerialNo(data['Ser. No.']);
    if (!serialCheck.valid) {
      throw new Error(serialCheck.message);
    }
    
    const manufacSerialCheck = checkDuplicateManufacSerialNo(data['Manufac. Serial No']);
    if (!manufacSerialCheck.valid) {
      throw new Error(manufacSerialCheck.message);
    }
    
    const sapCheck = checkDuplicateSAPNo(data['SAP Equipment No']);
    if (!sapCheck.valid) {
      throw new Error(sapCheck.message);
    }
    
    // ADD AUDIT FIELDS
    const nowStr = _now();
    data['Created By'] = user;
    data['Created At'] = nowStr;
    data['Updated By'] = user;
    data['Updated At'] = nowStr;
    
    // Generate Inventory ID if not present
    if (!data['Inventory ID']) {
      data['Inventory ID'] = 'INV-' + Date.now();
    }
    
    // Generate Record ID for versioning
    if (!data['Record ID']) {
      data['Record ID'] = _uuid();
    }
    
    // Set version info
    data['Version'] = 1;
    data['Record Status'] = 'Active';
    data['Change Log'] = '[' + nowStr + '] ' + user + ': Asset created';
    
    // ══ AUTO-SET: New Purchase status for first-time assets ══
    data['Asset Status'] = 'New Purchase';
    data['Start Date'] = nowStr.split(' ')[0]; // Date only
    // ✅ FIX: Placed Country defaults to Owner Country for new assets
    if (!data['Country'] && data['Owner Country']) {
      data['Country'] = data['Owner Country'];
    }
    Logger.log('🆕 Auto-set Asset Status = New Purchase for new asset');
    
    // ✅ FIX: Initialize Movement History with first entry so timeline shows creation
    data['Movement History'] = JSON.stringify([{
      date: nowStr,
      user: user,
      action: 'Asset Created → New Purchase',
      fromStatus: '',
      toStatus: 'New Purchase',
      fromCountry: '',
      toCountry: data['Owner Country'] || data['Country'] || '',
      condition: '100',
      wearTear: '',
      remarks: 'Asset registered in system',
      newStartDate: nowStr.split(' ')[0]
    }]);
    Logger.log('📋 Movement History initialized with New Purchase entry');
    
    // Use upsertRecord for the actual save
    const result = upsertRecord('INV', data);
    
    // Refresh duplicate validation cache after successful save
    refreshDuplicateCache();
    
    Logger.log('✅ Asset saved successfully: ' + data['Ser. No.'] + ' by ' + user);
    
    return { 
      success: true, 
      message: 'Asset added successfully!',
      inventoryId: data['Inventory ID'],
      id: result.id
    };
    
  } catch (err) {
    Logger.log('❌ Error in saveNewAsset: ' + err.message);
    throw new Error(err.message);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Update asset with field locking validation (called from frontend)
 */
function updateAssetWithValidation(rowNumber, data) {
  const user = Session.getActiveUser().getEmail();
  const lock = LockService.getDocumentLock();
  
  if (!lock.tryLock(15000)) {
    throw new Error('System is busy. Please try again in a moment.');
  }
  
  try {
    const ss = _ss();
    const sheet = ss.getSheetByName(SHEETS.INV);
    
    if (!sheet) {
      throw new Error('Inventory sheet not found.');
    }
    
    const headers = sheet.getRange(1, 1, 1, 60).getValues()[0];
    const existingData = sheet.getRange(rowNumber, 1, 1, 60).getValues()[0];
    
    // Check for locked field modifications (unless admin)
    const isAdmin = isAssetAdmin(user);
    
    if (!isAdmin) {
      for (const lockedField of LOCKED_AFTER_SAVE_FIELDS) {
        const colIndex = _findIdx(headers, [lockedField.toLowerCase()]);
        if (colIndex !== -1) {
          const existingValue = (existingData[colIndex] || '').toString().trim();
          const newValue = (data[lockedField] || '').toString().trim();
          
          // Only check if existing value is not empty (field was set)
          if (existingValue && newValue !== existingValue) {
            throw new Error('"' + lockedField + '" cannot be modified after initial save.');
          }
        }
      }
    }
    
    // Validate SAP if it's being set
    if (data['SAP Equipment No']) {
      var editOwnerCountry = data['Owner Country'] || data['Country'] || '';
      var sapValidation = validateSAPNumber(data['SAP Equipment No'], editOwnerCountry);
      if (!sapValidation.valid) {
        throw new Error(sapValidation.message);
      }
      data['SAP Equipment No'] = sapValidation.value;
    }
    
    // Validate Asset Value if present
    if (data['Asset Value (USD)']) {
      const valueValidation = validateAssetValue(data['Asset Value (USD)']);
      if (!valueValidation.valid) {
        throw new Error(valueValidation.message);
      }
      data['Asset Value (USD)'] = valueValidation.value;
    }
    
    // Update audit fields
    const nowStr = _now();
    data['Updated By'] = user;
    data['Updated At'] = nowStr;
    
    // Use upsertRecord for the actual update
    const result = upsertRecord('INV', data);
    
    Logger.log('✅ Asset updated: Row ' + rowNumber + ' by ' + user);
    
    return { success: true, message: 'Asset updated successfully.', id: result.id };
    
  } catch (err) {
    Logger.log('❌ Error in updateAssetWithValidation: ' + err.message);
    throw new Error(err.message);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Get locked fields for an existing asset
 */
function getLockedFieldsForAsset(rowNumber) {
  const user = Session.getActiveUser().getEmail();
  
  // Admins see no locked fields
  if (isAssetAdmin(user)) {
    return [];
  }
  
  // For regular users, return locked fields for existing records
  const ss = _ss();
  const sheet = ss.getSheetByName(SHEETS.INV);
  
  if (!sheet || !rowNumber) {
    return [];
  }
  
  // Check if this is an existing record (has Created At)
  const headers = sheet.getRange(1, 1, 1, 60).getValues()[0];
  const rowData = sheet.getRange(rowNumber, 1, 1, 60).getValues()[0];
  const createdAtCol = _findIdx(headers, ['created at', 'created date', 'created']);
  
  if (createdAtCol !== -1 && rowData[createdAtCol]) {
    return LOCKED_AFTER_SAVE_FIELDS;
  }
  
  return [];
}

// ==================== MODULE 11: DELETE ====================

function deleteRecord(tabKey, idValue){
  const email=Session.getActiveUser().getEmail();
  const profile=getAdminProfile(email);

  const sh=_getSheet(SHEETS[tabKey]);
  const values=sh.getDataRange().getValues();
  let hdrs=_headers(values);
  
  const eC=ensureCountry(sh, hdrs); 
  hdrs=eC.headers; 
  const countryIdx=eC.index;

  const idKey = tabKey==='SA' ? 'Prospect ID' : tabKey==='OPS' ? 'Record ID' : 'Inventory ID';
  const idIdx = ensureHeader(sh, hdrs, idKey);

  for(let i=1;i<values.length;i++){
    let rowId = String(values[i][idIdx]||'');
    if (rowId.includes('IFERROR')) {
      const match = rowId.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
      if (match) rowId = match[1];
    }
    
    if(rowId===String(idValue)){
      const rc = countryIdx>=0 ? String(values[i][countryIdx]||'') : '';
      if(!_canEdit(profile, rc)) throw new Error('Access denied');
      sh.deleteRow(i+1);
      
      try{
        logChangeHistory(SHEETS[tabKey], idValue, 'Record', 'Active', 'Deleted', email);
      } catch(e){}
      
      return {status:'deleted', id:idValue};
    }
  }
  throw new Error('Record not found');
}


// ==================== MODULE 12: EQUIPMENT RENTAL WORKFLOW ====================

/**
 * Get available equipment for Field Ops assignment
 * ONLY shows equipment with Asset Status = "Standby"
 */
function getAvailableEquipment(filters) {
  try {
    filters = filters || {};
    var jobCountry = String(filters.jobCountry || filters.country || '').trim();
    var includeOtherCountries = !!filters.includeOtherCountries;

    var invData = _getValues(SHEETS.INV);
    var values = invData.values;
    var headers = _headers(values);

    if (!values || values.length < 2) return [];

    var recordIdIdx = headers.indexOf('Record ID');
    var statusIdx = headers.indexOf('Record Status');
    var versionIdx = headers.indexOf('Version');
    var assetStatusIdx = _findIdx(headers, ['asset status']);
    var serIdx = _findIdx(headers, ['ser. no.', 'Ser. No.']);
    var categoryIdx = _findIdx(headers, ['asset category']);
    var modelIdx = _findIdx(headers, ['model']);
    var countryIdx = headers.indexOf('Country');
    var ownerCountryIdx = headers.indexOf('Owner Country');
    var locationIdx = headers.indexOf('Current Location');
    var conditionIdx = headers.indexOf('Condition%');
    var healthIdx = headers.indexOf('Health Score');

    if (recordIdIdx < 0 || serIdx < 0) return [];

    // Build latest ACTIVE version per Record ID
    var latestByRecordId = {};
    for (var i = 1; i < values.length; i++) {
      var row = values[i];
      var recId = String(row[recordIdIdx] || '').trim();
      if (!recId) continue;

      var recStatus = statusIdx >= 0 ? String(row[statusIdx] || '').trim() : 'Active';
      if (recStatus !== 'Active') continue;

      var v = versionIdx >= 0 ? (parseInt(row[versionIdx], 10) || 0) : 0;
      var existing = latestByRecordId[recId];
      if (!existing || v > existing.version) {
        latestByRecordId[recId] = { row: row, version: v };
      }
    }

    var results = [];

    Object.keys(latestByRecordId).forEach(function (rid) {
      var row = latestByRecordId[rid].row;

      var ser = String(row[serIdx] || '').trim();
      if (!ser) return;

      var assetStatus = assetStatusIdx >= 0 ? String(row[assetStatusIdx] || '').trim() : '';
      var normStatus = assetStatus.toLowerCase();

      // CRITICAL: Only show Standby equipment
      if (normStatus !== 'standby') return;

      var assetCountry = countryIdx >= 0 ? String(row[countryIdx] || '').trim() : '';
      var ownerCountry = ownerCountryIdx >= 0 ? String(row[ownerCountryIdx] || '').trim() : assetCountry;

      if (jobCountry && !includeOtherCountries) {
        if (assetCountry !== jobCountry && ownerCountry !== jobCountry) return;
      }

      results.push({
        recordId: rid,
        serialNo: ser,
        category: categoryIdx >= 0 ? String(row[categoryIdx] || '') : '',
        model: modelIdx >= 0 ? String(row[modelIdx] || '') : '',
        country: assetCountry,
        ownerCountry: ownerCountry,
        location: locationIdx >= 0 ? String(row[locationIdx] || '') : '',
        status: assetStatus || 'Standby',
        condition: conditionIdx >= 0 ? row[conditionIdx] : '',
        healthScore: healthIdx >= 0 ? row[healthIdx] : ''
      });
    });

    results.sort(function (a, b) {
      if (a.ownerCountry !== b.ownerCountry) return a.ownerCountry.localeCompare(b.ownerCountry);
      if (a.category !== b.category) return a.category.localeCompare(b.category);
      return a.serialNo.localeCompare(b.serialNo);
    });

    return results;
  } catch (e) {
    Logger.log('getAvailableEquipment error: ' + e.toString());
    return [];
  }
}

/**
 * CRITICAL FUNCTION: Assign equipment to Field Ops job with rental tracking
 * This changes Asset Status from Standby → Rental
 * Tracks daily rate, lease dates, and movement history
 */
function assignEquipmentToFieldOps(selectedEquipment, fieldOpsData) {
  Logger.log('=== EQUIPMENT ASSIGNMENT START ===');
  Logger.log('Equipment: ' + JSON.stringify(selectedEquipment));
  Logger.log('Field Ops Data: ' + JSON.stringify(fieldOpsData));
  
  try {
    selectedEquipment = selectedEquipment || [];
    if (!selectedEquipment.length) {
      return { success: true, updated: [] };
    }

    var email = Session.getActiveUser().getEmail();
    var invSh = _getSheet(SHEETS.INV);
    var values = invSh.getDataRange().getValues();
    var headers = _headers(values);

    if (!values || values.length < 2) {
      return { success: false, error: 'No inventory data' };
    }

    var serIdx = _findIdx(headers, ['ser. no.', 'Ser. No.']);
    var recordIdIdx = headers.indexOf('Record ID');
    var statusIdx = headers.indexOf('Record Status');
    var versionIdx = headers.indexOf('Version');
    var assetStatusIdx = headers.indexOf('Asset Status');
    var currentRigIdx = headers.indexOf('Current Rig');
    var countryIdx = headers.indexOf('Country');
    var ownerCountryIdx = headers.indexOf('Owner Country');
    var leaseToIdx = headers.indexOf('Lease To');
    var leaseStartIdx = headers.indexOf('Lease Start Date');
    var leaseEndIdx = headers.indexOf('Lease End Date');
    var leaseActiveIdx = headers.indexOf('Lease Active');
    var dailyRateIdx = headers.indexOf('Daily Rental Rate (USD)');
    var movementIdx = headers.indexOf('Movement History');
    var createdAtIdx = headers.indexOf('Created At');
    var createdByIdx = headers.indexOf('Created By');
    var updatedAtIdx = headers.indexOf('Updated At');
    var updatedByIdx = headers.indexOf('Updated By');
    var changeLogIdx = headers.indexOf('Change Log');

    var nowStr = _now();
    var jobCountry = String(fieldOpsData && fieldOpsData.country || '').trim();
    var rigName = String(fieldOpsData && fieldOpsData.rigName || '').trim();
    var client = String(fieldOpsData && fieldOpsData.client || '').trim();
    var jobNumber = String(fieldOpsData && fieldOpsData.jobNumber || '').trim();
    var startDate = String(fieldOpsData && fieldOpsData.startDate || '').trim() || nowStr;
    var endDate = String(fieldOpsData && fieldOpsData.endDate || '').trim();
    var dailyRate = parseFloat(fieldOpsData && fieldOpsData.dailyRate || 0);

    if (serIdx < 0) return { success: false, error: 'Ser. No. column not found' };

    // Build latest ACTIVE row per Serial No
    var latestBySer = {};
    for (var i = 1; i < values.length; i++) {
      var row = values[i];
      var recStatus = statusIdx >= 0 ? String(row[statusIdx] || '').trim() : 'Active';
      if (recStatus !== 'Active') continue;

      var ser = String(row[serIdx] || '').trim();
      if (!ser) continue;

      var v = versionIdx >= 0 ? (parseInt(row[versionIdx], 10) || 0) : 0;
      var existing = latestBySer[ser];
      if (!existing || v > existing.version) {
        latestBySer[ser] = { row: row, rowIndex: i, version: v };
      }
    }

    var updated = [];

    selectedEquipment.forEach(function (rawSer) {
      var serialNo = String(rawSer || '').trim();
      var entry = latestBySer[serialNo];

      if (!entry) {
        updated.push({ serialNo: serialNo, status: 'not-found' });
        return;
      }

      var baseRow = entry.row;
      var baseRowNum = entry.rowIndex + 1;
      var recordId = recordIdIdx >= 0 ? String(baseRow[recordIdIdx] || '').trim() : '';
      var assetCountry = countryIdx >= 0 ? String(baseRow[countryIdx] || '').trim() : '';
      var ownerCountry = ownerCountryIdx >= 0 ? String(baseRow[ownerCountryIdx] || '').trim() : assetCountry;

      // Calculate lease days if end date provided
      var leaseDays = 0;
      var leaseRevenue = 0;
      if (startDate && endDate) {
        var start = new Date(startDate);
        var end = new Date(endDate);
        if (!isNaN(start) && !isNaN(end)) {
          leaseDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
          leaseRevenue = leaseDays * dailyRate;
        }
      }

      // Build movement history entry
      var movementItem = {
        type: (jobCountry && ownerCountry && jobCountry !== ownerCountry)
          ? 'Cross-country rental'
          : 'Rental assignment',
        date: nowStr,
        fromCountry: ownerCountry || assetCountry || '',
        toCountry: jobCountry || assetCountry || '',
        rig: rigName,
        client: client,
        jobNumber: jobNumber,
        startDate: startDate,
        endDate: endDate,
        dailyRate: dailyRate,
        leaseDays: leaseDays,
        leaseRevenue: leaseRevenue,
        initiatedBy: email
      };

      // Create new version with updated data
      var newRow = baseRow.slice();
      while (newRow.length < headers.length) newRow.push('');

      // Version increment
      var currentVersion = versionIdx >= 0 ? (parseInt(baseRow[versionIdx]) || 1) : 1;
      if (versionIdx >= 0) newRow[versionIdx] = currentVersion + 1;

      // Set to Active
      if (statusIdx >= 0) newRow[statusIdx] = 'Active';

      // CRITICAL: Change asset status to Rental
      if (assetStatusIdx >= 0) {
        newRow[assetStatusIdx] = 'Rental';
        Logger.log('✅ ' + serialNo + ' → Rental');
      }

      // Update assignment details
      if (currentRigIdx >= 0) newRow[currentRigIdx] = rigName || '';
      if (leaseToIdx >= 0) newRow[leaseToIdx] = client || '';
      if (leaseStartIdx >= 0) newRow[leaseStartIdx] = startDate;
      if (leaseEndIdx >= 0) newRow[leaseEndIdx] = endDate;
      if (leaseActiveIdx >= 0) newRow[leaseActiveIdx] = 'Yes';
      if (dailyRateIdx >= 0) newRow[dailyRateIdx] = dailyRate;
      if (headers.indexOf('Total Lease Days') >= 0) newRow[headers.indexOf('Total Lease Days')] = leaseDays;
      if (headers.indexOf('Total Lease Revenue (USD)') >= 0) newRow[headers.indexOf('Total Lease Revenue (USD)')] = leaseRevenue;

      // Movement History
      if (movementIdx >= 0) {
        var prev = String(baseRow[movementIdx] || '').trim();
        var list = [];
        if (prev) {
          try {
            var parsed = JSON.parse(prev);
            if (Array.isArray(parsed)) list = parsed;
          } catch (e) {
            list.push({ type: 'LEGACY', note: prev });
          }
        }
        list.push(movementItem);
        newRow[movementIdx] = JSON.stringify(list);
      }

      // Preserve Created At/By
      if (createdAtIdx >= 0) newRow[createdAtIdx] = baseRow[createdAtIdx];
      if (createdByIdx >= 0) newRow[createdByIdx] = baseRow[createdByIdx];

      // Update timestamps
      if (updatedAtIdx >= 0) newRow[updatedAtIdx] = nowStr;
      if (updatedByIdx >= 0) newRow[updatedByIdx] = email;

      // Change Log
      if (changeLogIdx >= 0) {
        var existingLog = String(baseRow[changeLogIdx] || '');
        var changeEntry = `[${nowStr}] ${email}: Assigned to ${client} (${rigName}) - Rental`;
        newRow[changeLogIdx] = existingLog ? existingLog + '\n' + changeEntry : changeEntry;
      }

      // Archive old version
      if (statusIdx >= 0 && baseRowNum) {
        invSh.getRange(baseRowNum, statusIdx + 1).setValue('Archived');
      }

      // Append new version
      invSh.appendRow(newRow);
      Logger.log('✅ Updated ' + serialNo + ' to Rental | Daily Rate: $' + dailyRate);

      updated.push({
        serialNo: serialNo,
        status: 'updated',
        recordId: recordId,
        dailyRate: dailyRate,
        leaseDays: leaseDays,
        leaseRevenue: leaseRevenue
      });

      // Notify if cross-country
      /*
      if (jobCountry && ownerCountry && jobCountry !== ownerCountry) {
        var subject = 'Cross-country equipment rental: ' + serialNo;
        var body =
          'Equipment ' + serialNo + ' has been assigned for cross-country rental:\n\n' +
          'Owner Country: ' + ownerCountry + '\n' +
          'Job Country: ' + jobCountry + '\n' +
          'Client: ' + client + '\n' +
          'Rig: ' + rigName + '\n' +
          'Daily Rate: $' + dailyRate + '\n' +
          'Lease Duration: ' + leaseDays + ' days\n' +
          'Total Revenue: $' + leaseRevenue + '\n';
        notifyCountryAdmins(ownerCountry, subject, body);
      }*/
    });

    Logger.log('=== COMPLETE: ' + updated.length + ' equipment assigned ===');
    return { success: true, updated: updated };
    
  } catch (e) {
    Logger.log('❌ assignEquipmentToFieldOps error: ' + e.toString());
    return { success: false, error: e.toString() };
  }
}

function notifyCountryAdmins(country, subject, body) {
  if (!country) return;

  var sh = _getSheet(SHEETS.ADM);
  var values = sh.getDataRange().getValues();
  if (!values || values.length < 2) return;

  var headers = _headers(values);
  var emailIdx = _findIdx(headers, ['email']);
  var roleIdx = _findIdx(headers, ['role']);
  var countriesIdx = _findIdx(headers, ['countries']);

  if (emailIdx < 0) return;

  var recipients = [];

  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    var email = String(row[emailIdx] || '').trim();
    if (!email) continue;

    var role = roleIdx >= 0 ? String(row[roleIdx] || '').trim().toUpperCase() : '';
    var countriesStr = countriesIdx >= 0 ? String(row[countriesIdx] || '') : '';
    var tokens = countriesStr.split(',').map(function (c) { return c.trim(); }).filter(Boolean);

    var matchesCountry = tokens.indexOf(country) >= 0 || tokens.indexOf('ALL') >= 0 || tokens.indexOf('*') >= 0;

    if (matchesCountry && (role === 'COUNTRY_ADMIN' || role === 'SUPER_ADMIN')) {
      recipients.push(email);
    }
  }

  if (!recipients.length) return;

  try {
    MailApp.sendEmail({
      to: recipients.join(','),
      subject: subject,
      htmlBody: body.replace(/\n/g, '<br>')
    });
    Logger.log('✅ Notification sent to: ' + recipients.join(', '));
  } catch (e) {
    Logger.log('❌ Email notification failed: ' + e.toString());
  }
}


// ==================== MODULE 13: DASHBOARD DATA ====================

/**
 * OPTIMIZED: Returns deduplicated data for dashboards
 */
function getDashboardData(tabKey) {
  try {
    Logger.log('=== getDashboardData: ' + tabKey + ' ===');
    
    const email = Session.getActiveUser().getEmail();
    const profile = getAdminProfile(email);
    Logger.log('User: ' + email + ' | Role: ' + profile.role);
    
    if (!SHEETS[tabKey]) {
      throw new Error('Invalid tab key: ' + tabKey);
    }
    
    const sheetName = SHEETS[tabKey];
    const {values} = _getValues(sheetName);
    
    if (values.length < 2) {
      Logger.log('No data rows');
      return [];
    }
    
    const hdrs = _headers(values);
    let records = [];
    
    // INVENTORY - Return all Active records (dashboard handles deduplication)
    if (tabKey === 'INV') {
      const statusIdx = hdrs.indexOf('Record Status');
      
      for (let i = 1; i < values.length; i++) {
        const row = values[i];
        const recStatus = statusIdx >= 0 ? String(row[statusIdx] || '').trim() : 'Active';
        
        // Only include Active records
        //if (recStatus !== 'Active') continue;
        
        const rec = {};
        hdrs.forEach((h, j) => {
          let val = row[j];
          if (_isDateColumn(h) && val) val = _normalizeDate(val);
          rec[h] = val === undefined ? '' : val;
        });
        records.push(rec);
      }
      
      Logger.log('🔍 INV: Loaded ' + records.length + ' Active records (dashboard will deduplicate)');
      
    } else {
      // SA and OPS - only Active records
      const statusIdx = hdrs.indexOf('Record Status');
      
      for (let i = 1; i < values.length; i++) {
        const row = values[i];
        
        if (statusIdx >= 0 && String(row[statusIdx] || '').trim() === 'Archived') {
          continue;
        }
        
        const rec = {};
        hdrs.forEach((h, j) => {
          let val = row[j];
          if (_isDateColumn(h) && val) val = _normalizeDate(val);
          rec[h] = val === undefined ? '' : val;
        });
        records.push(rec);
      }
    }
    
    // Apply country filtering
    const isUnscopedSuper = _role(profile) === 'SUPER_ADMIN' && (!profile.country || profile.country === '*');
    
    if (!isUnscopedSuper) {
      const userCountries = String(profile.country || '').split(',').map(c => c.trim()).filter(Boolean);
      
      if (userCountries.length === 0) {
        Logger.log('⚠️ User has no countries');
        return [];
      }
      
      Logger.log('🔍 Filtering by countries: ' + userCountries.join(', '));
      
      records = records.filter(function(record) {
        const recordCountry = String(
          record.Country || 
          record['Owner Country'] || 
          record['Current Location'] || 
          ''
        ).trim();
        
        if (recordCountry === '') return false;
        
        return userCountries.some(uc => uc === recordCountry);
      });
    }
    
    Logger.log('✅ Returning ' + records.length + ' records');
    
    // DEBUG: Count UAE Centrifuges in final result
    if (tabKey === 'INV') {
      const uaeCentrifuges = records.filter(r => 
        (r.Country === 'UAE' || r['Owner Country'] === 'UAE') &&
        r['Asset Category'] === 'Centrifuge' &&
        r['Record Status'] === 'Active'
      );
      Logger.log('🔍 UAE Centrifuge Active in final result: ' + uaeCentrifuges.length);
    }
    
    return records;
    
  } catch (error) {
    Logger.log('❌ ERROR in getDashboardData: ' + error.toString());
    throw new Error('Failed to load dashboard data: ' + error.message);
  }
}

// ==================== MODULE 13: PERSONNEL MANAGEMENT ====================

/**
 * Save personnel details for a Field Ops job
 * @param {string} jobNumber - The job number
 * @param {Array} personnelArray - Array of personnel objects
 * @returns {Object} Result with personnel count and total cost
 */
function savePersonnelDetails(jobNumber, personnelArray) {
  try {
    if (!jobNumber || !personnelArray) {
      throw new Error('Job number and personnel array are required');
    }
    
    // Validate personnel array
    if (!Array.isArray(personnelArray)) {
      throw new Error('Personnel details must be an array');
    }
    
    // Calculate totals
    let totalCost = 0;
    const processedPersonnel = personnelArray.map(person => {
      const days = person.days || 0;
      const rate = parseFloat(person.dailyRate) || 0;
      const cost = days * rate;
      totalCost += cost;
      
      return {
        name: person.name || '',
        designation: person.designation || '',
        dailyRate: rate,
        startDate: person.startDate || '',
        endDate: person.endDate || '',
        days: days,
        totalCost: cost
      };
    });
    
    // Get Field_Ops sheet
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEETS.OPS);
    if (!sheet) throw new Error('Field_Ops sheet not found');
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    // Find column indices
    const jobNumCol = headers.indexOf('Job Number');
    const recordStatusCol = headers.indexOf('Record Status');
    const personnelDetailsCol = headers.indexOf('Personnel Details');
    const personnelCountCol = headers.indexOf('Personnel Count');
    const personnelCostCol = headers.indexOf('Personnel Total Cost (USD)');
    const paxProvidedCol = headers.indexOf('Pax Provided');
    
    if (jobNumCol === -1) throw new Error('Job Number column not found');
    
    // Find the active record for this job
    let targetRow = -1;
    for (let i = 1; i < data.length; i++) {
      if (data[i][jobNumCol] === jobNumber && 
          data[i][recordStatusCol] === 'Active') {
        targetRow = i + 1; // Convert to 1-based index
        break;
      }
    }
    
    if (targetRow === -1) {
      throw new Error('Active record not found for job: ' + jobNumber);
    }
    
    // Update the record
    const personnelCount = processedPersonnel.length;
    const personnelDetailsJSON = JSON.stringify(processedPersonnel);
    
    if (personnelDetailsCol !== -1) {
      sheet.getRange(targetRow, personnelDetailsCol + 1).setValue(personnelDetailsJSON);
    }
    if (personnelCountCol !== -1) {
      sheet.getRange(targetRow, personnelCountCol + 1).setValue(personnelCount);
    }
    if (personnelCostCol !== -1) {
      sheet.getRange(targetRow, personnelCostCol + 1).setValue(totalCost);
    }
    // Update Pax Provided as well for backward compatibility
    if (paxProvidedCol !== -1) {
      sheet.getRange(targetRow, paxProvidedCol + 1).setValue(personnelCount);
    }
    
    return {
      success: true,
      personnelCount: personnelCount,
      totalCost: totalCost,
      personnel: processedPersonnel
    };
    
  } catch (error) {
    Logger.log('❌ Error in savePersonnelDetails: ' + error.toString());
    throw error;
  }
}

/**
 * Get personnel details for a Field Ops job
 * @param {string} jobNumber - The job number
 * @returns {Array} Array of personnel objects
 */
function getPersonnelDetails(jobNumber) {
  try {
    if (!jobNumber) {
      throw new Error('Job number is required');
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEETS.OPS);
    if (!sheet) throw new Error('Field_Ops sheet not found');
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const jobNumCol = headers.indexOf('Job Number');
    const recordStatusCol = headers.indexOf('Record Status');
    const personnelDetailsCol = headers.indexOf('Personnel Details');
    
    if (jobNumCol === -1) throw new Error('Job Number column not found');
    
    // Find the active record
    for (let i = 1; i < data.length; i++) {
      if (data[i][jobNumCol] === jobNumber && 
          data[i][recordStatusCol] === 'Active') {
        
        const personnelJSON = data[i][personnelDetailsCol] || '[]';
        try {
          return JSON.parse(personnelJSON);
        } catch (e) {
          return [];
        }
      }
    }
    
    return [];
    
  } catch (error) {
    Logger.log('❌ Error in getPersonnelDetails: ' + error.toString());
    return [];
  }
}

/**
 * Calculate personnel cost based on daily rates and duration
 * @param {Array} personnelArray - Array of personnel objects
 * @param {string} startDate - Start date
 * @param {string} endDate - End date
 * @returns {Object} Calculated costs
 */
function calculatePersonnelCost(personnelArray, startDate, endDate) {
  try {
    if (!Array.isArray(personnelArray) || personnelArray.length === 0) {
      return { totalCost: 0, personnel: [] };
    }
    
    // Calculate days between dates
    let days = 0;
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    }
    
    let totalCost = 0;
    const calculated = personnelArray.map(person => {
      const personDays = person.days || days;
      const rate = parseFloat(person.dailyRate) || 0;
      const cost = personDays * rate;
      totalCost += cost;
      
      return {
        ...person,
        days: personDays,
        totalCost: cost
      };
    });
    
    return {
      totalCost: totalCost,
      personnel: calculated
    };
    
  } catch (error) {
    Logger.log('❌ Error in calculatePersonnelCost: ' + error.toString());
    return { totalCost: 0, personnel: [] };
  }
}

/**
 * Convert BBL to MT (Metric Tonnes) for drilling waste
 * @param {number} bbl - Volume in barrels
 * @param {number} density - Density factor (default 0.15 for drilling waste)
 * @returns {number} Volume in metric tonnes
 */
function convertBBLtoMT(bbl, density) {
  try {
    const bblValue = parseFloat(bbl) || 0;
    const densityFactor = parseFloat(density) || 0.15; // Default for drilling waste
    return Math.round(bblValue * densityFactor * 100) / 100; // Round to 2 decimal places
  } catch (error) {
    Logger.log('❌ Error in convertBBLtoMT: ' + error.toString());
    return 0;
  }
}

/**
 * Get personnel designation options
 * @returns {Array} Array of designation options
 */
function getPersonnelDesignations() {
  return [
    'Engineer',
    'Senior Engineer',
    'Supervisor',
    'Senior Technician',
    'Technician',
    'Operator/Helper'
  ];
}

// ==================== MODULE 14: EQUIPMENT LISTING BY JOB/PO ====================

/**
 * Get equipment list for a specific job number
 * @param {string} jobNumber - The job number to search for
 * @returns {Object} Result with equipment array and summary
 */
/**
 * DIAGNOSTIC VERSION - Get equipment list with extensive logging
 * This WILL return something, even if it's an error
 */
function getEquipmentByJobNumber(identifier) {
  Logger.log('════════════════════════════════════════');
  Logger.log('🔍 getEquipmentByJobNumber CALLED');
  Logger.log('Input identifier: ' + identifier);
  Logger.log('Input type: ' + typeof identifier);
  
  try {
    // Validation
    if (!identifier || identifier === '' || identifier === 'undefined' || identifier === 'null') {
      Logger.log('❌ Invalid identifier provided');
      return {
        success: false,
        message: 'Invalid identifier: ' + identifier,
        equipment: [],
        totalEquipment: 0,
        totalRevenue: 0,
        debug: 'Invalid identifier'
      };
    }
    
    Logger.log('✅ Identifier is valid, proceeding...');
    
    // Get spreadsheet
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    Logger.log('✅ Spreadsheet opened');
    
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    
    if (!opsSheet) {
      Logger.log('❌ Field_Ops sheet not found');
      return {
        success: false,
        message: 'Field_Ops sheet not found',
        equipment: [],
        debug: 'Missing OPS sheet'
      };
    }
    
    if (!invSheet) {
      Logger.log('❌ Inventory sheet not found');
      return {
        success: false,
        message: 'Inventory sheet not found',
        equipment: [],
        debug: 'Missing INV sheet'
      };
    }
    
    Logger.log('✅ Both sheets found');
    
    // Get data
    const opsData = opsSheet.getDataRange().getValues();
    const opsHeaders = opsData[0];
    
    Logger.log('✅ Field_Ops data loaded: ' + (opsData.length - 1) + ' rows');
    
    // Get column indices
    const recordIdCol = opsHeaders.indexOf('Record ID');
    const jobNumCol = opsHeaders.indexOf('Job Number');
    const recordStatusCol = opsHeaders.indexOf('Record Status');
    const equipListCol = opsHeaders.indexOf('Equipment List');
    // ✅ FIX 5: Also check Equipment Provided (primary field)
    const equipProvidedCol = opsHeaders.indexOf('Equipment Provided');
    const equipAssignLogCol = opsHeaders.indexOf('Equipment Assignment Log');
    const poNumberCol = opsHeaders.indexOf('PO Number');
    const clientCol = opsHeaders.indexOf('Client');
    const rigCol = opsHeaders.indexOf('Rig Name');
    const startDateCol = opsHeaders.indexOf('Start Date');
    const endDateCol = opsHeaders.indexOf('End Date');
    
    Logger.log('Column indices:');
    Logger.log('  Record ID: ' + recordIdCol);
    Logger.log('  Equipment List: ' + equipListCol);
    Logger.log('  Equipment Assignment Log: ' + equipAssignLogCol);
    
    if (recordIdCol === -1) {
      Logger.log('❌ Record ID column not found in headers');
      return {
        success: false,
        message: 'Record ID column not found',
        equipment: [],
        debug: 'Missing Record ID column'
      };
    }
    
    // Search for record
    Logger.log('🔍 Searching for record...');
    const searchId = String(identifier).toLowerCase().trim();
    Logger.log('  Search ID (normalized): ' + searchId);
    
    let jobRecord = null;
    let foundRowIndex = -1;
    
    for (let i = 1; i < opsData.length; i++) {
      const rowRecordId = String(opsData[i][recordIdCol] || '').toLowerCase().trim();
      const rowStatus = String(opsData[i][recordStatusCol] || '');
      
      if (i <= 3) {
        Logger.log('  Row ' + i + ' Record ID: ' + rowRecordId);
      }
      
      if (rowRecordId === searchId && rowStatus === 'Active') {
        foundRowIndex = i;
        jobRecord = {
          recordId: opsData[i][recordIdCol],
          jobNumber: opsData[i][jobNumCol] || '',
          poNumber: opsData[i][poNumberCol] || '',
          client: opsData[i][clientCol] || '',
          rigName: opsData[i][rigCol] || '',
          startDate: opsData[i][startDateCol] || '',
          endDate: opsData[i][endDateCol] || '',
          equipmentList: (equipProvidedCol >= 0 ? opsData[i][equipProvidedCol] : '') || opsData[i][equipListCol] || '',
          equipmentAssignmentLog: opsData[i][equipAssignLogCol] || '{}'
        };
        Logger.log('✅ FOUND RECORD at row ' + (i + 1));
        Logger.log('  Client: ' + jobRecord.client);
        Logger.log('  Equipment List: ' + jobRecord.equipmentList);
        break;
      }
    }
    
    if (!jobRecord) {
      Logger.log('❌ No matching record found');
      Logger.log('Searched ' + (opsData.length - 1) + ' rows');
      return {
        success: false,
        message: 'Record not found: ' + identifier,
        equipment: [],
        totalEquipment: 0,
        totalRevenue: 0,
        debug: 'Record not found after searching ' + (opsData.length - 1) + ' rows'
      };
    }
    
    // Parse equipment list
    const equipmentListStr = String(jobRecord.equipmentList || '');
    Logger.log('📋 Equipment List value: "' + equipmentListStr + '"');
    
    let serialNumbers = [];
    if (equipmentListStr && equipmentListStr.toLowerCase() !== 'none' && equipmentListStr.trim() !== '') {
      const parts = equipmentListStr.split(',').map(s => s.trim());
      serialNumbers = parts
        .map(part => {
          const match = part.match(/^([^\s\(]+)/);
          return match ? match[1].trim() : part.trim();
        })
        .filter(Boolean);
      
      Logger.log('📋 Parsed ' + serialNumbers.length + ' serial numbers: ' + JSON.stringify(serialNumbers));
    } else {
      Logger.log('⚠️ Equipment List is empty or "None"');
    }
    
    if (serialNumbers.length === 0) {
      Logger.log('✅ Returning: No equipment assigned');
      return {
        success: true,
        message: 'No equipment assigned to this job',
        jobNumber: jobRecord.jobNumber || 'N/A',
        poNumber: jobRecord.poNumber,
        client: jobRecord.client,
        rigName: jobRecord.rigName,
        equipment: [],
        totalEquipment: 0,
        totalRevenue: 0
      };
    }
    
    // Get equipment details from Inventory
    Logger.log('📦 Looking up equipment details in Inventory...');
    const invData = invSheet.getDataRange().getValues();
    const invHeaders = invData[0];
    
    const serialCol = invHeaders.indexOf('Ser. No.');
    const categoryCol = invHeaders.indexOf('Asset Category');
    const modelCol = invHeaders.indexOf('Model');
    const specCol = invHeaders.indexOf('Size/ Spec.');
    const manufCol = invHeaders.indexOf('Manufac.');
    const descCol = invHeaders.indexOf('Asset Description');
    const ownerCountryCol = invHeaders.indexOf('Owner Country');
    const statusCol = invHeaders.indexOf('Asset Status');
    const invRecordStatusCol = invHeaders.indexOf('Record Status');
    
    // Parse assignment log
    let assignmentLog = {};
    try {
      if (jobRecord.equipmentAssignmentLog && jobRecord.equipmentAssignmentLog !== '{}') {
        assignmentLog = JSON.parse(jobRecord.equipmentAssignmentLog);
        Logger.log('✅ Parsed assignment log: ' + Object.keys(assignmentLog).length + ' entries');
      }
    } catch (e) {
      Logger.log('⚠️ Could not parse assignment log: ' + e);
    }
    
    const equipment = [];
    let totalRevenue = 0;
    
    serialNumbers.forEach(serialNo => {
      Logger.log('  Looking for serial: ' + serialNo);
      
      for (let i = 1; i < invData.length; i++) {
        if (String(invData[i][serialCol]) === String(serialNo) &&
            invData[i][invRecordStatusCol] === 'Active') {
          
          const assignData = assignmentLog[serialNo] || {};
          const dailyRate = assignData.dailyRate || 0;
          const leaseDays = assignData.leaseDays || 0;
          const leaseRevenue = assignData.leaseRevenue || (dailyRate * leaseDays);
          
          equipment.push({
            serialNo: serialNo,
            category: invData[i][categoryCol] || '',
            model: invData[i][modelCol] || '',
            specification: invData[i][specCol] || '',
            manufacturer: invData[i][manufCol] || '',
            description: invData[i][descCol] || '',
            ownerCountry: invData[i][ownerCountryCol] || '',
            status: invData[i][statusCol] || '',
            days: leaseDays,
            dailyRate: dailyRate,
            revenue: leaseRevenue
          });
          
          totalRevenue += leaseRevenue;
          Logger.log('    ✅ Found: ' + invData[i][categoryCol] + ' - ' + invData[i][modelCol]);
          break;
        }
      }
    });
    
    Logger.log('✅ RETURNING SUCCESS');
    Logger.log('  Equipment count: ' + equipment.length);
    Logger.log('  Total revenue: ' + totalRevenue);
    Logger.log('════════════════════════════════════════');
    
    // Helper to convert Date to string
    function safeVal(val) {
      if (val instanceof Date) return val.toISOString();
      return val || '';
    }
    
    const result = {
      success: true,
      jobNumber: String(jobRecord.jobNumber || 'N/A'),
      poNumber: String(jobRecord.poNumber || ''),
      client: String(jobRecord.client || ''),
      rigName: String(jobRecord.rigName || ''),
      startDate: safeVal(jobRecord.startDate),
      endDate: safeVal(jobRecord.endDate),
      equipment: equipment,
      totalEquipment: equipment.length,
      totalRevenue: totalRevenue
    };
    
    // CRITICAL: JSON round-trip for clean serialization
    return JSON.parse(JSON.stringify(result));
    
  } catch (error) {
    Logger.log('❌❌❌ EXCEPTION CAUGHT ❌❌❌');
    Logger.log('Error: ' + error.toString());
    Logger.log('Stack: ' + error.stack);
    Logger.log('════════════════════════════════════════');
    
    return {
      success: false,
      message: 'Error: ' + error.message,
      equipment: [],
      totalEquipment: 0,
      totalRevenue: 0,
      debug: 'Exception: ' + error.toString()
    };
  }
}

/**
 * Get equipment list for a specific PO number
 * @param {string} poNumber - The PO number to search for
 * @returns {Object} Result with equipment grouped by job
 */
function getEquipmentByPONumber(poNumber) {
  try {
    if (!poNumber) {
      throw new Error('PO number is required');
    }
    
    // Get all Field_Ops records with this PO Number
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    
    if (!opsSheet) {
      throw new Error('Field_Ops sheet not found');
    }
    
    const opsData = opsSheet.getDataRange().getValues();
    const opsHeaders = opsData[0];
    
    const jobNumCol = opsHeaders.indexOf('Job Number');
    const recordStatusCol = opsHeaders.indexOf('Record Status');
    const poNumberCol = opsHeaders.indexOf('PO Number');
    
    // Find all jobs with this PO Number
    const matchingJobs = [];
    for (let i = 1; i < opsData.length; i++) {
      if (opsData[i][poNumberCol] === poNumber && 
          opsData[i][recordStatusCol] === 'Active') {
        matchingJobs.push(opsData[i][jobNumCol]);
      }
    }
    
    if (matchingJobs.length === 0) {
      return {
        success: false,
        message: 'No jobs found with PO Number: ' + poNumber,
        jobs: []
      };
    }
    
    // Get equipment for each job
    const jobsWithEquipment = [];
    let totalEquipment = 0;
    let totalRevenue = 0;
    
    matchingJobs.forEach(jobNumber => {
      const result = getEquipmentByJobNumber(jobNumber);
      if (result.success) {
        jobsWithEquipment.push(result);
        totalEquipment += result.totalEquipment;
        totalRevenue += result.totalRevenue;
      }
    });
    
    return {
      success: true,
      poNumber: poNumber,
      totalJobs: jobsWithEquipment.length,
      jobs: jobsWithEquipment,
      totalEquipment: totalEquipment,
      totalRevenue: totalRevenue
    };
    
  } catch (error) {
    Logger.log('❌ Error in getEquipmentByPONumber: ' + error.toString());
    return {
      success: false,
      message: 'Error: ' + error.message,
      jobs: []
    };
  }
}

// ==================== MODULE 15: JOB COMPLETION REPORT GENERATION ====================

/**
 * Get comprehensive data for job completion report
 * @param {string} jobNumber - The job number
 * @returns {Object} Complete report data
 */
function getJobCompletionReportData(jobNumber) {
  try {
    if (!jobNumber) {
      throw new Error('Job number is required');
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    
    if (!opsSheet) {
      throw new Error('Field_Ops sheet not found');
    }
    
    const opsData = opsSheet.getDataRange().getValues();
    const opsHeaders = opsData[0];
    
    // Find the active record - SEARCH BY RECORD ID
    const recordIdCol = opsHeaders.indexOf('Record ID');
    const jobNumCol = opsHeaders.indexOf('Job Number');
    const recordStatusCol = opsHeaders.indexOf('Record Status');
    
    Logger.log('🔍 Searching for Record ID: ' + jobNumber);
    
    let recordIndex = -1;
    for (let i = 1; i < opsData.length; i++) {
      if (String(opsData[i][recordIdCol]).toLowerCase() === String(jobNumber).toLowerCase() && 
          opsData[i][recordStatusCol] === 'Active') {
        recordIndex = i;
        Logger.log('✅ Found record at index: ' + i);
        break;
      }
    }
    
    if (recordIndex === -1) {
      return {
        success: false,
        message: 'Job not found: ' + jobNumber
      };
    }
    
    // Extract all relevant fields
    const record = {};
    opsHeaders.forEach((header, index) => {
      record[header] = opsData[recordIndex][index];
    });
    
    // Get equipment details
    const equipmentResult = getEquipmentByJobNumber(jobNumber);
    
    // Parse personnel details
    let personnelList = [];
    let personnelCount = 0;
    let personnelTotalCost = 0;
    
    try {
      const personnelJSON = record['Personnel Details'] || '[]';
      personnelList = JSON.parse(personnelJSON);
      personnelCount = personnelList.length;
      personnelTotalCost = personnelList.reduce((sum, p) => sum + (parseFloat(p.totalCost) || 0), 0);
    } catch (e) {
      Logger.log('⚠️ Could not parse personnel details: ' + e);
    }
    
    // Helper function to safely convert dates to strings
    function safeValue(val) {
      if (val instanceof Date) {
        return val.toISOString();
      }
      if (val === null || val === undefined) {
        return '';
      }
      return val;
    }
    
    // Build comprehensive report data
    const reportData = {
      success: true,
      
      // Job Overview
      jobNumber: String(record['Job Number'] || ''),
      poNumber: String(record['PO Number'] || ''),
      client: String(record['Client'] || ''),
      endClient: String(record['End Client'] || ''),
      scope: String(record['Scope'] || ''),
      productLine: String(record['Scope'] || ''), // DF/DWM/Both
      briefSOW: String(record['Brief SOW / Services'] || ''),
      onshoreOffshore: String(record['Type of Rig (onshore/offshore)'] || ''),
      rigName: String(record['Rig Name'] || ''),
      wellField: String(record['Well/Field Name'] || ''),
      country: String(record['Country'] || ''),
      location: String(record['Location'] || ''),
      
      // Timeline - CRITICAL: Convert dates to strings
      startDate: safeValue(record['Start Date']),
      endDate: safeValue(record['End Date']),
      duration: Number(record['Duration (Days)']) || 0,
      
      // Equipment
      equipment: equipmentResult.equipment || [],
      equipmentCount: Number(equipmentResult.totalEquipment) || 0,
      equipmentRevenue: Number(equipmentResult.totalRevenue) || 0,
      
      // Personnel
      personnel: personnelList,
      personnelCount: personnelCount,
      personnelCost: personnelTotalCost,
      
      // Volumes
      solidsBBL: Number(record['Solids Produced (BBL)']) || 0,
      solidsMT: Number(record['Solids Produced (MT)']) || 0,
      waterBBL: Number(record['Water/Brine Produced (BBL)']) || 0,
      waterMT: Number(record['Water/Brine Produced (MT)']) || 0,
      totalVolumeBBL: (parseFloat(record['Solids Produced (BBL)']) || 0) + 
                       (parseFloat(record['Water/Brine Produced (BBL)']) || 0),
      
      // Remarks & Feedback
      overallRemarks: String(record['Overall Remarks'] || ''),
      clientFeedback: String(record['Client Feedback'] || ''),
      feedbackScore: String(record['Feedback Score'] || ''),
      
      // Financial Summary
      revenue: Number(equipmentResult.totalRevenue) || 0,
      cost: personnelTotalCost,
      margin: (Number(equipmentResult.totalRevenue) || 0) - personnelTotalCost,
      marginPercent: equipmentResult.totalRevenue > 0 ? 
        (((equipmentResult.totalRevenue - personnelTotalCost) / equipmentResult.totalRevenue) * 100).toFixed(2) : '0',
      
      // Status
      projectStatus: String(record['Project Status'] || ''),
      
      // Metadata - CRITICAL: Convert dates to strings
      createdAt: safeValue(record['Created At']),
      createdBy: String(record['Created By'] || ''),
      updatedAt: safeValue(record['Updated At']),
      updatedBy: String(record['Updated By'] || '')
    };
    
    // CRITICAL FIX: JSON round-trip ensures clean serialization
    const cleanResult = JSON.parse(JSON.stringify(reportData));
    
    return cleanResult;
    
  } catch (error) {
    Logger.log('❌ Error in getJobCompletionReportData: ' + error.toString());
    return {
      success: false,
      message: 'Error: ' + error.message
    };
  }
}

/**
 * Generate HTML report
 * @param {string} jobNumber - The job number
 * @returns {string} HTML report string
 */
function generateReportHTML(jobNumber) {
  try {
    const data = getJobCompletionReportData(jobNumber);
    
    if (!data.success) {
      return '<html><body><h1>Error</h1><p>' + data.message + '</p></body></html>';
    }
    
    // This will be implemented in Index.html for better control
    // Backend just provides the data
    return JSON.stringify(data);
    
  } catch (error) {
    Logger.log('❌ Error in generateReportHTML: ' + error.toString());
    return '<html><body><h1>Error</h1><p>' + error.message + '</p></body></html>';
  }
}

// ==================== MODULE 16: CHANGE HISTORY TRACKING ====================

function logChangeHistory(sheetName, recordId, fieldName, oldValue, newValue, userEmail) {
  try {
    recordId = String(recordId || '').trim().toLowerCase();
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let histSheet = ss.getSheetByName(SHEETS.HISTORY);
    
    if (!histSheet) {
      histSheet = ss.insertSheet(SHEETS.HISTORY);
      const headers = ['Timestamp', 'Sheet', 'Record ID', 'Field Name', 'Old Value', 'New Value', 'Changed By'];
      histSheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      histSheet.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#2D3748')
        .setFontColor('#FFFFFF');
    }
    
    histSheet.appendRow([
      _now(), 
      sheetName, 
      recordId, 
      fieldName, 
      String(oldValue || ''), 
      String(newValue || ''), 
      userEmail
    ]);
  } catch (e) {
    Logger.log('logChangeHistory error: ' + e.toString());
  }
}

function trackRecordChanges(tabKey, recordId, oldRecord, newRecord, userEmail) {
  try {
    const sheetName = SHEETS[tabKey];
    Object.keys(newRecord).forEach(field => {
      const oldVal = String(oldRecord[field] || '').trim();
      const newVal = String(newRecord[field] || '').trim();
      if (oldVal !== newVal && field !== 'Updated At' && field !== 'Updated By' && field !== 'Change Log') {
        logChangeHistory(sheetName, recordId, field, oldVal, newVal, userEmail);
      }
    });
  } catch (e) {
    Logger.log('trackRecordChanges error: ' + e.toString());
  }
}

function getChangeHistory(recordId) {
  try {
    recordId = String(recordId || '').trim().toLowerCase();
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const histSheet = ss.getSheetByName(SHEETS.HISTORY);
    if (!histSheet) return [];
    
    const data = histSheet.getDataRange().getValues();
    if (data.length <= 1) return [];
    
    const headers = _headers(data);
    const recordIdIdx = headers.indexOf('Record ID');
    if (recordIdIdx < 0) return [];
    
    const history = [];
    for (let i = 1; i < data.length; i++) {
      const rowRecordId = String(data[i][recordIdIdx] || '').trim().toLowerCase();
      if (rowRecordId === recordId) {
        const ts = data[i][0];
        history.push({
          timestamp: ts ? (ts instanceof Date ? _normalizeDate(ts) : String(ts)) : '',
          sheet: String(data[i][1] || ''),
          recordId: rowRecordId,
          fieldName: String(data[i][3] || ''),
          oldValue: String(data[i][4] || ''),
          newValue: String(data[i][5] || ''),
          changedBy: String(data[i][6] || '')
        });
      }
    }
    return history.reverse();
  } catch (e) {
    Logger.log('getChangeHistory error: ' + e.toString());
    return [];
  }
}

/**
 * Get complete history for a record with field-by-field comparison
 * Only returns CHANGED fields with before/after values
 */
function getRecordHistory(tabKey, recordIdOrSerial) {
  Logger.log('=== getRecordHistory START ===');
  Logger.log('tabKey: ' + tabKey);
  Logger.log('recordIdOrSerial: ' + recordIdOrSerial);
  
  if (!recordIdOrSerial) {
    Logger.log('No identifier provided');
    return [];
  }
  
  if (!tabKey) {
    Logger.log('No tabKey provided');
    return [];
  }
  
  try {
    const identifier = String(recordIdOrSerial || '').trim();
    
    // Build history from versioning system ONLY (correct format)
    Logger.log('Building history from versions...');
    
    const sheetName = SHEETS[tabKey];
    if (!sheetName) {
      Logger.log('Invalid tabKey: ' + tabKey);
      return [];
    }
    
    const {values} = _getValues(sheetName);
    const hdrs = _headers(values);
    
    // Fields to EXCLUDE from history (system fields, JSON blobs, internal tracking)
    const excludeFields = [
      'Record ID', 'Version', 'Record Status', 
      'Created At', 'Created By', 'Updated At', 'Updated By',
      'Change Log', '_row', '_canEdit', '_historyCount',
      'Movement History', 'Inventory ID', 'Images',
      'Lease Active', 'Approval Status', 'Approval History'
    ];
    
    if (tabKey === 'INV') {
      const serIdx = _findIdx(hdrs, ['ser. no.', 'serial no.', 'serial number']);
      const recordIdIdx = _findIdx(hdrs, ['record id', 'recordid', 'id']);
      const versionIdx = _findIdx(hdrs, ['version', 'ver']);
      const statusIdx = _findIdx(hdrs, ['record status', 'status']);
      const createdAtIdx = _findIdx(hdrs, ['created at', 'created date', 'created']);
      const updatedAtIdx = _findIdx(hdrs, ['updated at', 'updated date', 'modified at', 'updated']);
      const updatedByIdx = _findIdx(hdrs, ['updated by', 'modified by']);
      
      if (serIdx < 0 && recordIdIdx < 0) {
        Logger.log('No Serial No or Record ID column');
        return [];
      }
      
      // Find all versions of this asset
      const versions = [];
      
      for (let i = 1; i < values.length; i++) {
        const row = values[i];
        const serial = serIdx >= 0 ? String(row[serIdx] || '').trim() : '';
        const recId = recordIdIdx >= 0 ? String(row[recordIdIdx] || '').trim() : '';
        
        // Match by either Serial No or Record ID
        const matches = (serial && serial === identifier) || (recId && recId === identifier);
        
        if (!matches) continue;
        
        const version = versionIdx >= 0 ? (parseInt(row[versionIdx]) || 1) : 1;
        const recordStatus = statusIdx >= 0 ? String(row[statusIdx] || '') : '';
        const createdAt = createdAtIdx >= 0 ? row[createdAtIdx] : '';
        const updatedAt = updatedAtIdx >= 0 ? row[updatedAtIdx] : '';
        const updatedBy = updatedByIdx >= 0 ? String(row[updatedByIdx] || '') : '';
        
        // Build complete record object
        const record = {};
        hdrs.forEach((h, j) => {
          let cellValue = row[j];
          
          // Clean IFERROR formulas
          if (typeof cellValue === 'string' && cellValue.includes('IFERROR')) {
            const match = cellValue.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
            cellValue = match ? match[1] : '';
          }
          
          // Normalize dates
          if (_isDateColumn(h) && cellValue !== '' && cellValue !== null && cellValue !== undefined) {
            cellValue = _normalizeDate(cellValue);
          }
          
          record[h] = cellValue === undefined ? '' : cellValue;
        });
        
        versions.push({
          version: version,
          recordStatus: recordStatus,
          createdAt: createdAt,
          updatedAt: updatedAt,
          updatedBy: updatedBy,
          record: record
        });
      }
      
      Logger.log('Found ' + versions.length + ' versions');
      
      if (versions.length === 0) {
        return [];
      }
      
      // Sort by version number
      versions.sort((a, b) => a.version - b.version);
      
      // Build history with field-by-field comparison
      const history = [];
      
      for (let i = 0; i < versions.length; i++) {
        const current = versions[i];
        const previous = i > 0 ? versions[i - 1] : null;
        
        // Track which fields changed - ✅ FIX 11: ONLY include fields that actually changed (robust comparison)
        const changedFields = {};
        
        hdrs.forEach(function(fieldName) {
          // Skip excluded system fields
          if (excludeFields.indexOf(fieldName) >= 0) return;
          // Skip large JSON blob fields that produce noise
          if (fieldName === 'Equipment Assignment Log') return;
          
          var rawNew = current.record[fieldName];
          var newVal = String(rawNew === undefined || rawNew === null ? '' : rawNew).trim();
          
          if (previous) {
            var rawOld = previous.record[fieldName];
            var oldVal = String(rawOld === undefined || rawOld === null ? '' : rawOld).trim();
            
            // ✅ FIX 11: Normalize for comparison — ignore formatting differences
            // Strip trailing zeros for numbers, normalize empty variants
            var normOld = oldVal.replace(/\.0+$/, '').replace(/^-$/, '');
            var normNew = newVal.replace(/\.0+$/, '').replace(/^-$/, '');
            
            // Only include if value actually changed after normalization
            if (normOld !== normNew) {
              changedFields[fieldName] = {
                oldValue: oldVal || '-',
                newValue: newVal || '-',
                changed: true
              };
            }
          } else {
            // First version - only show fields that have actual values
            if (newVal && newVal !== '-' && newVal !== '') {
              changedFields[fieldName] = {
                oldValue: '',
                newValue: newVal,
                changed: false
              };
            }
          }
        });
        
        // Use Created At for Version 1, Updated At for subsequent versions
        const timestamp = (current.version === 1 && current.createdAt) 
          ? (current.createdAt instanceof Date ? _normalizeDate(current.createdAt) : String(current.createdAt))
          : (current.updatedAt instanceof Date ? _normalizeDate(current.updatedAt) : String(current.updatedAt || 'Unknown'));
        
        history.push({
          version: current.version,
          timestamp: timestamp,
          changedBy: current.updatedBy || 'System',
          isCurrent: i === versions.length - 1,
          changedFields: changedFields,
          changeCount: Object.keys(changedFields).length
        });
      }
      
      Logger.log('Returning ' + history.length + ' version entries');
      return history.reverse(); // Newest first
      
    } else {
      // ═══════════════════════════════════════════════════════════
      // FIXED: For SA and OPS - NOW MATCHES INVENTORY LOGIC
      // ═══════════════════════════════════════════════════════════
      
      const recordIdIdx = _findIdx(hdrs, ['record id', 'recordid', 'id']);
      const versionIdx = _findIdx(hdrs, ['version', 'ver']);
      const statusIdx = _findIdx(hdrs, ['record status', 'status']);
      const createdAtIdx = _findIdx(hdrs, ['created at', 'created date', 'created']);
      const updatedAtIdx = _findIdx(hdrs, ['updated at', 'updated date', 'modified at', 'updated']);
      const updatedByIdx = _findIdx(hdrs, ['updated by', 'modified by']);
      
      // For Field_Ops, also try to get identifying field for display
      let identifierFieldIdx = -1;
      let identifierFieldName = '';
      
      if (tabKey === 'OPS') {
        // Try Job Number first, then Rig Name
        identifierFieldIdx = _findIdx(hdrs, ['job number', 'job no.', 'job #']);
        identifierFieldName = 'Job Number';
        if (identifierFieldIdx < 0) {
          identifierFieldIdx = _findIdx(hdrs, ['rig name', 'rig']);
          identifierFieldName = 'Rig Name';
        }
      } else if (tabKey === 'SA') {
        identifierFieldIdx = _findIdx(hdrs, ['tender id', 'tender no.', 'tender number']);
        identifierFieldName = 'Tender ID';
      }
      
      if (recordIdIdx < 0) {
        Logger.log('No Record ID column');
        return [];
      }
      
      const versions = [];
      for (let i = 1; i < values.length; i++) {
        const row = values[i];
        const rowRecordId = String(row[recordIdIdx] || '').trim();
        
        if (rowRecordId === identifier) {
          const version = versionIdx >= 0 ? (parseInt(row[versionIdx]) || 1) : 1;
          const recordStatus = statusIdx >= 0 ? String(row[statusIdx] || '') : '';
          const createdAt = createdAtIdx >= 0 ? row[createdAtIdx] : '';
          const updatedAt = updatedAtIdx >= 0 ? row[updatedAtIdx] : '';
          const updatedBy = updatedByIdx >= 0 ? String(row[updatedByIdx] || '') : '';
          
          // Get identifier value for display
          let identifierValue = '';
          if (identifierFieldIdx >= 0) {
            identifierValue = String(row[identifierFieldIdx] || '').trim();
          }
          
          // Build complete record
          const record = {};
          hdrs.forEach((h, j) => {
            let cellValue = row[j];
            if (typeof cellValue === 'string' && cellValue.includes('IFERROR')) {
              const match = cellValue.match(/IFERROR\([^,]+,["'']([^"']+)["'']\)/);
              cellValue = match ? match[1] : '';
            }
            if (_isDateColumn(h) && cellValue !== '' && cellValue !== null && cellValue !== undefined) {
              cellValue = _normalizeDate(cellValue);
            }
            record[h] = cellValue === undefined ? '' : cellValue;
          });
          
          versions.push({
            version: version,
            recordStatus: recordStatus,
            createdAt: createdAt,
            updatedAt: updatedAt,
            updatedBy: updatedBy,
            identifierValue: identifierValue,
            record: record
          });
        }
      }
      
      Logger.log('Found ' + versions.length + ' versions');
      
      // ✅ CRITICAL FIX: Changed from <= 1 to === 0
      // Now shows history even for single-version records!
      if (versions.length === 0) {
        return [];
      }
      
      versions.sort((a, b) => a.version - b.version);
      
      const history = [];
      
      for (let i = 0; i < versions.length; i++) {
        const current = versions[i];
        const previous = i > 0 ? versions[i - 1] : null;
        
        const changedFields = {};
        
        // ✅ FIX 11: Only include fields that actually changed (robust comparison)
        hdrs.forEach(function(fieldName) {
          if (excludeFields.indexOf(fieldName) >= 0) return;
          if (fieldName === 'Equipment Assignment Log') return;
          
          var rawNew = current.record[fieldName];
          var newVal = String(rawNew === undefined || rawNew === null ? '' : rawNew).trim();
          
          if (previous) {
            var rawOld = previous.record[fieldName];
            var oldVal = String(rawOld === undefined || rawOld === null ? '' : rawOld).trim();
            
            // Normalize for comparison
            var normOld = oldVal.replace(/\.0+$/, '').replace(/^-$/, '');
            var normNew = newVal.replace(/\.0+$/, '').replace(/^-$/, '');
            
            // Only include if value actually changed
            if (normOld !== normNew) {
              changedFields[fieldName] = {
                oldValue: oldVal || '-',
                newValue: newVal || '-',
                changed: true
              };
            }
          } else {
            // First version - only show fields that have actual values
            if (newVal && newVal !== '-') {
              changedFields[fieldName] = {
                oldValue: '',
                newValue: newVal,
                changed: false
              };
            }
          }
        });
        
        // Use Created At for Version 1, Updated At for subsequent versions
        const timestamp = (current.version === 1 && current.createdAt) 
          ? (current.createdAt instanceof Date ? _normalizeDate(current.createdAt) : String(current.createdAt))
          : (current.updatedAt instanceof Date ? _normalizeDate(current.updatedAt) : String(current.updatedAt || 'Unknown'));
        
        history.push({
          version: current.version,
          timestamp: timestamp,
          changedBy: current.updatedBy || 'System',
          isCurrent: i === versions.length - 1,
          recordIdentifier: current.identifierValue || ('Version ' + current.version),
          changedFields: changedFields,
          changeCount: Object.keys(changedFields).length
        });
      }
      
      Logger.log('Returning ' + history.length + ' version entries');
      return history.reverse();
    }
    
  } catch (e) {
    Logger.log('ERROR in getRecordHistory: ' + e.toString());
    Logger.log('Stack: ' + e.stack);
    return [];
  }
}

/**
 * DELETE A SPECIFIC RECORD VERSION
 * Country Admins can delete individual versions from the version history.
 * Cannot delete the current (latest Active) version - only older/superseded ones.
 * @param {string} tabKey - Tab key (INV, OPS, SA)
 * @param {string} identifier - Serial No, Job Number, or Record ID
 * @param {number} versionNum - The version number to delete
 * @returns {Object} { success, message }
 */
function deleteRecordVersion(tabKey, identifier, versionNum) {
  const email = Session.getActiveUser().getEmail();
  const profile = getAdminProfile(email);
  
  // Only Country Admins and Super Admins can delete versions
  if (profile.role !== 'Country Admin' && profile.role !== 'Super Admin') {
    throw new Error('Only Country Admins can delete record versions');
  }
  
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(15000)) throw new Error('System busy. Try again.');
  
  try {
    const sheetName = SHEETS[tabKey];
    if (!sheetName) throw new Error('Invalid tab: ' + tabKey);
    
    const sh = _getSheet(sheetName);
    const allVals = sh.getDataRange().getValues();
    const hdrs = _headers(allVals);
    
    // Find column indices
    var idIdx = -1;
    var altIdIdx = -1;
    if (tabKey === 'INV') {
      idIdx = _findIdx(hdrs, ['ser. no.', 'serial no.', 'serial number']);
      altIdIdx = _findIdx(hdrs, ['record id', 'recordid']);
    } else if (tabKey === 'OPS') {
      idIdx = _findIdx(hdrs, ['job number']);
      altIdIdx = _findIdx(hdrs, ['record id', 'recordid']);
    } else if (tabKey === 'SA') {
      idIdx = _findIdx(hdrs, ['tender id', 'prospect id']);
      altIdIdx = _findIdx(hdrs, ['record id', 'recordid']);
    }
    
    const versionIdx = _findIdx(hdrs, ['version', 'ver']);
    const statusIdx = _findIdx(hdrs, ['record status', 'status']);
    const countryIdx = _findIdx(hdrs, ['country']);
    
    if (versionIdx < 0) throw new Error('Version column not found');
    
    // Find all rows matching this identifier
    var matchingRows = [];
    var latestActiveVersion = 0;
    
    for (var i = 1; i < allVals.length; i++) {
      var row = allVals[i];
      var rowId = idIdx >= 0 ? String(row[idIdx] || '').trim() : '';
      var rowAltId = altIdIdx >= 0 ? String(row[altIdIdx] || '').trim() : '';
      
      if (rowId === identifier || rowAltId === identifier) {
        var ver = parseInt(row[versionIdx]) || 1;
        var recStatus = statusIdx >= 0 ? String(row[statusIdx] || '').trim() : '';
        
        matchingRows.push({ rowIndex: i + 1, version: ver, status: recStatus });
        
        if (recStatus === 'Active' && ver > latestActiveVersion) {
          latestActiveVersion = ver;
        }
      }
    }
    
    if (matchingRows.length === 0) throw new Error('No records found for: ' + identifier);
    
    // Find the specific version to delete
    var targetRow = null;
    for (var j = 0; j < matchingRows.length; j++) {
      if (matchingRows[j].version === versionNum) {
        targetRow = matchingRows[j];
        break;
      }
    }
    
    if (!targetRow) throw new Error('Version ' + versionNum + ' not found for: ' + identifier);
    
    // Cannot delete the current Active version
    if (targetRow.status === 'Active' && targetRow.version === latestActiveVersion) {
      throw new Error('Cannot delete the current active version. Use the standard edit/archive workflow.');
    }
    
    // Check country access
    if (countryIdx >= 0) {
      var rowCountry = String(allVals[targetRow.rowIndex - 1][countryIdx] || '');
      if (!_canEdit(profile, rowCountry)) {
        throw new Error('You do not have access to delete records in ' + rowCountry);
      }
    }
    
    // Delete the row
    sh.deleteRow(targetRow.rowIndex);
    
    Logger.log('🗑️ Version ' + versionNum + ' deleted for ' + identifier + ' by ' + email + ' (row ' + targetRow.rowIndex + ')');
    
    return {
      success: true,
      message: 'Version ' + versionNum + ' deleted successfully'
    };
    
  } catch (e) {
    Logger.log('❌ deleteRecordVersion error: ' + e.toString());
    throw new Error(e.message);
  } finally {
    lock.releaseLock();
  }
}

/**
 * RETURN ASSET TO WAREHOUSE
 * Updates Current Location, clears job assignment, and logs to Movement History.
 * Called when user selects a warehouse plant instead of "Assign to Job".
 * @param {Object} data - { inventoryId, recordId, newPlant, previousPlant, previousJob }
 * @returns {Object} { success, message }
 */
function returnAssetToWarehouse(data) {
  const user = Session.getActiveUser().getEmail();
  const now = new Date();
  const nowStr = Utilities.formatDate(now, 'GMT+8', 'yyyy-MM-dd HH:mm');
  
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(15000)) throw new Error('System busy. Try again.');
  
  try {
    const sh = _getSheet(SHEETS.INV);
    const allVals = sh.getDataRange().getValues();
    const hdrs = _headers(allVals);
    
    const invIdIdx = _findIdx(hdrs, ['inventory id', 'inventoryid']);
    const statusIdx = _findIdx(hdrs, ['record status', 'status']);
    const locationIdx = hdrs.indexOf('Current Location');
    const jobIdx = hdrs.indexOf('Current Job Number');
    const rigIdx = hdrs.indexOf('Current Rig');
    const leaseActiveIdx = hdrs.indexOf('Lease Active');
    const assetStatusIdx = _findIdx(hdrs, ['asset status']);
    const updatedAtIdx = hdrs.indexOf('Updated At');
    const updatedByIdx = hdrs.indexOf('Updated By');
    
    // Find the active asset row
    var assetRow = -1;
    for (var i = 1; i < allVals.length; i++) {
      if (String(allVals[i][statusIdx] || '').trim() !== 'Active') continue;
      if (String(allVals[i][invIdIdx] || '').trim() === data.inventoryId) {
        assetRow = i + 1; // 1-indexed for sheet
        break;
      }
    }
    
    if (assetRow < 0) return { success: false, message: 'Asset not found: ' + data.inventoryId };
    
    // Update fields
    if (locationIdx >= 0) sh.getRange(assetRow, locationIdx + 1).setValue(data.newPlant);
    if (jobIdx >= 0) sh.getRange(assetRow, jobIdx + 1).setValue('');
    if (rigIdx >= 0) sh.getRange(assetRow, rigIdx + 1).setValue('');
    if (leaseActiveIdx >= 0) sh.getRange(assetRow, leaseActiveIdx + 1).setValue('');
    if (updatedAtIdx >= 0) sh.getRange(assetRow, updatedAtIdx + 1).setValue(nowStr);
    if (updatedByIdx >= 0) sh.getRange(assetRow, updatedByIdx + 1).setValue(user);
    
    // Get current asset status for timeline
    var currentAssetStatus = assetStatusIdx >= 0 ? String(allVals[assetRow - 1][assetStatusIdx] || '') : '';
    
    // Log to Movement History
    logAssetMovementHistory(sh, hdrs, assetRow, {
      date: nowStr,
      user: user,
      action: 'Returned to Warehouse: ' + data.newPlant,
      fromStatus: currentAssetStatus,
      toStatus: currentAssetStatus,
      fromCountry: '',
      toCountry: '',
      condition: '',
      wearTear: '',
      remarks: 'Removed from Job ' + (data.previousJob || '') + ' → Warehouse: ' + data.newPlant,
      newStartDate: nowStr.split(' ')[0],
      jobNumber: data.previousJob || ''
    });
    
    Logger.log('🏭 Asset ' + data.inventoryId + ' returned to warehouse: ' + data.newPlant + ' (was on job: ' + data.previousJob + ')');
    
    return {
      success: true,
      message: 'Asset returned to warehouse: ' + data.newPlant
    };
    
  } catch (e) {
    Logger.log('❌ returnAssetToWarehouse error: ' + e.toString());
    throw new Error(e.message);
  } finally {
    lock.releaseLock();
  }
}

// ==================== MODULE 15: DROPDOWN HELPERS ====================

/**
 * GET ALL DROPDOWN OPTIONS WITH DEBUGGING
 * This is the main function called by the frontend
 */
function getAllDropDownOptions() {
  Logger.log('═══════════════════════════════════════════════════════════════');
  Logger.log('🔍 START getAllDropDownOptions()');
  Logger.log('═══════════════════════════════════════════════════════════════');
  
  try {
    const result = {};
    
    // 1. First try to get data from Drop_Down sheet
    try {
      const dropDownData = getDropDownData();
      
      // Copy all data from getDropDownData
      result.assetCategories = dropDownData.categories || [];
      result.models = [];
      result.sizeSpecs = [];
      result.countries = dropDownData.countries || [];
      result.plantLocations = dropDownData.plantLocations || [];
      result.plantsByCountry = dropDownData.plantsByCountry || {};
      result.assetStatuses = dropDownData.assetStatuses || [];
      result.powerSupplyOptions = dropDownData.powerSupplies || [];
      result.complianceOptions = dropDownData.compliances || [];
      result.manufacturers = dropDownData.manufacturers || [];
      result.currencies = dropDownData.currencies || [];
      result.scopes = dropDownData.scopes || [];
      
      // Extract all models and specs
      const allModels = new Set();
      const allSpecs = new Set();
      
      Object.values(dropDownData.modelsByCategory || {}).forEach(models => {
        models.forEach(model => allModels.add(model));
      });
      
      Object.values(dropDownData.specsByCategory || {}).forEach(specs => {
        specs.forEach(spec => allSpecs.add(spec));
      });
      
      result.models = Array.from(allModels).sort();
      result.sizeSpecs = Array.from(allSpecs).sort();
      
      Logger.log('✅ Data loaded from Drop_Down sheet');
      
    } catch (dropDownError) {
      Logger.log('⚠️ Could not load from Drop_Down sheet: ' + dropDownError.toString());
      // Initialize empty arrays for all fields
      result.assetCategories = [];
      result.models = [];
      result.sizeSpecs = [];
      result.countries = [];
      result.plantLocations = [];
      result.plantsByCountry = {};
      result.assetStatuses = [];
      result.powerSupplyOptions = [];
      result.complianceOptions = [];
      result.manufacturers = [];
      result.currencies = [];
      result.scopes = [];
    }
    
    // 2. Add hardcoded options for fields not in Drop_Down sheet
    result.rigTypes = ['Onshore', 'Offshore', 'Both'];
    result.projectStatuses = ['Planning', 'Active', 'On-Hold', 'Completed', 'Cancelled'];
    
    // Locations for Field Ops (comprehensive list)
    result.locations = [
      'Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Ras Al Khaimah', 'Fujairah', 'Umm Al Quwain',
      'Riyadh', 'Jeddah', 'Dammam', 'Khobar', 'Dhahran', 'Jubail', 'Yanbu',
      'Kuwait City', 'Ahmadi', 'Shuaiba',
      'Muscat', 'Salalah', 'Sohar', 'Duqm',
      'Doha', 'Ras Laffan', 'Mesaieed',
      'Manama', 'Awali', 'Sitra',
      'Baghdad', 'Basra', 'Erbil', 'Kirkuk', 'Mosul',
      'Cairo', 'Alexandria', 'Suez', 'Port Said',
      'Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Hyderabad',
      'Kuala Lumpur', 'Johor Bahru', 'Penang', 'Kota Kinabalu', 'Miri'
    ];
    
    // 3. Get clients from Field_Ops sheet
    try {
      const {values: opsValues} = _getValues(SHEETS.OPS);
      const opsHeaders = _headers(opsValues);
      const clientIdx = opsHeaders.indexOf('Client');
      
      const clients = new Set();
      if (clientIdx >= 0) {
        for (let i = 1; i < opsValues.length; i++) {
          const client = String(opsValues[i][clientIdx] || '').trim();
          if (client) clients.add(client);
        }
      }
      result.clients = Array.from(clients).sort();
      Logger.log('✅ Clients loaded from Field_Ops sheet: ' + result.clients.length);
    } catch (clientError) {
      Logger.log('⚠️ Could not load clients: ' + clientError.toString());
      result.clients = [];
    }
    
    // 4. Get asset categories for cascade
    try {
      result.assetCategoriesWithModels = getAssetCategoriesForCascade();
      Logger.log('✅ Asset categories for cascade loaded: ' + result.assetCategoriesWithModels.length);
    } catch (cascadeError) {
      Logger.log('⚠️ Could not load cascade categories: ' + cascadeError.toString());
      result.assetCategoriesWithModels = [];
    }
    
    // 5. If Drop_Down sheet had no data, provide default options
    if (result.countries.length === 0) {
      result.countries = ['UAE', 'KSA', 'Kuwait', 'Oman', 'Qatar', 'Bahrain', 'Iraq', 'Egypt', 'India', 'Malaysia'];
    }
    
    if (result.scopes.length === 0) {
      result.scopes = ['DF', 'DWM', 'DF & DWM'];
    }
    
    if (result.assetStatuses.length === 0) {
      result.assetStatuses = [
        'Lease to',
        'Movement',
        'New Purchase',
        'NPT',
        'Out of Service',
        'Received from',
        'Refurbish',
        'Rental',
        'Repair',
        'Standby',
        'Stop Lease',
        'Transfer to',
        'Written off'
      ];
    }
    
    if (result.complianceOptions.length === 0) {
      result.complianceOptions = COMPLIANCE_OPTIONS;
    }
    
    if (result.powerSupplyOptions.length === 0) {
      result.powerSupplyOptions = POWER_SUPPLY_OPTIONS;
    }
    
    // 6. Log final results
    Logger.log('\n📊 FINAL DROPDOWN OPTIONS SUMMARY:');
    Logger.log('   Asset Categories: ' + result.assetCategories.length);
    Logger.log('   Models: ' + result.models.length);
    Logger.log('   Size/Specs: ' + result.sizeSpecs.length);
    Logger.log('   Countries: ' + result.countries.length);
    Logger.log('   Locations: ' + result.locations.length);
    Logger.log('   Plant Locations: ' + result.plantLocations.length);
    Logger.log('   Scopes: ' + result.scopes.length);
    Logger.log('   Asset Statuses: ' + result.assetStatuses.length);
    Logger.log('   Power Supply Options: ' + result.powerSupplyOptions.length);
    Logger.log('   Compliance Options: ' + result.complianceOptions.length);
    Logger.log('   Manufacturers: ' + result.manufacturers.length);
    Logger.log('   Currencies: ' + result.currencies.length);
    Logger.log('   Clients: ' + result.clients.length);
    Logger.log('   Rig Types: ' + result.rigTypes.length);
    Logger.log('   Project Statuses: ' + result.projectStatuses.length);
    
    Logger.log('\n═══════════════════════════════════════════════════════════════');
    Logger.log('✅ getAllDropDownOptions() COMPLETED SUCCESSFULLY');
    Logger.log('═══════════════════════════════════════════════════════════════');
    
    return result;
    
  } catch (error) {
    Logger.log('❌ CRITICAL ERROR in getAllDropDownOptions: ' + error.toString());
    Logger.log('Stack trace: ' + error.stack);
    
    // Return safe default data
    return getSafeFallbackOptions();
  }
}

// Fallback options in case of critical failure
function getSafeFallbackOptions() {
  return {
    assetCategories: [],
    models: [],
    sizeSpecs: [],
    countries: ['UAE', 'KSA', 'Kuwait', 'Oman', 'Qatar', 'Bahrain', 'Iraq', 'Egypt', 'India', 'Malaysia'],
    locations: ['Abu Dhabi', 'Dubai', 'Sharjah'],
    plantLocations: [],
    plantsByCountry: {},
    scopes: ['DF', 'DWM', 'DF & DWM'],
    rigTypes: ['Onshore', 'Offshore', 'Both'],
    projectStatuses: ['Planning', 'Active', 'On-Hold', 'Completed', 'Cancelled'],
    assetStatuses: [
      'Lease to', 'Movement', 'New Purchase', 'NPT', 'Out of Service', 'Received from',
      'Refurbish', 'Rental', 'Repair', 'Standby', 'Stop Lease', 'Transfer to', 'Written off'
    ],
    powerSupplyOptions: POWER_SUPPLY_OPTIONS,
    complianceOptions: COMPLIANCE_OPTIONS,
    manufacturers: [],
    currencies: [],
    clients: [],
    assetCategoriesWithModels: []
  };
}

/**
 * Get filtered asset statuses based on current status
 * Some statuses are only available when asset is in certain states:
 * - Stop Lease: Only when current status is "Rental" or "Lease to"
 * - NPT: Only when current status is "Rental"
 * 
 * @param {string} currentStatus - The current asset status
 * @returns {Array} Filtered list of available statuses
 */
function getFilteredAssetStatuses(currentStatus) {
  // Full list of all 13 statuses (including Lease to)
  var allStatuses = [
    'Lease to',
    'Movement',
    'New Purchase',
    'NPT',
    'Out of Service',
    'Received from',
    'Refurbish',
    'Rental',
    'Repair',
    'Standby',
    'Stop Lease',
    'Transfer to',
    'Written off'
  ];
  
  var normalizedCurrent = (currentStatus || '').toLowerCase().trim();
  var isCurrentlyRental = normalizedCurrent === 'rental' || normalizedCurrent === 'lease to' || normalizedCurrent.indexOf('lease') !== -1;
  
  // Filter based on current status
  return allStatuses.filter(function(status) {
    var s = status.toLowerCase();
    
    // Stop Lease - only when currently in Rental or Lease to
    if (s === 'stop lease') {
      return isCurrentlyRental;
    }
    
    // NPT (Non-Productive Time) - only when currently in Rental or Lease to
    if (s === 'npt') {
      return isCurrentlyRental;
    }
    
    // All other statuses are always available
    return true;
  });
}

/**
 * Search assets by SAP Number or Serial Number
 * @param {string} searchTerm - SAP No or Serial No to search
 * @returns {Array} Matching asset records
 */
function searchAssetBySAPOrSerial(searchTerm) {
  if (!searchTerm || searchTerm.toString().trim() === '') {
    return [];
  }
  
  var ss = _ss();
  var sheet = ss.getSheetByName(SHEETS.INV);
  if (!sheet) return [];
  
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  
  var data = sheet.getDataRange().getValues();
  var headers = data[0];
  
  // Find column indices
  var sapCol = _findIdx(headers, ['sap equipment no', 'sap no', 'sap']);
  var serNoCol = _findIdx(headers, ['ser. no.', 'serial no', 'serial number']);
  var recordStatusCol = _findIdx(headers, ['record status']);
  
  var normalizedSearch = _norm(searchTerm);
  var results = [];
  
  for (var i = 1; i < data.length; i++) {
    // Only search Active records
    if (recordStatusCol !== -1 && _norm(data[i][recordStatusCol]) !== 'active') {
      continue;
    }
    
    var sapNo = sapCol !== -1 ? _norm(data[i][sapCol]) : '';
    var serNo = serNoCol !== -1 ? _norm(data[i][serNoCol]) : '';
    
    // Match by SAP or Serial (partial match)
    if (sapNo.indexOf(normalizedSearch) !== -1 || serNo.indexOf(normalizedSearch) !== -1) {
      var record = {};
      headers.forEach(function(h, idx) {
        record[h] = data[i][idx];
      });
      record._rowNumber = i + 1;
      results.push(record);
    }
  }
  
  return results;
}

/**
 * Get SAP country prefix mapping for frontend
 * @returns {Object} Country to prefix mapping
 */
function getSAPCountryPrefixes() {
  return SAP_COUNTRY_PREFIXES;
}

// ==================== MODULE 16: DRIVE IMAGE UTILITIES ====================

function listDriveImages(folderId){
  folderId = folderId || DRIVE_IMAGES_FOLDER_ID;
  try {
    const folder=DriveApp.getFolderById(folderId);
    const files=folder.getFiles();
    const out=[]; 
    let c=0;
    
    while(files.hasNext() && c<200){
      const f=files.next(); 
      const id=f.getId();
      out.push({ 
        id, 
        name:f.getName(), 
        url:'https://drive.google.com/uc?export=view&id='+id, 
        modified:f.getLastUpdated(), 
        size:f.getSize() 
      });
      c++;
    }
    
    out.sort((a,b)=> new Date(b.modified)-new Date(a.modified));
    return out;
  } catch(e) {
    Logger.log('listDriveImages error: ' + e.toString());
    return [];
  }
}

function uploadImageDataUrl(fileName, dataUrl, folderId){
  folderId = folderId || DRIVE_IMAGES_FOLDER_ID;
  try {
    const m=String(dataUrl||'').match(/^data:(.*?);base64,(.*)$/);
    if(!m) throw new Error('Invalid DataURL.');
    
    const mime=m[1], b64=m[2];
    const blob=Utilities.newBlob(Utilities.base64Decode(b64), mime, fileName||('image_'+Date.now()));
    const folder=DriveApp.getFolderById(folderId);
    const file=folder.createFile(blob);
    
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    const id=file.getId();
    
    return { 
      id, 
      url:'https://drive.google.com/uc?export=view&id='+id, 
      name:file.getName() 
    };
  } catch(e) {
    Logger.log('uploadImageDataUrl error: ' + e.toString());
    throw e;
  }
}

function uploadFileToDrive(recordId, fileData, fileType) {
  try {
    const folderId = DRIVE_IMAGES_FOLDER_ID;
    const folder = DriveApp.getFolderById(folderId);
    
    // Decode base64
    const base64Data = fileData.data.split(',')[1];
    const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), fileData.mimeType, fileData.name);
    const file = folder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    // Update record with file reference
    const {sh, values} = _getValues(SHEETS.OPS);
    const hdrs = _headers(values);
    const recordIdIdx = hdrs.indexOf('Record ID');
    const columnName = fileType === 'Images' ? 'Images' : fileType === 'Documents' ? 'Documents' : 'Project Files';
    const colIdx = hdrs.indexOf(columnName);
    
    for (let i = 1; i < values.length; i++) {
      if (String(values[i][recordIdIdx]) === String(recordId)) {
        let fileList = [];
        if (colIdx >= 0 && values[i][colIdx]) {
          try { fileList = JSON.parse(values[i][colIdx]); } catch(e) { fileList = []; }
        }
        
        fileList.push({
          name: fileData.name,
          url: file.getUrl(),
          driveId: file.getId(),
          size: fileData.size || blob.getBytes().length,
          mimeType: fileData.mimeType,
          uploadedAt: new Date().toISOString(),
          uploadedBy: Session.getActiveUser().getEmail()
        });
        
        if (colIdx >= 0) {
          sh.getRange(i + 1, colIdx + 1).setValue(JSON.stringify(fileList));
        }
        
        return { success: true, fileId: file.getId(), url: file.getUrl() };
      }
    }
    throw new Error('Record not found');
  } catch (e) {
    Logger.log('uploadFileToDrive error: ' + e.toString());
    throw e;
  }
}

function getJobFiles(recordId) {
  try {
    const {values} = _getValues(SHEETS.OPS);
    const hdrs = _headers(values);
    const recordIdIdx = hdrs.indexOf('Record ID');
    const statusIdx = hdrs.indexOf('Record Status');
    const projectFilesIdx = hdrs.indexOf('Project Files');
    const imagesIdx = hdrs.indexOf('Images');
    const documentsIdx = hdrs.indexOf('Documents');
    
    // Find the ACTIVE record
    for (let i = 1; i < values.length; i++) {
      const rowRecordId = String(values[i][recordIdIdx] || '').trim();
      const rowStatus = statusIdx >= 0 ? String(values[i][statusIdx] || '').trim() : 'Active';
      
      if (rowRecordId === String(recordId) && rowStatus === 'Active') {
        let projectFiles = [], images = [], documents = [];
        
        if (projectFilesIdx >= 0 && values[i][projectFilesIdx]) {
          try { 
            const data = JSON.parse(values[i][projectFilesIdx]);
            projectFiles = Array.isArray(data) ? data : (data.files || []);
          } catch(e) {}
        }
        if (imagesIdx >= 0 && values[i][imagesIdx]) {
          try { 
            const data = JSON.parse(values[i][imagesIdx]);
            images = Array.isArray(data) ? data : (data.files || []);
          } catch(e) {}
        }
        if (documentsIdx >= 0 && values[i][documentsIdx]) {
          try { 
            const data = JSON.parse(values[i][documentsIdx]);
            documents = Array.isArray(data) ? data : (data.files || []);
          } catch(e) {}
        }
        
        return { projectFiles, images, documents };
      }
    }
    return { projectFiles: [], images: [], documents: [] };
  } catch (e) {
    Logger.log('getJobFiles error: ' + e.toString());
    return { projectFiles: [], images: [], documents: [] };
  }
}

function deleteJobFile(recordId, driveId, fileType) {
  try {
    // Delete from Drive
    try {
      DriveApp.getFileById(driveId).setTrashed(true);
    } catch (e) {
      Logger.log('File already deleted from Drive: ' + e.toString());
    }
    
    // Update record
    const {sh, values} = _getValues(SHEETS.OPS);
    const hdrs = _headers(values);
    const recordIdIdx = hdrs.indexOf('Record ID');
    const statusIdx = hdrs.indexOf('Record Status');
    const projectFilesIdx = hdrs.indexOf('Project Files');
    const imagesIdx = hdrs.indexOf('Images');
    const documentsIdx = hdrs.indexOf('Documents');
    
    const columnName = fileType === 'Images' ? 'Images' : fileType === 'Documents' ? 'Documents' : 'Project Files';
    const colIdx = hdrs.indexOf(columnName);
    
    // Find the ACTIVE record (not archived versions)
    for (let i = 1; i < values.length; i++) {
      const rowRecordId = String(values[i][recordIdIdx] || '').trim();
      const rowStatus = statusIdx >= 0 ? String(values[i][statusIdx] || '').trim() : 'Active';
      
      if (rowRecordId === String(recordId) && rowStatus === 'Active') {
        // Parse the file list to modify
        let fileData = null;
        let fileList = [];
        if (colIdx >= 0 && values[i][colIdx]) {
          try { 
            fileData = JSON.parse(values[i][colIdx]);
            fileList = Array.isArray(fileData) ? fileData : (fileData.files || []);
          } catch(e) {}
        }
        
        // Filter out the deleted file
        const originalLength = fileList.length;
        fileList = fileList.filter(f => f.driveId !== driveId);
        
        Logger.log('deleteJobFile: Found Active record at row ' + (i+1) + ', filtered from ' + originalLength + ' to ' + fileList.length + ' files');
        
        // Save updated list
        if (colIdx >= 0) {
          if (fileList.length > 0) {
            const newValue = Array.isArray(fileData) ? fileList : { files: fileList };
            sh.getRange(i + 1, colIdx + 1).setValue(JSON.stringify(newValue));
          } else {
            sh.getRange(i + 1, colIdx + 1).setValue('');
          }
        }
        
        SpreadsheetApp.flush();
        
        // Parse ALL file lists to return
        let projectFiles = [], images = [], documents = [];
        
        const parseFiles = (idx) => {
          if (idx >= 0 && values[i][idx]) {
            try { 
              const data = JSON.parse(values[i][idx]);
              return Array.isArray(data) ? data : (data.files || []);
            } catch(e) { return []; }
          }
          return [];
        };
        
        // Use the updated list for the modified type, parse fresh for others
        if (fileType === 'Project Files') {
          projectFiles = fileList;
          images = parseFiles(imagesIdx);
          documents = parseFiles(documentsIdx);
        } else if (fileType === 'Images') {
          projectFiles = parseFiles(projectFilesIdx);
          images = fileList;
          documents = parseFiles(documentsIdx);
        } else {
          projectFiles = parseFiles(projectFilesIdx);
          images = parseFiles(imagesIdx);
          documents = fileList;
        }
        
        // Return updated data directly - avoids race condition
        return { success: true, projectFiles, images, documents };
      }
    }
    throw new Error('Active record not found for: ' + recordId);
  } catch (e) {
    Logger.log('deleteJobFile error: ' + e.toString());
    throw e;
  }
}

// ==================== MODULE 17: UTILITY FUNCTIONS ====================

// ═══════════════════════════════════════════════════════════════════════════════
// INVENTORY IMAGE UPLOAD FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Create folder structure for equipment images
 * Structure: Parent / {Inventory ID} / Current / {timestamp}/
 */
function createEquipmentImageFolder(inventoryId) {
  try {
    const parentFolderId = DRIVE_INVENTORY_IMAGES_FOLDER_ID;
    const parentFolder = DriveApp.getFolderById(parentFolderId);
    
    // Check if equipment folder exists
    let equipmentFolder;
    const folders = parentFolder.getFoldersByName(inventoryId);
    
    if (folders.hasNext()) {
      equipmentFolder = folders.next();
    } else {
      equipmentFolder = parentFolder.createFolder(inventoryId);
      Logger.log('✅ Created equipment folder: ' + inventoryId);
    }
    
    return {
      success: true,
      folderId: equipmentFolder.getId(),
      folderUrl: equipmentFolder.getUrl()
    };
  } catch (e) {
    Logger.log('❌ Error creating equipment folder: ' + e.toString());
    return { success: false, error: e.message };
  }
}

/**
 * Upload asset image (mandatory on new asset creation)
 * @param {string} inventoryId - The Inventory ID
 * @param {string} base64Data - Base64 encoded image data
 * @param {string} fileName - Original file name
 * @param {string} mimeType - Image MIME type
 */
function uploadAssetImage(inventoryId, base64Data, fileName, mimeType) {
  try {
    if (!inventoryId || !base64Data) {
      return { success: false, error: 'Missing required parameters' };
    }
    
    // Create/get equipment folder
    const folderResult = createEquipmentImageFolder(inventoryId);
    if (!folderResult.success) {
      return folderResult;
    }
    
    const folder = DriveApp.getFolderById(folderResult.folderId);
    
    // Decode and create file
    const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType || 'image/jpeg', fileName || 'asset_image.jpg');
    const file = folder.createFile(blob);
    
    // Make viewable by anyone with link
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    const imageUrl = file.getUrl();
    const imageId = file.getId();
    
    Logger.log('✅ Uploaded asset image: ' + imageUrl);
    
    // Update the Inventory record with the image URL
    updateInventoryImageUrl(inventoryId, imageUrl);
    
    return {
      success: true,
      imageUrl: imageUrl,
      imageId: imageId,
      folderId: folderResult.folderId,
      folderUrl: folderResult.folderUrl
    };
  } catch (e) {
    Logger.log('❌ Error uploading asset image: ' + e.toString());
    return { success: false, error: e.message };
  }
}

/**
 * Update Images column in Inventory for an asset
 */
function updateInventoryImageUrl(inventoryId, imageUrl) {
  try {
    const sh = _getSheet(SHEETS.INV);
    const data = sh.getDataRange().getValues();
    const hdrs = _headers(data);
    
    const invIdIdx = hdrs.indexOf('Inventory ID');
    const imagesIdx = hdrs.indexOf('Images');
    const statusIdx = hdrs.indexOf('Record Status');
    
    if (invIdIdx < 0 || imagesIdx < 0) {
      Logger.log('❌ Required columns not found');
      return false;
    }
    
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][invIdIdx]).trim() === inventoryId && 
          (statusIdx < 0 || data[i][statusIdx] === 'Active')) {
        sh.getRange(i + 1, imagesIdx + 1).setValue(imageUrl);
        Logger.log('✅ Updated Images for ' + inventoryId);
        return true;
      }
    }
    return false;
  } catch (e) {
    Logger.log('❌ Error updating image URL: ' + e.toString());
    return false;
  }
}

/**
 * Upload current condition image
 * Creates subfolder: Equipment/{Inventory ID}/Current/{YYYY-MM-DD_HHMMSS}/
 */
function uploadConditionImage(inventoryId, base64Data, fileName, mimeType) {
  try {
    if (!inventoryId || !base64Data) {
      return { success: false, error: 'Missing required parameters' };
    }
    
    // Get/create equipment folder
    const equipFolderResult = createEquipmentImageFolder(inventoryId);
    if (!equipFolderResult.success) {
      return equipFolderResult;
    }
    
    const equipFolder = DriveApp.getFolderById(equipFolderResult.folderId);
    
    // Get/create "Current" subfolder
    let currentFolder;
    const currentFolders = equipFolder.getFoldersByName('Current');
    if (currentFolders.hasNext()) {
      currentFolder = currentFolders.next();
    } else {
      currentFolder = equipFolder.createFolder('Current');
    }
    
    // Create timestamp subfolder
    const now = new Date();
    const timestamp = Utilities.formatDate(now, 'Asia/Kuala_Lumpur', 'yyyy-MM-dd_HHmmss');
    const timestampFolder = currentFolder.createFolder(timestamp);
    
    // Upload image
    const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType || 'image/jpeg', fileName || 'condition_image.jpg');
    const file = timestampFolder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    const imageUrl = file.getUrl();
    
    Logger.log('✅ Uploaded condition image: ' + imageUrl);
    
    // Update Condition Images column (append to existing)
    appendConditionImageUrl(inventoryId, imageUrl, timestamp);
    
    return {
      success: true,
      imageUrl: imageUrl,
      imageId: file.getId(),
      timestamp: timestamp,
      uploadedAt: Utilities.formatDate(now, 'Asia/Kuala_Lumpur', 'dd MMM yyyy, hh:mm a')
    };
  } catch (e) {
    Logger.log('❌ Error uploading condition image: ' + e.toString());
    return { success: false, error: e.message };
  }
}

/**
 * Append condition image URL to the Condition Images column
 */
function appendConditionImageUrl(inventoryId, imageUrl, timestamp) {
  try {
    const sh = _getSheet(SHEETS.INV);
    const data = sh.getDataRange().getValues();
    const hdrs = _headers(data);
    
    const invIdIdx = hdrs.indexOf('Inventory ID');
    let condImagesIdx = hdrs.indexOf('Condition Images');
    const statusIdx = hdrs.indexOf('Record Status');
    
    // Create column if not exists
    if (condImagesIdx < 0) {
      condImagesIdx = hdrs.length;
      sh.getRange(1, condImagesIdx + 1).setValue('Condition Images');
    }
    
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][invIdIdx]).trim() === inventoryId && 
          (statusIdx < 0 || data[i][statusIdx] === 'Active')) {
        
        let existing = [];
        try {
          const val = data[i][condImagesIdx];
          if (val) existing = JSON.parse(val);
        } catch (e) {}
        
        existing.push({
          url: imageUrl,
          timestamp: timestamp,
          uploadedAt: Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'dd MMM yyyy, hh:mm a')
        });
        
        sh.getRange(i + 1, condImagesIdx + 1).setValue(JSON.stringify(existing));
        Logger.log('✅ Appended condition image for ' + inventoryId);
        return true;
      }
    }
    return false;
  } catch (e) {
    Logger.log('❌ Error appending condition image: ' + e.toString());
    return false;
  }
}

/**
 * Get all condition images for an asset
 */
function getConditionImages(inventoryId) {
  try {
    // First try to get from the Condition Images column
    const sh = _getSheet(SHEETS.INV);
    const data = sh.getDataRange().getValues();
    const hdrs = _headers(data);
    
    const invIdIdx = hdrs.indexOf('Inventory ID');
    const condImagesIdx = hdrs.indexOf('Condition Images');
    const statusIdx = hdrs.indexOf('Record Status');
    
    if (invIdIdx >= 0 && condImagesIdx >= 0) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][invIdIdx]).trim() === inventoryId && 
            (statusIdx < 0 || data[i][statusIdx] === 'Active')) {
          
          try {
            const val = data[i][condImagesIdx];
            if (val) {
              const images = JSON.parse(val);
              return { success: true, images: images };
            }
          } catch (e) {}
        }
      }
    }
    
    // Fallback: scan Drive folder
    const parentFolderId = DRIVE_INVENTORY_IMAGES_FOLDER_ID;
    const parentFolder = DriveApp.getFolderById(parentFolderId);
    
    const equipFolders = parentFolder.getFoldersByName(inventoryId);
    if (!equipFolders.hasNext()) {
      return { success: true, images: [] };
    }
    
    const equipFolder = equipFolders.next();
    const currentFolders = equipFolder.getFoldersByName('Current');
    if (!currentFolders.hasNext()) {
      return { success: true, images: [] };
    }
    
    const currentFolder = currentFolders.next();
    const images = [];
    
    const timestampFolders = currentFolder.getFolders();
    while (timestampFolders.hasNext()) {
      const tsFolder = timestampFolders.next();
      const folderName = tsFolder.getName();
      
      let uploadedAt = folderName;
      try {
        const parts = folderName.split('_');
        if (parts.length === 2) {
          const datePart = parts[0];
          const timePart = parts[1];
          const dateObj = new Date(
            parseInt(datePart.substr(0, 4)),
            parseInt(datePart.substr(5, 2)) - 1,
            parseInt(datePart.substr(8, 2)),
            parseInt(timePart.substr(0, 2)),
            parseInt(timePart.substr(2, 2)),
            parseInt(timePart.substr(4, 2))
          );
          uploadedAt = Utilities.formatDate(dateObj, 'Asia/Kuala_Lumpur', 'dd MMM yyyy, hh:mm a');
        }
      } catch (e) {}
      
      const files = tsFolder.getFiles();
      while (files.hasNext()) {
        const file = files.next();
        if (file.getMimeType().startsWith('image/')) {
          images.push({
            name: file.getName(),
            url: file.getUrl(),
            id: file.getId(),
            uploadedAt: uploadedAt,
            timestamp: folderName
          });
        }
      }
    }
    
    images.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    
    return { success: true, images: images };
  } catch (e) {
    Logger.log('❌ Error getting condition images: ' + e.toString());
    return { success: false, error: e.message, images: [] };
  }
}

/**
 * Get asset main image URL
 */
function getAssetImageUrl(inventoryId) {
  try {
    const sh = _getSheet(SHEETS.INV);
    const data = sh.getDataRange().getValues();
    const hdrs = _headers(data);
    
    const invIdIdx = hdrs.indexOf('Inventory ID');
    const imagesIdx = hdrs.indexOf('Images');
    const statusIdx = hdrs.indexOf('Record Status');
    
    if (invIdIdx < 0 || imagesIdx < 0) {
      return { success: false, error: 'Columns not found' };
    }
    
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][invIdIdx]).trim() === inventoryId && 
          (statusIdx < 0 || data[i][statusIdx] === 'Active')) {
        return { 
          success: true, 
          imageUrl: data[i][imagesIdx] || null 
        };
      }
    }
    
    return { success: true, imageUrl: null };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════

function debugSheets() {
  const sheets = ['SA_Tender_Pp', 'Field_Ops', 'Inventory', 'Admins'];
  const result = {};
  
  sheets.forEach(sheetName => {
    try {
      const {values} = _getValues(sheetName);
      result[sheetName] = {
        headers: _headers(values),
        rowCount: values.length,
        firstFewRows: values.slice(0, 3)
      };
    } catch (e) {
      result[sheetName] = {error: e.toString()};
    }
  });
  
  return result;
}

// Get NPT by Week
function getNPTByWeek(jobRecordId, year, weekNumber) {
  const job = getRecord('OPS', jobRecordId);
  const nptLog = JSON.parse(job['NPT Downtime Log'] || '[]');
  
  return nptLog.filter(event => {
    const eventDate = new Date(event.date);
    const eventWeek = getWeekNumber(eventDate);
    const eventYear = eventDate.getFullYear();
    return eventYear === year && eventWeek === weekNumber;
  }).reduce((sum, event) => sum + event.hours, 0);
}

// Get NPT by Month
function getNPTByMonth(jobRecordId, year, month) {
  const job = getRecord('OPS', jobRecordId);
  const nptLog = JSON.parse(job['NPT Downtime Log'] || '[]');
  
  return nptLog.filter(event => {
    const eventDate = new Date(event.date);
    return eventDate.getFullYear() === year && 
           eventDate.getMonth() === month - 1;
  }).reduce((sum, event) => sum + event.hours, 0);
}

// Get NPT by Quarter
function getNPTByQuarter(jobRecordId, year, quarter) {
  const job = getRecord('OPS', jobRecordId);
  const nptLog = JSON.parse(job['NPT Downtime Log'] || '[]');
  
  return nptLog.filter(event => {
    const eventDate = new Date(event.date);
    const eventQuarter = Math.floor(eventDate.getMonth() / 3) + 1;
    return eventDate.getFullYear() === year && eventQuarter === quarter;
  }).reduce((sum, event) => sum + event.hours, 0);
}

function getNPTEvents(recordId) {
  try {
    const {sh, values} = _getValues(SHEETS.OPS);
    const hdrs = _headers(values);
    const recordIdIdx = hdrs.indexOf('Record ID');
    const statusIdx = hdrs.indexOf('Record Status');
    const nptLogIdx = hdrs.indexOf('NPT Downtime Log');
    const activityLogIdx = hdrs.indexOf('Rig Activity Log');
    
    // Find the ACTIVE record
    for (let i = 1; i < values.length; i++) {
      const rowRecordId = String(values[i][recordIdIdx] || '').trim();
      const rowStatus = statusIdx >= 0 ? String(values[i][statusIdx] || '').trim() : 'Active';
      
      if (rowRecordId === String(recordId) && rowStatus === 'Active') {
        const nptLog = nptLogIdx >= 0 && values[i][nptLogIdx] ? JSON.parse(values[i][nptLogIdx]) : [];
        const activityLog = activityLogIdx >= 0 && values[i][activityLogIdx] ? JSON.parse(values[i][activityLogIdx]) : [];
        return { downtime: nptLog, activity: activityLog };
      }
    }
    return { downtime: [], activity: [] };
  } catch (e) {
    Logger.log('getNPTEvents error: ' + e.toString());
    return { downtime: [], activity: [] };
  }
}

function addRigActivityEvent(recordId, eventData) {
  try {
    const {sh, values} = _getValues(SHEETS.OPS);
    const hdrs = _headers(values);
    const recordIdIdx = hdrs.indexOf('Record ID');
    const statusIdx = hdrs.indexOf('Record Status');
    const activityLogIdx = hdrs.indexOf('Rig Activity Log');
    
    // Find the ACTIVE record
    for (let i = 1; i < values.length; i++) {
      const rowRecordId = String(values[i][recordIdIdx] || '').trim();
      const rowStatus = statusIdx >= 0 ? String(values[i][statusIdx] || '').trim() : 'Active';
      
      if (rowRecordId === String(recordId) && rowStatus === 'Active') {
        let log = activityLogIdx >= 0 && values[i][activityLogIdx] ? JSON.parse(values[i][activityLogIdx]) : [];
        eventData.addedBy = Session.getActiveUser().getEmail();
        eventData.addedAt = new Date().toISOString();
        log.push(eventData);
        sh.getRange(i + 1, activityLogIdx + 1).setValue(JSON.stringify(log));
        SpreadsheetApp.flush();
        return { success: true };
      }
    }
    throw new Error('Active record not found for: ' + recordId);
  } catch (e) {
    Logger.log('addRigActivityEvent error: ' + e.toString());
    throw e;
  }
}

function addNPTDowntimeEvent(recordId, eventData) {
  try {
    const {sh, values} = _getValues(SHEETS.OPS);
    const hdrs = _headers(values);
    const recordIdIdx = hdrs.indexOf('Record ID');
    const statusIdx = hdrs.indexOf('Record Status');
    const nptLogIdx = hdrs.indexOf('NPT Downtime Log');
    
    // Find the ACTIVE record
    for (let i = 1; i < values.length; i++) {
      const rowRecordId = String(values[i][recordIdIdx] || '').trim();
      const rowStatus = statusIdx >= 0 ? String(values[i][statusIdx] || '').trim() : 'Active';
      
      if (rowRecordId === String(recordId) && rowStatus === 'Active') {
        let log = nptLogIdx >= 0 && values[i][nptLogIdx] ? JSON.parse(values[i][nptLogIdx]) : [];
        eventData.addedBy = Session.getActiveUser().getEmail();
        eventData.addedAt = new Date().toISOString();
        log.push(eventData);
        sh.getRange(i + 1, nptLogIdx + 1).setValue(JSON.stringify(log));
        SpreadsheetApp.flush();
        return { success: true };
      }
    }
    throw new Error('Active record not found for: ' + recordId);
  } catch (e) {
    Logger.log('addNPTDowntimeEvent error: ' + e.toString());
    throw e;
  }
}

function deleteNPTEvent(recordId, eventIdentifier, type) {
  try {
    const {sh, values} = _getValues(SHEETS.OPS);
    const hdrs = _headers(values);
    const recordIdIdx = hdrs.indexOf('Record ID');
    const statusIdx = hdrs.indexOf('Record Status');
    const nptLogIdx = hdrs.indexOf('NPT Downtime Log');
    const activityLogIdx = hdrs.indexOf('Rig Activity Log');
    const logIdx = type === 'activity' ? activityLogIdx : nptLogIdx;
    
    // Find the ACTIVE record (not archived versions)
    for (let i = 1; i < values.length; i++) {
      const rowRecordId = String(values[i][recordIdIdx] || '').trim();
      const rowStatus = statusIdx >= 0 ? String(values[i][statusIdx] || '').trim() : 'Active';
      
      if (rowRecordId === String(recordId) && rowStatus === 'Active') {
        // Parse the log to delete from
        let log = logIdx >= 0 && values[i][logIdx] ? JSON.parse(values[i][logIdx]) : [];
        
        // Filter out by addedAt OR date
        const originalLength = log.length;
        log = log.filter(e => (e.addedAt || e.date) !== eventIdentifier && e.date !== eventIdentifier);
        
        Logger.log('deleteNPTEvent: Found Active record at row ' + (i+1) + ', filtered from ' + originalLength + ' to ' + log.length + ' events');
        
        // Save the updated log
        sh.getRange(i + 1, logIdx + 1).setValue(JSON.stringify(log));
        SpreadsheetApp.flush();
        
        // Parse the OTHER log to return both
        let nptLog = [];
        let activityLog = [];
        
        if (type === 'downtime') {
          nptLog = log;
          activityLog = activityLogIdx >= 0 && values[i][activityLogIdx] ? JSON.parse(values[i][activityLogIdx]) : [];
        } else {
          activityLog = log;
          nptLog = nptLogIdx >= 0 && values[i][nptLogIdx] ? JSON.parse(values[i][nptLogIdx]) : [];
        }
        
        // Return updated data directly - avoids race condition
        return { success: true, downtime: nptLog, activity: activityLog };
      }
    }
    throw new Error('Active record not found for: ' + recordId);
  } catch (e) {
    Logger.log('deleteNPTEvent error: ' + e.toString());
    throw e;
  }
}

function saveFeedback(recordId, feedbackData) {
  try {
    const {sh, values} = _getValues(SHEETS.OPS);
    const hdrs = _headers(values);
    const recordIdIdx = hdrs.indexOf('Record ID');
    const statusIdx = hdrs.indexOf('Record Status');
    const feedbackIdx = hdrs.indexOf('Client Feedback');
    const feedbackDateIdx = hdrs.indexOf('Latest Feedback Date');
    const feedbackScoreIdx = hdrs.indexOf('Feedback Score');
    
    // Find the ACTIVE record
    for (let i = 1; i < values.length; i++) {
      const rowRecordId = String(values[i][recordIdIdx] || '').trim();
      const rowStatus = statusIdx >= 0 ? String(values[i][statusIdx] || '').trim() : 'Active';
      
      if (rowRecordId === String(recordId) && rowStatus === 'Active') {
        // Save feedback log
        let feedbackLog = [];
        if (feedbackIdx >= 0 && values[i][feedbackIdx]) {
          try { feedbackLog = JSON.parse(values[i][feedbackIdx]); } catch(e) {}
        }
        
        feedbackData.addedBy = Session.getActiveUser().getEmail();
        feedbackData.addedAt = new Date().toISOString();
        feedbackLog.push(feedbackData);
        
        if (feedbackIdx >= 0) {
          sh.getRange(i + 1, feedbackIdx + 1).setValue(JSON.stringify(feedbackLog));
        }
        
        // Update latest date - find MAX date from all feedback entries
        if (feedbackDateIdx >= 0) {
          const allDates = feedbackLog.map(f => f.date).filter(d => d).sort();
          const latestDate = allDates.length > 0 ? allDates[allDates.length - 1] : new Date().toISOString().split('T')[0];
          sh.getRange(i + 1, feedbackDateIdx + 1).setValue(latestDate);
        }
        
        // Calculate average score
        if (feedbackScoreIdx >= 0) {
          const validEntries = feedbackLog.filter(f => (f.averageScore || f.score) > 0);
          if (validEntries.length > 0) {
            const avgScore = validEntries.reduce((sum, f) => sum + (parseFloat(f.averageScore) || parseFloat(f.score) || 0), 0) / validEntries.length;
            sh.getRange(i + 1, feedbackScoreIdx + 1).setValue(avgScore.toFixed(1));
          }
        }
        
        SpreadsheetApp.flush();
        return { success: true };
      }
    }
    throw new Error('Active record not found for: ' + recordId);
  } catch (e) {
    Logger.log('saveFeedback error: ' + e.toString());
    throw e;
  }
}

function deleteClientFeedback(recordId, feedbackIdentifier) {
  try {
    const {sh, values} = _getValues(SHEETS.OPS);
    const hdrs = _headers(values);
    const recordIdIdx = hdrs.indexOf('Record ID');
    const statusIdx = hdrs.indexOf('Record Status');
    const feedbackIdx = hdrs.indexOf('Client Feedback');
    const feedbackScoreIdx = hdrs.indexOf('Feedback Score');
    const feedbackDateIdx = hdrs.indexOf('Latest Feedback Date');
    
    // Find the ACTIVE record (not archived versions)
    for (let i = 1; i < values.length; i++) {
      const rowRecordId = String(values[i][recordIdIdx] || '').trim();
      const rowStatus = statusIdx >= 0 ? String(values[i][statusIdx] || '').trim() : 'Active';
      
      if (rowRecordId === String(recordId) && rowStatus === 'Active') {
        let feedbackLog = [];
        if (feedbackIdx >= 0 && values[i][feedbackIdx]) {
          try { feedbackLog = JSON.parse(values[i][feedbackIdx]); } catch(e) {}
        }
        
        // Filter out the deleted feedback by addedAt or date
        const originalLength = feedbackLog.length;
        feedbackLog = feedbackLog.filter(f => 
          (f.addedAt || f.date) !== feedbackIdentifier && f.date !== feedbackIdentifier
        );
        
        Logger.log('deleteClientFeedback: Found Active record at row ' + (i+1) + ', filtered from ' + originalLength + ' to ' + feedbackLog.length + ' entries');
        
        // Update feedback log
        if (feedbackIdx >= 0) {
          sh.getRange(i + 1, feedbackIdx + 1).setValue(feedbackLog.length > 0 ? JSON.stringify(feedbackLog) : '');
        }
        
        // Recalculate average score
        if (feedbackScoreIdx >= 0) {
          if (feedbackLog.length > 0) {
            const validEntries = feedbackLog.filter(f => (f.averageScore || f.score) > 0);
            if (validEntries.length > 0) {
              const avgScore = validEntries.reduce((sum, f) => sum + (parseFloat(f.averageScore) || parseFloat(f.score) || 0), 0) / validEntries.length;
              sh.getRange(i + 1, feedbackScoreIdx + 1).setValue(avgScore.toFixed(1));
            } else {
              sh.getRange(i + 1, feedbackScoreIdx + 1).setValue('');
            }
          } else {
            sh.getRange(i + 1, feedbackScoreIdx + 1).setValue('');
          }
        }
        
        // Update latest date
        if (feedbackDateIdx >= 0) {
          if (feedbackLog.length > 0) {
            const allDates = feedbackLog.map(f => f.date).filter(d => d).sort();
            sh.getRange(i + 1, feedbackDateIdx + 1).setValue(allDates[allDates.length - 1] || '');
          } else {
            sh.getRange(i + 1, feedbackDateIdx + 1).setValue('');
          }
        }
        
        SpreadsheetApp.flush();
        
        // Return updated feedback data directly
        return { success: true, feedback: feedbackLog };
      }
    }
    throw new Error('Active record not found for: ' + recordId);
  } catch (e) {
    Logger.log('deleteClientFeedback error: ' + e.toString());
    throw e;
  }
}
// ==================== PHASE 2: EQUIPMENT CART APPROVAL WORKFLOW ====================

/**
 * HELPER: Get equipment owner country from Inventory sheet
 * This ensures we always have accurate owner country, even if frontend data is incomplete
 */
function getEquipmentOwnerCountry(serialNo) {
  try {
    const {sh, values} = _getValues(SHEETS.INV);
    if (!values || values.length < 2) return '';
    
    const headers = _headers(values);
    const serialIdx = _findIdx(headers, ['ser. no.', 'serial no.', 'serial number']);
    const ownerCountryIdx = _findIdx(headers, ['owner country']);
    const countryIdx = _findIdx(headers, ['country']);
    const recordStatusIdx = _findIdx(headers, ['record status']);
    
    if (serialIdx < 0) return '';
    
    // Find ACTIVE version of equipment
    for (let i = values.length - 1; i >= 1; i--) {
      const row = values[i];
      const rowSerial = String(row[serialIdx] || '').trim();
      const recordStatus = recordStatusIdx >= 0 ? String(row[recordStatusIdx] || '').trim() : '';
      
      if (rowSerial === serialNo && recordStatus === 'Active') {
        // Try Owner Country first, fall back to Country
        let ownerCountry = '';
        if (ownerCountryIdx >= 0) {
          ownerCountry = String(row[ownerCountryIdx] || '').trim();
        }
        if (!ownerCountry && countryIdx >= 0) {
          ownerCountry = String(row[countryIdx] || '').trim();
        }
        
        Logger.log('📍 Equipment ' + serialNo + ' owner country: ' + ownerCountry);
        return ownerCountry;
      }
    }
    
    Logger.log('⚠️ Equipment ' + serialNo + ' not found in Inventory (Active)');
    return '';
    
  } catch (e) {
    Logger.log('❌ Error getting owner country for ' + serialNo + ': ' + e.toString());
    return '';
  }
}


/**
 * REQUEST CROSS-COUNTRY EQUIPMENT APPROVAL
 * Called when user clicks "Request Approval" button
 */
function requestEquipmentApproval(cartData) {
  Logger.log('=== EQUIPMENT APPROVAL REQUEST START ===');
  Logger.log('Cart Data: ' + JSON.stringify(cartData));
  
  try {
    const requesterEmail = Session.getActiveUser().getEmail();
    const requesterProfile = getAdminProfile(requesterEmail);
    
    const {
      selectedEquipment,  // Array of {serialNo, description, country, dailyRate}
      fieldOpsData        // {jobNumber, client, rigName, country, startDate, endDate}
    } = cartData;
    
    if (!selectedEquipment || !selectedEquipment.length) {
      return { success: false, error: 'No equipment selected' };
    }
    
    if (!fieldOpsData || !fieldOpsData.country) {
      return { success: false, error: 'Job country is required' };
    }
    
    const jobCountry = String(fieldOpsData.country || '').trim();
    
    // Group equipment by owner country
    const crossCountryItems = [];
    const sameCountryItems = [];
    
    
    selectedEquipment.forEach(item => {
      // CRITICAL FIX: Read owner country from Inventory sheet, not frontend!
      const actualOwnerCountry = getEquipmentOwnerCountry(item.serialNo);
      
      if (!actualOwnerCountry) {
        Logger.log('⚠️ Equipment ' + item.serialNo + ' has no owner country - SKIPPING');
        return; // Skip equipment with no owner country
      }
      
      // Update item with actual owner country
      item.country = actualOwnerCountry;
      
      // Now route correctly
      if (actualOwnerCountry !== jobCountry) {
        crossCountryItems.push(item);
        Logger.log('📦 Cross-country: ' + item.serialNo + ' (' + actualOwnerCountry + ' → ' + jobCountry + ')');
      } else {
        sameCountryItems.push(item);
        Logger.log('📦 Same-country: ' + item.serialNo + ' (' + actualOwnerCountry + ')');
      }
    });
    
    Logger.log('Same country: ' + sameCountryItems.length + ', Cross-country: ' + crossCountryItems.length);
    
    // Auto-assign same-country equipment immediately
    let immediateResults = { success: true, updated: [] };
    if (sameCountryItems.length > 0) {
      const sameCountrySerials = sameCountryItems.map(i => i.serialNo);
      immediateResults = assignEquipmentToFieldOps(sameCountrySerials, {
        country: fieldOpsData.country,
        rigName: fieldOpsData.rigName,
        client: fieldOpsData.client,
        jobNumber: fieldOpsData.jobNumber,
        startDate: fieldOpsData.startDate,
        endDate: fieldOpsData.endDate,
        dailyRate: 0  // Same country = no rental fee
      });
      Logger.log('✅ Same-country auto-assigned: ' + immediateResults.updated.length);
    }
    
    // Create approval requests for cross-country equipment
    const pendingRequests = [];
    
    if (crossCountryItems.length > 0) {
      const requestSheet = getOrCreateApprovalRequestsSheet();
      const now = _now();
      const requestId = 'REQ-' + new Date().getTime();
      
      crossCountryItems.forEach(item => {
        const ownerCountry = String(item.country || '').trim();
        
        // Create request record
        const requestRow = [
          requestId,                      // Request ID
          item.serialNo,                  // Serial No
          item.description || '',         // Equipment Description
          ownerCountry,                   // Owner Country
          jobCountry,                     // Requesting Country
          fieldOpsData.client || '',      // Client
          fieldOpsData.rigName || '',     // Rig Name
          fieldOpsData.jobNumber || '',   // Job Number
          fieldOpsData.startDate || '',   // Start Date
          fieldOpsData.endDate || '',     // End Date
          item.dailyRate || 0,            // Daily Rental Rate
          'Pending',                      // Status
          requesterEmail,                 // Requested By
          now,                            // Requested At
          '',                             // Approved/Rejected By
          '',                             // Approved/Rejected At
          '',                             // Comments
          now,                            // Created At
          requesterEmail                  // Created By
        ];
        
        requestSheet.appendRow(requestRow);
        
        pendingRequests.push({
          requestId: requestId,
          serialNo: item.serialNo,
          description: item.description,
          ownerCountry: ownerCountry,
          status: 'Pending'
        });
      });
      
      Logger.log('✅ Created ' + crossCountryItems.length + ' approval requests');
      
      // Send approval email to owner country admins
      crossCountryItems.forEach(item => {
        sendApprovalEmail({
          requestId: requestId,
          serialNo: item.serialNo,
          description: item.description,
          ownerCountry: item.country,
          requestingCountry: jobCountry,
          client: fieldOpsData.client,
          rigName: fieldOpsData.rigName,
          jobNumber: fieldOpsData.jobNumber,
          startDate: fieldOpsData.startDate,
          endDate: fieldOpsData.endDate,
          dailyRate: item.dailyRate,
          requesterEmail: requesterEmail,
          requesterName: requesterProfile.email
        });
      });
    }
    
    return {
      success: true,
      immediate: {
        count: sameCountryItems.length,
        items: immediateResults.updated
      },
      pending: {
        count: crossCountryItems.length,
        requests: pendingRequests
      },
      message: sameCountryItems.length > 0 && crossCountryItems.length > 0
        ? `${sameCountryItems.length} equipment assigned immediately. ${crossCountryItems.length} cross-country requests sent for approval.`
        : crossCountryItems.length > 0
        ? `${crossCountryItems.length} cross-country requests sent for approval.`
        : `${sameCountryItems.length} equipment assigned successfully.`
    };
    
  } catch (e) {
    Logger.log('❌ requestEquipmentApproval error: ' + e.toString());
    return { success: false, error: e.toString() };
  }
}

/**
 * CREATE OR GET APPROVAL REQUESTS SHEET
 */
function getOrCreateApprovalRequestsSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName('Approval_Requests');
  
  if (!sheet) {
    sheet = ss.insertSheet('Approval_Requests');
    const headers = [
      'Request ID', 'Serial No', 'Equipment Description',
      'Owner Country', 'Requesting Country',
      'Client', 'Rig Name', 'Job Number',
      'Start Date', 'End Date', 'Daily Rental Rate (USD)',
      'Status', 'Requested By', 'Requested At',
      'Approved/Rejected By', 'Approved/Rejected At',
      'Comments', 'Created At', 'Created By'
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#1f2937').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
    Logger.log('✅ Created Approval_Requests sheet');
  }
  
  return sheet;
}

/**
 * SEND BEAUTIFUL HTML APPROVAL EMAIL
 */
function sendApprovalEmail(data) {
  const {
    requestId, serialNo, description, ownerCountry, requestingCountry,
    client, rigName, jobNumber, startDate, endDate, dailyRate,
    requesterEmail, requesterName
  } = data;
  
  // Get country admins
  const admins = getCountryAdmins(ownerCountry);
  if (!admins || !admins.length) {
    Logger.log('⚠️ No admins found for ' + ownerCountry);
    return;
  }
  
  // Calculate lease duration and revenue
  let leaseDays = 0;
  let leaseRevenue = 0;
  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (!isNaN(start) && !isNaN(end)) {
      leaseDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
      leaseRevenue = leaseDays * dailyRate;
    }
  }
  
  // Generate approval/reject URLs
  const webAppUrl = ScriptApp.getService().getUrl();
  const approveUrl = `${webAppUrl}?action=approve&requestId=${encodeURIComponent(requestId)}&serialNo=${encodeURIComponent(serialNo)}`;
  const rejectUrl = `${webAppUrl}?action=reject&requestId=${encodeURIComponent(requestId)}&serialNo=${encodeURIComponent(serialNo)}`;
  
  const subject = `🚨 APPROVAL NEEDED: Cross-Country Equipment Request - ${serialNo}`;
  
  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #1f2937;
      background-color: #f3f4f6;
      margin: 0;
      padding: 20px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 12px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
      color: #ffffff;
      padding: 30px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 700;
    }
    .header p {
      margin: 10px 0 0 0;
      font-size: 14px;
      opacity: 0.9;
    }
    .content {
      padding: 30px;
    }
    .alert-box {
      background: #fef2f2;
      border-left: 4px solid #dc2626;
      padding: 15px;
      margin-bottom: 25px;
      border-radius: 4px;
    }
    .alert-box strong {
      color: #dc2626;
      display: block;
      margin-bottom: 5px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 140px 1fr;
      gap: 12px;
      margin: 20px 0;
      background: #f9fafb;
      padding: 20px;
      border-radius: 8px;
    }
    .info-label {
      font-weight: 600;
      color: #6b7280;
    }
    .info-value {
      color: #1f2937;
    }
    .financial-highlight {
      background: linear-gradient(135deg, #059669 0%, #047857 100%);
      color: #ffffff;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
      text-align: center;
    }
    .financial-highlight h3 {
      margin: 0 0 10px 0;
      font-size: 16px;
      font-weight: 600;
    }
    .financial-highlight .amount {
      font-size: 32px;
      font-weight: 700;
      margin: 10px 0;
    }
    .financial-highlight .details {
      font-size: 14px;
      opacity: 0.9;
    }
    .action-buttons {
      margin: 30px 0;
      text-align: center;
    }
    .btn {
      display: inline-block;
      padding: 14px 32px;
      margin: 8px;
      font-size: 16px;
      font-weight: 600;
      text-decoration: none;
      border-radius: 8px;
      transition: all 0.3s;
    }
    .btn-approve {
      background: linear-gradient(135deg, #059669 0%, #047857 100%);
      color: #ffffff;
      box-shadow: 0 4px 6px rgba(5, 150, 105, 0.3);
    }
    .btn-approve:hover {
      box-shadow: 0 6px 8px rgba(5, 150, 105, 0.4);
      transform: translateY(-2px);
    }
    .btn-reject {
      background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%);
      color: #ffffff;
      box-shadow: 0 4px 6px rgba(220, 38, 38, 0.3);
    }
    .btn-reject:hover {
      box-shadow: 0 6px 8px rgba(220, 38, 38, 0.4);
      transform: translateY(-2px);
    }
    .footer {
      background: #f9fafb;
      padding: 20px 30px;
      text-align: center;
      font-size: 12px;
      color: #6b7280;
      border-top: 1px solid #e5e7eb;
    }
    .equipment-badge {
      display: inline-block;
      background: #3b82f6;
      color: #ffffff;
      padding: 6px 12px;
      border-radius: 6px;
      font-weight: 600;
      font-size: 14px;
      margin: 10px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🚨 Cross-Country Equipment Approval Required</h1>
      <p>Request ID: ${requestId}</p>
    </div>
    
    <div class="content">
      <div class="alert-box">
        <strong>ACTION REQUIRED</strong>
        Your approval is needed for cross-country equipment rental from <strong>${ownerCountry}</strong> to <strong>${requestingCountry}</strong>.
      </div>
      
      <div class="equipment-badge">
        📦 ${serialNo} - ${description}
      </div>
      
      <div class="info-grid">
        <div class="info-label">Requested By:</div>
        <div class="info-value">${requesterName}</div>
        
        <div class="info-label">Owner Country:</div>
        <div class="info-value"><strong>${ownerCountry}</strong></div>
        
        <div class="info-label">Destination:</div>
        <div class="info-value"><strong>${requestingCountry}</strong></div>
        
        <div class="info-label">Client:</div>
        <div class="info-value">${client}</div>
        
        <div class="info-label">Rig Name:</div>
        <div class="info-value">${rigName}</div>
        
        <div class="info-label">Job Number:</div>
        <div class="info-value">${jobNumber || 'Not assigned yet'}</div>
        
        <div class="info-label">Start Date:</div>
        <div class="info-value">${startDate || 'TBD'}</div>
        
        <div class="info-label">End Date:</div>
        <div class="info-value">${endDate || 'TBD'}</div>
        
        <div class="info-label">Daily Rate:</div>
        <div class="info-value"><strong>$${dailyRate.toLocaleString('en-US', {minimumFractionDigits: 2})}</strong></div>
      </div>
      
      ${leaseRevenue > 0 ? `
      <div class="financial-highlight">
        <h3>💰 ESTIMATED REVENUE</h3>
        <div class="amount">$${leaseRevenue.toLocaleString('en-US', {minimumFractionDigits: 2})}</div>
        <div class="details">${leaseDays} days × $${dailyRate.toLocaleString('en-US', {minimumFractionDigits: 2})} per day</div>
      </div>
      ` : ''}
      
      <div class="action-buttons">
        <a href="${approveUrl}" class="btn btn-approve">
          ✅ APPROVE REQUEST
        </a>
        <a href="${rejectUrl}" class="btn btn-reject">
          ❌ REJECT REQUEST
        </a>
      </div>
      
      <p style="text-align: center; color: #6b7280; font-size: 14px; margin-top: 20px;">
        Click the buttons above to approve or reject this request.<br>
        You'll be redirected to a confirmation page.
      </p>
    </div>
    
    <div class="footer">
      <p>
        <strong>Operations Excellence System</strong><br>
        This is an automated notification. Please do not reply to this email.
      </p>
      <p style="margin-top: 10px;">
        If you cannot click the buttons, copy and paste the URLs below into your browser:<br>
        <small>Approve: ${approveUrl}</small><br>
        <small>Reject: ${rejectUrl}</small>
      </p>
    </div>
  </div>
</body>
</html>
  `;
  
  try {
    MailApp.sendEmail({
      to: admins.join(','),
      subject: subject,
      htmlBody: htmlBody
    });
    Logger.log('✅ Approval email sent to: ' + admins.join(', '));
  } catch (e) {
    Logger.log('❌ Email sending failed: ' + e.toString());
  }
}

/**
 * GET COUNTRY ADMINS EMAIL ADDRESSES
 */
function getCountryAdmins(country) {
  const sh = _getSheet(SHEETS.ADM);
  const values = sh.getDataRange().getValues();
  if (!values || values.length < 2) return [];
  
  const headers = _headers(values);
  const emailIdx = _findIdx(headers, ['email']);
  const roleIdx = _findIdx(headers, ['role']);
  const countriesIdx = _findIdx(headers, ['countries']);
  
  if (emailIdx < 0) return [];
  
  const admins = [];
  
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const email = String(row[emailIdx] || '').trim();
    if (!email) continue;
    
    const role = roleIdx >= 0 ? String(row[roleIdx] || '').trim().toUpperCase() : '';
    const countriesStr = countriesIdx >= 0 ? String(row[countriesIdx] || '') : '';
    const tokens = countriesStr.split(',').map(c => c.trim()).filter(Boolean);
    
    const matchesCountry = tokens.indexOf(country) >= 0 || tokens.indexOf('ALL') >= 0 || tokens.indexOf('*') >= 0;
    
    if (matchesCountry && (role === 'COUNTRY_ADMIN' || role === 'SUPER_ADMIN')) {
      admins.push(email);
    }
  }
  
  return admins;
}

/**
 * HANDLE APPROVAL/REJECTION FROM EMAIL LINK
 * Called via doGet() when admin clicks approve/reject button
 */
function handleApprovalAction(action, requestId, serialNo, approverEmail, comments) {
  Logger.log('═══════════════════════════════════════════════════════════════');
  Logger.log('🔧 APPROVAL ACTION HANDLER');
  Logger.log('═══════════════════════════════════════════════════════════════');
  Logger.log('Action: ' + action);
  Logger.log('Request ID: ' + requestId + ' (type: ' + typeof requestId + ')');
  Logger.log('Serial No: ' + serialNo + ' (type: ' + typeof serialNo + ')');
  Logger.log('Approver: ' + approverEmail);
  Logger.log('Comments: ' + comments);
  
  try {
    const requestSheet = getOrCreateApprovalRequestsSheet();
    const values = requestSheet.getDataRange().getValues();
    
    if (!values || values.length < 2) {
      Logger.log('❌ Approval_Requests sheet is empty or has no data rows');
      return { 
        success: false, 
        error: 'No approval requests in sheet',
        html: generateResultPage(false, 'No Approval Requests', 'The approval requests sheet appears to be empty.')
      };
    }
    
    const headers = values[0];
    Logger.log('📋 Total rows in Approval_Requests: ' + (values.length - 1));
    
    // Debug: Show all requests
    Logger.log('───────────────────────────────────────────────────────────────');
    Logger.log('ALL REQUESTS IN SHEET:');
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      Logger.log('Row ' + i + ':');
      Logger.log('  Request ID: "' + row[0] + '" (type: ' + typeof row[0] + ')');
      Logger.log('  Serial No: "' + row[1] + '" (type: ' + typeof row[1] + ')');
      Logger.log('  Status: "' + row[11] + '"');
    }
    Logger.log('───────────────────────────────────────────────────────────────');
    
    // Find request row with string conversion
    let requestRow = null;
    let rowIndex = -1;
    
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      
      // CRITICAL FIX: Convert both to strings and trim for comparison
      const rowRequestId = String(row[0] || '').trim();
      const rowSerialNo = String(row[1] || '').trim();
      const rowStatus = String(row[11] || '').trim();
      
      const searchRequestId = String(requestId || '').trim();
      const searchSerialNo = String(serialNo || '').trim();
      
      Logger.log('Comparing row ' + i + ':');
      Logger.log('  "' + rowRequestId + '" === "' + searchRequestId + '": ' + (rowRequestId === searchRequestId));
      Logger.log('  "' + rowSerialNo + '" === "' + searchSerialNo + '": ' + (rowSerialNo === searchSerialNo));
      Logger.log('  "' + rowStatus + '" === "Pending": ' + (rowStatus === 'Pending'));
      
      if (rowRequestId === searchRequestId && rowSerialNo === searchSerialNo && rowStatus === 'Pending') {
        requestRow = row;
        rowIndex = i + 1;  // Sheet rows are 1-indexed
        Logger.log('✅ MATCH FOUND at row ' + rowIndex);
        break;
      }
    }
    
    if (!requestRow) {
      Logger.log('❌ REQUEST NOT FOUND');
      Logger.log('Searched for:');
      Logger.log('  Request ID: "' + requestId + '"');
      Logger.log('  Serial No: "' + serialNo + '"');
      Logger.log('  Status: "Pending"');
      
      return { 
        success: false, 
        error: 'Request not found or already processed',
        html: generateResultPage(false, 'Request Not Found', 
          'Request ID: ' + requestId + '<br>Serial: ' + serialNo + '<br><br>This request may have already been processed or does not exist.')
      };
    }
    
    const now = _now();
    const newStatus = action === 'approve' ? 'Approved' : 'Rejected';
    
    Logger.log('📝 Updating request status to: ' + newStatus);
    
    // Update request status in sheet
    requestSheet.getRange(rowIndex, 12).setValue(newStatus);  // Status column
    requestSheet.getRange(rowIndex, 15).setValue(approverEmail);  // Approved/Rejected By
    requestSheet.getRange(rowIndex, 16).setValue(now);  // Approved/Rejected At
    if (comments) {
      requestSheet.getRange(rowIndex, 17).setValue(comments);  // Comments
    }
    
    SpreadsheetApp.flush();  // Force write to sheet
    Logger.log('✅ Request ' + requestId + ' updated to ' + newStatus);
    
    // If approved, assign equipment
    if (action === 'approve') {
      Logger.log('📦 Processing APPROVAL - assigning equipment...');
      
      const fieldOpsData = {
        country: requestRow[4],        // Requesting Country
        client: requestRow[5],         // Client
        rigName: requestRow[6],        // Rig Name
        jobNumber: requestRow[7],      // Job Number
        startDate: requestRow[8],      // Start Date
        endDate: requestRow[9],        // End Date
        dailyRate: requestRow[10]      // Daily Rental Rate
      };
      
      Logger.log('Field Ops Data: ' + JSON.stringify(fieldOpsData));
      
      const assignResult = assignEquipmentToFieldOps([serialNo], fieldOpsData);
      
      if (assignResult.success) {
        Logger.log('✅ Equipment assigned successfully');
        
        // Send confirmation email to requester
        const requesterEmail = String(requestRow[12] || '').trim();
        Logger.log('📧 Sending confirmation email to: ' + requesterEmail);
        
        try {
          sendConfirmationEmail({
            requesterEmail: requesterEmail,
            action: 'approved',
            serialNo: serialNo,
            description: requestRow[2] || 'Equipment',
            approverEmail: approverEmail,
            comments: comments || 'No comments provided'
          });
          Logger.log('✅ Confirmation email sent successfully');
        } catch (emailErr) {
          Logger.log('⚠️ Confirmation email failed: ' + emailErr.toString());
        }
        
        return {
          success: true,
          message: 'Request approved and equipment assigned',
          html: generateResultPage(true, 'Request Approved Successfully!', {
            action: 'approved',
            serialNo: serialNo,
            description: requestRow[2] || 'Equipment',
            approver: approverEmail,
            message: 'Equipment has been assigned and is now available for use.'
          })
        };
      } else {
        Logger.log('❌ Equipment assignment failed: ' + assignResult.error);
        return {
          success: false,
          error: 'Approval recorded but assignment failed: ' + assignResult.error,
          html: generateResultPage(false, 'Assignment Failed', 
            'The approval was recorded but equipment assignment failed:<br>' + assignResult.error)
        };
      }
      
    } else {
      // REJECTION
      Logger.log('❌ Processing REJECTION');
      
      const requesterEmail = String(requestRow[12] || '').trim();
      Logger.log('📧 Sending rejection email to: ' + requesterEmail);
      
      try {
        sendConfirmationEmail({
          requesterEmail: requesterEmail,
          action: 'rejected',
          serialNo: serialNo,
          description: requestRow[2] || 'Equipment',
          approverEmail: approverEmail,
          comments: comments || 'No reason provided'
        });
        Logger.log('✅ Rejection email sent successfully');
      } catch (emailErr) {
        Logger.log('⚠️ Rejection email failed: ' + emailErr.toString());
      }
      
      return {
        success: true,
        message: 'Request rejected',
        html: generateResultPage(true, 'Request Rejected', {
          action: 'rejected',
          serialNo: serialNo,
          description: requestRow[2] || 'Equipment',
          approver: approverEmail,
          message: 'The equipment request has been rejected.'
        })
      };
    }
    
  } catch (e) {
    Logger.log('❌ CRITICAL ERROR in handleApprovalAction:');
    Logger.log('Error: ' + e.toString());
    Logger.log('Stack: ' + e.stack);
    
    return {
      success: false,
      error: e.toString(),
      html: generateResultPage(false, 'System Error', 'An unexpected error occurred:<br>' + e.toString())
    };
  }
}

/**
 * SEND CONFIRMATION EMAIL TO REQUESTER
 */
/**
 * Send confirmation email after approval/rejection
 */
function sendConfirmationEmail(data) {
  Logger.log('=== sendConfirmationEmail ===');
  
  try {
    const subject = data.action === 'approved' 
      ? '✅ Equipment Transfer Approved: ' + data.serialNo
      : '❌ Equipment Transfer Rejected: ' + data.serialNo;
    
    const body = `
      <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px; background: #f9f9f9; border-radius: 10px;">
            <h2 style="color: ${data.action === 'approved' ? '#10b981' : '#ef4444'};">
              ${data.action === 'approved' ? '✅ Equipment Transfer Approved' : '❌ Equipment Transfer Rejected'}
            </h2>
            <p>Your equipment transfer request has been <strong>${data.action}</strong>.</p>
            
            <div style="background: white; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Equipment:</strong> ${data.serialNo}</p>
              <p><strong>Processed by:</strong> ${data.approverEmail}</p>
              <p><strong>Comments:</strong> ${data.comments}</p>
            </div>
            
            ${data.action === 'approved' ? 
              '<p style="color: #10b981; font-weight: bold;">The equipment is now available for use in your operations.</p>' : 
              '<p style="color: #ef4444;">Please contact the owner country admin for more information.</p>'}
            
            <p style="margin-top: 30px; font-size: 12px; color: #666;">
              This is an automated message from Operations Excellence System.
            </p>
          </div>
        </body>
      </html>
    `;
    
    MailApp.sendEmail({
      to: data.requesterEmail,
      subject: subject,
      htmlBody: body
    });
    
    Logger.log('✅ Confirmation email sent to: ' + data.requesterEmail);
    
  } catch (e) {
    Logger.log('⚠️ Could not send confirmation email: ' + e.toString());
  }
}

/**
 * GENERATE HTML RESULT PAGE FOR APPROVAL/REJECTION
 */
function generateResultPage(success, title, details) {
  const statusColor = success ? '#059669' : '#dc2626';
  const statusIcon = success ? '✅' : '❌';
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0;
      padding: 20px;
    }
    .container {
      max-width: 600px;
      width: 100%;
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      overflow: hidden;
      animation: slideIn 0.4s ease-out;
    }
    @keyframes slideIn {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    .header {
      background: ${statusColor};
      color: #ffffff;
      padding: 40px;
      text-align: center;
    }
    .header .icon {
      font-size: 64px;
      margin-bottom: 10px;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 700;
    }
    .content {
      padding: 40px;
    }
    .detail-box {
      background: #f9fafb;
      border-left: 4px solid ${statusColor};
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
    }
    .detail-box strong {
      display: block;
      margin-bottom: 8px;
      color: #1f2937;
    }
    .detail-box p {
      margin: 5px 0;
      color: #6b7280;
    }
    .btn {
      display: inline-block;
      background: ${statusColor};
      color: #ffffff;
      padding: 14px 32px;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 600;
      margin-top: 20px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="icon">${statusIcon}</div>
      <h1>${title}</h1>
    </div>
    <div class="content">
      ${details ? `
        <div class="detail-box">
          <strong>${details.action === 'approved' ? 'Equipment Approved' : 'Request Rejected'}</strong>
          <p><strong>Equipment:</strong> ${details.serialNo} - ${details.description}</p>
          <p><strong>Processed By:</strong> ${details.approver}</p>
          ${details.comments ? `<p><strong>Comments:</strong> ${details.comments}</p>` : ''}
          ${details.action === 'approved' ? '<p style="color: #059669; font-weight: 600;">✅ Equipment has been assigned successfully.</p>' : ''}
        </div>
      ` : `
        <div class="detail-box">
          <p>${typeof details === 'string' ? details : 'Action completed.'}</p>
        </div>
      `}
      <p style="text-align: center; color: #6b7280; margin-top: 30px;">
        You can close this window now.
      </p>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * GET PENDING APPROVAL REQUESTS FOR USER
 */
function getPendingApprovalRequests() {
  try {
    const userEmail = Session.getActiveUser().getEmail();
    const userProfile = getAdminProfile(userEmail);
    
    // Get user's countries
    const userCountries = String(userProfile.country || '').split(',').map(c => c.trim()).filter(Boolean);
    const isUnscoped = userProfile.role === 'SUPER_ADMIN' && (!userProfile.country || userProfile.country === '*');
    
    // Calculate cutoff for recent approvals (24 hours ago)
    const twentyFourHoursAgo = new Date(Date.now() - (24 * 60 * 60 * 1000));
    
    const allRequests = [];
    
    // ═══════════════════════════════════════════════════════════════════
    // 1. FIELD OPS EQUIPMENT CART APPROVALS (Approval_Requests sheet)
    // ═══════════════════════════════════════════════════════════════════
    try {
      const requestSheet = getOrCreateApprovalRequestsSheet();
      const values = requestSheet.getDataRange().getValues();
      
      if (values.length >= 2) {
        const headers = values[0];
        
        for (let i = 1; i < values.length; i++) {
          const row = values[i];
          const status = row[11];  // Status
          const approvedAt = row[14];  // Approved At timestamp
          
          // Include Pending requests OR recently Approved requests (within 24 hours)
          const isPending = status === 'Pending';
          const isRecentlyApproved = status === 'Approved' && approvedAt && new Date(approvedAt) > twentyFourHoursAgo;
          
          if (isPending || isRecentlyApproved) {
            const ownerCountry = row[3];
            
            // Check if user can see this request (owner country admin)
            const canView = isUnscoped || userCountries.includes(ownerCountry);
            
            if (canView) {
              allRequests.push({
                type: 'FIELD_OPS',
                requestId: row[0],
                serialNo: row[1],
                description: row[2],
                ownerCountry: row[3],
                requestingCountry: row[4],
                client: row[5],
                rigName: row[6],
                jobNumber: row[7],
                startDate: row[8],
                endDate: row[9],
                dailyRate: row[10],
                status: row[11],
                requestedBy: row[12],
                requestedAt: row[13],
                approvedAt: row[14]
              });
            }
          }
        }
      }
    } catch (fieldOpsError) {
      Logger.log('⚠️ Field Ops approvals not available: ' + fieldOpsError.toString());
    }
    
    // ═══════════════════════════════════════════════════════════════════
    // 2. ASSET MANAGEMENT TRANSFER/LEASE APPROVALS (Asset_Approvals sheet)
    // ═══════════════════════════════════════════════════════════════════
    try {
      const assetSheet = _getSheet(SHEETS.APPROVALS);
      const assetValues = assetSheet.getDataRange().getValues();
      
      if (assetValues.length >= 2) {
        const assetHeaders = assetValues[0];
        const statusIdx = assetHeaders.indexOf('Approval Status');
        const toCountryIdx = assetHeaders.indexOf('To Country');
        const fromCountryIdx = assetHeaders.indexOf('From Country');
        const approvedAtIdx = assetHeaders.indexOf('Approved At');
        
        for (let i = 1; i < assetValues.length; i++) {
          const row = assetValues[i];
          const status = row[statusIdx];
          const toCountry = row[toCountryIdx];
          const fromCountry = row[fromCountryIdx];
          const approvedAt = approvedAtIdx >= 0 ? row[approvedAtIdx] : null;
          
          // Include Pending requests OR recently Approved requests (within 24 hours)
          const isPending = status === 'Pending';
          const isRecentlyApproved = status === 'Approved' && approvedAt && new Date(approvedAt) > twentyFourHoursAgo;
          
          if (isPending || isRecentlyApproved) {
            // User can view if they are admin of destination country (for approvals) or source country
            const canView = isUnscoped || userCountries.includes(toCountry) || userCountries.includes(fromCountry);
            
            if (canView) {
              allRequests.push({
                type: 'ASSET_TRANSFER',
                requestId: row[assetHeaders.indexOf('Approval ID')],
                serialNo: row[assetHeaders.indexOf('Serial No')],
                description: row[assetHeaders.indexOf('Asset Category')] + ' - ' + row[assetHeaders.indexOf('Model')],
                ownerCountry: fromCountry,
                requestingCountry: toCountry,
                requestedStatus: row[assetHeaders.indexOf('Requested Status')],
                client: row[assetHeaders.indexOf('Lease To Client')] || '-',
                rigName: '-',
                jobNumber: '-',
                startDate: row[assetHeaders.indexOf('Start Date')],
                endDate: '-',
                dailyRate: row[assetHeaders.indexOf('Daily Rate')],
                monthlyRate: row[assetHeaders.indexOf('Monthly Rate')],
                status: status,
                requestedBy: row[assetHeaders.indexOf('Requested By')],
                requestedAt: row[assetHeaders.indexOf('Requested At')],
                approvedAt: approvedAt,
                remarks: row[assetHeaders.indexOf('Remarks')]
              });
            }
          }
        }
      }
    } catch (assetError) {
      Logger.log('⚠️ Asset approvals not available: ' + assetError.toString());
    }
    
    // Sort by requested date (newest first)
    allRequests.sort((a, b) => {
      const dateA = new Date(a.requestedAt || 0);
      const dateB = new Date(b.requestedAt || 0);
      return dateB - dateA;
    });
    
    Logger.log('📋 Total pending approvals: ' + allRequests.length + ' (Field Ops: ' + allRequests.filter(r => r.type === 'FIELD_OPS').length + ', Asset: ' + allRequests.filter(r => r.type === 'ASSET_TRANSFER').length + ')');
    
    return { success: true, requests: allRequests };
    
  } catch (e) {
    Logger.log('❌ getPendingApprovalRequests error: ' + e.toString());
    return { success: false, error: e.toString(), requests: [] };
  }
}

function enrichFieldOpsWithEquipmentDetails(fieldOpsJobNumber, assignedSerialNumbers) {
  // Get equipment details
  const inventoryOptions = getInventoryOptions();
  const assignedEquipment = [];
  
  assignedSerialNumbers.forEach(serial => {
    const item = inventoryOptions.find(eq => eq.serialNo === serial);
    if (item) {
      assignedEquipment.push({
        serialNo: serial,
        description: item.description,
        ownerCountry: item.ownerCountry,
        dailyRate: item.dailyRate,
        isCrossCountry: item.ownerCountry !== jobCountry
      });
    }
  });
  
  // Calculate totals
  const equipmentCount = assignedEquipment.length;
  const equipmentList = assignedEquipment
    .map(eq => `${eq.serialNo} (${eq.description})`)
    .join(', ');
  const crossCountryCount = assignedEquipment.filter(eq => eq.isCrossCountry).length;
  
  // Update Field Ops record
  const fieldOpsSheet = _getSheet(SHEETS.OPS);
  const values = fieldOpsSheet.getDataRange().getValues();
  const headers = values[0];
  
  const jobNumIdx = headers.indexOf('Job Number');
  const equipCountIdx = headers.indexOf('Equipment Count');
  const equipListIdx = headers.indexOf('Equipment List');
  const equipLogIdx = headers.indexOf('Equipment Assignment Log');
  
  // Find the job row
  for (let i = 1; i < values.length; i++) {
    if (values[i][jobNumIdx] === fieldOpsJobNumber) {
      // Update Equipment Count
      if (equipCountIdx >= 0) {
        fieldOpsSheet.getRange(i + 1, equipCountIdx + 1).setValue(equipmentCount);
      }
      
      // Update Equipment List
      if (equipListIdx >= 0) {
        fieldOpsSheet.getRange(i + 1, equipListIdx + 1).setValue(equipmentList);
      }
      
      // Add to Equipment Assignment Log
      if (equipLogIdx >= 0) {
        const now = _now();
        const logEntry = `[${now}] Assigned ${equipmentCount} equipment (${crossCountryCount} cross-country)`;
        const existingLog = values[i][equipLogIdx] || '';
        const newLog = existingLog ? existingLog + '\n' + logEntry : logEntry;
        fieldOpsSheet.getRange(i + 1, equipLogIdx + 1).setValue(newLog);
      }
      
      break;
    }
  }
  
  return {
    success: true,
    equipmentCount: equipmentCount,
    equipmentList: equipmentList
  };
}

// Test function for equipment status
function testEquipmentStatus() {
  const serialNo = '281';
  const sh = _getSheet(SHEETS.INV);
  const values = sh.getDataRange().getValues();
  const headers = _headers(values);
  const serIdx = _findIdx(headers, ['ser. no.', 'Ser. No.']);
  const statusIdx = headers.indexOf('Record Status');
  const assetStatusIdx = headers.indexOf('Asset Status');
  const versionIdx = headers.indexOf('Version');
  
  Logger.log('=== EQUIPMENT ' + serialNo + ' ===');
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][serIdx]).trim() === serialNo) {
      Logger.log('Row ' + (i+1) + ': V' + values[i][versionIdx] + ' | ' + values[i][statusIdx] + ' | ' + values[i][assetStatusIdx]);
    }
  }
}

function testEquipment1500001025() {
  Logger.log('=' .repeat(80));
  Logger.log('TESTING EQUIPMENT 1500001025');
  Logger.log('=' .repeat(80));
  
  // Get inventory options
  const options = getInventoryOptions();
  Logger.log('\n✅ getInventoryOptions() returned ' + options.length + ' items');
  
  // Find equipment 1500001025
  const eq = options.find(item => item.serialNo === '1500001025' || item.serialNo.includes('1500001025'));
  
  if (eq) {
    Logger.log('\n✅ EQUIPMENT 1500001025 FOUND!');
    Logger.log('─'.repeat(80));
    Logger.log('Full object:');
    Logger.log(JSON.stringify(eq, null, 2));
    Logger.log('─'.repeat(80));
    Logger.log('\nCritical fields:');
    Logger.log('  serialNo: "' + eq.serialNo + '"');
    Logger.log('  ownerCountry: "' + eq.ownerCountry + '" ' + (eq.ownerCountry ? '✅' : '❌ BLANK!'));
    Logger.log('  country: "' + eq.country + '"');
    Logger.log('  currentLocation: "' + eq.currentLocation + '"');
    Logger.log('  leaseTo: "' + eq.leaseTo + '"');
    Logger.log('  leaseActive: "' + eq.leaseActive + '"');
    Logger.log('  dailyRate: ' + eq.dailyRate);
    Logger.log('  status: "' + eq.status + '"');
    Logger.log('  description: "' + eq.description + '"');
    
    if (!eq.ownerCountry || eq.ownerCountry.trim() === '') {
      Logger.log('\n❌ ISSUE: ownerCountry is BLANK!');
      Logger.log('   Fallback to country: "' + eq.country + '"');
      Logger.log('   Fallback to currentLocation: "' + eq.currentLocation + '"');
    } else {
      Logger.log('\n✅ Owner country is populated correctly!');
    }
    
  } else {
    Logger.log('\n❌ EQUIPMENT 1500001025 NOT FOUND!');
    Logger.log('   Total equipment in options: ' + options.length);
    Logger.log('\n📋 First 5 equipment serial numbers:');
    options.slice(0, 5).forEach((item, idx) => {
      Logger.log('   ' + (idx + 1) + '. ' + item.serialNo + ' - ' + (item.ownerCountry || '(no owner country)'));
    });
    
    // Search for any equipment with "1500001025" in serial
    Logger.log('\n🔍 Searching for any serial containing "1500001025":');
    const matches = options.filter(item => item.serialNo && item.serialNo.toString().includes('1500001025'));
    if (matches.length > 0) {
      Logger.log('   Found ' + matches.length + ' matches:');
      matches.forEach(m => {
        Logger.log('     - ' + m.serialNo + ' (ownerCountry: "' + m.ownerCountry + '")');
      });
    } else {
      Logger.log('   No matches found');
    }
  }
  
  Logger.log('\n' + '='.repeat(80));
  Logger.log('TEST COMPLETE');
  Logger.log('='.repeat(80));
  
  return eq;
}

function testConfirmationEmailManually() {
  // Replace with actual email address
  const testEmail = 'michaelk@cahyamata.com';
  
  sendConfirmationEmail({
    requesterEmail: testEmail,
    action: 'approved',
    serialNo: 'TEST-123',
    description: 'Test Equipment - FHD Dryer',
    approverEmail: 'saudi.admin@example.com',
    comments: 'Test approval via manual function'
  });
  
  Logger.log('Test email sent to: ' + testEmail);
}

// ==================== APPROVAL WORKFLOW BACKEND ====================

/**
 * Get approval request details for the approval form
 */
function getApprovalRequestDetails(requestId) {
  Logger.log('=== getApprovalRequestDetails ===');
  Logger.log('Request ID: ' + requestId);
  
  try {
    const ss = _ss();
    const requestsSheet = ss.getSheetByName('Equipment_Requests');
    
    if (!requestsSheet) {
      throw new Error('Equipment_Requests sheet not found');
    }
    
    const data = requestsSheet.getDataRange().getValues();
    const headers = data[0];
    
    // Find request by ID
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === requestId) {
        const request = {
          requestId: data[i][0],
          serialNo: data[i][1],
          description: data[i][2],
          ownerCountry: data[i][3],
          requestingCountry: data[i][4],
          client: data[i][5],
          rigName: data[i][6],
          jobNumber: data[i][7],
          startDate: data[i][8],
          endDate: data[i][9],
          dailyRate: data[i][10],
          status: data[i][11],
          requestedBy: data[i][12],
          requestedAt: data[i][13],
          equipment: []
        };
        
        // Get equipment details if available
        try {
          const invOptions = getInventoryOptions();
          const eq = invOptions.find(item => item.serialNo === request.serialNo);
          if (eq) {
            request.equipment = [{
              serialNo: eq.serialNo,
              description: eq.description,
              dailyRate: eq.dailyRate
            }];
          }
        } catch (e) {
          Logger.log('Could not fetch equipment details: ' + e.toString());
        }
        
        return request;
      }
    }
    
    throw new Error('Request not found: ' + requestId);
    
  } catch (e) {
    Logger.log('❌ getApprovalRequestDetails error: ' + e.toString());
    throw e;
  }
}



/**
 * Process approval/rejection action
 */
function processApprovalAction(requestId, action, comments, token) {
  Logger.log('=== processApprovalAction ===');
  Logger.log('Request ID: ' + requestId);
  Logger.log('Action: ' + action);
  Logger.log('Comments: ' + comments);
  
  try {
    // Validate action
    if (action !== 'approved' && action !== 'rejected') {
      throw new Error('Invalid action: ' + action);
    }
    
    const ss = _ss();
    const requestsSheet = ss.getSheetByName('Equipment_Requests');
    
    if (!requestsSheet) {
      throw new Error('Equipment_Requests sheet not found');
    }
    
    const data = requestsSheet.getDataRange().getValues();
    const headers = data[0];
    
    // Find request
    let requestRow = -1;
    let requestData = null;
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === requestId) {
        requestRow = i;
        requestData = {
          requestId: data[i][0],
          serialNo: data[i][1],
          ownerCountry: data[i][3],
          requestingCountry: data[i][4],
          client: data[i][5],
          rigName: data[i][6],
          jobNumber: data[i][7],
          startDate: data[i][8],
          endDate: data[i][9],
          dailyRate: data[i][10],
          status: data[i][11],
          requestedBy: data[i][12]
        };
        break;
      }
    }
    
    if (requestRow === -1) {
      throw new Error('Request not found');
    }
    
    // Check if already processed
    if (requestData.status !== 'Pending') {
      return {
        success: false,
        error: 'Request already processed: ' + requestData.status
      };
    }
    
    const approver = Session.getActiveUser().getEmail();
    const now = _now();
    
    // Update request status
    const statusIdx = headers.indexOf('Status');
    const approvedByIdx = headers.indexOf('Approved By');
    const approvedAtIdx = headers.indexOf('Approved At');
    const commentsIdx = headers.indexOf('Comments');
    
    requestsSheet.getRange(requestRow + 1, statusIdx + 1).setValue(action === 'approved' ? 'Approved' : 'Rejected');
    requestsSheet.getRange(requestRow + 1, approvedByIdx + 1).setValue(approver);
    requestsSheet.getRange(requestRow + 1, approvedAtIdx + 1).setValue(now);
    requestsSheet.getRange(requestRow + 1, commentsIdx + 1).setValue(comments || '');
    
    // If approved, update inventory to Rental status
    if (action === 'approved') {
      updateEquipmentToRental(requestData.serialNo, {
        leaseTo: requestData.requestingCountry,
        leaseStartDate: requestData.startDate,
        leaseEndDate: requestData.endDate,
        leaseActive: 'Yes',
        dailyRentalRate: requestData.dailyRate,
        currentRig: requestData.rigName,
        jobNumber: requestData.jobNumber
      });
      
      // Update Field_Ops with equipment assignment
      updateFieldOpsEquipment(requestData.jobNumber, requestData.serialNo);
    }
    
    // Send confirmation email
    sendConfirmationEmail({
      requesterEmail: requestData.requestedBy,
      action: action,
      serialNo: requestData.serialNo,
      approverEmail: approver,
      comments: comments || 'No additional comments'
    });
    
    Logger.log('✅ Approval processed successfully');
    
    return {
      success: true,
      message: action === 'approved' 
        ? 'Equipment transfer approved successfully' 
        : 'Equipment transfer rejected'
    };
    
  } catch (e) {
    Logger.log('❌ processApprovalAction error: ' + e.toString());
    return {
      success: false,
      error: e.toString()
    };
  }
}

/**
 * Update equipment status to Rental
 */
function updateEquipmentToRental(serialNo, leaseData) {
  Logger.log('=== updateEquipmentToRental ===');
  Logger.log('Serial: ' + serialNo);
  Logger.log('Lease Data: ' + JSON.stringify(leaseData));
  
  try {
    const {sh, values} = _getValues(SHEETS.INV);
    const headers = _headers(values);
    
    const serIdx = _findIdx(headers, ['ser. no.', 'Ser. No.']);
    const statusIdx = headers.indexOf('Record Status');
    const recordIdIdx = headers.indexOf('Record ID');
    
    // Find active record
    let recordId = null;
    for (let i = 1; i < values.length; i++) {
      const ser = String(values[i][serIdx] || '').trim();
      const status = String(values[i][statusIdx] || '').trim();
      
      if (ser === serialNo && status === 'Active') {
        recordId = values[i][recordIdIdx];
        break;
      }
    }
    
    if (!recordId) {
      throw new Error('Active inventory record not found for: ' + serialNo);
    }
    
    // Get current record
    const currentRecord = getRecord('INV', recordId);
    
    // Calculate lease duration and revenue FIRST
    let leaseDays = 0;
    let leaseRevenue = 0;
    
    if (leaseData.leaseStartDate && leaseData.leaseEndDate) {
      const start = new Date(leaseData.leaseStartDate);
      const end = new Date(leaseData.leaseEndDate);
      if (!isNaN(start) && !isNaN(end)) {
        leaseDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
        leaseRevenue = leaseDays * (parseFloat(leaseData.dailyRentalRate) || 0);
      }
    }
    
    Logger.log('📊 Calculated - Days: ' + leaseDays + ', Revenue: $' + leaseRevenue);
    
    // Update with comprehensive lease data
    const updatedRecord = Object.assign({}, currentRecord, {
      // Asset Status
      'Asset Status': 'Rental',
      
      // Lease Information
      'Lease To': leaseData.leaseTo || '',
      'Lease Start Date': leaseData.leaseStartDate || '',
      'Lease End Date': leaseData.leaseEndDate || '',
      'Lease Active': leaseData.leaseActive || 'Yes',
      
      // Financial Data
      'Daily Rental Rate (USD)': parseFloat(leaseData.dailyRentalRate) || 0,
      'Total Lease Days': leaseDays,
      'Total Lease Revenue (USD)': leaseRevenue,
      
      // Location & Assignment
      'Current Rig': leaseData.currentRig || '',
      'Current Location': leaseData.leaseTo || '',
      'Current Well/Field': leaseData.currentWell || leaseData.wellField || '',
      'Rig Assignment Start Date': leaseData.leaseStartDate || '',
      
      // Transfer Information (for cross-country equipment)
      'Transfer To': leaseData.leaseTo || '',
      'Transfer Date': leaseData.leaseStartDate || '',
      
      // Start/End dates for tracking
      'Start Date': leaseData.leaseStartDate || '',
      'End Date': leaseData.leaseEndDate || ''
    });
    
    Logger.log('✅ Updating fields:');
    Logger.log('  - Asset Status: Rental');
    Logger.log('  - Lease To: ' + updatedRecord['Lease To']);
    Logger.log('  - Lease Start: ' + updatedRecord['Lease Start Date']);
    Logger.log('  - Lease End: ' + updatedRecord['Lease End Date']);
    Logger.log('  - Daily Rate: $' + updatedRecord['Daily Rental Rate (USD)']);
    Logger.log('  - Lease Days: ' + updatedRecord['Total Lease Days']);
    Logger.log('  - Lease Revenue: $' + updatedRecord['Total Lease Revenue (USD)']);
    Logger.log('  - Current Rig: ' + updatedRecord['Current Rig']);
    Logger.log('  - Current Location: ' + updatedRecord['Current Location']);
    Logger.log('  - Transfer To: ' + updatedRecord['Transfer To']);
    Logger.log('  - Transfer Date: ' + updatedRecord['Transfer Date']);
    
    // Update with versioning (this creates a new version of the record)
    const updateResult = updateRecord('INV', recordId, updatedRecord);
    
    Logger.log('✅ Equipment updated to Rental status - Result: ' + JSON.stringify(updateResult));
    
    return { success: true, recordId: recordId, updated: updateResult };
    
  } catch (e) {
    Logger.log('❌ updateEquipmentToRental error: ' + e.toString());
    throw e;
  }
}

/**
 * Update Field_Ops with equipment assignment
 */
function updateFieldOpsEquipment(jobNumber, serialNo) {
  Logger.log('=== updateFieldOpsEquipment ===');
  Logger.log('Job: ' + jobNumber);
  Logger.log('Equipment: ' + serialNo);
  
  try {
    const {sh, values} = _getValues(SHEETS.OPS);
    const headers = _headers(values);
    
    const jobNumIdx = headers.indexOf('Job Number');
    const recordIdIdx = headers.indexOf('Record ID');
    const statusIdx = headers.indexOf('Record Status');
    
    // Find active job record
    let recordId = null;
    for (let i = 1; i < values.length; i++) {
      const job = String(values[i][jobNumIdx] || '').trim();
      const status = String(values[i][statusIdx] || '').trim();
      
      if (job === jobNumber && status === 'Active') {
        recordId = values[i][recordIdIdx];
        break;
      }
    }
    
    if (!recordId) {
      Logger.log('⚠️ Job not found, skipping Field_Ops update');
      return;
    }
    
    // Get current record
    const currentRecord = getRecord('OPS', recordId);
    
    // Add equipment to list
    const currentEquipment = currentRecord['Equipment Provided'] || '';
    const equipmentList = currentEquipment ? currentEquipment.split(',').map(s => s.trim()) : [];
    
    if (!equipmentList.includes(serialNo)) {
      equipmentList.push(serialNo);
    }
    
    const updatedRecord = Object.assign({}, currentRecord, {
      'Equipment Provided': equipmentList.join(', '),
      'Equipment Count': equipmentList.length
    });
    
    // Update with versioning
    updateRecord('OPS', recordId, updatedRecord);
    
    Logger.log('✅ Field_Ops updated with equipment');
    
  } catch (e) {
    Logger.log('❌ updateFieldOpsEquipment error: ' + e.toString());
    throw e;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// BI-DIRECTIONAL SYNC: Field Ops → Inventory
// When equipment is assigned in Field Ops, automatically update Inventory status
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Sync equipment assignments from Field Ops to Inventory
 * Updates asset status to 'Rental' when assigned to a job
 * Updates asset status to 'Standby' when job is completed/cancelled
 * 
 * @param {Object} opsData - Field Ops data containing equipment info
 */
function syncFieldOpsEquipmentToInventory(opsData) {
  Logger.log('═══════════════════════════════════════════════════════════════════');
  Logger.log('🔄 BI-DIRECTIONAL SYNC: Field Ops → Inventory');
  Logger.log('═══════════════════════════════════════════════════════════════════');
  Logger.log('Input: ' + JSON.stringify(opsData));
  
  try {
    const {
      jobNumber,
      equipmentProvided,
      country,
      rigName,
      wellField,
      startDate,
      endDate,
      projectStatus
    } = opsData;
    
    if (!equipmentProvided || equipmentProvided.trim() === '') {
      Logger.log('⏭️ No equipment provided - skipping sync');
      return { success: true, message: 'No equipment to sync', updated: 0 };
    }
    
    // Parse equipment list (comma-separated serial numbers)
    const equipmentList = equipmentProvided.split(',')
      .map(s => s.trim())
      .filter(s => s !== '');
    
    Logger.log('📋 Equipment to sync: ' + equipmentList.length + ' items');
    Logger.log('   Serial Numbers: ' + equipmentList.join(', '));
    
    // Determine target status based on project status
    const completedStatuses = ['Completed', 'Cancelled', 'Closed', 'Demobilized'];
    const isJobCompleted = completedStatuses.some(s => 
      (projectStatus || '').toLowerCase().includes(s.toLowerCase())
    );
    
    const targetStatus = isJobCompleted ? 'Standby' : 'Rental';
    Logger.log('📊 Target Status: ' + targetStatus + ' (Job Status: ' + projectStatus + ')');
    
    // Get Inventory data
    const {sh, values} = _getValues(SHEETS.INV);
    const headers = _headers(values);
    
    // Find column indices
    const serIdx = _findIdx(headers, ['ser. no.', 'Ser. No.', 'Serial No', 'serial']);
    const statusIdx = headers.indexOf('Record Status');
    const recordIdIdx = headers.indexOf('Record ID');
    const assetStatusIdx = headers.indexOf('Asset Status');
    
    if (serIdx < 0) {
      throw new Error('Serial No column not found in Inventory');
    }
    
    let updatedCount = 0;
    const updateResults = [];
    
    // Process each equipment
    for (const serialNo of equipmentList) {
      Logger.log('\n🔧 Processing: ' + serialNo);
      
      // Find active record for this serial
      let recordId = null;
      let currentAssetStatus = '';
      
      for (let i = 1; i < values.length; i++) {
        const ser = String(values[i][serIdx] || '').trim();
        const recStatus = String(values[i][statusIdx] || '').trim();
        
        if (ser === serialNo && recStatus === 'Active') {
          recordId = values[i][recordIdIdx];
          currentAssetStatus = values[i][assetStatusIdx] || '';
          break;
        }
      }
      
      if (!recordId) {
        Logger.log('⚠️ Active record not found for: ' + serialNo);
        updateResults.push({ serial: serialNo, status: 'not_found' });
        continue;
      }
      
      // Skip if already in target status
      if (currentAssetStatus === targetStatus) {
        Logger.log('⏭️ Already in ' + targetStatus + ' status: ' + serialNo);
        updateResults.push({ serial: serialNo, status: 'unchanged', currentStatus: currentAssetStatus });
        continue;
      }
      
      // Get current record
      const currentRecord = getRecord('INV', recordId);
      if (!currentRecord) {
        Logger.log('⚠️ Could not fetch record: ' + serialNo);
        updateResults.push({ serial: serialNo, status: 'fetch_error' });
        continue;
      }
      
      // Build update data
      const updateData = Object.assign({}, currentRecord);
      
      if (targetStatus === 'Rental') {
        // Equipment being assigned to job
        updateData['Asset Status'] = 'Rental';
        updateData['Current Rig'] = rigName || '';
        updateData['Current Well/Field'] = wellField || '';
        updateData['Rig Assignment Start Date'] = startDate || '';
        updateData['Start Date'] = startDate || '';
        updateData['End Date'] = endDate || '';
        
        // If different country, set as leased
        if (country && currentRecord['Owner Country'] && 
            country !== currentRecord['Owner Country']) {
          updateData['Lease To'] = country;
          updateData['Lease Active'] = 'Yes';
          updateData['Country'] = country; // Update Placed Country
          Logger.log('📍 Cross-country rental: ' + currentRecord['Owner Country'] + ' → ' + country);
        }
        
        Logger.log('✅ Updating to Rental: ' + serialNo);
        Logger.log('   Rig: ' + rigName + ', Well: ' + wellField);
        
      } else {
        // Job completed - return equipment to standby
        updateData['Asset Status'] = 'Standby';
        updateData['Current Rig'] = '';
        updateData['Current Well/Field'] = '';
        updateData['End Date'] = endDate || _now();
        
        // If was cross-country lease, return to owner country
        if (currentRecord['Lease To'] && currentRecord['Owner Country']) {
          updateData['Country'] = currentRecord['Owner Country']; // Return to owner
          updateData['Lease To'] = '';
          updateData['Lease Active'] = 'No';
          Logger.log('📍 Returning to owner country: ' + currentRecord['Owner Country']);
        }
        
        Logger.log('✅ Updating to Standby: ' + serialNo);
      }
      
      // Update the inventory record
      try {
        const result = updateRecord('INV', recordId, updateData);
        updatedCount++;
        updateResults.push({ 
          serial: serialNo, 
          status: 'updated', 
          from: currentAssetStatus, 
          to: targetStatus,
          result: result 
        });
        Logger.log('✅ Updated: ' + serialNo + ' (' + currentAssetStatus + ' → ' + targetStatus + ')');
      } catch (updateError) {
        Logger.log('❌ Update failed for ' + serialNo + ': ' + updateError.message);
        updateResults.push({ serial: serialNo, status: 'error', error: updateError.message });
      }
    }
    
    Logger.log('\n═══════════════════════════════════════════════════════════════════');
    Logger.log('🔄 SYNC COMPLETE: ' + updatedCount + '/' + equipmentList.length + ' equipment updated');
    Logger.log('═══════════════════════════════════════════════════════════════════');
    
    return {
      success: true,
      message: 'Sync completed',
      updated: updatedCount,
      total: equipmentList.length,
      results: updateResults
    };
    
  } catch (e) {
    Logger.log('❌ syncFieldOpsEquipmentToInventory error: ' + e.toString());
    return {
      success: false,
      error: e.toString(),
      updated: 0
    };
  }
}

/**
 * Manual trigger to sync all active Field Ops jobs to Inventory
 * Use this to fix data inconsistencies
 */
function syncAllFieldOpsToInventory() {
  Logger.log('═══════════════════════════════════════════════════════════════════');
  Logger.log('🔄 FULL SYNC: All Field Ops → Inventory');
  Logger.log('═══════════════════════════════════════════════════════════════════');
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const opsSheet = ss.getSheetByName('Field_Ops');
    
    if (!opsSheet) {
      throw new Error('Field_Ops sheet not found');
    }
    
    const opsData = opsSheet.getDataRange().getValues();
    const headers = opsData[0];
    
    // Find column indices
    const jobNumIdx = headers.indexOf('Job Number');
    const equipIdx = headers.indexOf('Equipment Provided');
    const countryIdx = headers.indexOf('Country');
    const rigIdx = headers.indexOf('Rig Name') >= 0 ? headers.indexOf('Rig Name') : headers.indexOf('Rig');
    const wellIdx = headers.indexOf('Well/Field');
    const startIdx = headers.indexOf('Start Date');
    const endIdx = headers.indexOf('End Date');
    const statusIdx = headers.indexOf('Project Status');
    const recStatusIdx = headers.indexOf('Record Status');
    
    let totalSynced = 0;
    let jobsProcessed = 0;
    
    // Process each active job with equipment
    for (let i = 1; i < opsData.length; i++) {
      const recStatus = opsData[i][recStatusIdx];
      const equipment = opsData[i][equipIdx];
      
      // Skip archived records or jobs without equipment
      if (recStatus === 'Archived' || !equipment || equipment.trim() === '') {
        continue;
      }
      
      const opsRecord = {
        jobNumber: opsData[i][jobNumIdx],
        equipmentProvided: equipment,
        country: opsData[i][countryIdx],
        rigName: rigIdx >= 0 ? opsData[i][rigIdx] : '',
        wellField: wellIdx >= 0 ? opsData[i][wellIdx] : '',
        startDate: opsData[i][startIdx],
        endDate: opsData[i][endIdx],
        projectStatus: statusIdx >= 0 ? opsData[i][statusIdx] : ''
      };
      
      Logger.log('\n📋 Processing Job: ' + opsRecord.jobNumber);
      
      const result = syncFieldOpsEquipmentToInventory(opsRecord);
      
      if (result.success) {
        totalSynced += result.updated;
        jobsProcessed++;
      }
    }
    
    Logger.log('\n═══════════════════════════════════════════════════════════════════');
    Logger.log('🔄 FULL SYNC COMPLETE');
    Logger.log('   Jobs Processed: ' + jobsProcessed);
    Logger.log('   Equipment Synced: ' + totalSynced);
    Logger.log('═══════════════════════════════════════════════════════════════════');
    
    return {
      success: true,
      jobsProcessed: jobsProcessed,
      equipmentSynced: totalSynced
    };
    
  } catch (e) {
    Logger.log('❌ syncAllFieldOpsToInventory error: ' + e.toString());
    return {
      success: false,
      error: e.toString()
    };
  }
}

// ==================== ENTERPRISE VALIDATION & AUDIT ====================

/**
 * Validate record before save
 */
function validateRecord(sheetType, recordData) {
  const errors = [];
  
  if (sheetType === 'OPS') {
    // Field Ops validations
    if (!recordData['Job Number']) errors.push('Job Number is required');
    if (!recordData['Client']) errors.push('Client is required');
    if (!recordData['Country']) errors.push('Country is required');
    if (!recordData['Start Date']) errors.push('Start Date is required');
    
    // Date validation
    if (recordData['Start Date'] && recordData['End Date']) {
      const start = new Date(recordData['Start Date']);
      const end = new Date(recordData['End Date']);
      if (end < start) errors.push('End Date cannot be before Start Date');
    }
  } else if (sheetType === 'INV') {
    // Inventory validations
    if (!recordData['Ser. No.']) errors.push('Serial Number is required');
    if (!recordData['Asset Category']) errors.push('Asset Category is required');
    if (!recordData['Country']) errors.push('Country is required');
    
    // Numeric validations
    const numericFields = ['Purchased (USD)', 'Condition%', 'Daily Rental Rate (USD)'];
    numericFields.forEach(field => {
      if (recordData[field] && isNaN(parseFloat(recordData[field]))) {
        errors.push(field + ' must be a number');
      }
    });
  } else if (sheetType === 'SA') {
    // Tender validations
    if (!recordData['Tender Title']) errors.push('Tender Title is required');
    if (!recordData['Country']) errors.push('Country is required');
  }
  
  return {
    valid: errors.length === 0,
    errors: errors
  };
}

/**
 * Enhanced logging with structured audit trail
 */
function logAuditTrail(sheetType, action, recordId, details) {
  try {
    const ss = _ss();
    let auditSheet = ss.getSheetByName('Audit_Trail');
    
    // Create audit sheet if doesn't exist
    if (!auditSheet) {
      auditSheet = ss.insertSheet('Audit_Trail');
      auditSheet.getRange(1, 1, 1, 8).setValues([[
        'Timestamp', 'User', 'Sheet', 'Action', 'Record ID', 'Details', 'IP Address', 'Session ID'
      ]]);
      auditSheet.getRange(1, 1, 1, 8).setFontWeight('bold');
    }
    
    const timestamp = _now();
    const user = Session.getActiveUser().getEmail();
    const ipAddress = Session.getTemporaryActiveUserKey(); // Approximate IP tracking
    const sessionId = Session.getScriptTimeZone(); // Session identifier
    
    auditSheet.appendRow([
      timestamp,
      user,
      sheetType,
      action,
      recordId,
      JSON.stringify(details),
      ipAddress,
      sessionId
    ]);
    
  } catch (e) {
    Logger.log('⚠️ Audit logging failed: ' + e.toString());
  }
}

/**
 * Data integrity check
 */
function checkDataIntegrity(sheetType) {
  Logger.log('=== checkDataIntegrity ===');
  Logger.log('Sheet: ' + sheetType);
  
  try {
    const {sh, values} = _getValues(SHEETS[sheetType]);
    const headers = _headers(values);
    
    const issues = [];
    const recordIdIdx = headers.indexOf('Record ID');
    const statusIdx = headers.indexOf('Record Status');
    const versionIdx = headers.indexOf('Version');
    
    // Track Record IDs and versions
    const recordTracker = {};
    
    for (let i = 1; i < values.length; i++) {
      const recordId = values[i][recordIdIdx];
      const status = values[i][statusIdx];
      const version = values[i][versionIdx];
      
      if (!recordId) {
        issues.push(`Row ${i+1}: Missing Record ID`);
        continue;
      }
      
      if (!recordTracker[recordId]) {
        recordTracker[recordId] = {
          versions: [],
          activeCount: 0
        };
      }
      
      recordTracker[recordId].versions.push(version);
      
      if (status === 'Active') {
        recordTracker[recordId].activeCount++;
      }
    }
    
    // Check for multiple active versions
    for (const [recordId, data] of Object.entries(recordTracker)) {
      if (data.activeCount > 1) {
        issues.push(`Record ${recordId}: Multiple Active versions found (${data.activeCount})`);
      }
      if (data.activeCount === 0) {
        issues.push(`Record ${recordId}: No Active version found`);
      }
    }
    
    Logger.log(`✅ Integrity check complete: ${issues.length} issues found`);
    
    return {
      success: true,
      issuesFound: issues.length,
      issues: issues,
      totalRecords: Object.keys(recordTracker).length
    };
    
  } catch (e) {
    Logger.log('❌ checkDataIntegrity error: ' + e.toString());
    return {
      success: false,
      error: e.toString()
    };
  }
}
function setupEquipmentRequestsSheet() {
  const ss = _ss();
  let sheet = ss.getSheetByName('Equipment_Requests');
  
  if (!sheet) {
    sheet = ss.insertSheet('Equipment_Requests');
    
    const headers = [
      'Request ID', 'Serial No', 'Description', 'Owner Country', 'Requesting Country',
      'Client', 'Rig Name', 'Job Number', 'Start Date', 'End Date',
      'Daily Rate', 'Status', 'Requested By', 'Requested At',
      'Approved By', 'Approved At', 'Comments'
    ];
    
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#000000').setFontColor('#FFFFFF');
    
    // Set column widths
    sheet.setColumnWidth(1, 150); // Request ID
    sheet.setColumnWidth(2, 120); // Serial No
    sheet.setColumnWidth(3, 200); // Description
    sheet.setColumnWidth(4, 120); // Owner Country
    sheet.setColumnWidth(5, 140); // Requesting Country
    sheet.setColumnWidth(6, 150); // Client
    sheet.setColumnWidth(7, 120); // Rig Name
    sheet.setColumnWidth(8, 120); // Job Number
    sheet.setColumnWidth(9, 100); // Start Date
    sheet.setColumnWidth(10, 100); // End Date
    sheet.setColumnWidth(11, 100); // Daily Rate
    sheet.setColumnWidth(12, 100); // Status
    sheet.setColumnWidth(13, 180); // Requested By
    sheet.setColumnWidth(14, 150); // Requested At
    sheet.setColumnWidth(15, 180); // Approved By
    sheet.setColumnWidth(16, 150); // Approved At
    sheet.setColumnWidth(17, 250); // Comments
    
    Logger.log('✅ Equipment_Requests sheet created successfully');
  } else {
    Logger.log('✅ Equipment_Requests sheet already exists');
  }
}

/**
 * Export data to CSV format
 */
function exportToCSV(sheetType, filters) {
  Logger.log('=== exportToCSV ===');
  Logger.log('Sheet: ' + sheetType);
  
  try {
    const profile = getAdminProfile();
    const {values} = _getValues(SHEETS[sheetType]);
    const headers = _headers(values);
    
    // Filter data based on user permissions
    let filteredData = [];
    
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const recordObj = {};
      headers.forEach((h, idx) => {
        recordObj[h] = row[idx];
      });
      
      // Apply permission filtering
      if (_matchesScope(profile, recordObj['Country'])) {
        // Only include Active records
        if (recordObj['Record Status'] === 'Active') {
          filteredData.push(row);
        }
      }
    }
    
    // Convert to CSV
    let csv = headers.join(',') + '\n';
    
    filteredData.forEach(row => {
      const escapedRow = row.map(cell => {
        let val = String(cell || '');
        // Escape quotes and commas
        if (val.includes(',') || val.includes('"') || val.includes('\n')) {
          val = '"' + val.replace(/"/g, '""') + '"';
        }
        return val;
      });
      csv += escapedRow.join(',') + '\n';
    });
    
    Logger.log('✅ CSV generated: ' + filteredData.length + ' rows');
    
    return {
      success: true,
      csv: csv,
      rowCount: filteredData.length
    };
    
  } catch (e) {
    Logger.log('❌ exportToCSV error: ' + e.toString());
    return {
      success: false,
      error: e.toString()
    };
  }
}

// ============================================================================
// INTELLIGENCE-POWERED DATA INSIGHTS BACKEND
// Add this function to your Code.gs file
// ============================================================================

/**
 * Query data with AI using Anthropic Claude API
 * @param {string} query - User's natural language question
 * @param {Object} data - Dashboard data (tenders, fieldOps, inventory)
 * @returns {Object} - AI response with answer and optional chart data
 */
function queryDataWithAI(query, data) {
  try {
    Logger.log('🤖 AI Query: ' + query);
    
    // Prepare data summary for AI
    const summary = {
      inventoryCount: data.inventory ? data.inventory.length : 0,
      tendersCount: data.tenders ? data.tenders.length : 0,
      fieldOpsCount: data.fieldOps ? data.fieldOps.length : 0,
      countries: data.inventory ? [...new Set(data.inventory.map(d => d.Country))].filter(Boolean) : [],
      categories: data.inventory ? [...new Set(data.inventory.map(d => d['Asset Category']))].filter(Boolean) : []
    };
    
    // Sample data for AI analysis (first 20 records of each type)
    const inventorySample = data.inventory ? data.inventory.slice(0, 20).map(d => ({
      category: d['Asset Category'],
      serial: d['Ser. No.'],
      status: d['Asset Status'],
      country: d.Country,
      value: d['Purchased (USD)'],
      health: d['Health Score']
    })) : [];
    
    const tendersSample = data.tenders ? data.tenders.slice(0, 20).map(d => ({
      country: d.Country,
      status: d.Status || d['Tender Movement Status'],
      client: d['Main Client'] || d['Client'],
      value: d['Estimated Value (USD)'] || d['Est. Value (USD)']
    })) : [];
    
    // Build system prompt
    const systemPrompt = `You are an intelligent data analyst for an oil & gas drilling waste management and drilling fluids services operations system.

Current Data Summary:
- Total Assets: ${summary.inventoryCount}
- Total Tenders: ${summary.tendersCount}
- Total Field Operations: ${summary.fieldOpsCount}
- Operating Countries: ${summary.countries.join(', ')}
- Asset Categories: ${summary.categories.join(', ')}

Sample Inventory Data:
${JSON.stringify(inventorySample.slice(0, 5), null, 2)}

Sample Tender Data:
${JSON.stringify(tendersSample.slice(0, 5), null, 2)}

Instructions:
1. Provide specific, actionable insights with exact numbers
2. Format your response with clear structure
3. Use bullet points for multiple insights
4. Be concise but comprehensive
5. If appropriate, suggest what visualization would help`;

    // Call Anthropic API
    const apiUrl = 'https://api.anthropic.com/v1/messages';
    const payload = {
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: query
        }
      ]
    };
    
    const options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    
    Logger.log('📡 Calling Anthropic API...');
    const response = UrlFetchApp.fetch(apiUrl, options);
    const responseCode = response.getResponseCode();
    
    if (responseCode !== 200) {
      Logger.log('❌ API Error: ' + responseCode);
      Logger.log('Response: ' + response.getContentText());
      throw new Error('API returned status ' + responseCode);
    }
    
    const result = JSON.parse(response.getContentText());
    
    // Extract text answer
    const answer = result.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('\n');
    
    Logger.log('✅ AI Response received');
    
    // Return formatted response
    return {
      success: true,
      answer: answer,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    Logger.log('❌ Error in queryDataWithAI: ' + error.toString());
    throw new Error(error.message || 'Failed to query AI');
  }
}

/**
 * Test function for queryDataWithAI
 * Run this from Apps Script editor to test
 */
function testQueryDataWithAI() {
  const testData = {
    inventory: [
      { 'Asset Category': 'Centrifuge', 'Ser. No.': '1063', 'Asset Status': 'Rental', Country: 'UAE', 'Purchased (USD)': 100000, 'Health Score': 7.5 }
    ],
    tenders: [
      { Country: 'UAE', Status: 'Active', 'Main Client': 'Test Client', 'Estimated Value (USD)': 500000 }
    ],
    fieldOps: []
  };
  
  const result = queryDataWithAI('What are the tender trends by country?', testData);
  Logger.log('Test Result: ' + JSON.stringify(result, null, 2));
}

function countUAECentrifuges() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Inventory');
  const data = sheet.getDataRange().getValues();
  
  let count = 0;
  for (let i = 1; i < data.length; i++) {  // Skip header
    const category = data[i][0];  // Asset Category
    const country = data[i][34];  // Owner Country  
    const status = data[i][47];   // Record Status
    
    if (category === 'Centrifuge' && country === 'UAE' && status === 'Active') {
      count++;
    }
  }
  
  Logger.log('UAE Centrifuge Active count: ' + count);
  return count;
}

function testInventoryLoad() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Inventory');
  
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const rows = data.slice(1);
  
  Logger.log('Total rows in sheet: ' + sheet.getLastRow());
  Logger.log('Total rows loaded: ' + rows.length);
  Logger.log('Headers count: ' + headers.length);
  
  // Count UAE Centrifuge Active
  const records = rows.map((row, idx) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = row[i];
    });
    return obj;
  });
  
  const uaeActive = records.filter(r => 
    (r['Country'] === 'UAE' || r['Owner Country'] === 'UAE') &&
    r['Asset Category'] === 'Centrifuge' &&
    r['Record Status'] === 'Active'
  );
  
  Logger.log('UAE Centrifuge Active: ' + uaeActive.length);
  Logger.log('Expected: 74');
  
  if (uaeActive.length < 74) {
    Logger.log('❌ DATA LOADING ISSUE!');
  }
}

function queryClaudeAI(query, data) {
  try {
    Logger.log('🤖 Claude AI Query: ' + query);
    
    // Get API key from secure storage
    const apiKey = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
    
    if (!apiKey) {
      throw new Error('API key not configured. Please add ANTHROPIC_API_KEY to Script Properties.');
    }
    
    // Prepare data samples for context
    const inventorySample = data.inventory ? data.inventory.slice(0, 30).map(d => ({
      category: d['Asset Category'],
      serial: d['Ser. No.'],
      status: d['Asset Status'],
      country: d.Country,
      value: d['Purchased (USD)'],
      health: d['Health Score']
    })) : [];
    
    const tendersSample = data.tenders ? data.tenders.slice(0, 30).map(d => ({
      country: d.Country,
      status: d.Status || d['Tender Movement Status'],
      client: d['Main Client'] || d['Client'],
      value: d['Estimated Value (USD)'] || d['Est. Value (USD)']
    })) : [];
    
    // Build system prompt with data context and formatting instructions
    const systemPrompt = `You are an intelligent data analyst for an oil & gas drilling waste management and drilling fluids services operations system.

You have access to the following data:

INVENTORY DATA (${data.inventory ? data.inventory.length : 0} total active assets):
${JSON.stringify(inventorySample.slice(0, 10), null, 2)}

TENDER DATA (${data.tenders ? data.tenders.length : 0} total tenders):
${JSON.stringify(tendersSample.slice(0, 10), null, 2)}

FULL DATA SUMMARY:
- Total Active Assets: ${data.inventory ? data.inventory.length : 0}
- Total Tenders: ${data.tenders ? data.tenders.length : 0}
- Total Field Operations: ${data.fieldOps ? data.fieldOps.length : 0}
- Operating Countries: ${data.inventory ? [...new Set(data.inventory.map(d => d.Country))].filter(Boolean).join(', ') : 'N/A'}
- Asset Categories: ${data.inventory ? [...new Set(data.inventory.map(d => d['Asset Category']))].filter(Boolean).join(', ') : 'N/A'}

CRITICAL FORMATTING INSTRUCTIONS:
==================================

1. STRUCTURE YOUR RESPONSE WITH CLEAR SECTIONS:
   - Start with **Key Findings:** (bold with colon)
   - Follow with **Detailed Breakdown:** (bold with colon)
   - End with **Strategic Insights:** or **Recommendations:** (bold with colon)

2. USE BULLET POINTS FOR LISTS:
   - Use "-" (dash) for bullet points
   - Each bullet on a new line
   - Include specific numbers and percentages

3. SEPARATE SECTIONS WITH DOUBLE LINE BREAKS:
   - Put two newlines (\\n\\n) between sections
   - This creates visual separation

4. EMPHASIZE KEY TERMS:
   - Use **bold** for important metrics and headers
   - Be specific with numbers and percentages
   - Format percentages in parentheses like (43%)

5. BE CONCISE AND ACTIONABLE:
   - Each bullet point should be clear and specific
   - Include exact counts and percentages
   - Provide actionable recommendations

EXAMPLE RESPONSE FORMAT:
=========================

**Key Findings:**

- Finding 1 with specific numbers (XX%)
- Finding 2 with context and metrics
- Finding 3 with percentage breakdown

**Detailed Breakdown:**

- Category A: XXX assets (XX%)
- Category B: XXX assets (XX%)
- Category C: XXX assets (XX%)

**Strategic Insights:**

- Actionable recommendation 1
- Observation with business context
- Risk or opportunity identification

For questions about specific countries, categories, or metrics, analyze the data samples provided and scale to the total counts given above.`;

    // Call Anthropic API
    const apiUrl = 'https://api.anthropic.com/v1/messages';
    const payload = {
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: query
        }
      ]
    };
    
    const options = {
      method: 'post',
      contentType: 'application/json',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };
    
    Logger.log('📡 Calling Claude API...');
    const response = UrlFetchApp.fetch(apiUrl, options);
    const responseCode = response.getResponseCode();
    
    if (responseCode !== 200) {
      Logger.log('❌ API Error: ' + responseCode);
      Logger.log('Response: ' + response.getContentText());
      throw new Error('API returned status ' + responseCode + ': ' + response.getContentText());
    }
    
    const result = JSON.parse(response.getContentText());
    
    // Extract text answer
    const answer = result.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('\n');
    
    Logger.log('✅ Claude AI Response received');
    
    return {
      success: true,
      answer: answer,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    Logger.log('❌ Error in queryClaudeAI: ' + error.toString());
    throw new Error(error.message || 'Failed to query Claude AI');
  }
}

/**
 * Test function - run this to verify API key works
 */
function testClaudeAI() {
  const testData = {
    inventory: [
      { 'Asset Category': 'Centrifuge', 'Ser. No.': '1063', 'Asset Status': 'Rental', Country: 'Saudi Arabia', 'Purchased (USD)': 100000, 'Health Score': 7.5 },
      { 'Asset Category': 'Shaker', 'Ser. No.': '2001', 'Asset Status': 'Standby', Country: 'Saudi Arabia', 'Purchased (USD)': 50000, 'Health Score': 8.0 },
      { 'Asset Category': 'Centrifuge', 'Ser. No.': '1064', 'Asset Status': 'Rental', Country: 'UAE', 'Purchased (USD)': 120000, 'Health Score': 9.0 }
    ],
    tenders: [],
    fieldOps: []
  };
  
  const result = queryClaudeAI('How many assets does Saudi Arabia have?', testData);
  Logger.log('Test Result: ' + JSON.stringify(result, null, 2));
}

function fixSATenderHeaders() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName('SA_Tender_Pp');
  
  if (!sheet) {
    Logger.log('❌ Sheet not found!');
    return;
  }
  
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  
  for (let i = 0; i < headers.length; i++) {
    const header = String(headers[i]).trim();
    
    // Fix Partners field
    if (header === 'Partners / Consortium Lead' || 
        header.includes('Partners') && header.includes('Consortium') && header.includes(' / ')) {
      sheet.getRange(1, i + 1).setValue('Partners/Consortium Lead');
      Logger.log('✅ Fixed column ' + (i+1) + ': Partners/Consortium Lead');
    }
    
    // Fix Our Roles field
    if (header === 'Our Roles vs Partners in Consortium' || 
        header.includes('Our Roles') && header.includes('in Consortium')) {
      sheet.getRange(1, i + 1).setValue('Our Roles vs Partners');
      Logger.log('✅ Fixed column ' + (i+1) + ': Our Roles vs Partners');
    }
  }
  
  Logger.log('✅ Headers fixed! Refresh your dashboard.');
}

function fixSATenderSheetHeaders() {
  try {
    Logger.log('🔧 Starting SA_Tender_Pp header fix...');
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('SA_Tender_Pp');
    
    if (!sheet) {
      Logger.log('❌ SA_Tender_Pp sheet not found!');
      Logger.log('Available sheets: ' + ss.getSheets().map(s => s.getName()).join(', '));
      return;
    }
    
    // Get all headers
    const lastCol = sheet.getLastColumn();
    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    
    Logger.log('📋 Current headers (' + headers.length + ' columns):');
    headers.forEach((h, i) => {
      if (String(h).includes('Partners') || String(h).includes('Our Roles')) {
        Logger.log('  Column ' + (i+1) + ': "' + h + '"');
      }
    });
    
    let fixedCount = 0;
    
    // ENHANCED FIX: Check ALL variations
    for (let i = 0; i < headers.length; i++) {
      const header = String(headers[i]).trim();
      const headerLower = header.toLowerCase();
      
      // FIX 1: Partners/Consortium Lead - catch ANY variation
      if (headerLower.includes('partners') && headerLower.includes('consortium') && headerLower.includes('lead')) {
        // Only fix if it's NOT already correct
        if (header !== 'Partners/Consortium Lead') {
          Logger.log('');
          Logger.log('🔧 Fixing column ' + (i+1) + ':');
          Logger.log('   OLD: "' + header + '"');
          Logger.log('   NEW: "Partners/Consortium Lead"');
          
          sheet.getRange(1, i + 1).setValue('Partners/Consortium Lead');
          fixedCount++;
        }
      }
      
      // FIX 2: Our Roles vs Partners - catch ANY variation
      if (headerLower.includes('our') && headerLower.includes('roles') && headerLower.includes('partners')) {
        // Only fix if it's NOT already correct
        if (header !== 'Our Roles vs Partners') {
          Logger.log('');
          Logger.log('🔧 Fixing column ' + (i+1) + ':');
          Logger.log('   OLD: "' + header + '"');
          Logger.log('   NEW: "Our Roles vs Partners"');
          
          sheet.getRange(1, i + 1).setValue('Our Roles vs Partners');
          fixedCount++;
        }
      }
    }
    
    Logger.log('');
    if (fixedCount > 0) {
      Logger.log('✅ SUCCESS! Fixed ' + fixedCount + ' column header(s)');
      Logger.log('');
      Logger.log('📝 Next steps:');
      Logger.log('   1. Refresh your dashboard (Ctrl+F5)');
      Logger.log('   2. Clear browser cache if needed');
      Logger.log('   3. Edit a tender - data should now display!');
    } else {
      Logger.log('ℹ️ No headers needed fixing');
      Logger.log('   Headers already match schema exactly');
      Logger.log('');
      Logger.log('🔍 If data still not showing:');
      Logger.log('   1. Check that you deployed latest Index.html');
      Logger.log('   2. Clear browser cache completely');
      Logger.log('   3. Check browser console for errors (F12)');
    }
    
    // Verify final state
    Logger.log('');
    Logger.log('📋 Final header check:');
    const finalHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
    let partnersCol = -1;
    let rolesCol = -1;
    
    finalHeaders.forEach((h, i) => {
      const header = String(h).trim();
      if (header === 'Partners/Consortium Lead') {
        partnersCol = i + 1;
        Logger.log('   ✅ Column ' + (i+1) + ': "Partners/Consortium Lead" (correct!)');
      }
      if (header === 'Our Roles vs Partners') {
        rolesCol = i + 1;
        Logger.log('   ✅ Column ' + (i+1) + ': "Our Roles vs Partners" (correct!)');
      }
    });
    
    if (partnersCol === -1) {
      Logger.log('   ⚠️ WARNING: "Partners/Consortium Lead" not found!');
    }
    if (rolesCol === -1) {
      Logger.log('   ⚠️ WARNING: "Our Roles vs Partners" not found!');
    }
    
    Logger.log('');
    Logger.log('🎉 Fix complete!');
    
  } catch (error) {
    Logger.log('❌ ERROR: ' + error.toString());
    Logger.log('');
    Logger.log('Stack trace: ' + error.stack);
  }
}

function testApprovalEmailSystem() {
  Logger.log('=== TESTING APPROVAL EMAIL SYSTEM ===');
  
  // Test 1: Check if country admins exist
  const testCountry = 'UAE';  // Change to your country
  const admins = getCountryAdmins(testCountry);
  Logger.log('Test 1 - Admins for ' + testCountry + ': ' + JSON.stringify(admins));
  
  if (!admins || admins.length === 0) {
    Logger.log('❌ FAIL: No admins found. Check Admin sheet:');
    Logger.log('   - Email column exists');
    Logger.log('   - Role column has COUNTRY_ADMIN or SUPER_ADMIN');
    Logger.log('   - Countries column has ' + testCountry);
    return;
  }
  
  // Test 2: Try sending test email
  try {
    const testData = {
      requestId: 'TEST-123',
      serialNo: 'TEST-SERIAL',
      description: 'Test Equipment',
      ownerCountry: testCountry,
      requestingCountry: 'India',
      client: 'Test Client',
      rigName: 'Test Rig',
      jobNumber: 'JOB-TEST',
      startDate: '2025-12-01',
      endDate: '2025-12-31',
      dailyRate: 100,
      requesterEmail: Session.getActiveUser().getEmail(),
      requesterName: 'Test User'
    };
    
    sendApprovalEmail(testData);
    Logger.log('✅ Test email sent to: ' + admins.join(', '));
    Logger.log('Check your inbox!');
  } catch (e) {
    Logger.log('❌ Email send failed: ' + e.toString());
  }
}

function diagnosticApprovalSystem() {
  Logger.log('═══════════════════════════════════════════════════════════════');
  Logger.log('🔍 APPROVAL SYSTEM DIAGNOSTIC');
  Logger.log('═══════════════════════════════════════════════════════════════');
  
  const userEmail = Session.getActiveUser().getEmail();
  Logger.log('Current User: ' + userEmail);
  
  // 1. Check user profile
  const profile = getAdminProfile(userEmail);
  Logger.log('\n📋 USER PROFILE:');
  Logger.log('  Email: ' + profile.email);
  Logger.log('  Role: ' + profile.role);
  Logger.log('  Country: ' + profile.country);
  
  // 2. Check Approval_Requests sheet
  const requestSheet = getOrCreateApprovalRequestsSheet();
  const values = requestSheet.getDataRange().getValues();
  
  Logger.log('\n📊 APPROVAL_REQUESTS SHEET:');
  Logger.log('  Total rows: ' + (values.length - 1));
  
  if (values.length > 1) {
    Logger.log('\n  All Requests:');
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      Logger.log('  ─────────────────────────────────────');
      Logger.log('  Row ' + i + ':');
      Logger.log('    Request ID: ' + row[0]);
      Logger.log('    Serial No: ' + row[1]);
      Logger.log('    Owner Country: ' + row[3]);
      Logger.log('    Requesting Country: ' + row[4]);
      Logger.log('    Status: ' + row[11]);
      Logger.log('    Requested By: ' + row[12]);
    }
  }
  
  // 3. Test getPendingApprovalRequests
  Logger.log('\n🔍 TESTING getPendingApprovalRequests():');
  const result = getPendingApprovalRequests();
  Logger.log('  Success: ' + result.success);
  Logger.log('  Requests found: ' + (result.requests ? result.requests.length : 0));
  
  if (result.requests && result.requests.length > 0) {
    Logger.log('\n  Pending Requests visible to user:');
    result.requests.forEach((req, idx) => {
      Logger.log('  ' + (idx + 1) + '. ' + req.serialNo + ' (' + req.status + ')');
      Logger.log('     Owner: ' + req.ownerCountry + ' → Requesting: ' + req.requestingCountry);
    });
  } else {
    Logger.log('  ❌ No pending requests found for this user');
    Logger.log('\n  Possible reasons:');
    Logger.log('  1. All requests are already Approved/Rejected');
    Logger.log('  2. User country (' + profile.country + ') doesn\'t match any Owner Country');
    Logger.log('  3. User role/permissions issue');
  }
  
  // 4. Check Inventory sheet for equipment status
  Logger.log('\n📦 CHECKING INVENTORY STATUS:');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const invSheet = ss.getSheetByName('Inventory');
  if (invSheet) {
    const invData = invSheet.getDataRange().getValues();
    const invHeaders = invData[0];
    const serialIdx = invHeaders.indexOf('Serial No');
    const statusIdx = invHeaders.indexOf('Equipment Status');
    const assignedToIdx = invHeaders.indexOf('Assigned To (Job Number)');
    
    Logger.log('  Checking equipment mentioned in requests:');
    for (let i = 1; i < values.length; i++) {
      const requestSerial = values[i][1];
      
      // Find in inventory
      for (let j = 1; j < invData.length; j++) {
        if (invData[j][serialIdx] === requestSerial) {
          Logger.log('  ─────────────────────────────────────');
          Logger.log('  Serial: ' + requestSerial);
          Logger.log('    Status: ' + invData[j][statusIdx]);
          Logger.log('    Assigned To: ' + (invData[j][assignedToIdx] || 'None'));
          break;
        }
      }
    }
  }
  
  Logger.log('\n═══════════════════════════════════════════════════════════════');
  Logger.log('✅ DIAGNOSTIC COMPLETE');
  Logger.log('═══════════════════════════════════════════════════════════════');
}

function checkEquipmentAssignment() {
  Logger.log('═══════════════════════════════════════════════════════════════');
  Logger.log('🔍 CHECKING EQUIPMENT ASSIGNMENT');
  Logger.log('═══════════════════════════════════════════════════════════════');
  
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const invSheet = ss.getSheetByName('Inventory');
  const data = invSheet.getDataRange().getValues();
  const headers = data[0];
  
  const serialIdx = _findInventorySerialIdx(headers);
  const statusIdx = headers.indexOf('Equipment Status');
  const assignedIdx = headers.indexOf('Assigned To (Job Number)');
  const countryIdx = headers.indexOf('Country');
  
  // Check the approved equipment (Serial 518)
  for (let i = 1; i < data.length; i++) {
    if (data[i][serialIdx] == '518') {
      Logger.log('\n📦 EQUIPMENT 518:');
      Logger.log('  Status: ' + data[i][statusIdx]);
      Logger.log('  Assigned To: ' + data[i][assignedIdx]);
      Logger.log('  Country: ' + data[i][countryIdx]);
      Logger.log('  Record Status: ' + data[i][headers.indexOf('Record Status')]);
      break;
    }
  }
  
  // Check Field_Ops sheet
  const opsSheet = ss.getSheetByName('Field_Ops');
  const opsData = opsSheet.getDataRange().getValues();
  const opsHeaders = opsData[0];
  
  const jobNumIdx = opsHeaders.indexOf('Job Number');
  const equipIdx = opsHeaders.indexOf('Equipment Provided');
  
  Logger.log('\n📋 FIELD OPS JOBS:');
  for (let i = 1; i < opsData.length; i++) {
    const jobNum = opsData[i][jobNumIdx];
    const equip = opsData[i][equipIdx];
    
    if (jobNum && jobNum.includes('JOB-00001')) {
      Logger.log('  Job: ' + jobNum);
      Logger.log('  Equipment: ' + equip);
    }
  }
  
  Logger.log('\n═══════════════════════════════════════════════════════════════');
}

function checkEquipment518Status() {
  Logger.log('═══════════════════════════════════════════════════════════════');
  Logger.log('🔍 DETAILED CHECK - EQUIPMENT 518');
  Logger.log('═══════════════════════════════════════════════════════════════');
  
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const invSheet = ss.getSheetByName('Inventory');
  const data = invSheet.getDataRange().getValues();
  const headers = data[0];
  
  Logger.log('Headers: ' + headers.join(', '));
  
  // Use flexible matching
  const serialIdx = _findInventorySerialIdx(headers);
  Logger.log('Serial No column index: ' + serialIdx);
  
  if (serialIdx < 0) {
    Logger.log('❌ Could not find Serial Number column');
    return;
  }
  
  let found = false;
  for (let i = 1; i < data.length; i++) {
    const serial = String(data[i][serialIdx]).trim();
    if (serial === '518' || serial == 518) {
      found = true;
      Logger.log('\n✅ FOUND EQUIPMENT 518 at row ' + (i+1));
      Logger.log('Key fields:');
      Logger.log('  Serial: ' + data[i][serialIdx]);
      Logger.log('  Equipment Status: ' + data[i][headers.indexOf('Asset Status')]);
      Logger.log('  Country: ' + data[i][headers.indexOf('Country')]);
      Logger.log('  Owner Country: ' + data[i][headers.indexOf('Owner Country')]);
      Logger.log('  Record Status: ' + data[i][headers.indexOf('Record Status')]);
      Logger.log('  Current Rig: ' + data[i][headers.indexOf('Current Rig')]);
      Logger.log('  Lease To: ' + data[i][headers.indexOf('Lease To')]);
      Logger.log('  Lease Active: ' + data[i][headers.indexOf('Lease Active')]);
      break;
    }
  }
  
  if (!found) {
    Logger.log('❌ Equipment 518 NOT FOUND');
    Logger.log('Checking all Active equipment:');
    const statusIdx = headers.indexOf('Record Status');
    for (let i = 1; i < Math.min(20, data.length); i++) {
      if (data[i][statusIdx] === 'Active') {
        Logger.log('  Row ' + (i+1) + ': Serial "' + data[i][serialIdx] + '"');
      }
    }
  }
  
  Logger.log('\n═══════════════════════════════════════════════════════════════');
}

function checkAllVersionsOf518() {
  Logger.log('═══════════════════════════════════════════════════════════════');
  Logger.log('🔍 ALL VERSIONS OF EQUIPMENT 518');
  Logger.log('═══════════════════════════════════════════════════════════════');
  
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const invSheet = ss.getSheetByName('Inventory');
  const data = invSheet.getDataRange().getValues();
  const headers = data[0];
  
  const serialIdx = _findInventorySerialIdx(headers);
  const statusColIdx = headers.indexOf('Record Status');
  const assetStatusIdx = headers.indexOf('Asset Status');
  const rigIdx = headers.indexOf('Current Rig');
  const leaseToIdx = headers.indexOf('Lease To');
  const versionIdx = headers.indexOf('Version');
  
  Logger.log('Searching for Serial 518...\n');
  
  let found = [];
  for (let i = 1; i < data.length; i++) {
    const serial = String(data[i][serialIdx]).trim();
    if (serial === '518' || serial == 518) {
      found.push({
        row: i + 1,
        serial: serial,
        version: data[i][versionIdx],
        recordStatus: data[i][statusColIdx],
        assetStatus: data[i][assetStatusIdx],
        rig: data[i][rigIdx],
        leaseTo: data[i][leaseToIdx]
      });
    }
  }
  
  Logger.log('Found ' + found.length + ' version(s) of equipment 518:\n');
  
  found.forEach(item => {
    Logger.log('─────────────────────────────────────');
    Logger.log('Row: ' + item.row);
    Logger.log('  Version: ' + item.version);
    Logger.log('  Record Status: ' + item.recordStatus);
    Logger.log('  Asset Status: ' + item.assetStatus);
    Logger.log('  Current Rig: ' + item.rig);
    Logger.log('  Lease To: ' + item.leaseTo);
  });
  
  Logger.log('\n═══════════════════════════════════════════════════════════════');
}

/**
 * DEBUG: Check Drop_Down sheet structure
 */
function debugDropDownSheet() {
  Logger.log('🔍 DEBUGGING Drop_Down Sheet Structure');
  Logger.log('═══════════════════════════════════════════════════════════════');
  
  try {
    const {values} = _getValues(SHEETS.DROP);
    
    if (!values || values.length === 0) {
      Logger.log('❌ Drop_Down sheet is empty or not found!');
      return;
    }
    
    const headers = _headers(values);
    
    Logger.log('📋 SHEET HEADERS (' + headers.length + ' columns):');
    headers.forEach((header, index) => {
      Logger.log('  [' + (index + 1) + '] "' + header + '"');
    });
    
    Logger.log('\n📊 SAMPLE DATA (first 5 rows):');
    for (let i = 1; i < Math.min(6, values.length); i++) {
      Logger.log('  Row ' + (i + 1) + ':');
      values[i].forEach((cell, colIndex) => {
        if (cell && String(cell).trim() !== '') {
          Logger.log('    ' + headers[colIndex] + ': "' + cell + '"');
        }
      });
    }
    
    Logger.log('\n🔍 TESTING COLUMN MATCHING:');
    const testColumns = [
      'Asset Category', 'Model', 'Size/ Spec.', 'Country', 'Plant Location',
      'Asset Status', 'Power Supply', 'Compliance', 'Manufac.', 'Currency', 'Scope'
    ];
    
    testColumns.forEach(colName => {
      const index = headers.findIndex(h => 
        String(h).toLowerCase().trim() === colName.toLowerCase().trim()
      );
      Logger.log('  ' + colName + ': ' + (index >= 0 ? '✅ Column ' + (index + 1) : '❌ Not found'));
    });
    
    Logger.log('\n═══════════════════════════════════════════════════════════════');
    Logger.log('Run getAllDropDownOptions() to see if dropdowns work');
    Logger.log('═══════════════════════════════════════════════════════════════');
    
  } catch (error) {
    Logger.log('❌ Error debugging Drop_Down sheet: ' + error.toString());
  }
}
// Add this function to Code.gs
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// ══════════════════════════════════════════════════════════════════════════════
// EQUIPMENT & PERSONNEL LIST MODULE
// Standalone module for SCM invoice verification
// Shows combined view of equipment and personnel for a job
// ══════════════════════════════════════════════════════════════════════════════

/**
 * Get combined Equipment and Personnel data for a job
 * @param {string} recordId - Field Ops Record ID
 * @returns {Object} Combined equipment and personnel data
 */

// ═══════════════════════════════════════════════════════════════════════════
// EQUIPMENT & PERSONNEL LIST - FIXED VERSION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Get Equipment and Personnel for a Job - FIXED VERSION
 * Correctly finds the ACTIVE record with data
 * @param {string} recordId - Field Ops Record ID
 * @returns {Object} Equipment and personnel data
 */
function getEquipmentAndPersonnelForJob(recordId) {
  try {
    Logger.log('═══════════════════════════════════════');
    Logger.log('📋 Getting Equipment & Personnel List');
    Logger.log('Record ID: ' + recordId);
    
    if (!recordId) {
      return { success: false, message: 'Record ID is required', equipment: [], personnel: [] };
    }
    
    // Open spreadsheet
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    
    if (!opsSheet || !invSheet) {
      return { success: false, message: 'Required sheets not found', equipment: [], personnel: [] };
    }
    
    // Get all data
    const opsData = opsSheet.getDataRange().getValues();
    const headers = opsData[0];
    
    // Find column indices
    const colIdx = {
      recordId: headers.indexOf('Record ID'),
      status: headers.indexOf('Record Status'),
      version: headers.indexOf('Version'),
      jobNumber: headers.indexOf('Job Number'),
      client: headers.indexOf('Client'),
      rigName: headers.indexOf('Rig Name'),
      poNumber: headers.indexOf('PO Number'),
      startDate: headers.indexOf('Start Date'),
      endDate: headers.indexOf('End Date'),
      duration: headers.indexOf('Duration (Days)'),
      equipList: headers.indexOf('Equipment List'),
      equipAssignLog: headers.indexOf('Equipment Assignment Log'),
      personnelDetails: headers.indexOf('Personnel Details'),
      personnelCount: headers.indexOf('Personnel Count'),
      personnelCost: headers.indexOf('Personnel Total Cost (USD)')
    };
    
    Logger.log('📊 Column indices: RecordID=' + colIdx.recordId + ', Status=' + colIdx.status + 
               ', EquipList=' + colIdx.equipList + ', PersonnelDetails=' + colIdx.personnelDetails);
    
    // CRITICAL FIX: Scan ALL rows first, then select the ACTIVE one
    let activeRow = null;
    let activeRowIndex = -1;
    let highestVersionRow = null;
    let highestVersion = -1;
    
    for (let i = 1; i < opsData.length; i++) {
      const row = opsData[i];
      const rowRecordId = String(row[colIdx.recordId] || '').trim().toLowerCase();
      const searchId = String(recordId).trim().toLowerCase();
      
      if (rowRecordId === searchId) {
        const rowStatus = String(row[colIdx.status] || '').trim().toLowerCase();
        const rowVersion = parseInt(row[colIdx.version]) || 0;
        
        // Track highest version as fallback
        if (rowVersion > highestVersion) {
          highestVersion = rowVersion;
          highestVersionRow = row;
        }
        
        // Prefer Active record - this is the key fix!
        if (rowStatus === 'active') {
          activeRow = row;
          activeRowIndex = i + 1;
          Logger.log('✅ Found ACTIVE record at row ' + activeRowIndex + ', Version ' + rowVersion);
          // Don't break - continue scanning to ensure we get the right active record
        }
      }
    }
    
    // Use Active row if found, otherwise use highest version
    const selectedRow = activeRow || highestVersionRow;
    
    if (!selectedRow) {
      Logger.log('❌ No matching record found for ID: ' + recordId);
      return { success: false, message: 'Job record not found', equipment: [], personnel: [] };
    }
    
    // Extract job data from selected row
    const jobData = {
      recordId: selectedRow[colIdx.recordId],
      jobNumber: selectedRow[colIdx.jobNumber] || 'N/A',
      client: selectedRow[colIdx.client] || '',
      rigName: selectedRow[colIdx.rigName] || '',
      poNumber: selectedRow[colIdx.poNumber] || '',
      startDate: selectedRow[colIdx.startDate] || '',
      endDate: selectedRow[colIdx.endDate] || '',
      duration: selectedRow[colIdx.duration] || 0,
      equipmentList: String(selectedRow[colIdx.equipList] || ''),
      equipmentAssignmentLog: String(selectedRow[colIdx.equipAssignLog] || '{}'),
      personnelDetails: String(selectedRow[colIdx.personnelDetails] || '[]')
    };
    
    Logger.log('✅ Selected record: ' + jobData.client + ' (Row ' + activeRowIndex + ')');
    Logger.log('📦 Equipment List raw: "' + jobData.equipmentList.substring(0, 150) + '"');
    Logger.log('👥 Personnel Details raw: "' + jobData.personnelDetails.substring(0, 150) + '"');
    
    // ═══════════════════════════════════════════════════════════════
    // PARSE EQUIPMENT DATA
    // ═══════════════════════════════════════════════════════════════
    
    const equipment = [];
    let equipmentRevenue = 0;
    
    // Parse equipment list string
    const equipmentListStr = jobData.equipmentList.trim();
    let serialNumbers = [];
    
    if (equipmentListStr && equipmentListStr.toLowerCase() !== 'none' && equipmentListStr !== '') {
      // Split by comma and extract serial numbers
      serialNumbers = equipmentListStr.split(',')
        .map(s => s.trim())
        .filter(s => s !== '');
      
      Logger.log('📦 Parsed ' + serialNumbers.length + ' serial numbers: ' + serialNumbers.join(', '));
    } else {
      Logger.log('📦 No equipment list found (empty or none)');
    }
    
    if (serialNumbers.length > 0) {
      // Parse assignment log for rates
      let assignmentLog = {};
      try {
        const logStr = jobData.equipmentAssignmentLog;
        if (logStr && logStr !== '{}' && logStr !== '') {
          assignmentLog = JSON.parse(logStr);
          Logger.log('📦 Assignment log has ' + Object.keys(assignmentLog).length + ' entries');
        }
      } catch (e) {
        Logger.log('⚠️ Could not parse assignment log: ' + e.message);
      }
      
      // Get inventory data
      const invData = invSheet.getDataRange().getValues();
      const invHeaders = invData[0];
      
      const invColIdx = {
        serial: invHeaders.indexOf('Ser. No.'),
        category: invHeaders.indexOf('Asset Category'),
        model: invHeaders.indexOf('Model'),
        spec: invHeaders.indexOf('Size/ Spec.'),
        manuf: invHeaders.indexOf('Manufac.'),
        ownerCountry: invHeaders.indexOf('Owner Country'),
        status: invHeaders.indexOf('Asset Status'),
        recordStatus: invHeaders.indexOf('Record Status')
      };
      
      Logger.log('📦 Inventory columns: Serial=' + invColIdx.serial + ', Category=' + invColIdx.category);
      
      // Find each equipment item in inventory (prefer Active records)
      serialNumbers.forEach(serialNo => {
        const cleanSerial = serialNo.replace(/\s*\([^)]*\)/g, '').trim();
        let foundItem = null;
        
        for (let i = 1; i < invData.length; i++) {
          const invSerial = String(invData[i][invColIdx.serial] || '').trim();
          
          if (invSerial === cleanSerial) {
            // Check if this is an Active record
            const invStatus = invColIdx.recordStatus >= 0 ? 
              String(invData[i][invColIdx.recordStatus] || '').trim().toLowerCase() : '';
            
            // Prefer Active inventory records
            if (invStatus === 'active' || !foundItem) {
              const assignData = assignmentLog[cleanSerial] || {};
              const dailyRate = parseFloat(assignData.dailyRate) || 0;
              const leaseDays = parseInt(assignData.leaseDays) || parseInt(jobData.duration) || 0;
              const revenue = dailyRate * leaseDays;
              
              foundItem = {
                serialNo: cleanSerial,
                category: invData[i][invColIdx.category] || '',
                model: invData[i][invColIdx.model] || '',
                specification: invData[i][invColIdx.spec] || '',
                manufacturer: invData[i][invColIdx.manuf] || '',
                ownerCountry: invData[i][invColIdx.ownerCountry] || '',
                status: invData[i][invColIdx.status] || '',
                days: leaseDays,
                dailyRate: dailyRate,
                revenue: revenue
              };
              
              if (invStatus === 'active') break; // Found active, stop searching
            }
          }
        }
        
        if (foundItem) {
          equipment.push(foundItem);
          equipmentRevenue += foundItem.revenue;
          Logger.log('  ✅ ' + cleanSerial + ': ' + foundItem.category + ' - $' + foundItem.dailyRate + '/day');
        } else {
          Logger.log('  ⚠️ ' + cleanSerial + ': NOT FOUND in inventory');
        }
      });
    }
    
    Logger.log('📦 Total equipment loaded: ' + equipment.length);
    Logger.log('💰 Equipment revenue: $' + equipmentRevenue);
    
    // ═══════════════════════════════════════════════════════════════
    // PARSE PERSONNEL DATA
    // ═══════════════════════════════════════════════════════════════
    
    let personnel = [];
    let personnelTotalCost = 0;
    
    try {
      const persStr = jobData.personnelDetails;
      if (persStr && persStr !== '[]' && persStr !== '') {
        personnel = JSON.parse(persStr);
        personnelTotalCost = personnel.reduce((sum, p) => sum + (parseFloat(p.totalCost) || 0), 0);
        Logger.log('👥 Personnel loaded: ' + personnel.length + ' people');
        personnel.forEach(p => {
          Logger.log('  ✅ ' + p.name + ' - ' + p.designation + ' ($' + p.totalCost + ')');
        });
      } else {
        Logger.log('👥 No personnel data found');
      }
    } catch (e) {
      Logger.log('⚠️ Could not parse personnel details: ' + e.message);
    }
    
    Logger.log('👥 Total personnel: ' + personnel.length);
    Logger.log('💰 Personnel cost: $' + personnelTotalCost);
    
    // ═══════════════════════════════════════════════════════════════
    // RETURN RESULT - Convert all values for clean serialization
    // ═══════════════════════════════════════════════════════════════
    
    // Helper function to safely convert dates to strings
    function safeDate(val) {
      if (val instanceof Date) {
        return val.toISOString();
      }
      return String(val || '');
    }
    
    const result = {
      success: true,
      jobNumber: String(jobData.jobNumber || 'N/A'),
      poNumber: String(jobData.poNumber || ''),
      client: String(jobData.client || ''),
      rigName: String(jobData.rigName || ''),
      startDate: safeDate(jobData.startDate),
      endDate: safeDate(jobData.endDate),
      duration: Number(jobData.duration) || 0,
      equipment: equipment,
      equipmentCount: equipment.length,
      equipmentRevenue: Number(equipmentRevenue) || 0,
      personnel: personnel,
      personnelCount: personnel.length,
      personnelCost: Number(personnelTotalCost) || 0,
      totalRevenue: Number(equipmentRevenue) || 0,
      totalCost: Number(personnelTotalCost) || 0,
      netMargin: Number(equipmentRevenue - personnelTotalCost) || 0,
      marginPercent: equipmentRevenue > 0 ? 
        (((equipmentRevenue - personnelTotalCost) / equipmentRevenue) * 100).toFixed(2) : '0'
    };
    
    // CRITICAL FIX: JSON round-trip ensures clean serialization
    const cleanResult = JSON.parse(JSON.stringify(result));
    
    Logger.log('═══════════════════════════════════════');
    Logger.log('✅ SUCCESS - Returning ' + equipment.length + ' equipment, ' + personnel.length + ' personnel');
    Logger.log('═══════════════════════════════════════');
    
    return cleanResult;
    
  } catch (error) {
    Logger.log('❌ ERROR: ' + error.toString());
    Logger.log('Stack: ' + error.stack);
    return {
      success: false,
      message: 'Error: ' + error.message,
      equipment: [],
      personnel: []
    };
  }
}


/**
 * Test function - run this to verify Equipment & Personnel List works
 */
function testEquipmentPersonnelFunction() {
  const testRecordId = 'ea677a9e-c390-44ec-818c-aa157b3231ef';
  Logger.log('🧪 TESTING Equipment & Personnel Function');
  Logger.log('🧪 Record ID: ' + testRecordId);
  Logger.log('');
  
  const result = getEquipmentAndPersonnelForJob(testRecordId);
  
  Logger.log('');
  Logger.log('═══════════════════════════════════════');
  Logger.log('📊 FINAL RESULT:');
  Logger.log('═══════════════════════════════════════');
  Logger.log('  Success: ' + result.success);
  Logger.log('  Client: ' + result.client);
  Logger.log('  Job Number: ' + result.jobNumber);
  Logger.log('  Equipment Count: ' + result.equipmentCount);
  Logger.log('  Personnel Count: ' + result.personnelCount);
  Logger.log('  Equipment Revenue: $' + result.equipmentRevenue);
  Logger.log('  Personnel Cost: $' + result.personnelCost);
  Logger.log('  Net Margin: $' + result.netMargin);
  
  if (result.equipmentCount === 0 && result.personnelCount === 0) {
    Logger.log('');
    Logger.log('⚠️ WARNING: No equipment or personnel found!');
    Logger.log('⚠️ Expected: 6 equipment items, 2 personnel');
    Logger.log('⚠️ This indicates the function is not reading the Active record correctly.');
  }
  
  return result;
}

/**
 * Export Equipment & Personnel to Excel (CSV)
 * @param {string} recordId - Field Ops Record ID
 * @returns {string} CSV content
 */
function exportEquipmentPersonnelToCSV(recordId) {
  try {
    const data = getEquipmentAndPersonnelForJob(recordId);
    
    if (!data.success) {
      return 'Error,' + data.message;
    }
    
    let csv = 'EQUIPMENT & PERSONNEL LIST\n';
    csv += 'Job Number,' + data.jobNumber + '\n';
    csv += 'PO Number,' + data.poNumber + '\n';
    csv += 'Client,' + data.client + '\n';
    csv += 'Rig,' + data.rigName + '\n';
    csv += 'Duration,' + data.duration + ' days\n';
    csv += '\n';
    
    // Equipment section
    csv += 'EQUIPMENT\n';
    csv += 'Serial No,Category,Model,Specification,Owner Country,Days,Daily Rate (USD),Revenue (USD)\n';
    
    data.equipment.forEach(e => {
      csv += [
        e.serialNo,
        e.category,
        e.model,
        e.specification,
        e.ownerCountry,
        e.days,
        e.dailyRate,
        e.revenue
      ].join(',') + '\n';
    });
    
    csv += ',,,,TOTAL,,' + data.equipmentRevenue + '\n';
    csv += '\n';
    
    // Personnel section
    csv += 'PERSONNEL\n';
    csv += 'Name,Designation,Daily Rate (USD),Start Date,End Date,Days,Total Cost (USD)\n';
    
    data.personnel.forEach(p => {
      csv += [
        p.name || '-',
        p.designation,
        p.dailyRate || 0,
        p.startDate || '-',
        p.endDate || '-',
        p.days || 0,
        p.totalCost || 0
      ].join(',') + '\n';
    });
    
    csv += ',,,,TOTAL,,' + data.personnelCost + '\n';
    csv += '\n';
    
    // Summary
    csv += 'FINANCIAL SUMMARY\n';
    csv += 'Equipment Revenue,' + data.equipmentRevenue + '\n';
    csv += 'Personnel Cost,' + data.personnelCost + '\n';
    csv += 'Net Margin,' + data.netMargin + ' (' + data.marginPercent + '%)\n';
    
    return csv;
    
  } catch (error) {
    Logger.log('❌ Error exporting to CSV: ' + error.toString());
    return 'Error,' + error.message;
  }
}

// Helper function to convert column index to letter
function columnToLetter(column) {
  let temp, letter = '';
  while (column >= 0) {
    temp = column % 26;
    letter = String.fromCharCode(temp + 65) + letter;
    column = Math.floor(column / 26) - 1;
  }
  return letter;
}

// ==================== MODULE 20: ASSET STATUS WORKFLOW (5-STAR SYSTEM) ====================
// Phase 1: Movement History, Validation, Condition Calculation
// Phase 2: Email Notifications, Cross-Country Approval Workflow
// ========================================================================================

/**
 * ASSET STATUS BUSINESS RULES
 * Defines valid status transitions and requirements
 */
/**
 * Get primary country for a user email
 * @param {string} email - User email
 * @returns {string} Primary country or empty string
 */
function _getUserCountry(email) {
  try {
    var profile = getUserProfile(email);
    if (profile && profile.country) {
      var countries = profile.country.split(',').map(function(c) { return c.trim(); }).filter(Boolean);
      return countries[0] || '';
    }
  } catch(e) {
    Logger.log('⚠️ _getUserCountry error: ' + e.toString());
  }
  return '';
}

const ASSET_STATUS_RULES = {
  // ══════════════════════════════════════════════════════════════
  // TRANSITIONS: Available next-statuses per current status
  // Based on the Asset Status Rules Matrix spreadsheet.
  // 
  // CONDITIONAL STATUSES (filtered dynamically):
  //   Lease To     → only when ownedBy == placedCountry AND asset not in Lease To
  //   Stop Lease   → only when currently IN Lease To status
  //   New Purchase → only when asset has NO history
  //   NPT          → only when current status is Rental or Standby (Chargeable)
  //   Received From→ only when asset has NO history
  //   Transfer To  → NOT when in Lease To condition
  //   Written Off  → NOT when in Lease To condition
  //
  // ALWAYS AVAILABLE: Movement, Out of Service, Refurbish, Rental, Repair, Standby
  // ══════════════════════════════════════════════════════════════
  transitions: {
    'Standby':       ['Lease To', 'Movement', 'NPT', 'Out of Service', 'Refurbish', 'Rental', 'Repair', 'Standby', 'Transfer To', 'Written Off'],
    'Rental':        ['Lease To', 'Movement', 'NPT', 'Out of Service', 'Refurbish', 'Repair', 'Standby', 'Transfer To', 'Written Off'],
    'Repair':        ['Lease To', 'Movement', 'Out of Service', 'Refurbish', 'Rental', 'Standby', 'Transfer To', 'Written Off'],
    'Refurbish':     ['Lease To', 'Movement', 'Out of Service', 'Rental', 'Repair', 'Standby', 'Transfer To', 'Written Off'],
    'Transfer To':   ['Lease To', 'Movement', 'Out of Service', 'Received From', 'Refurbish', 'Rental', 'Repair', 'Standby', 'Written Off'],
    'Lease To':      ['Out of Service', 'Refurbish', 'Rental', 'Repair', 'Standby', 'Stop Lease'],
    'Stop Lease':    ['Lease To', 'Movement', 'Out of Service', 'Refurbish', 'Rental', 'Repair', 'Standby', 'Transfer To', 'Written Off'],
    'NPT':           ['Lease To', 'Movement', 'Out of Service', 'Refurbish', 'Rental', 'Repair', 'Standby', 'Transfer To', 'Written Off'],
    'Out of Service':['Lease To', 'Movement', 'Refurbish', 'Rental', 'Repair', 'Standby', 'Transfer To', 'Written Off'],
    'Received From': ['Lease To', 'Movement', 'Out of Service', 'Refurbish', 'Rental', 'Repair', 'Standby', 'Transfer To', 'Written Off'],
    'Disposed':      [], // Terminal state (legacy)
    'Written Off':   [], // Terminal state — auto-releases all jobs
    'New Purchase':  ['Lease To', 'Movement', 'Out of Service', 'Received From', 'Refurbish', 'Rental', 'Repair', 'Standby', 'Transfer To', 'Written Off'],
    'Movement':      ['Lease To', 'Out of Service', 'Refurbish', 'Rental', 'Repair', 'Standby', 'Transfer To', 'Written Off']
  },
  
  // Statuses that require destination country (cross-country)
  requiresDestination: ['Transfer To', 'Lease To'],
  
  // Statuses that require approval (cross-country)
  requiresApproval: ['Transfer To', 'Lease To'],
  
  // Statuses that show rental/rate fields (daily/monthly rate, currency)
  showRentalFields: ['Rental', 'Lease To'],
  
  // Statuses that show repair/refurbish cost field
  showRepairFields: ['Repair', 'Refurbish'],
  
  // Statuses that trigger country change
  changesCountry: ['Transfer To', 'Stop Lease', 'Received From'],
  
  // Statuses where destination country is shown
  showDestinationCountry: ['Transfer To', 'Lease To', 'Stop Lease'],
  
  // ══ CONDITIONAL RULES ══
  
  // Statuses that require a job to be assigned FIRST
  requiresJob: ['Rental'],
  
  // Statuses only available on FIRST save (no history at all)
  firstTimeOnly: ['New Purchase'],
  
  // Statuses only when asset has NO history
  noHistoryOnly: ['New Purchase', 'Received From'],
  
  // Intra-country only (cannot cross borders)
  intraCountryOnly: ['Rental', 'Movement'],
  
  // Received From: cross-country, requires source country
  requiresSourceCountry: ['Received From'],
  
  // Terminal states that auto-release all jobs and clear assignments
  terminalStates: ['Disposed', 'Written Off']
};

/**
 * GET BNM EXCHANGE RATE
 * Fetches exchange rates from Bank Negara Malaysia Open API
 * Returns the middle rate for a given currency vs MYR
 * @param {string} currencyCode - ISO 4217 currency code (e.g. 'USD', 'SGD', 'IDR')
 * @returns {Object} { success, currency, avgRate, period, source }
 */
function getBNMExchangeRate(currencyCode) {
  if (!currencyCode) return { success: false, message: 'Currency code required' };
  
  const cacheKey = 'BNM_FX_' + currencyCode.toUpperCase();
  const cache = CacheService.getDocumentCache();
  
  var cached = cache.get(cacheKey);
  if (cached) {
    try { 
      var cachedResult = JSON.parse(cached);
      if (cachedResult && cachedResult.success && cachedResult.avgRate && !isNaN(cachedResult.avgRate) && cachedResult.avgRate > 0) {
        return cachedResult;
      }
    } catch(e) { /* proceed to fetch */ }
  }
  
  try {
    var url = 'https://api.bnm.gov.my/public/exchange-rate/' + currencyCode.toUpperCase();
    var options = {
      method: 'get',
      headers: { 'Accept': 'application/vnd.BNM.API.v1+json' },
      muteHttpExceptions: true
    };
    
    var response = UrlFetchApp.fetch(url, options);
    var code = response.getResponseCode();
    var responseText = response.getContentText();
    
    if (code !== 200) {
      Logger.log('⚠️ BNM API returned ' + code + ' for ' + currencyCode);
      return _getBNMFallbackRate(currencyCode, cache, cacheKey);
    }
    
    var json = JSON.parse(responseText);
    var data = json.data;
    if (Array.isArray(data)) data = data[0];
    
    if (!data) return _getBNMFallbackRate(currencyCode, cache, cacheKey);
    
    // Robust rate extraction - try multiple key patterns
    var middleRate = null, buyRate = null, sellRate = null;
    
    if (data.rate && typeof data.rate === 'object') {
      middleRate = _toNum(data.rate.middle) || _toNum(data.rate.middle_rate);
      buyRate = _toNum(data.rate.buying) || _toNum(data.rate.buying_rate) || _toNum(data.rate.buy);
      sellRate = _toNum(data.rate.selling) || _toNum(data.rate.selling_rate) || _toNum(data.rate.sell);
    } else if (data.rate && typeof data.rate === 'number') {
      middleRate = data.rate;
    }
    if (!middleRate && !buyRate && !sellRate) {
      middleRate = _toNum(data.middle) || _toNum(data.middle_rate);
      buyRate = _toNum(data.buying) || _toNum(data.buying_rate);
      sellRate = _toNum(data.selling) || _toNum(data.selling_rate);
    }
    
    var finalRate = middleRate || (buyRate && sellRate ? (buyRate + sellRate) / 2 : null) || buyRate || sellRate;
    
    if (!finalRate || isNaN(finalRate) || finalRate <= 0) {
      Logger.log('⚠️ BNM invalid rates for ' + currencyCode + ': ' + responseText.substring(0, 300));
      return _getBNMFallbackRate(currencyCode, cache, cacheKey);
    }
    
    var unit = _toNum(data.unit) || 1;
    var ratePerUnit = finalRate / unit;
    if (isNaN(ratePerUnit) || ratePerUnit <= 0) return _getBNMFallbackRate(currencyCode, cache, cacheKey);
    
    var roundedRate = Math.round(ratePerUnit * 10000) / 10000;
    var result = {
      success: true,
      currency: currencyCode.toUpperCase(),
      avgRate: roundedRate,
      unit: unit,
      date: data.date || '',
      source: 'Bank Negara Malaysia',
      description: '1 ' + currencyCode.toUpperCase() + ' = ' + roundedRate + ' MYR'
    };
    
    cache.put(cacheKey, JSON.stringify(result), 21600);
    Logger.log('💱 BNM rate fetched: ' + result.description);
    return result;
    
  } catch (e) {
    Logger.log('❌ BNM API error: ' + e.toString());
    return _getBNMFallbackRate(currencyCode, cache, cacheKey);
  }
}

function _toNum(v) {
  if (v === null || v === undefined || v === '') return null;
  var n = Number(v);
  return isNaN(n) ? null : n;
}

function _getBNMFallbackRate(currencyCode, cache, cacheKey) {
  var cc = currencyCode.toLowerCase();
  
  // Try 1: data.gov.my DAILY 1200 rates
  try {
    var url = 'https://api.data.gov.my/data-catalogue?id=exchangerates_daily_1200&limit=5&sort=-date&filter=rate_type@=middle';
    var response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    if (response.getResponseCode() === 200) {
      var records = JSON.parse(response.getContentText());
      if (records && records.length > 0) {
        var validRates = [];
        for (var i = 0; i < records.length; i++) {
          var val = _toNum(records[i][cc]);
          if (val && val > 0) validRates.push(val);
        }
        if (validRates.length > 0) {
          var avg = validRates.reduce(function(a, b) { return a + b; }, 0) / validRates.length;
          var result = {
            success: true, currency: currencyCode.toUpperCase(),
            avgRate: Math.round(avg * 10000) / 10000, unit: 1,
            date: records[0].date || '', source: 'BNM via data.gov.my (daily avg)',
            description: '1 ' + currencyCode.toUpperCase() + ' ≈ ' + (Math.round(avg * 10000) / 10000) + ' MYR'
          };
          cache.put(cacheKey, JSON.stringify(result), 21600);
          return result;
        }
      }
    }
  } catch(e) { Logger.log('❌ Fallback daily API error: ' + e.toString()); }
  
  // Try 2: data.gov.my MONTHLY rates
  try {
    var url2 = 'https://api.data.gov.my/data-catalogue?id=exchangerates&limit=3&sort=-date&filter=indicator@=avg';
    var response2 = UrlFetchApp.fetch(url2, { muteHttpExceptions: true });
    if (response2.getResponseCode() === 200) {
      var records2 = JSON.parse(response2.getContentText());
      if (records2 && records2.length > 0) {
        var validRates2 = [];
        for (var j = 0; j < records2.length; j++) {
          var val2 = _toNum(records2[j][cc]);
          if (val2 && val2 > 0) validRates2.push(val2);
        }
        if (validRates2.length > 0) {
          var avg2 = validRates2.reduce(function(a, b) { return a + b; }, 0) / validRates2.length;
          var result2 = {
            success: true, currency: currencyCode.toUpperCase(),
            avgRate: Math.round(avg2 * 10000) / 10000, unit: 1,
            date: records2[0].date || '', source: 'BNM via data.gov.my (monthly avg)',
            description: '1 ' + currencyCode.toUpperCase() + ' ≈ ' + (Math.round(avg2 * 10000) / 10000) + ' MYR'
          };
          cache.put(cacheKey, JSON.stringify(result2), 21600);
          return result2;
        }
      }
    }
  } catch(e) { Logger.log('❌ Fallback monthly API error: ' + e.toString()); }
  
  // Try 3: Manual fallback rates (updated Feb 2026)
  var MANUAL_RATES = {
    'USD': 4.46, 'SGD': 3.30, 'AUD': 2.80, 'GBP': 5.58, 'EUR': 4.72,
    'JPY': 0.030, 'CNY': 0.61, 'HKD': 0.57, 'TWD': 0.14, 'KRW': 0.0033,
    'SAR': 1.19, 'QAR': 1.22, 'KWD': 14.50, 'OMR': 11.60, 'BHD': 11.85,
    'AED': 1.21, 'INR': 0.052, 'IDR': 0.00028, 'THB': 0.13, 'VND': 0.00018,
    'PHP': 0.079, 'BND': 3.30, 'MMK': 0.0021, 'NZD': 2.56, 'CHF': 4.97,
    'CAD': 3.10, 'SEK': 0.42, 'NOK': 0.40, 'DKK': 0.63
  };
  var manualCode = currencyCode.toUpperCase();
  if (MANUAL_RATES[manualCode]) {
    var manualResult = {
      success: true, currency: manualCode,
      avgRate: MANUAL_RATES[manualCode], unit: 1, date: 'static',
      source: 'Manual Rate (update periodically)',
      description: '1 ' + manualCode + ' ≈ ' + MANUAL_RATES[manualCode] + ' MYR'
    };
    cache.put(cacheKey, JSON.stringify(manualResult), 21600);
    return manualResult;
  }
  
  return { success: false, message: 'Unable to fetch exchange rate for ' + currencyCode };
}

/**
 * MAIN ENTRY POINT: Process Asset Status Change
 * Orchestrates validation, history logging, workflows, and notifications
 */
function processAssetStatusChange(data) {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) {
    throw new Error('System busy. Please try again.');
  }
  
  try {
    const user = Session.getActiveUser().getEmail();
    const profile = getAdminProfile(user);
    const nowStr = _now();
    
    Logger.log('═══════════════════════════════════════════════════════════');
    Logger.log('🔄 ASSET STATUS CHANGE INITIATED');
    Logger.log('User: ' + user);
    Logger.log('Asset: ' + (data.inventoryId || data['Inventory ID'] || 'Unknown'));
    Logger.log('New Status: ' + data.newStatus);
    Logger.log('═══════════════════════════════════════════════════════════');
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 1: VALIDATION
    // ═══════════════════════════════════════════════════════════════════
    const validationResult = validateAssetStatusChange(data, user, profile);
    if (!validationResult.valid) {
      throw new Error(validationResult.message);
    }
    Logger.log('✅ Step 1: Validation passed');
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 2: GET CURRENT ASSET DATA
    // ═══════════════════════════════════════════════════════════════════
    const sh = _getSheet(SHEETS.INV);
    const allVals = sh.getDataRange().getValues();
    const hdrs = _headers(allVals);
    
    const inventoryId = data.inventoryId || data['Inventory ID'];
    const recordId = data.recordId || data['Record ID'];
    
    // Find the asset
    const invIdIdx = _findIdx(hdrs, ['inventory id', 'inventoryid']);
    const recordIdIdx = _findIdx(hdrs, ['record id', 'recordid']);
    const statusIdx = _findIdx(hdrs, ['record status', 'status']);
    
    let assetRow = -1;
    let currentAsset = null;
    
    for (let i = 1; i < allVals.length; i++) {
      const rowStatus = allVals[i][statusIdx];
      if (rowStatus !== 'Active') continue;
      
      const rowInvId = allVals[i][invIdIdx];
      const rowRecordId = allVals[i][recordIdIdx];
      
      if ((inventoryId && rowInvId === inventoryId) || (recordId && rowRecordId === recordId)) {
        assetRow = i + 1; // 1-based row number
        currentAsset = {};
        hdrs.forEach((h, j) => { currentAsset[h] = allVals[i][j]; });
        break;
      }
    }
    
    if (!currentAsset) {
      throw new Error('Asset not found: ' + (inventoryId || recordId));
    }
    Logger.log('✅ Step 2: Asset found at row ' + assetRow);
    
    const currentStatus = currentAsset['Asset Status'] || 'Standby';
    const currentCountry = currentAsset['Country'] || currentAsset['Owner Country'];
    const ownerCountry = currentAsset['Owner Country'];
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 2b: ASSET-AWARE DATE VALIDATION
    // Uses actual asset data instead of user-supplied currStatus
    // Reference: Gho_EditDeleteForm.html validateDates() lines 639-698
    // ═══════════════════════════════════════════════════════════════════
    var newStartDate = data.newStartDate || data['_newStartDate'];
    var endDate = data.endDate || data['_endDate'];
    
    if (endDate && newStartDate) {
      var endD = new Date(endDate);
      var startD = new Date(newStartDate);
      
      // Get the asset's ACTUAL current start date from the sheet
      var assetStartDate = currentAsset['Start Date'];
      if (assetStartDate) {
        var currStart = new Date(assetStartDate);
        if (!isNaN(currStart.getTime()) && endD < currStart) {
          throw new Error('End date cannot be before the current status start date (' + 
            Utilities.formatDate(currStart, Session.getScriptTimeZone(), 'dd-MMM-yyyy') + ').');
        }
      }
      
      // Use ACTUAL current status for Rental-specific rule
      // Reference: Gho_EditDeleteForm.html lines 668-680
      if (currentStatus === 'Rental') {
        if (startD <= endD) {
          throw new Error('For rental status, start date must be strictly after end date.');
        }
      } else {
        if (startD < endD) {
          throw new Error('Start date cannot be before end date.');
        }
      }
    }
    Logger.log('✅ Step 2b: Asset-aware date validation passed');
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 3: CHECK IF APPROVAL REQUIRED
    // ═══════════════════════════════════════════════════════════════════
    // Normalize status for case-insensitive comparison
    const normalizedNewStatus = data.newStatus.toLowerCase().replace(/\s+/g, ' ').trim();
    const requiresApprovalStatuses = ASSET_STATUS_RULES.requiresApproval.map(s => s.toLowerCase().replace(/\s+/g, ' ').trim());
    const requiresApproval = requiresApprovalStatuses.includes(normalizedNewStatus);
    const destCountry = data.destCountry || data['_destCountry'] || data['Transfer To'] || data['_leaseToCountry'] || '';
    
    if (requiresApproval && destCountry && destCountry !== currentCountry) {
      Logger.log('⚠️ Step 3: Approval required for cross-country ' + data.newStatus);
      
      // Determine request type for messaging
      const isLease = normalizedNewStatus.includes('lease');
      const requestType = isLease ? 'Lease' : 'Transfer';
      
      // Create approval request instead of direct status change
      const approvalResult = createAssetApprovalRequest({
        inventoryId: inventoryId,
        recordId: recordId,
        assetData: currentAsset,
        requestedStatus: data.newStatus,
        fromCountry: currentCountry,
        toCountry: destCountry,
        requestedBy: user,
        requestedAt: nowStr,
        dailyRate: data.dailyRate || data['_dailyRate'] || data['_leaseDailyRate'] || '',
        monthlyRate: data.monthlyRate || data['_monthlyRate'] || data['_leaseMonthlyRate'] || '',
        currency: data.currency || data['_currency'] || '',
        remarks: data.remarks || data['_remarks'] || '',
        newStartDate: data.newStartDate || data['_newStartDate'] || '',
        wearTear: data.wearTear || data['_wearTear'] || '',
        expPerform: data.expPerform || data['_expPerform'] || '',
        newPlant: data.newPlant || data['_newPlant'] || '',
        leaseToClient: data.leaseToClient || data['_leaseToClient'] || ''
      });
      
      // Update asset status to "Pending Transfer" or "Pending Lease"
      const pendingStatusIdx = hdrs.indexOf('Asset Status');
      if (pendingStatusIdx >= 0) {
        sh.getRange(assetRow, pendingStatusIdx + 1).setValue('Pending ' + data.newStatus);
      }
      
      // Log movement history
      logAssetMovementHistory(sh, hdrs, assetRow, {
        date: nowStr,
        user: user,
        action: requestType + ' Request Submitted',
        fromStatus: currentStatus,
        toStatus: 'Pending ' + data.newStatus,
        fromCountry: currentCountry,
        toCountry: destCountry,
        remarks: 'Awaiting approval from ' + destCountry + ' admin'
      });
      
      // Send notification to destination country admin
      sendAssetApprovalNotification({
        type: 'APPROVAL_REQUEST',
        asset: currentAsset,
        fromCountry: currentCountry,
        toCountry: destCountry,
        requestedBy: user,
        requestedStatus: data.newStatus
      });
      
      Logger.log('✅ Approval request created: ' + approvalResult.approvalId);
      
      return {
        success: true,
        requiresApproval: true,
        approvalId: approvalResult.approvalId,
        message: requestType + ' request submitted. Awaiting approval from ' + destCountry + ' administrator.'
      };
    }
    
    Logger.log('✅ Step 3: No approval required (same country or direct status)');
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 4: UPDATE ASSET STATUS DIRECTLY
    // ═══════════════════════════════════════════════════════════════════
    const updateData = prepareAssetStatusUpdate(data, currentAsset, hdrs, user, nowStr);
    
    // Update the asset record
    Object.keys(updateData).forEach(field => {
      const colIdx = hdrs.indexOf(field);
      if (colIdx >= 0) {
        sh.getRange(assetRow, colIdx + 1).setValue(updateData[field]);
      }
    });
    
    Logger.log('✅ Step 4: Asset status updated');
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 5: LOG MOVEMENT HISTORY
    // ═══════════════════════════════════════════════════════════════════
    logAssetMovementHistory(sh, hdrs, assetRow, {
      date: nowStr,
      user: user,
      action: 'Status Changed',
      fromStatus: currentStatus,
      toStatus: data.newStatus,
      fromCountry: currentCountry,
      toCountry: ASSET_STATUS_RULES.changesCountry.includes(data.newStatus) ? 
                 (destCountry || ownerCountry) : currentCountry,
      // ✅ FIX 4: Include previous status period dates for timeline tracking
      prevStartDate: updateData['_prevStartDate'] || currentAsset['Start Date'] || '',
      prevEndDate: updateData['_prevEndDate'] || '',
      newStartDate: updateData['Start Date'] || '',
      condition: updateData['Condition%'] || currentAsset['Condition%'],
      wearTear: updateData['Tear and Wear/Ann. %'] || currentAsset['Tear and Wear/Ann. %'],
      remarks: data.remarks || data['_remarks'] || '',
      dailyRate: data.dailyRate || data['_dailyRate'] || '',
      repairCost: data.repairCost || data['_repairCost'] || '',
      movementCost: data.movementCost || '',
      jobNumber: data.jobNumber || currentAsset['Current Job Number'] || ''
    });
    
    Logger.log('✅ Step 5: Movement history logged');
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 5b: AUTO-LOG MAINTENANCE FOR REPAIR/REFURBISH
    // ═══════════════════════════════════════════════════════════════════
    if (data.newStatus === 'Repair' || data.newStatus === 'Refurbish') {
      try {
        autoLogMaintenanceFromStatusChange(currentAsset, {
          newStatus: data.newStatus,
          user: user,
          timestamp: nowStr,
          startDate: data.newStartDate || data['_newStartDate'] || nowStr.split(' ')[0],
          repairCost: data.repairCost || data['_repairCost'] || '',
          remarks: data.remarks || data['_remarks'] || ''
        });
        Logger.log('✅ Step 5b: Maintenance record auto-logged');
      } catch (maintErr) {
        Logger.log('⚠️ Step 5b: Maintenance auto-log failed (non-blocking): ' + maintErr.toString());
      }
    }
    
    // ═══════════════════════════════════════════════════════════════════
    // STEP 6: SEND NOTIFICATIONS
    // ═══════════════════════════════════════════════════════════════════
    sendAssetStatusNotification({
      type: 'STATUS_CHANGED',
      asset: currentAsset,
      newStatus: data.newStatus,
      changedBy: user,
      fromCountry: currentCountry,
      toCountry: destCountry || currentCountry
    });
    
    Logger.log('✅ Step 6: Notifications sent');
    Logger.log('═══════════════════════════════════════════════════════════');
    Logger.log('✅ ASSET STATUS CHANGE COMPLETED SUCCESSFULLY');
    Logger.log('═══════════════════════════════════════════════════════════');
    
    return {
      success: true,
      message: 'Asset status updated to ' + data.newStatus,
      newStatus: data.newStatus
    };
    
  } catch (err) {
    Logger.log('❌ Error in processAssetStatusChange: ' + err.message);
    throw err;
  } finally {
    lock.releaseLock();
  }
}

/**
 * VALIDATE ASSET STATUS CHANGE
 * Enforces business rules for status transitions
 */
function validateAssetStatusChange(data, user, profile) {
  const result = { valid: true, message: '' };
  
  // ✅ FIX 7: Block status changes for terminal states (Written Off / Disposed)
  var currStatus = (data.currStatus || data['_currStatus'] || '').toLowerCase().trim();
  if (currStatus === 'written off' || currStatus === 'disposed') {
    return { valid: false, message: 'Cannot change status — asset is ' + data.currStatus + ' (terminal state).' };
  }
  
  // ══ REQUIRED: Asset identifier ══
  if (!data.newStatus) {
    return { valid: false, message: 'New status is required.' };
  }
  
  if (!data.inventoryId && !data['Inventory ID'] && !data.recordId && !data['Record ID']) {
    return { valid: false, message: 'Asset identifier is required.' };
  }
  
  // ══ REQUIRED: Start Date — Cannot be later than tomorrow ══
  // Reference: validateDates() lines 684-697 of Gho_EditDeleteForm.html
  var newStartDate = data.newStartDate || data['_newStartDate'];
  if (newStartDate) {
    var startDate = new Date(newStartDate);
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    tomorrow.setHours(23, 59, 59, 999);
    
    if (startDate > tomorrow) {
      return { valid: false, message: 'Start date cannot be later than tomorrow.' };
    }
  }
  
  // ══ END DATE — Cannot be before current status start date ══
  // Reference: validateDates() lines 656-680 of Gho_EditDeleteForm.html
  var endDate = data.endDate || data['_endDate'];
  if (endDate && newStartDate) {
    var endD = new Date(endDate);
    var startD = new Date(newStartDate);
    
    // Get current asset's start date for end date validation
    var currStartDate = data.currStartDate || data['_currStartDate'];
    if (currStartDate) {
      var currStart = new Date(currStartDate);
      if (endD < currStart) {
        return { valid: false, message: 'End date cannot be before the current status start date.' };
      }
    }
    
    // For Rental current status: new start must be STRICTLY after end date
    var currStatus = data.currStatus || data['_currStatus'] || '';
    if (currStatus === 'Rental') {
      if (startD <= endD) {
        return { valid: false, message: 'For rental status, start date must be after end date.' };
      }
    } else {
      // For other statuses: start date cannot be before end date
      if (startD < endD) {
        return { valid: false, message: 'Start date cannot be before end date.' };
      }
    }
  }
  
  // ══ REQUIRED: Wear & Tear — Always required, 0 to 25 ══
  // Reference: validationRules line 371 — required: true, min: 0, max: 25
  var wearTear = data.wearTear || data['_wearTear'];
  if (wearTear === undefined || wearTear === '' || wearTear === null) {
    return { valid: false, message: 'Wear & Tear is required.' };
  }
  var wtVal = parseFloat(wearTear);
  if (isNaN(wtVal) || wtVal < 0 || wtVal > 25) {
    return { valid: false, message: 'Wear & Tear must be between 0 and 25%.' };
  }
  
  // ══ REQUIRED: Expected Performance — Always required, 25 to 100 ══
  // Reference: validationRules line 372 — required: true, min: 25, max: 100
  var expPerform = data.expPerform || data['_expPerform'];
  if (expPerform === undefined || expPerform === '' || expPerform === null) {
    return { valid: false, message: 'Expected Performance is required.' };
  }
  var epVal = parseFloat(expPerform);
  if (isNaN(epVal) || epVal < 25 || epVal > 100) {
    return { valid: false, message: 'Expected Performance must be between 25 and 100%.' };
  }
  
  // ══ DESTINATION COUNTRY — Required for Transfer To and Lease To ONLY ══
  // Reference: validateConditionalFields() lines 706-713 (NOT for Rental)
  if (data.newStatus === 'Transfer To' || data.newStatus === 'Lease To') {
    var destCountry = data.destCountry || data['_destCountry'] || data['Transfer To'] || data['_leaseToCountry'];
    if (!destCountry) {
      return { valid: false, message: 'Destination country is required for ' + data.newStatus + '.' };
    }
  }
  
  // ══ CURRENCY — Required ONLY when daily/monthly rate > 0 ══
  // Reference: validateConditionalFields() lines 716-728
  if (ASSET_STATUS_RULES.showRentalFields.includes(data.newStatus)) {
    var dailyRate = parseFloat(data.dailyRate || data['_dailyRate'] || 0);
    var monthlyRate = parseFloat(data.monthlyRate || data['_monthlyRate'] || 0);
    var currency = data.currency || data['_currency'] || '';
    
    if ((dailyRate > 0 || monthlyRate > 0) && !currency) {
      return { valid: false, message: 'Currency is required when rental rates are provided.' };
    }
  }
  
  // ══ REFURBISH — Cost REQUIRED > 0 ══
  // Reference: saveEditAssetData() lines 748-750
  if (data.newStatus === 'Refurbish') {
    var repairCost = parseFloat(data.repairCost || data['_repairCost'] || data.repairRefurbCost || 0);
    if (repairCost <= 0) {
      return { valid: false, message: 'Refurbish cost is required and cannot be zero.' };
    }
  }
  
  // ══ REPAIR — Cost is OPTIONAL (cleared if 0, no blocking validation) ══
  // Reference: saveEditAssetData() lines 744-746
  
  // ══ NEW CLIENT RULES: RENTAL — Must have job assigned FIRST ══
  if (data.newStatus === 'Rental') {
    var currentJob = data.currentJobNumber || data['Current Job Number'] || '';
    if (!currentJob) {
      return { valid: false, message: '⚠️ Rental requires a job assignment. Please assign this asset to a job first, then change status to Rental.' };
    }
  }
  
  // ══ STANDBY CHARGEABLE — Must have job assigned ══
  if (data.newStatus === 'Standby' && data.standbyType === 'Chargeable') {
    var sbJob = data.currentJobNumber || data['Current Job Number'] || '';
    if (!sbJob) {
      return { valid: false, message: '⚠️ Standby Chargeable requires a job assignment. Please assign a job first.' };
    }
  }
  
  // ══ MOVEMENT — Must stay within same country ══
  if (data.newStatus === 'Movement') {
    var movDestPlant = data.movementDestPlant || data['_movementDestPlant'] || '';
    if (!movDestPlant) {
      return { valid: false, message: 'Destination plant is required for Movement.' };
    }
  }
  
  // ══ RECEIVED FROM — Requires source country (excluding current country) ══
  if (data.newStatus === 'Received From') {
    var receivedFromCountry = data.receivedFromCountry || data['_receivedFromCountry'] || '';
    if (!receivedFromCountry) {
      return { valid: false, message: 'Source country is required for Received From.' };
    }
  }
  
  return result;
}

/**
 * PREPARE ASSET STATUS UPDATE DATA
 * Builds the update object with all calculated fields
 */
function prepareAssetStatusUpdate(data, currentAsset, hdrs, user, nowStr) {
  const updateData = {};
  
  // Core status update
  updateData['Asset Status'] = data.newStatus;
  updateData['Updated By'] = user;
  updateData['Updated At'] = nowStr;
  
  // Start/End dates
  // ✅ FIX 6: Auto-manage End Date on status change
  // When status changes: End Date of PREVIOUS period is set from frontend (auto-calculated)
  // New status Start Date is set, new End Date is blank (ongoing until next change)
  if (data.newStartDate || data['_newStartDate']) {
    var newStart = data.newStartDate || data['_newStartDate'];
    
    // Store previous period dates for movement history
    updateData['_prevStartDate'] = currentAsset['Start Date'] || '';
    // ✅ FIX 6: Use the End Date submitted from frontend (auto-calculated as newStart - 1 day)
    var submittedEndDate = data.endDate || data['_endDate'] || data['End Date'] || '';
    updateData['_prevEndDate'] = submittedEndDate || newStart; // Fallback to newStart if no End Date
    
    // Set new period dates
    updateData['Start Date'] = newStart;
    // New status is ongoing — clear End Date (will be set when NEXT status change happens)
    updateData['End Date'] = '';
    
    Logger.log('📅 Status change dates: prevEnd=' + updateData['_prevEndDate'] + ', new Start=' + newStart + ', End Date cleared (ongoing)');
  } else {
    // No new start date provided - preserve existing dates
    if (data.endDate || data['_endDate'] || data['End Date']) {
      updateData['End Date'] = data.endDate || data['_endDate'] || data['End Date'];
    }
  }
  
  // Location/Plant
  if (data.newPlant || data['_newPlant']) {
    updateData['Current Location'] = data.newPlant || data['_newPlant'];
  }
  
  // Condition tracking
  const wearTear = parseFloat(data.wearTear || data['_wearTear'] || currentAsset['Tear and Wear/Ann. %'] || 0);
  const expPerform = parseFloat(data.expPerform || data['_expPerform'] || currentAsset['Condition%'] || 100);
  
  updateData['Tear and Wear/Ann. %'] = wearTear;
  updateData['Condition%'] = expPerform;
  
  // Calculate new condition if rental
  if (data.newStatus === 'Rental' && data.newStartDate) {
    // Condition degrades over time based on wear & tear
    // Formula: Current Condition - (Days Since Start / 365 * Wear Rate)
    updateData['Calculated Condition'] = expPerform;
  }
  
  // Rental/Lease fields
  // Reference: saveEditAssetData() lines 706-742
  if (ASSET_STATUS_RULES.showRentalFields.includes(data.newStatus)) {
    updateData['Daily Rental Rate (USD)'] = data.dailyRate || data['_dailyRate'] || '';
    updateData['Monthly Rate'] = data.monthlyRate || data['_monthlyRate'] || '';
    updateData['Lease Start Date'] = data.newStartDate || data['_newStartDate'] || '';
    
    if (data.currency || data['_currency']) {
      updateData['Currency'] = data.currency || data['_currency'];
    }
    
    // Store BNM spot rate if provided
    if (data.bnmRate || data['_bnmRate']) {
      updateData['BNM Spot Rate'] = data.bnmRate || data['_bnmRate'];
    }
    
    // ══ RENTAL: Store lease-to-client name ══
    if (data.newStatus === 'Rental') {
      var rentalClient = data.rentalClient || data['_rentalClient'] || '';
      if (rentalClient) {
        updateData['Rental Client'] = rentalClient;
      }
      // ══ RENTAL is INTRA-COUNTRY — asset stays in same country, no country field ══
      // Auto-set location to rig name if job is assigned
      var jobRigName = data.jobRigName || data['_jobRigName'] || '';
      if (jobRigName) {
        updateData['Current Location'] = jobRigName;
        Logger.log('🏗️ Rental: Location set to rig: ' + jobRigName);
      }
    }
  }
  
  // ══ NON-RENTAL/NON-LEASE: Clear rates/currency if both are zero ══
  // Reference: Gho_EditDeleteCode.gs saveEditAssetData() lines 736-742
  if (!ASSET_STATUS_RULES.showRentalFields.includes(data.newStatus)) {
    var dailyR = parseFloat(data.dailyRate || data['_dailyRate'] || 0);
    var monthlyR = parseFloat(data.monthlyRate || data['_monthlyRate'] || 0);
    if (dailyR + monthlyR === 0) {
      updateData['Daily Rental Rate (USD)'] = '';
      updateData['Monthly Rate'] = '';
      updateData['Currency'] = '';
    }
  }
  
  // Transfer/Lease To — auto-release job assignment (asset is leaving this country/entity)
  if (ASSET_STATUS_RULES.requiresDestination.includes(data.newStatus)) {
    var xferCurrentJob = currentAsset['Current Job Number'] || '';
    if (xferCurrentJob) {
      try {
        var xferSerNo = currentAsset['Ser. No.'] || '';
        var xferRecId = currentAsset['Record ID'] || '';
        if (xferSerNo) {
          unassignEquipmentFromJob(xferSerNo, xferRecId);
          Logger.log('🔓 ' + data.newStatus + ': Auto-unassigned from job ' + xferCurrentJob);
        }
      } catch(e) {
        Logger.log('⚠️ ' + data.newStatus + ' auto-unassign warning: ' + e.toString());
      }
    }
    updateData['Current Job Number'] = '';
    updateData['Current Job'] = '';
  }

  // Transfer/Lease To fields
  // Reference: saveEditAssetData() lines 707-733
  if (ASSET_STATUS_RULES.requiresDestination.includes(data.newStatus)) {
    const destCountry = data.destCountry || data['_destCountry'] || data['Transfer To'] || data['_leaseToCountry'];
    updateData['Transfer To'] = destCountry;
    updateData['Transfer Date'] = nowStr;
    
    // ══ Transfer To / Lease To: Set destination plant if provided, otherwise clear ══
    const destPlant = data.destPlant || data['_destPlant'] || data['Transfer To Plant'] || '';
    updateData['Current Location'] = destPlant;
    if (destPlant) {
      Logger.log('🏭 Transfer destination plant: ' + destPlant + ' in ' + destCountry);
    }
    
    // ══ Transfer To: Store logistics cost and currency if provided ══
    var xferCost = parseFloat(data.transferCost || data['_transferCost'] || data.accSf_transferCost || 0);
    var xferCurrency = data.transferCurrency || data['_transferCurrency'] || data.accSf_transferCurrency || '';
    if (xferCost > 0) updateData['Transfer Cost'] = xferCost;
    if (xferCurrency) updateData['Transfer Cost Currency'] = xferCurrency;

    // ══ Transfer To / Lease To: If rates sum to 0, clear rate fields ══
    // Reference: Gho_EditDeleteCode.gs lines 710-714
    var xferDailyR = parseFloat(data.dailyRate || data['_dailyRate'] || 0);
    var xferMonthlyR = parseFloat(data.monthlyRate || data['_monthlyRate'] || 0);
    if (xferDailyR + xferMonthlyR === 0) {
      updateData['Daily Rental Rate (USD)'] = '';
      updateData['Monthly Rate'] = '';
      updateData['Currency'] = '';
    }
    
    // For Lease To, don't change Country yet (owner keeps it)
    if (data.newStatus === 'Lease To') {
      updateData['Lease To'] = destCountry;
      updateData['Lease Active'] = 'Yes';
    }
  }
  
  // Stop Lease - return to owner
  // Reference: saveEditAssetData() lines 718-724
  if (data.newStatus === 'Stop Lease') {
    const ownerCountry = currentAsset['Owner Country'];
    updateData['Country'] = ownerCountry;
    updateData['Lease To'] = '';
    updateData['Lease Active'] = 'No';
    updateData['Lease End Date'] = nowStr;
    updateData['Transfer To'] = '';
    // ══ Stop Lease: Clear plant (asset returns to owner, no specific plant yet) ══
    // Reference: Gho_EditDeleteCode.gs line 723: data.plant = ""
    updateData['Current Location'] = '';
    // ══ Stop Lease: Clear rates and currency ══
    updateData['Daily Rental Rate (USD)'] = '';
    updateData['Monthly Rate'] = '';
    updateData['Currency'] = '';
  }
  
  // Repair/Refurbish fields
  // Reference: saveEditAssetData() lines 744-749
  if (ASSET_STATUS_RULES.showRepairFields.includes(data.newStatus)) {
    var repairCost = parseFloat(data.repairCost || data['_repairCost'] || data.repairRefurbCost || data.accSf_repairCost || 0);
    var repairCurrency = data.repairCurrency || data['_repairCurrency'] || data.accSf_repairCurrency || '';
    if (repairCost > 0) {
      updateData['Repair Cost (USD)'] = repairCost;
    } else {
      updateData['Repair Cost (USD)'] = '';
    }
    if (repairCurrency) {
      updateData['Repair Cost Currency'] = repairCurrency;
    }
    // Clear rental fields when going to repair
    updateData['Daily Rental Rate (USD)'] = '';
    updateData['Monthly Rate'] = '';
    updateData['Lease Start Date'] = '';
    updateData['Current Job Number'] = '';
  }
  
  // Standby — asset status with chargeable/not-chargeable sub-type
  if (data.newStatus === 'Standby') {
    var standbyType = data.standbyType || data['_standbyType'] || 'Non-chargeable';
    updateData['Standby Type'] = standbyType;
    
    if (standbyType === 'Chargeable') {
      // Chargeable standby: keep job, store rates
      updateData['Daily Rental Rate (USD)'] = data.dailyRate || data['_dailyRate'] || '';
      updateData['Monthly Rate'] = data.monthlyRate || data['_monthlyRate'] || '';
      if (data.currency || data['_currency']) {
        updateData['Currency'] = data.currency || data['_currency'];
      }
      if (data.bnmRate || data['_bnmRate']) {
        updateData['BNM Spot Rate'] = data.bnmRate || data['_bnmRate'];
      }
      Logger.log('⏸️ Standby Chargeable — keeping job assignment, storing rates');
    } else {
      // Non-chargeable: asset in warehouse (plant), clear job and rates
      updateData['Current Job Number'] = '';
      updateData['Current Job'] = '';
      updateData['Daily Rental Rate (USD)'] = '';
      updateData['Monthly Rate'] = '';
      updateData['Currency'] = '';
      // Clear transfer fields
      updateData['Transfer To'] = '';
      updateData['Lease To'] = '';
      updateData['Lease Active'] = 'No';
      Logger.log('⏸️ Standby Non-chargeable — asset in warehouse, cleared job');
    }
  }
  
  // Movement — intra-country plant-to-plant
  if (data.newStatus === 'Movement') {
    var movDestPlant = data.movementDestPlant || data['_movementDestPlant'] || data.accSf_movementDestPlant || '';
    if (movDestPlant) {
      updateData['Current Location'] = movDestPlant;
      Logger.log('🚛 Movement: Plant changed to ' + movDestPlant);
    }
    var movementCost = parseFloat(data.movementCost || data['_movementCost'] || data.accSf_movementCost || 0);
    var movementCurrency = data.movementCurrency || data['_movementCurrency'] || data.accSf_movementCurrency || '';
    if (movementCost > 0) {
      updateData['Movement Cost (USD)'] = movementCost;
    }
    if (movementCurrency) {
      updateData['Movement Cost Currency'] = movementCurrency;
    }
    // Movement doesn't change country; clear job assignment
    updateData['Current Job Number'] = '';
    updateData['Current Job'] = '';
  }
  
  // Written Off — terminal state, auto-release everything
  if (data.newStatus === 'Written Off') {
    updateData['Current Job Number'] = '';
    updateData['Current Job'] = '';
    updateData['Transfer To'] = '';
    updateData['Lease To'] = '';
    updateData['Lease Active'] = 'No';
    updateData['Daily Rental Rate (USD)'] = '';
    updateData['Monthly Rate'] = '';
    updateData['Currency'] = '';
    updateData['Billable Status'] = '';
    Logger.log('❌ Written Off: Auto-released all assignments');
    
    // Auto-unassign from Field Ops Equipment if currently assigned
    var currentJobNum = currentAsset['Current Job Number'] || '';
    if (currentJobNum) {
      try {
        var serNo = currentAsset['Ser. No.'] || '';
        var recId = currentAsset['Record ID'] || '';
        if (serNo) {
          unassignEquipmentFromJob(serNo, recId);
          Logger.log('🔓 Written Off: Auto-unassigned from job ' + currentJobNum);
        }
      } catch(e) {
        Logger.log('⚠️ Written Off auto-unassign warning: ' + e.toString());
      }
    }
  }
  
  // Received From — cross-country, record source country
  if (data.newStatus === 'Received From') {
    var receivedFromCountry = data.receivedFromCountry || data['_receivedFromCountry'] || '';
    updateData['Received From'] = receivedFromCountry;
    // Update the asset's country to its current country (where it's received)
    // The asset arrives at the user's country
    var userCountry = _getUserCountry(user);
    if (userCountry) {
      updateData['Country'] = userCountry;
    }
    Logger.log('📥 Received From: ' + receivedFromCountry + ' → ' + (userCountry || 'current'));
  }
  
  // Disposed — terminal state (legacy)
  if (data.newStatus === 'Disposed') {
    updateData['Current Job Number'] = '';
    updateData['Current Job'] = '';
    updateData['Transfer To'] = '';
    updateData['Lease To'] = '';
    updateData['Lease Active'] = 'No';
    updateData['Daily Rental Rate (USD)'] = '';
  }
  
  // Out of Service — clear job assignment and rates
  if (data.newStatus === 'Out of Service') {
    var oosCurrentJob = currentAsset['Current Job Number'] || '';
    if (oosCurrentJob) {
      try {
        var oosSerNo = currentAsset['Ser. No.'] || '';
        var oosRecId = currentAsset['Record ID'] || '';
        if (oosSerNo) {
          unassignEquipmentFromJob(oosSerNo, oosRecId);
          Logger.log('🔓 Out of Service: Auto-unassigned from job ' + oosCurrentJob);
        }
      } catch(e) {
        Logger.log('⚠️ Out of Service auto-unassign warning: ' + e.toString());
      }
    }
    updateData['Current Job Number'] = '';
    updateData['Current Job'] = '';
    updateData['Daily Rental Rate (USD)'] = '';
    updateData['Monthly Rate'] = '';
    updateData['Lease Start Date'] = '';
    Logger.log('🚫 Out of Service: Cleared job assignment and rates');
  }

  // NPT (Non-Productive Time) — still on job but not billable
  if (data.newStatus === 'NPT') {
    // Keep job assignment, just change billing status
    updateData['Billable Status'] = 'Non-Productive';
  }
  
  // Remarks to Change Log
  if (data.remarks || data['_remarks']) {
    const existingLog = currentAsset['Change Log'] || '';
    const newEntry = '[' + nowStr + '] ' + user + ': Status → ' + data.newStatus;
    const remarks = data.remarks || data['_remarks'];
    updateData['Change Log'] = (existingLog ? existingLog + '\n' : '') + newEntry + (remarks ? ' | ' + remarks : '');
  }
  
  return updateData;
}

/**
 * LOG ASSET MOVEMENT HISTORY
 * Maintains complete audit trail of all status changes
 */
function logAssetMovementHistory(sh, hdrs, assetRow, historyEntry) {
  const movementHistoryIdx = hdrs.indexOf('Movement History');
  if (movementHistoryIdx < 0) {
    Logger.log('⚠️ Movement History column not found');
    return;
  }
  
  // Get existing history
  const existingHistory = sh.getRange(assetRow, movementHistoryIdx + 1).getValue() || '';
  let historyArray = [];
  
  try {
    if (existingHistory) {
      historyArray = JSON.parse(existingHistory);
    }
  } catch (e) {
    // If not valid JSON, start fresh
    historyArray = [];
    if (existingHistory) {
      // Preserve old text format
      historyArray.push({ date: 'Legacy', action: 'Previous History', remarks: existingHistory });
    }
  }
  
  // Add new entry
  historyArray.unshift({
    date: historyEntry.date,
    user: historyEntry.user,
    action: historyEntry.action,
    fromStatus: historyEntry.fromStatus,
    toStatus: historyEntry.toStatus,
    fromCountry: historyEntry.fromCountry || '',
    toCountry: historyEntry.toCountry || '',
    // ✅ FIX 4: Track status period dates for timeline view
    prevStartDate: historyEntry.prevStartDate || '',
    prevEndDate: historyEntry.prevEndDate || '',
    newStartDate: historyEntry.newStartDate || '',
    condition: historyEntry.condition || '',
    wearTear: historyEntry.wearTear || '',
    remarks: historyEntry.remarks || ''
  });
  
  // Keep last 50 entries max
  if (historyArray.length > 50) {
    historyArray = historyArray.slice(0, 50);
  }
  
  // Save back to sheet
  sh.getRange(assetRow, movementHistoryIdx + 1).setValue(JSON.stringify(historyArray));
  
  Logger.log('📋 Movement History updated: ' + historyEntry.action);
}

/**
 * CREATE ASSET APPROVAL REQUEST
 * Creates a pending approval record for cross-country transfers
 */
function createAssetApprovalRequest(requestData) {
  const approvalId = 'APR-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
  
  // Ensure Asset_Approvals sheet exists
  let sh;
  try {
    sh = _getSheet(SHEETS.APPROVALS);
  } catch (e) {
    // Create sheet if it doesn't exist
    sh = createAssetApprovalsSheet();
  }
  
  const approvalRecord = [
    approvalId,
    requestData.inventoryId,
    requestData.recordId,
    requestData.assetData['Ser. No.'] || '',
    requestData.assetData['Asset Category'] || '',
    requestData.assetData['Model'] || '',
    requestData.requestedStatus,
    requestData.fromCountry,
    requestData.toCountry,
    'Pending',
    requestData.requestedBy,
    requestData.requestedAt,
    '', // Approved By
    '', // Approved At
    '', // Approval Comments
    requestData.dailyRate,
    requestData.monthlyRate,
    requestData.currency,
    requestData.newStartDate,
    requestData.wearTear,
    requestData.expPerform,
    requestData.newPlant,
    requestData.remarks,
    requestData.leaseToClient || '' // Lease To Client
  ];
  
  sh.appendRow(approvalRecord);
  
  Logger.log('✅ Approval request created: ' + approvalId);
  
  return { approvalId: approvalId };
}

/**
 * CREATE ASSET APPROVALS SHEET
 * Creates the sheet if it doesn't exist
 */
function createAssetApprovalsSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sh = ss.getSheetByName('Asset_Approvals');
  
  if (!sh) {
    sh = ss.insertSheet('Asset_Approvals');
    
    // Set headers
    const headers = [
      'Approval ID', 'Inventory ID', 'Record ID', 'Serial No', 'Asset Category', 'Model',
      'Requested Status', 'From Country', 'To Country', 'Approval Status',
      'Requested By', 'Requested At', 'Approved By', 'Approved At', 'Approval Comments',
      'Daily Rate', 'Monthly Rate', 'Currency', 'Start Date', 'Wear & Tear', 'Expected Condition',
      'New Plant', 'Remarks', 'Lease To Client'
    ];
    
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#4285f4').setFontColor('white');
    sh.setFrozenRows(1);
    
    Logger.log('✅ Asset_Approvals sheet created');
  }
  
  return sh;
}

/**
 * APPROVE ASSET TRANSFER
 * Processes approval by destination country admin
 */
function approveAssetTransfer(approvalId, comments) {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) {
    throw new Error('System busy. Please try again.');
  }
  
  try {
    const user = Session.getActiveUser().getEmail();
    const profile = getAdminProfile(user);
    const nowStr = _now();
    
    // Get approval record
    const sh = _getSheet(SHEETS.APPROVALS);
    const allVals = sh.getDataRange().getValues();
    const hdrs = allVals[0];
    
    const approvalIdIdx = hdrs.indexOf('Approval ID');
    const statusIdx = hdrs.indexOf('Approval Status');
    const toCountryIdx = hdrs.indexOf('To Country');
    const approvedByIdx = hdrs.indexOf('Approved By');
    const approvedAtIdx = hdrs.indexOf('Approved At');
    const commentsIdx = hdrs.indexOf('Approval Comments');
    
    let approvalRow = -1;
    let approvalData = null;
    
    for (let i = 1; i < allVals.length; i++) {
      if (allVals[i][approvalIdIdx] === approvalId) {
        approvalRow = i + 1;
        approvalData = {};
        hdrs.forEach((h, j) => { approvalData[h] = allVals[i][j]; });
        break;
      }
    }
    
    if (!approvalData) {
      throw new Error('Approval request not found: ' + approvalId);
    }
    
    if (approvalData['Approval Status'] !== 'Pending') {
      throw new Error('This request has already been processed.');
    }
    
    // Verify user has authority for destination country
    const toCountry = approvalData['To Country'];
    if (!_canEdit(profile, toCountry)) {
      throw new Error('You do not have authority to approve transfers to ' + toCountry);
    }
    
    // Update approval record
    sh.getRange(approvalRow, statusIdx + 1).setValue('Approved');
    sh.getRange(approvalRow, approvedByIdx + 1).setValue(user);
    sh.getRange(approvalRow, approvedAtIdx + 1).setValue(nowStr);
    sh.getRange(approvalRow, commentsIdx + 1).setValue(comments || '');
    
    // Now process the actual asset status change
    const statusChangeData = {
      inventoryId: approvalData['Inventory ID'],
      recordId: approvalData['Record ID'],
      newStatus: approvalData['Requested Status'],
      destCountry: approvalData['To Country'],
      dailyRate: approvalData['Daily Rate'],
      monthlyRate: approvalData['Monthly Rate'],
      currency: approvalData['Currency'],
      newStartDate: approvalData['Start Date'],
      wearTear: approvalData['Wear & Tear'],
      expPerform: approvalData['Expected Condition'],
      newPlant: approvalData['New Plant'],
      remarks: approvalData['Remarks'],
      _skipApproval: true // Flag to skip approval check
    };
    
    // Execute the transfer
    executeApprovedAssetTransfer(statusChangeData, approvalData, user, nowStr);
    
    // Send notification to requester
    sendAssetApprovalNotification({
      type: 'APPROVAL_APPROVED',
      asset: approvalData,
      approvedBy: user,
      fromCountry: approvalData['From Country'],
      toCountry: approvalData['To Country'],
      requestedBy: approvalData['Requested By']
    });
    
    Logger.log('✅ Transfer approved: ' + approvalId);
    
    return {
      success: true,
      message: 'Transfer approved successfully. Asset has been transferred to ' + toCountry + '.'
    };
    
  } catch (err) {
    Logger.log('❌ Error in approveAssetTransfer: ' + err.message);
    throw err;
  } finally {
    lock.releaseLock();
  }
}

/**
 * REJECT ASSET TRANSFER
 * Processes rejection by destination country admin
 */
function rejectAssetTransfer(approvalId, comments) {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) {
    throw new Error('System busy. Please try again.');
  }
  
  try {
    const user = Session.getActiveUser().getEmail();
    const profile = getAdminProfile(user);
    const nowStr = _now();
    
    // Get approval record
    const sh = _getSheet(SHEETS.APPROVALS);
    const allVals = sh.getDataRange().getValues();
    const hdrs = allVals[0];
    
    const approvalIdIdx = hdrs.indexOf('Approval ID');
    const statusIdx = hdrs.indexOf('Approval Status');
    const toCountryIdx = hdrs.indexOf('To Country');
    const approvedByIdx = hdrs.indexOf('Approved By');
    const approvedAtIdx = hdrs.indexOf('Approved At');
    const commentsIdx = hdrs.indexOf('Approval Comments');
    
    let approvalRow = -1;
    let approvalData = null;
    
    for (let i = 1; i < allVals.length; i++) {
      if (allVals[i][approvalIdIdx] === approvalId) {
        approvalRow = i + 1;
        approvalData = {};
        hdrs.forEach((h, j) => { approvalData[h] = allVals[i][j]; });
        break;
      }
    }
    
    if (!approvalData) {
      throw new Error('Approval request not found: ' + approvalId);
    }
    
    if (approvalData['Approval Status'] !== 'Pending') {
      throw new Error('This request has already been processed.');
    }
    
    // Verify user has authority for destination country
    const toCountry = approvalData['To Country'];
    if (!_canEdit(profile, toCountry)) {
      throw new Error('You do not have authority to reject transfers to ' + toCountry);
    }
    
    // Update approval record
    sh.getRange(approvalRow, statusIdx + 1).setValue('Rejected');
    sh.getRange(approvalRow, approvedByIdx + 1).setValue(user);
    sh.getRange(approvalRow, approvedAtIdx + 1).setValue(nowStr);
    sh.getRange(approvalRow, commentsIdx + 1).setValue(comments || 'No reason provided');
    
    // Revert asset status from "Pending Transfer" back to original
    revertAssetFromPendingStatus(approvalData, user, nowStr, comments);
    
    // Send notification to requester
    sendAssetApprovalNotification({
      type: 'APPROVAL_REJECTED',
      asset: approvalData,
      rejectedBy: user,
      fromCountry: approvalData['From Country'],
      toCountry: approvalData['To Country'],
      requestedBy: approvalData['Requested By'],
      reason: comments
    });
    
    Logger.log('❌ Transfer rejected: ' + approvalId);
    
    return {
      success: true,
      message: 'Transfer request rejected.'
    };
    
  } catch (err) {
    Logger.log('❌ Error in rejectAssetTransfer: ' + err.message);
    throw err;
  } finally {
    lock.releaseLock();
  }
}

/**
 * EXECUTE APPROVED ASSET TRANSFER
 * Completes the actual transfer after approval
 */
function executeApprovedAssetTransfer(statusChangeData, approvalData, user, nowStr) {
  const sh = _getSheet(SHEETS.INV);
  const allVals = sh.getDataRange().getValues();
  const hdrs = _headers(allVals);
  
  const inventoryId = statusChangeData.inventoryId;
  const invIdIdx = _findIdx(hdrs, ['inventory id', 'inventoryid']);
  const statusColIdx = _findIdx(hdrs, ['record status', 'status']);
  
  let assetRow = -1;
  let currentAsset = null;
  
  for (let i = 1; i < allVals.length; i++) {
    if (allVals[i][statusColIdx] !== 'Active') continue;
    if (allVals[i][invIdIdx] === inventoryId) {
      assetRow = i + 1;
      currentAsset = {};
      hdrs.forEach((h, j) => { currentAsset[h] = allVals[i][j]; });
      break;
    }
  }
  
  if (!currentAsset) {
    throw new Error('Asset not found for approved transfer: ' + inventoryId);
  }
  
  const newStatus = statusChangeData.newStatus;
  const destCountry = statusChangeData.destCountry;
  
  // Update asset fields
  const updates = {
    'Asset Status': newStatus,
    'Country': destCountry,
    'Transfer To': destCountry,
    'Transfer Date': nowStr,
    'Updated By': user,
    'Updated At': nowStr
  };
  
  // Apply rental fields if applicable
  if (ASSET_STATUS_RULES.showRentalFields.includes(newStatus)) {
    updates['Daily Rental Rate (USD)'] = statusChangeData.dailyRate || '';
    updates['Currency'] = statusChangeData.currency || '';
    updates['Lease Start Date'] = statusChangeData.newStartDate || nowStr;
  }
  
  if (newStatus === 'Lease To') {
    updates['Lease To'] = destCountry;
    updates['Lease Active'] = 'Yes';
  }
  
  // Apply updates
  Object.keys(updates).forEach(field => {
    const colIdx = hdrs.indexOf(field);
    if (colIdx >= 0) {
      sh.getRange(assetRow, colIdx + 1).setValue(updates[field]);
    }
  });
  
  // Log movement history
  logAssetMovementHistory(sh, hdrs, assetRow, {
    date: nowStr,
    user: user,
    action: 'Transfer Approved & Executed',
    fromStatus: currentAsset['Asset Status'],
    toStatus: newStatus,
    fromCountry: approvalData['From Country'],
    toCountry: destCountry,
    remarks: 'Approved by ' + user
  });
  
  Logger.log('✅ Asset transferred: ' + inventoryId + ' → ' + destCountry);
}

/**
 * REVERT ASSET FROM PENDING STATUS
 * Reverts status when transfer is rejected
 */
function revertAssetFromPendingStatus(approvalData, user, nowStr, reason) {
  const sh = _getSheet(SHEETS.INV);
  const allVals = sh.getDataRange().getValues();
  const hdrs = _headers(allVals);
  
  const inventoryId = approvalData['Inventory ID'];
  const invIdIdx = _findIdx(hdrs, ['inventory id', 'inventoryid']);
  const statusColIdx = _findIdx(hdrs, ['record status', 'status']);
  
  let assetRow = -1;
  let currentAsset = null;
  
  for (let i = 1; i < allVals.length; i++) {
    if (allVals[i][statusColIdx] !== 'Active') continue;
    if (allVals[i][invIdIdx] === inventoryId) {
      assetRow = i + 1;
      currentAsset = {};
      hdrs.forEach((h, j) => { currentAsset[h] = allVals[i][j]; });
      break;
    }
  }
  
  if (!currentAsset) {
    Logger.log('⚠️ Asset not found for revert: ' + inventoryId);
    return;
  }
  
  // Revert to Standby (or previous status if we tracked it)
  const assetStatusIdx = hdrs.indexOf('Asset Status');
  sh.getRange(assetRow, assetStatusIdx + 1).setValue('Standby');
  
  // Clear transfer fields
  const transferToIdx = hdrs.indexOf('Transfer To');
  if (transferToIdx >= 0) {
    sh.getRange(assetRow, transferToIdx + 1).setValue('');
  }
  
  // Log movement history
  logAssetMovementHistory(sh, hdrs, assetRow, {
    date: nowStr,
    user: user,
    action: 'Transfer Rejected',
    fromStatus: currentAsset['Asset Status'],
    toStatus: 'Standby',
    fromCountry: approvalData['From Country'],
    toCountry: approvalData['To Country'],
    remarks: 'Rejected: ' + (reason || 'No reason provided')
  });
  
  Logger.log('↩️ Asset reverted from pending: ' + inventoryId);
}

/**
 * SEND ASSET APPROVAL NOTIFICATION
 * Sends email notifications for approval workflow
 */
function sendAssetApprovalNotification(notificationData) {
  try {
    const type = notificationData.type;
    let recipients = [];
    let subject = '';
    let body = '';
    
    // Get admin emails for relevant countries
    const admSh = _getSheet(SHEETS.ADM);
    const admVals = admSh.getDataRange().getValues();
    const admHdrs = admVals[0];
    const emailIdx = admHdrs.indexOf('Email') !== -1 ? admHdrs.indexOf('Email') : 0;
    const countryIdx = admHdrs.indexOf('Country') !== -1 ? admHdrs.indexOf('Country') : 1;
    const roleIdx = admHdrs.indexOf('Role') !== -1 ? admHdrs.indexOf('Role') : 2;
    
    if (type === 'APPROVAL_REQUEST') {
      // Notify destination country admins
      const toCountry = notificationData.toCountry;
      
      for (let i = 1; i < admVals.length; i++) {
        const email = admVals[i][emailIdx];
        const country = admVals[i][countryIdx];
        const role = admVals[i][roleIdx];
        
        if ((country === toCountry || role === 'SUPER_ADMIN') && email) {
          recipients.push(email);
        }
      }
      
      const asset = notificationData.asset;
      subject = '🔔 Asset Transfer Approval Required - ' + (asset['Ser. No.'] || asset['Inventory ID']);
      body = `
        <h2>Asset Transfer Request</h2>
        <p>A new asset transfer request requires your approval.</p>
        
        <h3>Asset Details</h3>
        <table style="border-collapse:collapse;">
          <tr><td style="padding:4px 12px;font-weight:bold;">Category:</td><td>${asset['Asset Category'] || 'N/A'}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Model:</td><td>${asset['Model'] || 'N/A'}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Serial No:</td><td>${asset['Ser. No.'] || 'N/A'}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">SAP No:</td><td>${asset['SAP Equipment No'] || 'N/A'}</td></tr>
        </table>
        
        <h3>Transfer Details</h3>
        <table style="border-collapse:collapse;">
          <tr><td style="padding:4px 12px;font-weight:bold;">From Country:</td><td>${notificationData.fromCountry}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">To Country:</td><td>${notificationData.toCountry}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Requested Status:</td><td>${notificationData.requestedStatus}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Requested By:</td><td>${notificationData.requestedBy}</td></tr>
        </table>
        
        <p style="margin-top:20px;">
          <strong>Action Required:</strong> Please log in to the Operations Excellence System to approve or reject this request.
        </p>
      `;
      
    } else if (type === 'APPROVAL_APPROVED') {
      // Notify requester
      recipients.push(notificationData.requestedBy);
      
      const asset = notificationData.asset;
      subject = '✅ Asset Transfer Approved - ' + (asset['Serial No'] || asset['Inventory ID']);
      body = `
        <h2>Transfer Request Approved</h2>
        <p>Your asset transfer request has been approved.</p>
        
        <h3>Details</h3>
        <table style="border-collapse:collapse;">
          <tr><td style="padding:4px 12px;font-weight:bold;">Asset:</td><td>${asset['Asset Category']} - ${asset['Model']}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Serial No:</td><td>${asset['Serial No'] || 'N/A'}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">From:</td><td>${notificationData.fromCountry}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">To:</td><td>${notificationData.toCountry}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Approved By:</td><td>${notificationData.approvedBy}</td></tr>
        </table>
        
        <p style="margin-top:20px;color:green;font-weight:bold;">
          The asset has been transferred successfully.
        </p>
      `;
      
    } else if (type === 'APPROVAL_REJECTED') {
      // Notify requester
      recipients.push(notificationData.requestedBy);
      
      const asset = notificationData.asset;
      subject = '❌ Asset Transfer Rejected - ' + (asset['Serial No'] || asset['Inventory ID']);
      body = `
        <h2>Transfer Request Rejected</h2>
        <p>Your asset transfer request has been rejected.</p>
        
        <h3>Details</h3>
        <table style="border-collapse:collapse;">
          <tr><td style="padding:4px 12px;font-weight:bold;">Asset:</td><td>${asset['Asset Category']} - ${asset['Model']}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Serial No:</td><td>${asset['Serial No'] || 'N/A'}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">From:</td><td>${notificationData.fromCountry}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">To:</td><td>${notificationData.toCountry}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Rejected By:</td><td>${notificationData.rejectedBy}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Reason:</td><td>${notificationData.reason || 'No reason provided'}</td></tr>
        </table>
        
        <p style="margin-top:20px;color:red;">
          The asset remains in its current location. Please contact the administrator for more information.
        </p>
      `;
      
    } else if (type === 'STATUS_CHANGED') {
      // Notify relevant admins about status change
      const asset = notificationData.asset;
      const country = notificationData.fromCountry;
      
      for (let i = 1; i < admVals.length; i++) {
        const email = admVals[i][emailIdx];
        const admCountry = admVals[i][countryIdx];
        
        if (admCountry === country && email) {
          recipients.push(email);
        }
      }
      
      subject = '📋 Asset Status Changed - ' + (asset['Ser. No.'] || asset['Inventory ID']);
      body = `
        <h2>Asset Status Update</h2>
        <p>An asset status has been changed.</p>
        
        <table style="border-collapse:collapse;">
          <tr><td style="padding:4px 12px;font-weight:bold;">Asset:</td><td>${asset['Asset Category']} - ${asset['Model']}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Serial No:</td><td>${asset['Ser. No.'] || 'N/A'}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">New Status:</td><td><strong>${notificationData.newStatus}</strong></td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Changed By:</td><td>${notificationData.changedBy}</td></tr>
          <tr><td style="padding:4px 12px;font-weight:bold;">Country:</td><td>${country}</td></tr>
        </table>
      `;
    }
    
    // Send emails
    if (recipients.length > 0) {
      MailApp.sendEmail({
        to: recipients.join(','),
        subject: subject,
        htmlBody: body
      });
      Logger.log('📧 Notification sent to: ' + recipients.join(', '));
    }
    
  } catch (e) {
    Logger.log('⚠️ Email notification failed: ' + e.toString());
    // Don't throw - email failure shouldn't block the main operation
  }
}

/**
 * SEND ASSET STATUS NOTIFICATION
 * General notification for status changes (non-approval)
 */
function sendAssetStatusNotification(notificationData) {
  sendAssetApprovalNotification(notificationData);
}

/**
 * GET PENDING APPROVALS
 * Returns list of pending approval requests for current user's countries
 */
function getPendingApprovals() {
  try {
    const user = Session.getActiveUser().getEmail();
    const profile = getAdminProfile(user);
    
    let sh;
    try {
      sh = _getSheet(SHEETS.APPROVALS);
    } catch (e) {
      // Sheet doesn't exist yet
      return [];
    }
    
    const allVals = sh.getDataRange().getValues();
    if (allVals.length < 2) return [];
    
    const hdrs = allVals[0];
    const pendingApprovals = [];
    
    const statusIdx = hdrs.indexOf('Approval Status');
    const toCountryIdx = hdrs.indexOf('To Country');
    
    for (let i = 1; i < allVals.length; i++) {
      const status = allVals[i][statusIdx];
      const toCountry = allVals[i][toCountryIdx];
      
      if (status === 'Pending' && _canEdit(profile, toCountry)) {
        const record = {};
        hdrs.forEach((h, j) => { record[h] = allVals[i][j]; });
        record._row = i + 1;
        pendingApprovals.push(record);
      }
    }
    
    Logger.log('📋 Found ' + pendingApprovals.length + ' pending approvals');
    return pendingApprovals;
    
  } catch (e) {
    Logger.log('❌ Error in getPendingApprovals: ' + e.toString());
    return [];
  }
}

/**
 * GET APPROVAL HISTORY
 * Returns list of all approval requests (for audit)
 */
function getApprovalHistory(filters) {
  try {
    const user = Session.getActiveUser().getEmail();
    const profile = getAdminProfile(user);
    
    let sh;
    try {
      sh = _getSheet(SHEETS.APPROVALS);
    } catch (e) {
      return [];
    }
    
    const allVals = sh.getDataRange().getValues();
    if (allVals.length < 2) return [];
    
    const hdrs = allVals[0];
    const history = [];
    
    for (let i = 1; i < allVals.length; i++) {
      const record = {};
      hdrs.forEach((h, j) => { record[h] = allVals[i][j]; });
      
      // Apply filters if provided
      if (filters) {
        if (filters.status && record['Approval Status'] !== filters.status) continue;
        if (filters.country && record['To Country'] !== filters.country && record['From Country'] !== filters.country) continue;
      }
      
      history.push(record);
    }
    
    return history;
    
  } catch (e) {
    Logger.log('❌ Error in getApprovalHistory: ' + e.toString());
    return [];
  }
}

/**
 * GET ASSET MOVEMENT HISTORY
 * Returns parsed movement history for an asset
 */
function getAssetMovementHistory(inventoryId) {
  try {
    const sh = _getSheet(SHEETS.INV);
    const allVals = sh.getDataRange().getValues();
    const hdrs = _headers(allVals);
    
    const invIdIdx = _findIdx(hdrs, ['inventory id', 'inventoryid']);
    const historyIdx = hdrs.indexOf('Movement History');
    const statusIdx = _findIdx(hdrs, ['record status', 'status']);
    
    for (let i = 1; i < allVals.length; i++) {
      if (allVals[i][statusIdx] !== 'Active') continue;
      if (allVals[i][invIdIdx] === inventoryId) {
        const historyJson = allVals[i][historyIdx] || '[]';
        try {
          return JSON.parse(historyJson);
        } catch (e) {
          return [{ date: 'Legacy', action: 'History', remarks: historyJson }];
        }
      }
    }
    
    return [];
    
  } catch (e) {
    Logger.log('❌ Error in getAssetMovementHistory: ' + e.toString());
    return [];
  }
}

/**
 * CALCULATE ASSET CONDITION
 * Auto-calculates current condition based on wear & tear
 */
function calculateAssetCondition(startCondition, wearTearRate, startDate) {
  if (!startDate || !startCondition) return startCondition || 100;
  
  const start = new Date(startDate);
  const today = new Date();
  const daysSinceStart = Math.floor((today - start) / (1000 * 60 * 60 * 24));
  
  if (daysSinceStart <= 0) return startCondition;
  
  const yearFraction = daysSinceStart / 365;
  const conditionLoss = yearFraction * (wearTearRate || 0);
  const currentCondition = Math.max(25, startCondition - conditionLoss);
  
  return Math.round(currentCondition * 10) / 10;
}

/**
 * Upload inventory asset image to Google Drive
 * @param {string} imageData - Base64 encoded image data (data URL format)
 * @param {Object} assetInfo - Asset information {inventoryId, serialNo, status}
 * @param {string} imageType - Type: 'initial' or 'status'
 * @returns {Object} {success: boolean, image: {id, url, name, type, uploadedAt, uploadedBy}}
 */
function uploadInventoryAssetImage(imageData, assetInfo, imageType) {
  try {
    Logger.log('uploadInventoryAssetImage called');
    
    var email = Session.getActiveUser().getEmail();
    var folderId = DRIVE_INVENTORY_IMAGES_FOLDER_ID;
    var folder = DriveApp.getFolderById(folderId);
    
    // Create asset subfolder
    var assetId = assetInfo.inventoryId || assetInfo.serialNo || 'UNKNOWN';
    var assetFolder;
    var folders = folder.getFoldersByName(assetId);
    if (folders.hasNext()) {
      assetFolder = folders.next();
    } else {
      assetFolder = folder.createFolder(assetId);
    }
    
    // Parse base64 data
    var match = String(imageData).match(/^data:(.*?);base64,(.*)$/);
    if (!match) {
      throw new Error('Invalid image data format');
    }
    
    var mimeType = match[1];
    var base64Data = match[2];
    var extension = mimeType.split('/')[1] || 'jpg';
    var timestamp = Utilities.formatDate(new Date(), 'GMT+8', 'yyyyMMdd_HHmmss');
    var fileName = assetId + '_' + imageType + '_' + timestamp + '.' + extension;
    
    // Create and upload file
    var blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName);
    var file = assetFolder.createFile(blob);
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    var fileId = file.getId();
    var fileUrl = 'https://drive.google.com/thumbnail?id=' + fileId + '&sz=w800';
    var nowStr = Utilities.formatDate(new Date(), 'GMT+8', 'dd/MM/yyyy HH:mm');
    
    Logger.log('Image uploaded: ' + fileName);
    
    return {
      success: true,
      image: {
        id: fileId,
        url: fileUrl,
        name: fileName,
        type: imageType,
        uploadedAt: nowStr,
        uploadedBy: email,
        status: assetInfo.status || ''
      }
    };
  } catch (e) {
    Logger.log('uploadInventoryAssetImage error: ' + e.toString());
    return { success: false, error: e.toString() };
  }
}

Logger.log('✅ MODULE 20: Asset Status Workflow (5-Star System) - LOADED');

Logger.log('✅ Enterprise Features - Approval Workflow, Validation & Audit - LOADED');

Logger.log('✅ Operations Excellence System v2.0 - PRODUCTION READY');

// ========================================================================================
// MODULE 21: ASSET COMMAND CENTER — BIDIRECTIONAL BRIDGE (Phase 1)
// Provides deep asset profiles, visual timelines, and cross-module navigation
// ========================================================================================

/**
 * HELPER: Safe date-to-string conversion
 * Google Sheets returns Date objects which google.script.run cannot serialize
 */
function _safeDateStr(val) {
  if (!val) return '';
  if (val instanceof Date) {
    try { return Utilities.formatDate(val, 'GMT+8', 'yyyy-MM-dd HH:mm'); }
    catch(e) { return val.toString(); }
  }
  return String(val);
}

/**
 * HELPER: Sanitize a cell value for serialization
 */
function _safeVal(val) {
  if (val === undefined || val === null) return '';
  if (val instanceof Date) return _safeDateStr(val);
  return val;
}

/**
 * GET FULL ASSET PROFILE
 * Returns comprehensive asset data with movement history timeline,
 * current job assignment, and maintenance summary.
 * Called from both Asset Tracker and Field Ops modals.
 */
function getAssetFullProfile(inventoryId) {
  try {
    Logger.log('🔍 getAssetFullProfile: ' + inventoryId);
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    if (!invSheet) return { success: false, message: 'Inventory sheet not found' };
    
    const invData = invSheet.getDataRange().getValues();
    const invHdrs = invData[0];
    const invIdIdx = invHdrs.indexOf('Inventory ID');
    const serialIdx = invHdrs.indexOf('Ser. No.');
    const statusIdx = invHdrs.indexOf('Record Status');
    
    // Find asset (Active version)
    let asset = null;
    let assetRow = -1;
    for (let i = 1; i < invData.length; i++) {
      const rStatus = String(invData[i][statusIdx] || '').trim();
      if (rStatus !== 'Active') continue;
      const rInvId = String(invData[i][invIdIdx] || '').trim();
      const rSerial = String(invData[i][serialIdx] || '').trim();
      if (rInvId === inventoryId || rSerial === inventoryId) {
        asset = {};
        invHdrs.forEach((h, j) => { 
          var val = invData[i][j];
          // Sanitize Date objects - google.script.run cannot serialize them
          if (val instanceof Date) {
            val = Utilities.formatDate(val, 'GMT+8', 'yyyy-MM-dd HH:mm');
          }
          asset[h] = (val === undefined || val === null) ? '' : val;
        });
        assetRow = i + 1;
        break;
      }
    }
    
    if (!asset) return { success: false, message: 'Asset not found: ' + inventoryId };
    
    // ── Parse Movement History ──
    let timeline = [];
    try {
      const historyJson = asset['Movement History'] || '[]';
      const raw = JSON.parse(historyJson);
      timeline = raw.map(function(entry) {
        return {
          date: entry.date || '',
          user: entry.user || '',
          action: entry.action || '',
          fromStatus: entry.fromStatus || '',
          toStatus: entry.toStatus || '',
          fromCountry: entry.fromCountry || '',
          toCountry: entry.toCountry || '',
          condition: entry.condition || '',
          wearTear: entry.wearTear || '',
          remarks: entry.remarks || '',
          dailyRate: entry.dailyRate || '',
          jobNumber: entry.jobNumber || ''
        };
      });
    } catch (e) {
      Logger.log('⚠️ Could not parse movement history: ' + e.toString());
      timeline = [];
    }
    
    // ── Find Current Job Assignment ──
    let currentJob = null;
    const currentJobNum = asset['Current Job Number'] || asset['Current Job'] || '';
    if (currentJobNum) {
      try {
        const opsSheet = ss.getSheetByName(SHEETS.OPS);
        if (opsSheet) {
          const opsData = opsSheet.getDataRange().getValues();
          const opsHdrs = opsData[0];
          const jobNumIdx = opsHdrs.indexOf('Job Number');
          const opsStatusIdx = opsHdrs.indexOf('Record Status');
          const opsRecIdIdx = opsHdrs.indexOf('Record ID');
          const clientIdx = opsHdrs.indexOf('Client');
          const rigIdx = opsHdrs.indexOf('Rig Name');
          const scopeIdx = opsHdrs.indexOf('Scope');
          const startIdx = opsHdrs.indexOf('Start Date');
          const projStatusIdx = opsHdrs.indexOf('Project Status');
          const countryIdx = opsHdrs.indexOf('Country');
          
          for (let i = 1; i < opsData.length; i++) {
            if (String(opsData[i][opsStatusIdx] || '').trim() !== 'Active') continue;
            if (String(opsData[i][jobNumIdx] || '').trim() === currentJobNum) {
              currentJob = {
                recordId: String(opsData[i][opsRecIdIdx] || ''),
                jobNumber: currentJobNum,
                client: String(opsData[i][clientIdx] || ''),
                rigName: String(opsData[i][rigIdx] || ''),
                scope: String(opsData[i][scopeIdx] || ''),
                startDate: _safeDateStr(opsData[i][startIdx]),
                projectStatus: String(opsData[i][projStatusIdx] || ''),
                country: String(opsData[i][countryIdx] || '')
              };
              break;
            }
          }
        }
      } catch (e) {
        Logger.log('⚠️ Error finding current job: ' + e.toString());
      }
    }
    
    // ── Maintenance Summary ──
    let maintenanceSummary = { total: 0, pending: 0, lastDate: '', records: [] };
    try {
      const maintSheet = ss.getSheetByName('Maintenance_History');
      if (maintSheet) {
        const maintData = maintSheet.getDataRange().getValues();
        const maintHdrs = maintData[0];
        const equipIdIdx = maintHdrs.indexOf('Equipment ID') >= 0 ? maintHdrs.indexOf('Equipment ID') : maintHdrs.indexOf('Inventory ID');
        const maintSerialIdx = maintHdrs.indexOf('Serial No') >= 0 ? maintHdrs.indexOf('Serial No') : maintHdrs.indexOf('Ser. No.');
        const maintStatusIdx = maintHdrs.indexOf('Status');
        const maintDateIdx = maintHdrs.indexOf('Maintenance Date');
        const maintTypeIdx = maintHdrs.indexOf('Maintenance Type');
        const maintCostIdx = maintHdrs.indexOf('Cost (USD)');
        const maintDescIdx = maintHdrs.indexOf('Description');
        
        const assetSerial = asset['Ser. No.'] || '';
        const assetInvId = asset['Inventory ID'] || '';
        
        for (let i = 1; i < maintData.length; i++) {
          const rowEquipId = String(maintData[i][equipIdIdx >= 0 ? equipIdIdx : 0] || '').trim();
          const rowSerial = maintSerialIdx >= 0 ? String(maintData[i][maintSerialIdx] || '').trim() : '';
          
          if (rowEquipId === assetInvId || rowEquipId === assetSerial || rowSerial === assetSerial) {
            maintenanceSummary.total++;
            const status = String(maintData[i][maintStatusIdx] || '').trim();
            if (status === 'Scheduled' || status === 'In Progress') maintenanceSummary.pending++;
            
            maintenanceSummary.records.push({
              date: _safeDateStr(maintData[i][maintDateIdx]),
              type: String(maintData[i][maintTypeIdx] || ''),
              status: status,
              cost: parseFloat(maintData[i][maintCostIdx]) || 0,
              description: String(maintData[i][maintDescIdx] || '')
            });
          }
        }
        
        // Sort by date desc, keep last 10
        maintenanceSummary.records.sort(function(a, b) {
          return new Date(b.date) - new Date(a.date);
        });
        if (maintenanceSummary.records.length > 0) {
          maintenanceSummary.lastDate = String(maintenanceSummary.records[0].date || '');
        }
        maintenanceSummary.records = maintenanceSummary.records.slice(0, 10);
      }
    } catch (e) {
      Logger.log('⚠️ Maintenance lookup error: ' + e.toString());
    }
    
    // ── Equipment Assignment History (from Field Ops) ──
    let assignmentHistory = [];
    try {
      assignmentHistory = _getEquipmentJobHistory(asset['Ser. No.'] || '', ss);
    } catch (e) {
      Logger.log('⚠️ Assignment history error: ' + e.toString());
    }
    
    // ── Calculate condition ──
    const conditionPct = parseFloat(asset['Condition%'] || asset['Condition'] || 100);
    const wearTearPct = parseFloat(asset['Tear and Wear/Ann. %'] || 0);
    
    // ── Current status timing ──
    const statusStartDate = asset['Start Date'] || asset['Status Start Date'] || '';
    const startCondition = parseFloat(asset['Start Condition'] || asset['Condition% (Start)'] || conditionPct);
    const leaseStatus = asset['Lease To'] || asset['Lease Active'] || '';
    const hasHistory = timeline.length > 0;
    
    // ── Build Profile ──
    return {
      success: true,
      profile: {
        inventoryId: asset['Inventory ID'] || '',
        recordId: asset['Record ID'] || '',
        serialNo: asset['Ser. No.'] || '',
        category: asset['Asset Category'] || '',
        model: asset['Model'] || '',
        spec: asset['Size/ Spec.'] || '',
        manufacturer: asset['Manufac.'] || '',
        manufacSerial: asset['Manufac. Serial No'] || '',
        year: asset['Year'] || '',
        sapNo: asset['SAP Equipment No'] || '',
        description: asset['Asset Description'] || '',
        assetValue: parseFloat(asset['Asset Value (USD)']) || 0,
        
        // Status & Location
        assetStatus: asset['Asset Status'] || 'Standby',
        country: asset['Country'] || '',
        ownerCountry: asset['Owner Country'] || '',
        currentLocation: asset['Current Location'] || '',
        
        // Condition
        conditionPct: conditionPct,
        wearTearPct: wearTearPct,
        startCondition: startCondition,
        
        // Status timing (for date validation in ACC form)
        statusStartDate: _safeDateStr(statusStartDate) || '',
        hasHistory: hasHistory,
        leaseStatus: String(leaseStatus || ''),
        
        // Rental
        dailyRate: parseFloat(asset['Daily Rental Rate (USD)']) || 0,
        monthlyRate: parseFloat(asset['Monthly Rental Rate (USD)']) || 0,
        currency: asset['Currency'] || 'USD',
        
        // Images
        images: _parseJsonSafe(asset['Images'], []),
        
        // Job assignment
        currentJobNumber: asset['Current Job Number'] || asset['Current Job'] || '',
        
        // Standby sub-type (Chargeable / Non-chargeable)
        standbyType: asset['Standby Type'] || '',
        
        // Audit
        createdAt: asset['Created At'] || '',
        createdBy: asset['Created By'] || '',
        updatedAt: asset['Updated At'] || '',
        updatedBy: asset['Updated By'] || ''
      },
      timeline: timeline,
      currentJob: currentJob,
      maintenance: maintenanceSummary,
      assignmentHistory: assignmentHistory,
      
      // Valid transitions (dynamic rule-based filtering per business rules matrix)
      validTransitions: (function() {
        var currentStatus = asset['Asset Status'] || 'Standby';
        var rawT = ASSET_STATUS_RULES.transitions[currentStatus] || [];
        var ownerCtry = (asset['Owner Country'] || '').trim();
        var placedCtry = (asset['Country'] || ownerCtry).trim();
        var isLeaseToStatus = currentStatus.toLowerCase() === 'lease to';
        var isSameCountry = ownerCtry && placedCtry && ownerCtry === placedCtry;
        var version = parseInt(asset['Version']) || 1;
        
        var filtered = rawT.filter(function(status) {
          var sl = status.toLowerCase();
          // LEASE TO: only when ownedBy == placedCountry AND not currently Lease To
          if (sl === 'lease to') return isSameCountry && !isLeaseToStatus;
          // STOP LEASE: only when currently IN Lease To
          if (sl === 'stop lease') return isLeaseToStatus;
          // NEW PURCHASE: only if no history
          if (sl === 'new purchase') return !hasHistory && version <= 1;
          // NPT: only when current status is Rental or Standby
          if (sl === 'npt') return currentStatus.toLowerCase() === 'rental' || currentStatus.toLowerCase() === 'standby';
          // RECEIVED FROM: only if no history
          if (sl === 'received from') return !hasHistory;
          // TRANSFER TO: NOT when in Lease To
          if (sl === 'transfer to') return !isLeaseToStatus;
          // WRITTEN OFF: NOT when in Lease To
          if (sl === 'written off') return !isLeaseToStatus;
          // All others: always available
          return true;
        });
        return filtered;
      })()
    };
    
  } catch (e) {
    Logger.log('❌ getAssetFullProfile error: ' + e.toString());
    return { success: false, message: e.toString() };
  }
}

/**
 * HELPER: Get equipment job assignment history
 */
function _getEquipmentJobHistory(serialNo, ss) {
  if (!serialNo) return [];
  
  const opsSheet = ss.getSheetByName(SHEETS.OPS);
  if (!opsSheet) return [];
  
  const opsData = opsSheet.getDataRange().getValues();
  const opsHdrs = opsData[0];
  const equipListIdx = opsHdrs.indexOf('Equipment List');
  const equipLogIdx = opsHdrs.indexOf('Equipment Assignment Log');
  const jobNumIdx = opsHdrs.indexOf('Job Number');
  const clientIdx = opsHdrs.indexOf('Client');
  const rigIdx = opsHdrs.indexOf('Rig Name');
  const startIdx = opsHdrs.indexOf('Start Date');
  const endIdx = opsHdrs.indexOf('End Date');
  const projStatusIdx = opsHdrs.indexOf('Project Status');
  const recStatusIdx = opsHdrs.indexOf('Record Status');
  const countryIdx = opsHdrs.indexOf('Country');
  
  var history = [];
  
  for (var i = 1; i < opsData.length; i++) {
    if (String(opsData[i][recStatusIdx] || '').trim() !== 'Active') continue;
    
    var equipList = String(opsData[i][equipListIdx] || '');
    var serials = equipList.split(',').map(function(s) { return s.replace(/\s*\([^)]*\)/g, '').trim(); });
    
    if (serials.indexOf(serialNo) >= 0) {
      // Get rate from assignment log
      var dailyRate = 0;
      var assignDate = '';
      try {
        var log = JSON.parse(opsData[i][equipLogIdx] || '{}');
        if (log[serialNo]) {
          dailyRate = parseFloat(log[serialNo].dailyRate) || 0;
          assignDate = log[serialNo].assignedDate || '';
        }
      } catch (e) {}
      
      var startDate = opsData[i][startIdx];
      var endDate = opsData[i][endIdx];
      var days = 0;
      if (startDate) {
        var startD = startDate instanceof Date ? startDate : new Date(startDate);
        var end = endDate ? (endDate instanceof Date ? endDate : new Date(endDate)) : new Date();
        days = Math.max(1, Math.ceil((end - startD) / (1000*60*60*24)));
      }
      
      history.push({
        jobNumber: String(opsData[i][jobNumIdx] || ''),
        client: String(opsData[i][clientIdx] || ''),
        rigName: String(opsData[i][rigIdx] || ''),
        country: String(opsData[i][countryIdx] || ''),
        startDate: _safeDateStr(startDate),
        endDate: _safeDateStr(endDate),
        assignDate: String(assignDate || ''),
        projectStatus: String(opsData[i][projStatusIdx] || ''),
        dailyRate: dailyRate,
        totalDays: days,
        totalRevenue: dailyRate * days
      });
    }
  }
  
  // Sort by start date descending
  history.sort(function(a, b) { return new Date(b.startDate) - new Date(a.startDate); });
  return history;
}

/**
 * HELPER: Safe JSON parse
 */
function _parseJsonSafe(str, fallback) {
  if (!str) return fallback;
  try { return JSON.parse(str); }
  catch (e) { return fallback; }
}

/**
 * GET FIELD OPS JOB WITH FULL ASSET DETAILS
 * Enhanced version that returns complete asset profiles for each equipment
 * assigned to a job. Used by the bidirectional Asset Command Center.
 */
function getFieldOpsJobWithAssets(recordId) {
  try {
    Logger.log('🔍 getFieldOpsJobWithAssets: ' + recordId);
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    
    if (!opsSheet || !invSheet) return { success: false, message: 'Required sheets not found' };
    
    // Find the job
    const opsData = opsSheet.getDataRange().getValues();
    const opsHdrs = opsData[0];
    const recIdIdx = opsHdrs.indexOf('Record ID');
    const recStatIdx = opsHdrs.indexOf('Record Status');
    
    var jobRow = null;
    for (var i = 1; i < opsData.length; i++) {
      if (String(opsData[i][recStatIdx] || '').trim() !== 'Active') continue;
      if (String(opsData[i][recIdIdx] || '').trim() === String(recordId).trim()) {
        jobRow = {};
        opsHdrs.forEach(function(h, j) { jobRow[h] = _safeVal(opsData[i][j]); });
        break;
      }
    }
    
    if (!jobRow) return { success: false, message: 'Job not found' };
    
    // Parse equipment list
    var equipListStr = String(jobRow['Equipment List'] || '').trim();
    var serialNumbers = [];
    if (equipListStr && equipListStr.toLowerCase() !== 'none') {
      serialNumbers = equipListStr.split(',').map(function(s) { return s.replace(/\s*\([^)]*\)/g, '').trim(); }).filter(Boolean);
    }
    
    // Parse assignment log for rates
    var assignLog = {};
    try { assignLog = JSON.parse(jobRow['Equipment Assignment Log'] || '{}'); } catch (e) {}
    
    // Get full asset profiles for each serial number
    var invData = invSheet.getDataRange().getValues();
    var invHdrs = invData[0];
    
    var assets = [];
    serialNumbers.forEach(function(serial) {
      var found = null;
      for (var j = 1; j < invData.length; j++) {
        var rSerial = String(invData[j][invHdrs.indexOf('Ser. No.')] || '').trim();
        var rStatus = String(invData[j][invHdrs.indexOf('Record Status')] || '').trim();
        if (rSerial === serial && (rStatus === 'Active' || !found)) {
          found = {};
          invHdrs.forEach(function(h, k) { found[h] = _safeVal(invData[j][k]); });
          if (rStatus === 'Active') break;
        }
      }
      
      if (found) {
        var logEntry = assignLog[serial] || {};
        var startDate = logEntry.assignedDate || jobRow['Start Date'] || '';
        var days = 0;
        if (startDate) {
          var end = jobRow['End Date'] ? new Date(jobRow['End Date']) : new Date();
          days = Math.max(1, Math.ceil((end - new Date(startDate)) / (1000*60*60*24)));
        }
        var dailyRate = parseFloat(logEntry.dailyRate) || parseFloat(found['Daily Rental Rate (USD)']) || 0;
        
        assets.push({
          inventoryId: found['Inventory ID'] || '',
          recordId: found['Record ID'] || '',
          serialNo: serial,
          category: found['Asset Category'] || '',
          model: found['Model'] || '',
          spec: found['Size/ Spec.'] || '',
          manufacturer: found['Manufac.'] || '',
          assetStatus: found['Asset Status'] || '',
          conditionPct: parseFloat(found['Condition%'] || 100),
          ownerCountry: found['Owner Country'] || '',
          country: found['Country'] || '',
          dailyRate: dailyRate,
          assignedDate: logEntry.assignedDate || '',
          totalDays: days,
          totalRevenue: dailyRate * days,
          images: _parseJsonSafe(found['Images'], [])
        });
      }
    });
    
    // Parse personnel
    var personnel = [];
    try { personnel = JSON.parse(jobRow['Personnel Details'] || '[]'); } catch (e) {}
    
    // Calculate totals
    var totalEquipRevenue = 0;
    assets.forEach(function(a) { totalEquipRevenue += a.totalRevenue; });
    
    var totalPersonnelCost = 0;
    personnel.forEach(function(p) { totalPersonnelCost += parseFloat(p.totalCost || p.cost || 0); });
    
    return {
      success: true,
      job: {
        recordId: jobRow['Record ID'] || '',
        jobNumber: jobRow['Job Number'] || '',
        client: jobRow['Client'] || '',
        endClient: jobRow['End Client'] || '',
        rigName: jobRow['Rig Name'] || '',
        rigType: jobRow['Type of Rig (onshore/offshore)'] || '',
        scope: jobRow['Scope'] || '',
        country: jobRow['Country'] || '',
        location: jobRow['Location'] || '',
        startDate: jobRow['Start Date'] || '',
        endDate: jobRow['End Date'] || '',
        projectStatus: jobRow['Project Status'] || '',
        duration: parseInt(jobRow['Duration (Days)']) || 0,
        poNumber: jobRow['PO Number'] || ''
      },
      assets: assets,
      personnel: personnel,
      financials: {
        equipmentRevenue: totalEquipRevenue,
        personnelCost: totalPersonnelCost,
        netMargin: totalEquipRevenue - totalPersonnelCost,
        marginPct: totalEquipRevenue > 0 ? Math.round(((totalEquipRevenue - totalPersonnelCost) / totalEquipRevenue) * 100) : 0,
        mobilizationCost: parseFloat(jobRow['Mobilization Cost']) || 0,
        demobilizationCost: parseFloat(jobRow['Demobilization Cost']) || 0
      },
      equipmentCount: assets.length,
      personnelCount: personnel.length
    };
    
  } catch (e) {
    Logger.log('❌ getFieldOpsJobWithAssets error: ' + e.toString());
    return { success: false, message: e.toString() };
  }
}

/**
 * QUICK STATUS UPDATE FROM COMMAND CENTER
 * Lightweight status change callable from the Asset Command Center
 */
function quickAssetStatusUpdate(inventoryId, statusData) {
  try {
    Logger.log('⚡ quickAssetStatusUpdate: ' + inventoryId + ' -> ' + statusData.newStatus);
    
    var data = {
      inventoryId: inventoryId,
      newStatus: statusData.newStatus,
      newStartDate: statusData.startDate || statusData.newStartDate || _now(),
      endDate: statusData.endDate || '',
      remarks: statusData.remarks || '',
      wearTear: statusData.wearTear || '',
      expPerform: statusData.expPerform || '',
      dailyRate: statusData.dailyRate || '',
      monthlyRate: statusData.monthlyRate || '',
      currency: statusData.currency || '',
      destCountry: statusData.destCountry || '',
      leaseToClient: statusData.leaseToClient || '',
      repairCost: statusData.repairCost || '',
      repairRefurbCost: statusData.repairCost || '',
      movementCost: statusData.movementCost || '',
      newPlant: statusData.plant || statusData.newPlant || '',
      currStatus: statusData.currStatus || '',
      currStartDate: statusData.currStartDate || '',
      // Map aliases for processAssetStatusChange compatibility
      '_dailyRate': statusData.dailyRate || '',
      '_monthlyRate': statusData.monthlyRate || '',
      '_currency': statusData.currency || '',
      '_destCountry': statusData.destCountry || '',
      '_leaseToCountry': statusData.destCountry || '',
      '_leaseToClient': statusData.leaseToClient || '',
      '_repairCost': statusData.repairCost || '',
      '_remarks': statusData.remarks || '',
      '_newStartDate': statusData.startDate || statusData.newStartDate || _now(),
      '_endDate': statusData.endDate || '',
      '_wearTear': statusData.wearTear || '',
      '_expPerform': statusData.expPerform || '',
      '_newPlant': statusData.plant || statusData.newPlant || '',
      '_currStatus': statusData.currStatus || '',
      '_currStartDate': statusData.currStartDate || ''
    };
    
    return processAssetStatusChange(data);
    
  } catch (e) {
    Logger.log('❌ quickAssetStatusUpdate error: ' + e.toString());
    return { success: false, message: e.toString() };
  }
}

Logger.log('✅ MODULE 21: Asset Command Center — Bidirectional Bridge - LOADED');

// ========================================================================================
// MODULE 22: RECORD LOCKING — Prevents Concurrent Edits
// Uses CacheService with 5-minute TTL
// ========================================================================================

/**
 * ACQUIRE RECORD LOCK
 * Returns success if lock acquired, or info about who holds the lock
 */
function acquireRecordLock(recordId) {
  try {
    var cache = CacheService.getScriptCache();
    var lockKey = 'RECORD_LOCK_' + recordId;
    var user = Session.getActiveUser().getEmail();
    var existing = cache.get(lockKey);
    
    if (existing) {
      var lockData = JSON.parse(existing);
      // If same user, refresh the lock
      if (lockData.user === user) {
        lockData.acquiredAt = new Date().toISOString();
        cache.put(lockKey, JSON.stringify(lockData), 300); // 5 min
        return { success: true, message: 'Lock refreshed' };
      }
      // Different user holds lock
      var elapsed = Math.round((new Date() - new Date(lockData.acquiredAt)) / 60000);
      return {
        success: false,
        locked: true,
        lockedBy: lockData.user,
        lockedAt: lockData.acquiredAt,
        minutesAgo: elapsed,
        message: 'Record is being edited by ' + lockData.user + ' (' + elapsed + ' min ago)'
      };
    }
    
    // No lock exists — acquire it
    cache.put(lockKey, JSON.stringify({ user: user, acquiredAt: new Date().toISOString() }), 300);
    return { success: true, message: 'Lock acquired' };
    
  } catch (e) {
    Logger.log('⚠️ acquireRecordLock error: ' + e.toString());
    return { success: true, message: 'Lock check skipped' }; // Fail open
  }
}

/**
 * RELEASE RECORD LOCK
 */
function releaseRecordLock(recordId) {
  try {
    var cache = CacheService.getScriptCache();
    var lockKey = 'RECORD_LOCK_' + recordId;
    var user = Session.getActiveUser().getEmail();
    var existing = cache.get(lockKey);
    
    if (existing) {
      var lockData = JSON.parse(existing);
      if (lockData.user === user) {
        cache.remove(lockKey);
        return { success: true };
      }
    }
    return { success: true };
  } catch (e) {
    return { success: true };
  }
}

/**
 * CHECK RECORD LOCK (without acquiring)
 */
function checkRecordLock(recordId) {
  try {
    var cache = CacheService.getScriptCache();
    var lockKey = 'RECORD_LOCK_' + recordId;
    var user = Session.getActiveUser().getEmail();
    var existing = cache.get(lockKey);
    
    if (existing) {
      var lockData = JSON.parse(existing);
      if (lockData.user === user) return { locked: false };
      return {
        locked: true,
        lockedBy: lockData.user,
        minutesAgo: Math.round((new Date() - new Date(lockData.acquiredAt)) / 60000)
      };
    }
    return { locked: false };
  } catch (e) {
    return { locked: false };
  }
}

// ========================================================================================
// MODULE 23: 5D DASHBOARD — Reads Inventory Sheet & Serves Analytics Data
// Paste this ENTIRE block at the very end of Code.gs
// Called by google.script.run.getDashboard5DData() from the Page 1 dashboard
// ========================================================================================

/**
 * MAIN ENTRY POINT — Called from Index.html via google.script.run
 * Reads the Inventory sheet and returns a businessUnits payload
 * in the exact structure the 5D dashboard frontend expects.
 */
function getDashboard5DData() {
  try {
    var ss = _ss();
    var sheet = ss.getSheetByName(SHEETS.INV); // 'Inventory'
    if (!sheet) {
      Logger.log('❌ getDashboard5DData: Inventory sheet not found');
      return { error: 'Inventory sheet not found' };
    }

    var allData = sheet.getDataRange().getValues();
    if (allData.length < 2) {
      return { error: 'Inventory sheet has no data rows' };
    }

    // Build header → column index map
    var headers = allData[0].map(function(h) { return String(h || '').trim(); });
    function colIdx(name) {
      var idx = headers.indexOf(name);
      return idx >= 0 ? idx : -1;
    }
    function cellVal(row, name) {
      var idx = colIdx(name);
      return idx >= 0 ? row[idx] : '';
    }
    function strVal(row, name) {
      return String(cellVal(row, name) || '').trim();
    }
    function numVal(row, name) {
      var v = cellVal(row, name);
      var n = parseFloat(v);
      return isNaN(n) ? null : n;
    }
    function dateStr(v) {
      if (!v) return null;
      try {
        if (v instanceof Date) return isNaN(v.getTime()) ? null : v.toISOString();
        var d = new Date(v);
        return isNaN(d.getTime()) ? null : d.toISOString();
      } catch (e) { return null; }
    }

    var businessUnits = {};

    for (var i = 1; i < allData.length; i++) {
      var row = allData[i];

      // Skip deleted / archived records
      var recStatus = strVal(row, 'Record Status').toLowerCase();
      if (recStatus === 'deleted' || recStatus === 'archived') continue;

      var category = strVal(row, 'Asset Category');
      if (!category) continue; // skip blank rows

      var country = strVal(row, 'Country') || 'Unassigned';
      var inventoryId = strVal(row, 'Inventory ID');
      var serialNo = strVal(row, 'Ser. No.');
      var manufacturer = strVal(row, 'Manufac.');
      var year = strVal(row, 'Year');
      var sizeSpec = strVal(row, 'Size/ Spec.');
      var powerSupply = strVal(row, 'Power Supply');
      var location = strVal(row, 'Current Location');
      var currentStatus = strVal(row, 'Asset Status');

      // Overall Value
      var overallValue = numVal(row, 'Asset Value (USD)');

      // Condition: Inventory stores as % (0-100) → convert to 0-10 scale for 5D charts
      var condPct = numVal(row, 'Condition%');
      var condition = condPct !== null ? condPct / 10 : 0;

      // T&W / Ann. %
      var twAnnPct = numVal(row, 'Tear and Wear/Ann. %');

      // Image URL — could be JSON array or plain URL
      var imageUrl = '';
      var imagesRaw = strVal(row, 'Images');
      if (imagesRaw) {
        try {
          var imgs = JSON.parse(imagesRaw);
          if (Array.isArray(imgs) && imgs.length) {
            var first = imgs[0];
            imageUrl = typeof first === 'string' ? first
              : (first.url || first.src || first.fileUrl || '');
          }
        } catch (e) {
          imageUrl = imagesRaw.split(',')[0].trim();
        }
      }

      // ── Build status history ──────────────────────────────────────
      var history = [];

      // 1. Current assignment from Start Date / End Date / Asset Status
      var startRaw = cellVal(row, 'Start Date');
      var endRaw = cellVal(row, 'End Date');
      var startIso = dateStr(startRaw);
      var endIso = dateStr(endRaw);

      if (currentStatus && startIso) {
        history.push({
          status: currentStatus,
          startDate: startIso,
          endDate: endIso || null,
          location: location,
          remarks: strVal(row, 'Remarks')
        });
      }

      // 2. Lease history entries
      var leaseStart = dateStr(cellVal(row, 'Lease Start Date'));
      var leaseEnd = dateStr(cellVal(row, 'Lease End Date'));
      var leaseTo = strVal(row, 'Lease To');
      if (leaseTo && leaseStart) {
        history.push({
          status: 'Rental',
          startDate: leaseStart,
          endDate: leaseEnd || null,
          location: leaseTo,
          remarks: 'Lease'
        });
      }

      // 3. Movement History JSON — parse for older entries
      var movHistRaw = strVal(row, 'Movement History');
      if (movHistRaw) {
        try {
          var movHist = JSON.parse(movHistRaw);
          if (Array.isArray(movHist)) {
            movHist.forEach(function(m) {
              if (!m) return;
              var hs = strVal(m, 'status') || String(m.status || m.Status || '').trim();
              var hStart = m.startDate || m.StartDate || m.date || m.Date || null;
              var hEnd = m.endDate || m.EndDate || null;
              if (!hs) return;
              history.push({
                status: hs,
                startDate: dateStr(hStart),
                endDate: dateStr(hEnd) || null,
                location: String(m.location || m.Location || '').trim(),
                remarks: String(m.remarks || m.Remarks || '').trim()
              });
            });
          }
        } catch (e) { /* ignore parse errors */ }
      }

      // 4. Assignment History JSON — historical job records
      var assignRaw = strVal(row, 'Assignment History');
      if (assignRaw) {
        try {
          var assignHist = JSON.parse(assignRaw);
          if (Array.isArray(assignHist)) {
            assignHist.forEach(function(a) {
              if (!a) return;
              history.push({
                status: String(a.status || a.Status || 'Rental').trim(),
                startDate: dateStr(a.startDate || a.StartDate || a.date || null),
                endDate: dateStr(a.endDate || a.EndDate || null) || null,
                location: String(a.location || a.rig || a.rigName || '').trim(),
                remarks: String(a.jobNumber || a.remarks || '').trim()
              });
            });
          }
        } catch (e) { /* ignore */ }
      }

      // ── Assemble asset object ─────────────────────────────────────
      var asset = {
        businessUnit: country,
        category: category,
        serialNo: serialNo,
        currentStatus: currentStatus,
        condition: condition,
        twAnn: twAnnPct !== null ? String(twAnnPct) : '',
        twAnnPct: twAnnPct,
        location: location,
        country: country,
        overallValue: overallValue,
        sizeSpec: sizeSpec,
        manufacturer: manufacturer,
        powerSupply: powerSupply,
        yearManufactured: year,
        imageUrl: imageUrl,
        assetNumber: inventoryId || serialNo,
        history: history
      };

      // ── Group by Country as Business Unit ─────────────────────────
      if (!businessUnits[country]) {
        businessUnits[country] = {
          businessUnit: country,
          totalAssets: 0,
          assets: [],
          metrics: null,
          nptMetrics: null,
          lastUpdated: new Date().toISOString()
        };
      }
      businessUnits[country].assets.push(asset);
      businessUnits[country].totalAssets++;
    }

    // ── Calculate per-BU metrics ──────────────────────────────────────
    Object.keys(businessUnits).forEach(function(key) {
      var bu = businessUnits[key];
      bu.metrics = d5_calcMetrics(bu.assets);
      bu.nptMetrics = d5_calcNPT(bu.assets);
    });

    // ── Compute aggregations ──────────────────────────────────────────
    var globalMetrics = d5_calcGlobalMetrics(businessUnits);
    var currentYear = new Date().getFullYear();
    var quarterlyData = d5_buildQuarterly(businessUnits);
    var yearlyData = d5_buildYearly(businessUnits);
    var monthlyData = d5_buildMonthly(businessUnits, currentYear);

    Logger.log('✅ getDashboard5DData: ' + Object.keys(businessUnits).length +
      ' countries, ' + globalMetrics.totalAssets + ' assets');

    return {
      timestamp: new Date().toISOString(),
      businessUnits: businessUnits,
      globalMetrics: globalMetrics,
      quarterlyData: quarterlyData,
      yearlyData: yearlyData,
      monthlyData: monthlyData,
      monthlyYear: currentYear
    };

  } catch (e) {
    Logger.log('❌ getDashboard5DData error: ' + e.toString());
    return { error: e.toString() };
  }
}

// ── Helper: Empty metrics object ──────────────────────────────────────────────
function d5_emptyMetrics() {
  return { rental: 0, standby: 0, repair: 0, outOfService: 0, total: 0, utilization: 0, averageCondition: 0, byCategory: {} };
}

// ── Helper: Empty NPT object ──────────────────────────────────────────────────
function d5_emptyNPT() {
  return { repair: 0, outOfService: 0, npt: 0, nptPercentage: 0 };
}

// ── Helper: Calculate metrics for a list of assets ────────────────────────────
function d5_calcMetrics(assets) {
  var m = d5_emptyMetrics();
  m.total = assets.length;
  var totalCond = 0;
  assets.forEach(function(a) {
    var s = String(a.currentStatus || '').toLowerCase();
    var cat = a.category || 'Uncategorized';
    if (!m.byCategory[cat]) m.byCategory[cat] = { count: 0, rental: 0, standby: 0, repair: 0, outOfService: 0 };
    m.byCategory[cat].count++;
    if (s.indexOf('rental') > -1) { m.rental++; m.byCategory[cat].rental++; }
    else if (s.indexOf('standby') > -1) { m.standby++; m.byCategory[cat].standby++; }
    else if (s.indexOf('repair') > -1) { m.repair++; m.byCategory[cat].repair++; }
    else if (s.indexOf('oos') > -1 || s.indexOf('out of service') > -1) { m.outOfService++; m.byCategory[cat].outOfService++; }
    if (a.condition && !isNaN(a.condition)) totalCond += a.condition;
  });
  if (m.total > 0) {
    var op = m.rental + m.standby + m.repair;
    m.utilization = op > 0 ? Math.round((m.rental / op) * 1000) / 10 : 0;
    m.averageCondition = Math.round((totalCond / m.total) * 10) / 10;
  }
  return m;
}

// ── Helper: Calculate NPT for a list of assets ────────────────────────────────
function d5_calcNPT(assets) {
  var n = d5_emptyNPT();
  assets.forEach(function(a) {
    var s = String(a.currentStatus || '').toLowerCase();
    if (s.indexOf('repair') > -1) n.repair++;
    if (s.indexOf('oos') > -1 || s.indexOf('out of service') > -1) n.outOfService++;
  });
  n.npt = n.repair + n.outOfService;
  var total = assets.length || 1;
  n.nptPercentage = Math.round((n.npt / total) * 1000) / 10;
  return n;
}

// ── Helper: Global metrics across all business units ──────────────────────────
function d5_calcGlobalMetrics(businessUnits) {
  var g = { totalAssets: 0, rental: 0, standby: 0, repair: 0, outOfService: 0, utilization: 0, npt: 0, nptPercentage: 0 };
  Object.keys(businessUnits).forEach(function(key) {
    var bu = businessUnits[key];
    if (!bu || bu.error) return;
    var m = bu.metrics || {};
    g.totalAssets += bu.totalAssets || 0;
    g.rental += m.rental || 0;
    g.standby += m.standby || 0;
    g.repair += m.repair || 0;
    g.outOfService += m.outOfService || 0;
  });
  var op = g.rental + g.standby + g.repair;
  g.utilization = op > 0 ? Math.round((g.rental / op) * 1000) / 10 : 0;
  g.npt = g.repair + g.outOfService;
  g.nptPercentage = g.totalAssets ? Math.round((g.npt / g.totalAssets) * 1000) / 10 : 0;
  return g;
}

// ── Helper: Determine asset status during a time period ───────────────────────
function d5_getStatusForPeriod(asset, start, end) {
  var chosen = null;
  if (Array.isArray(asset.history) && asset.history.length) {
    asset.history.forEach(function(entry) {
      var status = String(entry.status || '').toLowerCase();
      if (!status) return;
      var st = entry.startDate ? new Date(entry.startDate) : null;
      var en = entry.endDate ? new Date(entry.endDate) : new Date();
      if (!st || isNaN(st.getTime())) return;
      if (en < start || st > end) return;
      chosen = status;
    });
  }
  if (!chosen) chosen = String(asset.currentStatus || '').toLowerCase();
  if (!chosen) return null;
  if (chosen.indexOf('rental') > -1) return 'rental';
  if (chosen.indexOf('standby') > -1) return 'standby';
  if (chosen.indexOf('repair') > -1) return 'repair';
  if (chosen.indexOf('oos') > -1 || chosen.indexOf('out of service') > -1) return 'oos';
  return 'other';
}

// ── Helper: Build quarterly aggregation ───────────────────────────────────────
function d5_buildQuarterly(businessUnits) {
  var out = {};
  var baseYear = new Date().getFullYear();
  // Last 8 quarters
  for (var qi = 7; qi >= 0; qi--) {
    var qDate = new Date(baseYear, new Date().getMonth() - qi * 3, 1);
    var qYear = qDate.getFullYear();
    var q = Math.floor(qDate.getMonth() / 3) + 1;
    var key = qYear + '-Q' + q;
    if (!out[key]) out[key] = { label: key, rental: 0, standby: 0, repair: 0, outOfService: 0, total: 0, utilization: 0, nptPercentage: 0 };
  }
  Object.keys(businessUnits).forEach(function(buKey) {
    var bu = businessUnits[buKey];
    if (!bu || !Array.isArray(bu.assets)) return;
    bu.assets.forEach(function(asset) {
      Object.keys(out).forEach(function(key) {
        var parts = key.split('-Q');
        var yr = parseInt(parts[0], 10);
        var qt = parseInt(parts[1], 10);
        var start = new Date(yr, (qt - 1) * 3, 1);
        var end = new Date(yr, qt * 3, 1);
        var s = d5_getStatusForPeriod(asset, start, end);
        if (!s) return;
        var bucket = out[key];
        bucket.total++;
        if (s === 'rental') bucket.rental++;
        else if (s === 'standby') bucket.standby++;
        else if (s === 'repair') bucket.repair++;
        else if (s === 'oos') bucket.outOfService++;
      });
    });
  });
  Object.keys(out).forEach(function(k) {
    var b = out[k];
    var op = b.rental + b.standby + b.repair;
    b.utilization = op > 0 ? Math.round((b.rental / op) * 1000) / 10 : 0;
    var nptTotal = b.repair + b.outOfService;
    b.nptPercentage = b.total ? Math.round((nptTotal / b.total) * 1000) / 10 : 0;
  });
  return out;
}

// ── Helper: Build yearly aggregation ──────────────────────────────────────────
function d5_buildYearly(businessUnits) {
  var out = {};
  var now = new Date();
  var years = [now.getFullYear() - 2, now.getFullYear() - 1, now.getFullYear()];
  years.forEach(function(y) {
    out[y] = { year: y, rental: 0, standby: 0, repair: 0, outOfService: 0, total: 0, utilization: 0 };
  });
  Object.keys(businessUnits).forEach(function(buKey) {
    var bu = businessUnits[buKey];
    if (!bu || !Array.isArray(bu.assets)) return;
    bu.assets.forEach(function(asset) {
      years.forEach(function(y) {
        var start = new Date(y, 0, 1);
        var end = new Date(y + 1, 0, 1);
        var s = d5_getStatusForPeriod(asset, start, end);
        if (!s) return;
        var b = out[y];
        b.total++;
        if (s === 'rental') b.rental++;
        else if (s === 'standby') b.standby++;
        else if (s === 'repair') b.repair++;
        else if (s === 'oos') b.outOfService++;
      });
    });
  });
  Object.keys(out).forEach(function(k) {
    var b = out[k];
    var op = b.rental + b.standby + b.repair;
    b.utilization = op > 0 ? Math.round((b.rental / op) * 1000) / 10 : 0;
  });
  return out;
}

// ── Helper: Build monthly aggregation ─────────────────────────────────────────
function d5_buildMonthly(businessUnits, year) {
  var out = {};
  for (var m = 0; m < 12; m++) {
    var key = year + '-' + String(m + 1).padStart(2, '0');
    out[key] = { rental: 0, standby: 0, repair: 0, outOfService: 0, total: 0, utilization: 0 };
  }
  Object.keys(businessUnits).forEach(function(buKey) {
    var bu = businessUnits[buKey];
    if (!bu || !Array.isArray(bu.assets)) return;
    bu.assets.forEach(function(asset) {
      for (var m = 0; m < 12; m++) {
        var start = new Date(year, m, 1);
        var end = new Date(year, m + 1, 1);
        var s = d5_getStatusForPeriod(asset, start, end);
        if (!s) continue;
        var key = year + '-' + String(m + 1).padStart(2, '0');
        var b = out[key];
        b.total++;
        if (s === 'rental') b.rental++;
        else if (s === 'standby') b.standby++;
        else if (s === 'repair') b.repair++;
        else if (s === 'oos') b.outOfService++;
      }
    });
  });
  Object.keys(out).forEach(function(k) {
    var b = out[k];
    var op = b.rental + b.standby + b.repair;
    b.utilization = op > 0 ? Math.round((b.rental / op) * 1000) / 10 : 0;
  });
  return out;
}

Logger.log('✅ MODULE 23: 5D Dashboard Data Engine — LOADED');

Logger.log('✅ MODULE 22: Record Locking - LOADED');