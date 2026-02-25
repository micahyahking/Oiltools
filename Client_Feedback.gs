/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║   CLIENT FEEDBACK SYSTEM                                     ║
 * ╚══════════════════════════════════════════════════════════════╝
 * 
 * Features:
 * - Add feedback with date/rating/comments
 * - Upload feedback forms (PDF/images)
 * - Auto-calculate average score
 * - Auto-update latest feedback date
 * - FIXED: Read/Write only from Active record (no version mismatch)
 */

/**
 * Add Client Feedback
 */
function addClientFeedback(recordId, feedbackData) {
  Logger.log('=== addClientFeedback ===');
  Logger.log('Record ID: ' + recordId);
  Logger.log('Feedback Data: ' + JSON.stringify(feedbackData));
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Field_Ops');
    
    if (!sheet) {
      throw new Error('Field_Ops sheet not found');
    }
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdIdx = headers.indexOf('Record ID');
    const feedbackIdx = headers.indexOf('Client Feedback');
    const statusIdx = headers.indexOf('Record Status');
    
    Logger.log('📊 Column indices - Record ID: ' + recordIdIdx + ', Feedback: ' + feedbackIdx + ', Status: ' + statusIdx);
    
    if (recordIdIdx < 0 || feedbackIdx < 0) {
      throw new Error('Required columns not found - Record ID: ' + recordIdIdx + ', Client Feedback: ' + feedbackIdx);
    }
    
    // Find Active record
    let targetRow = -1;
    for (let i = 1; i < data.length; i++) {
      const rowRecordId = String(data[i][recordIdIdx] || '').trim();
      const rowStatus = String(data[i][statusIdx] || '').trim();
      
      if (rowRecordId === recordId && rowStatus === 'Active') {
        targetRow = i;
        Logger.log('✅ Found Active record at row: ' + (i + 1));
        break;
      }
    }
    
    if (targetRow < 0) {
      throw new Error('Active record not found for ID: ' + recordId);
    }
    
    // Get existing feedback
    const currentFeedback = data[targetRow][feedbackIdx];
    let feedbackLog = [];
    
    Logger.log('📋 Current feedback value: ' + currentFeedback);
    
    if (currentFeedback && String(currentFeedback).trim() !== '') {
      try {
        feedbackLog = JSON.parse(currentFeedback);
        Logger.log('📋 Parsed existing feedback: ' + feedbackLog.length + ' entries');
      } catch (e) {
        Logger.log('⚠️ Could not parse existing feedback: ' + e.toString());
        feedbackLog = [];
      }
    }
    
    // Create new feedback entry
    const newFeedback = {
      date: feedbackData.date || new Date().toISOString().split('T')[0],
      feedbackBy: feedbackData.feedbackBy || '',
      score: parseInt(feedbackData.score) || 0,
      category: feedbackData.category || 'General',
      feedback: feedbackData.feedback || '',
      formUrl: feedbackData.formUrl || '',
      formDriveId: feedbackData.formDriveId || '',
      addedBy: Session.getActiveUser().getEmail(),
      addedAt: new Date().toISOString()
    };
    
    Logger.log('➕ New feedback entry: ' + JSON.stringify(newFeedback));
    
    // Add to log
    feedbackLog.push(newFeedback);
    
    Logger.log('📊 Total feedback entries after adding: ' + feedbackLog.length);
    
    // Save back to sheet
    const jsonString = JSON.stringify(feedbackLog);
    Logger.log('💾 Saving JSON to sheet');
    
    sheet.getRange(targetRow + 1, feedbackIdx + 1).setValue(jsonString);
    SpreadsheetApp.flush(); // Force write
    
    Logger.log('✅ Client feedback added successfully');
    
    return { 
      success: true,
      totalEntries: feedbackLog.length,
      feedback: feedbackLog,
      message: 'Feedback added successfully'
    };
    
  } catch (error) {
    Logger.log('❌ Error adding client feedback: ' + error.toString());
    throw error;
  }
}

/**
 * Upload feedback form to Drive
 */
function uploadFeedbackForm(recordId, fileData, feedbackDate) {
  Logger.log('=== uploadFeedbackForm ===');
  Logger.log('Record ID: ' + recordId);
  Logger.log('Feedback Date: ' + feedbackDate);
  
  try {
    // Get job details
    const record = getRecord('OPS', recordId);
    if (!record) {
      throw new Error('Job record not found: ' + recordId);
    }
    
    const jobNumber = record['Job Number'] || 'Unknown';
    const client = record['Client'] || 'Unknown';
    
    // Get job folder
    const jobFolder = getJobFolder(jobNumber, client);
    
    // Get or create "Client Feedback" subfolder
    const feedbackFolder = getFileTypeFolder(jobFolder, 'Client Feedback');
    
    // Decode base64 file data
    const fileBlob = Utilities.newBlob(
      Utilities.base64Decode(fileData.data),
      fileData.mimeType,
      fileData.fileName
    );
    
    // Upload file
    const file = feedbackFolder.createFile(fileBlob);
    
    // Make accessible
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    const fileInfo = {
      driveId: file.getId(),
      url: file.getUrl(),
      name: file.getName(),
      size: file.getSize(),
      uploadedAt: new Date().toISOString()
    };
    
    Logger.log('✅ Feedback form uploaded: ' + file.getName());
    
    return fileInfo;
    
  } catch (error) {
    Logger.log('❌ Error uploading feedback form: ' + error.toString());
    throw error;
  }
}

