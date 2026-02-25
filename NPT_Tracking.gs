/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║   NPT DOWNTIME & RIG ACTIVITY TRACKING                       ║
 * ╚══════════════════════════════════════════════════════════════╝
 * 
 * Features:
 * - Track NPT downtime events
 * - Track rig activity
 * - Calculate totals
 * - FIXED: Read/Write only from Active record (no version mismatch)
 */

/**
 * Add NPT downtime event
 */
function addNPTDowntimeEvent(recordId, eventData) {
  Logger.log('=== addNPTDowntimeEvent ===');
  Logger.log('Record ID: ' + recordId);
  Logger.log('Event Data: ' + JSON.stringify(eventData));
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Field_Ops');
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdIdx = headers.indexOf('Record ID');
    const nptLogIdx = headers.indexOf('NPT Downtime Log');
    const statusIdx = headers.indexOf('Record Status');
    
    // Find Active record
    let targetRow = -1;
    for (let i = 1; i < data.length; i++) {
      const rowRecordId = String(data[i][recordIdIdx] || '').trim();
      const rowStatus = String(data[i][statusIdx] || '').trim();
      
      if (rowRecordId === recordId && rowStatus === 'Active') {
        targetRow = i;
        break;
      }
    }
    
    if (targetRow < 0) {
      throw new Error('Active record not found: ' + recordId);
    }
    
    // Get existing log
    const currentLog = data[targetRow][nptLogIdx];
    let logArray = [];
    
    if (currentLog && String(currentLog).trim() !== '') {
      try {
        logArray = JSON.parse(currentLog);
      } catch (e) {
        Logger.log('Warning: Could not parse existing log, creating new');
        logArray = [];
      }
    }
    
    // Add new event
    logArray.push({
      date: eventData.date,
      hours: parseFloat(eventData.hours) || 0,
      category: eventData.category || '',
      reason: eventData.reason || '',
      addedBy: Session.getActiveUser().getEmail(),
      addedAt: new Date().toISOString()
    });
    
    // Save back
    sheet.getRange(targetRow + 1, nptLogIdx + 1).setValue(JSON.stringify(logArray));
    
    Logger.log('✅ NPT event added successfully');
    
    return { success: true, downtime: logArray };
    
  } catch (error) {
    Logger.log('❌ Error adding NPT event: ' + error.toString());
    throw error;
  }
}

/**
 * Add rig activity event
 */
function addRigActivityEvent(recordId, eventData) {
  Logger.log('=== addRigActivityEvent ===');
  Logger.log('Record ID: ' + recordId);
  Logger.log('Event Data: ' + JSON.stringify(eventData));
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Field_Ops');
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdIdx = headers.indexOf('Record ID');
    const activityLogIdx = headers.indexOf('Rig Activity Log');
    const statusIdx = headers.indexOf('Record Status');
    
    // Find Active record
    let targetRow = -1;
    for (let i = 1; i < data.length; i++) {
      const rowRecordId = String(data[i][recordIdIdx] || '').trim();
      const rowStatus = String(data[i][statusIdx] || '').trim();
      
      if (rowRecordId === recordId && rowStatus === 'Active') {
        targetRow = i;
        break;
      }
    }
    
    if (targetRow < 0) {
      throw new Error('Active record not found: ' + recordId);
    }
    
    // Get existing log
    const currentLog = data[targetRow][activityLogIdx];
    let logArray = [];
    
    if (currentLog && String(currentLog).trim() !== '') {
      try {
        logArray = JSON.parse(currentLog);
      } catch (e) {
        Logger.log('Warning: Could not parse existing log, creating new');
        logArray = [];
      }
    }
    
    // Add new event
    logArray.push({
      date: eventData.date,
      hours: parseFloat(eventData.hours) || 0,
      type: eventData.type || '',
      status: eventData.status || '',
      notes: eventData.notes || '',
      addedBy: Session.getActiveUser().getEmail(),
      addedAt: new Date().toISOString()
    });
    
    // Save back
    sheet.getRange(targetRow + 1, activityLogIdx + 1).setValue(JSON.stringify(logArray));
    
    Logger.log('✅ Rig activity event added successfully');
    
    return { success: true, activity: logArray };
    
  } catch (error) {
    Logger.log('❌ Error adding rig activity event: ' + error.toString());
    throw error;
  }
}

/**
 * Get NPT events - FIXED: Only from ACTIVE record
 */
function getNPTEvents(recordId) {
  Logger.log('=== getNPTEvents ===');
  Logger.log('Record ID: ' + recordId);
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Field_Ops');
    
    if (!sheet) {
      return { downtime: [], activity: [] };
    }
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdIdx = headers.indexOf('Record ID');
    const nptLogIdx = headers.indexOf('NPT Downtime Log');
    const activityLogIdx = headers.indexOf('Rig Activity Log');
    const statusIdx = headers.indexOf('Record Status');
    
    if (recordIdIdx < 0 || nptLogIdx < 0 || activityLogIdx < 0) {
      Logger.log('❌ Required columns not found');
      return { downtime: [], activity: [] };
    }
    
    // ✅ FIXED: Only read from ACTIVE record (matches delete behavior)
    let downtime = [];
    let activity = [];
    
    for (let i = 1; i < data.length; i++) {
      const rowRecordId = String(data[i][recordIdIdx] || '').trim();
      const rowStatus = String(data[i][statusIdx] || '').trim();
      
      // Only get from Active record
      if (rowRecordId === recordId && rowStatus === 'Active') {
        // Get downtime
        const nptLog = data[i][nptLogIdx];
        if (nptLog && String(nptLog).trim() !== '') {
          try {
            const parsed = JSON.parse(nptLog);
            if (Array.isArray(parsed)) {
              downtime = parsed;
            }
          } catch (e) {
            Logger.log('Warning: Could not parse NPT log from row ' + (i + 1));
          }
        }
        
        // Get activity
        const actLog = data[i][activityLogIdx];
        if (actLog && String(actLog).trim() !== '') {
          try {
            const parsed = JSON.parse(actLog);
            if (Array.isArray(parsed)) {
              activity = parsed;
            }
          } catch (e) {
            Logger.log('Warning: Could not parse activity log from row ' + (i + 1));
          }
        }
        
        break; // Found Active record, stop searching
      }
    }
    
    // Sort by date (newest first)
    downtime.sort((a, b) => new Date(b.date) - new Date(a.date));
    activity.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    // Calculate totals
    const downtimeTotal = downtime.reduce((sum, e) => sum + (parseFloat(e.hours) || 0), 0);
    const activityTotal = activity.reduce((sum, e) => sum + (parseFloat(e.hours) || 0), 0);
    
    Logger.log('✅ Retrieved ' + downtime.length + ' downtime events and ' + activity.length + ' activity events');
    
    return {
      downtime: downtime,
      activity: activity,
      downtimeTotal: downtimeTotal,
      activityTotal: activityTotal
    };
    
  } catch (error) {
    Logger.log('❌ Error getting NPT events: ' + error.toString());
    return { downtime: [], activity: [] };
  }
}

/**
 * Delete NPT event - FIXED: Uses addedAt as unique identifier
 */
function deleteNPTEvent(recordId, eventIdentifier, eventType) {
  Logger.log('=== deleteNPTEvent ===');
  Logger.log('Record ID: ' + recordId);
  Logger.log('Event Identifier: ' + eventIdentifier);
  Logger.log('Event Type: ' + eventType);
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Field_Ops');
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdIdx = headers.indexOf('Record ID');
    const statusIdx = headers.indexOf('Record Status');
    const logIdx = eventType === 'downtime' 
      ? headers.indexOf('NPT Downtime Log')
      : headers.indexOf('Rig Activity Log');
    
    if (logIdx < 0) {
      throw new Error('Log column not found for type: ' + eventType);
    }
    
    // Find Active record
    let targetRow = -1;
    for (let i = 1; i < data.length; i++) {
      const rowRecordId = String(data[i][recordIdIdx] || '').trim();
      const rowStatus = String(data[i][statusIdx] || '').trim();
      
      if (rowRecordId === recordId && rowStatus === 'Active') {
        targetRow = i;
        break;
      }
    }
    
    if (targetRow < 0) {
      throw new Error('Active record not found: ' + recordId);
    }
    
    // Get existing log
    const currentLog = data[targetRow][logIdx];
    let logArray = [];
    
    if (currentLog && String(currentLog).trim() !== '') {
      try {
        logArray = JSON.parse(currentLog);
      } catch (e) {
        Logger.log('Warning: Could not parse existing log');
        logArray = [];
      }
    }
    
    Logger.log('Before delete - Events count: ' + logArray.length);
    
    // ✅ FIXED: Remove event by addedAt (unique) OR date (fallback)
    const originalLength = logArray.length;
    logArray = logArray.filter(event => {
      // Check addedAt first (unique identifier)
      if (event.addedAt && event.addedAt === eventIdentifier) {
        return false; // Remove this event
      }
      // Fallback to date match
      if (event.date === eventIdentifier) {
        return false; // Remove this event
      }
      return true; // Keep this event
    });
    
    Logger.log('After delete - Events count: ' + logArray.length);
    
    if (logArray.length === originalLength) {
      Logger.log('⚠️ No event found matching identifier: ' + eventIdentifier);
    }
    
    // Save back to sheet
    sheet.getRange(targetRow + 1, logIdx + 1).setValue(JSON.stringify(logArray));
    SpreadsheetApp.flush(); // Force write to sheet
    
    Logger.log('✅ Event deleted and saved to sheet');
    
    return { 
      success: true,
      downtime: eventType === 'downtime' ? logArray : undefined,
      activity: eventType === 'activity' ? logArray : undefined
    };
    
  } catch (error) {
    Logger.log('❌ Error deleting event: ' + error.toString());
    throw error;
  }
}

/**
 * Get dropdown options for NPT categories
 */
function getNPTDropdownOptions() {
  return {
    downtimeCategories: [
      'Mechanical',
      'Electrical',
      'Environmental',
      'Personnel',
      'Logistics',
      'Maintenance',
      'Other'
    ],
    activityTypes: [
      'Drilling',
      'Tripping',
      'Casing',
      'Cementing',
      'Logging',
      'Testing',
      'Maintenance',
      'Other'
    ],
    activityStatuses: [
      'In Progress',
      'Completed',
      'On Hold',
      'Cancelled'
    ]
  };
}