/**
 * Get Client Feedback - FIXED: Only from ACTIVE record
 */
function getClientFeedback(recordId) {
  Logger.log('=== getClientFeedback ===');
  Logger.log('Record ID: ' + recordId);
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Field_Ops');
    
    if (!sheet) {
      Logger.log('❌ Field_Ops sheet not found');
      return {
        feedback: [],
        averageScore: 0,
        latestDate: ''
      };
    }
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdIdx = headers.indexOf('Record ID');
    const feedbackIdx = headers.indexOf('Client Feedback');
    const statusIdx = headers.indexOf('Record Status');
    
    Logger.log('📊 Column indices - Record ID: ' + recordIdIdx + ', Feedback: ' + feedbackIdx);
    
    if (recordIdIdx < 0 || feedbackIdx < 0) {
      Logger.log('❌ Required columns not found');
      return {
        feedback: [],
        averageScore: 0,
        latestDate: ''
      };
    }
    
    // ✅ FIXED: Only read from ACTIVE record (matches delete behavior)
    let feedbackLog = [];
    
    for (let i = 1; i < data.length; i++) {
      const rowRecordId = String(data[i][recordIdIdx] || '').trim();
      const rowStatus = String(data[i][statusIdx] || '').trim();
      
      // Only get from Active record
      if (rowRecordId === recordId && rowStatus === 'Active') {
        const feedbackJson = data[i][feedbackIdx];
        
        if (feedbackJson && String(feedbackJson).trim() !== '') {
          try {
            const parsed = JSON.parse(feedbackJson);
            if (Array.isArray(parsed)) {
              feedbackLog = parsed;
            }
          } catch (e) {
            Logger.log('⚠️ Could not parse feedback: ' + e.toString());
          }
        }
        
        break; // Found Active record, stop searching
      }
    }
    
    // Sort by date (newest first)
    feedbackLog.sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      return dateB - dateA;
    });
    
    // Calculate average score
    let totalScore = 0;
    let scoreCount = 0;
    
    feedbackLog.forEach(fb => {
      if (fb.score && fb.score > 0) {
        totalScore += fb.score;
        scoreCount++;
      }
    });
    
    const averageScore = scoreCount > 0 ? (totalScore / scoreCount).toFixed(1) : 0;
    const latestDate = feedbackLog.length > 0 ? feedbackLog[0].date : '';
    
    Logger.log('✅ Retrieved ' + feedbackLog.length + ' feedback entries');
    Logger.log('📊 Average score: ' + averageScore + ', Latest date: ' + latestDate);
    
    return {
      feedback: feedbackLog,
      averageScore: parseFloat(averageScore),
      latestDate: latestDate,
      totalCount: feedbackLog.length
    };
    
  } catch (error) {
    Logger.log('❌ Error getting client feedback: ' + error.toString());
    return {
      feedback: [],
      averageScore: 0,
      latestDate: '',
      totalCount: 0
    };
  }
}

/**
 * Delete client feedback entry - FIXED: Uses addedAt as unique identifier
 */
function deleteClientFeedback(recordId, feedbackIdentifier) {
  Logger.log('=== deleteClientFeedback ===');
  Logger.log('Record ID: ' + recordId);
  Logger.log('Feedback Identifier: ' + feedbackIdentifier);
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Field_Ops');
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdIdx = headers.indexOf('Record ID');
    const feedbackIdx = headers.indexOf('Client Feedback');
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
    
    // Get existing feedback
    const currentFeedback = data[targetRow][feedbackIdx];
    let feedbackLog = [];
    
    if (currentFeedback && String(currentFeedback).trim() !== '') {
      try {
        feedbackLog = JSON.parse(currentFeedback);
      } catch (e) {
        Logger.log('Warning: Could not parse existing feedback');
        feedbackLog = [];
      }
    }
    
    Logger.log('📋 Feedback entries before delete: ' + feedbackLog.length);
    
    // ✅ FIXED: Remove feedback by addedAt (unique) OR date (fallback)
    const originalLength = feedbackLog.length;
    feedbackLog = feedbackLog.filter(fb => {
      // Check addedAt first (unique identifier)
      if (fb.addedAt && fb.addedAt === feedbackIdentifier) {
        return false; // Remove this entry
      }
      // Fallback to date match
      if (fb.date === feedbackIdentifier) {
        return false; // Remove this entry
      }
      return true; // Keep this entry
    });
    
    Logger.log('📋 Feedback entries after delete: ' + feedbackLog.length);
    
    if (feedbackLog.length === originalLength) {
      Logger.log('⚠️ No feedback found matching identifier: ' + feedbackIdentifier);
    }
    
    // Save back
    sheet.getRange(targetRow + 1, feedbackIdx + 1).setValue(JSON.stringify(feedbackLog));
    SpreadsheetApp.flush(); // Force write
    
    Logger.log('✅ Feedback deleted and saved to sheet');
    
    return { 
      success: true,
      feedback: feedbackLog
    };
    
  } catch (error) {
    Logger.log('❌ Error deleting feedback: ' + error.toString());
    throw error;
  }
}

/**
 * Get feedback dropdown options
 */
function getFeedbackDropdownOptions() {
  return {
    categories: [
      'General',
      'Quality',
      'Safety',
      'Communication',
      'Timeliness',
      'Technical Performance',
      'Other'
    ],
    scoreOptions: [1, 2, 3, 4, 5]
  };
}