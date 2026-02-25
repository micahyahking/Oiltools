/**
 * ═══════════════════════════════════════════════════════════════════════════
 * EQUIPMENT LIFECYCLE MANAGEMENT MODULE
 * Operations Excellence System - Phase 2B Day 5-6
 * 
 * Features:
 * 1. Lifecycle Status Updates with validation
 * 2. Equipment Transfer between Jobs
 * 3. Job Closure Workflow
 * 4. Assignment History Tracking
 * 5. Project-level Aggregation
 * ═══════════════════════════════════════════════════════════════════════════
 */

// Add 'PROJ' to your SHEETS constant if not already present:
// const SHEETS = { ..., PROJ: 'Projects' };

/**
 * Valid lifecycle status transitions
 * Key = current status, Value = array of valid next statuses
 */
const LIFECYCLE_TRANSITIONS = {
  'Available': ['Mobilizing', 'In Repair', 'Retired'],
  'Mobilizing': ['On Rig', 'Available', 'In Transit'],
  'On Rig': ['Demobilizing', 'Standby', 'In Repair'],
  'Standby': ['On Rig', 'Demobilizing'],
  'Demobilizing': ['Available', 'In Transit', 'In Repair'],
  'In Transit': ['Available', 'Mobilizing', 'In Repair'],
  'In Repair': ['Available', 'Retired'],
  'Retired': [] // Terminal state - no transitions allowed
};

/**
 * Get valid next statuses for equipment
 * @param {string} serialNo - Equipment serial number
 * @returns {Object} Current status and valid next statuses
 */
function getValidLifecycleTransitions(serialNo) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    const data = invSheet.getDataRange().getValues();
    const headers = data[0];
    
    const serialCol = headers.indexOf('Ser. No.');
    const lifecycleCol = headers.indexOf('Lifecycle Status');
    const recordStatusCol = headers.indexOf('Record Status');
    const assetStatusCol = headers.indexOf('Asset Status');
    
    // Find active record
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][serialCol]).trim() === String(serialNo).trim() &&
          data[i][recordStatusCol] === 'Active') {
        
        // Get current lifecycle status (fall back to Asset Status if not set)
        let currentStatus = data[i][lifecycleCol] || '';
        if (!currentStatus) {
          // Map legacy Asset Status to Lifecycle Status
          const assetStatus = String(data[i][assetStatusCol] || '').toLowerCase();
          if (assetStatus === 'rental') currentStatus = 'On Rig';
          else if (assetStatus === 'standby') currentStatus = 'Standby';
          else currentStatus = 'Available';
        }
        
        const validTransitions = LIFECYCLE_TRANSITIONS[currentStatus] || [];
        
        return {
          success: true,
          serialNo: serialNo,
          currentStatus: currentStatus,
          validNextStatuses: validTransitions,
          allStatuses: Object.keys(LIFECYCLE_TRANSITIONS)
        };
      }
    }
    
    return { success: false, message: 'Equipment not found: ' + serialNo };
    
  } catch (error) {
    Logger.log('❌ Error in getValidLifecycleTransitions: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Update Equipment Lifecycle Status
 * @param {string} serialNo - Equipment serial number
 * @param {string} newStatus - New lifecycle status
 * @param {Object} options - Additional options (reason, jobRecordId, etc.)
 * @returns {Object} Result of the update
 */
function updateEquipmentLifecycleStatus(serialNo, newStatus, options = {}) {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('🔄 updateEquipmentLifecycleStatus');
  Logger.log('Serial: ' + serialNo);
  Logger.log('New Status: ' + newStatus);
  Logger.log('Options: ' + JSON.stringify(options));
  Logger.log('═══════════════════════════════════════════════════════════');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    const data = invSheet.getDataRange().getValues();
    const headers = data[0];
    
    // Column indices
    const serialCol = headers.indexOf('Ser. No.');
    const lifecycleCol = headers.indexOf('Lifecycle Status');
    const prevStatusCol = headers.indexOf('Previous Status');
    const statusChangedAtCol = headers.indexOf('Status Changed At');
    const statusChangedByCol = headers.indexOf('Status Changed By');
    const recordStatusCol = headers.indexOf('Record Status');
    const recordIdCol = headers.indexOf('Record ID');
    const assetStatusCol = headers.indexOf('Asset Status');
    const currentJobRecordIdCol = headers.indexOf('Current Job Record ID');
    const currentJobNumberCol = headers.indexOf('Current Job Number');
    const assignmentHistoryCol = headers.indexOf('Assignment History');
    const changeLogCol = headers.indexOf('Change Log');
    
    // Validate new status
    if (!Object.keys(LIFECYCLE_TRANSITIONS).includes(newStatus)) {
      return { success: false, message: 'Invalid lifecycle status: ' + newStatus };
    }
    
    // Find active record
    let rowIndex = -1;
    let currentStatus = '';
    let recordId = '';
    
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][serialCol]).trim() === String(serialNo).trim() &&
          data[i][recordStatusCol] === 'Active') {
        rowIndex = i;
        recordId = data[i][recordIdCol];
        currentStatus = data[i][lifecycleCol] || '';
        
        // Fall back to Asset Status if Lifecycle Status not set
        if (!currentStatus) {
          const assetStatus = String(data[i][assetStatusCol] || '').toLowerCase();
          if (assetStatus === 'rental') currentStatus = 'On Rig';
          else if (assetStatus === 'standby') currentStatus = 'Standby';
          else currentStatus = 'Available';
        }
        break;
      }
    }
    
    if (rowIndex === -1) {
      return { success: false, message: 'Active equipment record not found for: ' + serialNo };
    }
    
    // Validate transition
    const validTransitions = LIFECYCLE_TRANSITIONS[currentStatus] || [];
    if (currentStatus !== newStatus && !validTransitions.includes(newStatus)) {
      return { 
        success: false, 
        message: `Invalid transition: Cannot change from "${currentStatus}" to "${newStatus}". Valid options: ${validTransitions.join(', ') || 'None'}` 
      };
    }
    
    // If same status, no update needed
    if (currentStatus === newStatus) {
      return { success: true, message: 'Status unchanged', serialNo: serialNo, status: newStatus };
    }
    
    const userEmail = Session.getActiveUser().getEmail();
    const timestamp = new Date().toISOString();
    
    // Prepare updates
    const updates = [];
    
    // Update Lifecycle Status
    if (lifecycleCol >= 0) {
      updates.push({ row: rowIndex + 1, col: lifecycleCol + 1, value: newStatus });
    }
    
    // Update Previous Status
    if (prevStatusCol >= 0) {
      updates.push({ row: rowIndex + 1, col: prevStatusCol + 1, value: currentStatus });
    }
    
    // Update Status Changed At
    if (statusChangedAtCol >= 0) {
      updates.push({ row: rowIndex + 1, col: statusChangedAtCol + 1, value: timestamp });
    }
    
    // Update Status Changed By
    if (statusChangedByCol >= 0) {
      updates.push({ row: rowIndex + 1, col: statusChangedByCol + 1, value: userEmail });
    }
    
    // Map Lifecycle Status to Asset Status for backwards compatibility
    if (assetStatusCol >= 0) {
      let assetStatus = 'Standby';
      if (newStatus === 'On Rig' || newStatus === 'Mobilizing') assetStatus = 'Rental';
      else if (newStatus === 'Available' || newStatus === 'Demobilizing') assetStatus = 'Standby';
      else if (newStatus === 'In Repair') assetStatus = 'Maintenance';
      else if (newStatus === 'Retired') assetStatus = 'Disposed';
      updates.push({ row: rowIndex + 1, col: assetStatusCol + 1, value: assetStatus });
    }
    
    // If releasing from job (Demobilizing or Available from On Rig), clear job reference
    if ((newStatus === 'Available' || newStatus === 'Demobilizing') && 
        (currentStatus === 'On Rig' || currentStatus === 'Standby')) {
      
      // Update assignment history before clearing
      if (assignmentHistoryCol >= 0) {
        let history = [];
        try {
          const historyStr = data[rowIndex][assignmentHistoryCol];
          if (historyStr) history = JSON.parse(historyStr);
        } catch (e) {}
        
        // Mark last assignment as completed
        if (history.length > 0 && history[history.length - 1].status === 'Active') {
          history[history.length - 1].status = 'Completed';
          history[history.length - 1].endDate = timestamp;
          history[history.length - 1].releasedBy = userEmail;
          updates.push({ row: rowIndex + 1, col: assignmentHistoryCol + 1, value: JSON.stringify(history) });
        }
      }
      
      // Clear current job references
      if (currentJobRecordIdCol >= 0) {
        updates.push({ row: rowIndex + 1, col: currentJobRecordIdCol + 1, value: '' });
      }
      if (currentJobNumberCol >= 0) {
        updates.push({ row: rowIndex + 1, col: currentJobNumberCol + 1, value: '' });
      }
    }
    
    // Update Change Log
    if (changeLogCol >= 0) {
      const existingLog = data[rowIndex][changeLogCol] || '';
      const newLogEntry = `[${timestamp}] ${userEmail}: Status changed from "${currentStatus}" to "${newStatus}"${options.reason ? ` - Reason: ${options.reason}` : ''}`;
      updates.push({ row: rowIndex + 1, col: changeLogCol + 1, value: newLogEntry + '\n' + existingLog });
    }
    
    // Apply all updates
    updates.forEach(u => {
      invSheet.getRange(u.row, u.col).setValue(u.value);
    });
    
    SpreadsheetApp.flush();
    
    Logger.log('✅ Lifecycle status updated successfully');
    Logger.log('  From: ' + currentStatus);
    Logger.log('  To: ' + newStatus);
    
    return {
      success: true,
      serialNo: serialNo,
      previousStatus: currentStatus,
      newStatus: newStatus,
      updatedAt: timestamp,
      updatedBy: userEmail
    };
    
  } catch (error) {
    Logger.log('❌ Error in updateEquipmentLifecycleStatus: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Transfer Equipment to a Different Job
 * @param {string} serialNo - Equipment serial number
 * @param {string} targetJobRecordId - Target job's Record ID
 * @param {Object} transferData - Transfer details (dailyRate, reason, etc.)
 * @returns {Object} Result of the transfer
 */
function transferEquipmentToJob(serialNo, targetJobRecordId, transferData = {}) {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('🔄 transferEquipmentToJob');
  Logger.log('Serial: ' + serialNo);
  Logger.log('Target Job: ' + targetJobRecordId);
  Logger.log('Transfer Data: ' + JSON.stringify(transferData));
  Logger.log('═══════════════════════════════════════════════════════════');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    
    const invData = invSheet.getDataRange().getValues();
    const invHeaders = invData[0];
    const opsData = opsSheet.getDataRange().getValues();
    const opsHeaders = opsData[0];
    
    // Inventory column indices
    const serialCol = invHeaders.indexOf('Ser. No.');
    const lifecycleCol = invHeaders.indexOf('Lifecycle Status');
    const recordStatusCol = invHeaders.indexOf('Record Status');
    const currentJobRecordIdCol = invHeaders.indexOf('Current Job Record ID');
    const currentJobNumberCol = invHeaders.indexOf('Current Job Number');
    const currentProjectIdCol = invHeaders.indexOf('Current Project ID');
    const currentProjectNameCol = invHeaders.indexOf('Current Project Name');
    const assignmentStartCol = invHeaders.indexOf('Assignment Start Date');
    const assignmentHistoryCol = invHeaders.indexOf('Assignment History');
    const dailyRateCol = invHeaders.indexOf('Daily Rental Rate (USD)');
    const leaseToCol = invHeaders.indexOf('Lease To');
    const currentRigCol = invHeaders.indexOf('Current Rig');
    const changeLogCol = invHeaders.indexOf('Change Log');
    
    // Field_Ops column indices
    const opsRecordIdCol = opsHeaders.indexOf('Record ID');
    const opsJobNumberCol = opsHeaders.indexOf('Job Number');
    const opsClientCol = opsHeaders.indexOf('Client');
    const opsRigCol = opsHeaders.indexOf('Rig Name');
    const opsProjectIdCol = opsHeaders.indexOf('Project ID');
    const opsProjectNameCol = opsHeaders.indexOf('Project Name');
    const opsEquipListCol = opsHeaders.indexOf('Equipment List');
    const opsEquipLogCol = opsHeaders.indexOf('Equipment Assignment Log');
    const opsRecordStatusCol = opsHeaders.indexOf('Record Status');
    
    // Find equipment record
    let invRowIndex = -1;
    let currentJobId = '';
    let currentLifecycle = '';
    
    for (let i = 1; i < invData.length; i++) {
      if (String(invData[i][serialCol]).trim() === String(serialNo).trim() &&
          invData[i][recordStatusCol] === 'Active') {
        invRowIndex = i;
        currentJobId = invData[i][currentJobRecordIdCol] || '';
        currentLifecycle = invData[i][lifecycleCol] || 'Available';
        break;
      }
    }
    
    if (invRowIndex === -1) {
      return { success: false, message: 'Equipment not found: ' + serialNo };
    }
    
    // Find target job
    let targetJobRow = -1;
    let targetJobData = null;
    
    for (let i = 1; i < opsData.length; i++) {
      if (String(opsData[i][opsRecordIdCol]).toLowerCase() === String(targetJobRecordId).toLowerCase() &&
          opsData[i][opsRecordStatusCol] === 'Active') {
        targetJobRow = i;
        targetJobData = {
          recordId: opsData[i][opsRecordIdCol],
          jobNumber: opsData[i][opsJobNumberCol],
          client: opsData[i][opsClientCol],
          rigName: opsData[i][opsRigCol],
          projectId: opsData[i][opsProjectIdCol] || '',
          projectName: opsData[i][opsProjectNameCol] || '',
          equipmentList: opsData[i][opsEquipListCol] || '',
          equipmentLog: opsData[i][opsEquipLogCol] || '{}'
        };
        break;
      }
    }
    
    if (!targetJobData) {
      return { success: false, message: 'Target job not found: ' + targetJobRecordId };
    }
    
    const userEmail = Session.getActiveUser().getEmail();
    const timestamp = new Date().toISOString();
    const dailyRate = parseFloat(transferData.dailyRate) || 0;
    
    // ═══════════════════════════════════════════════════════════
    // UPDATE INVENTORY
    // ═══════════════════════════════════════════════════════════
    
    // Update assignment history - close old assignment, add new one
    let history = [];
    try {
      const historyStr = invData[invRowIndex][assignmentHistoryCol];
      if (historyStr) history = JSON.parse(historyStr);
    } catch (e) {}
    
    // Close previous assignment if exists
    if (history.length > 0 && history[history.length - 1].status === 'Active') {
      history[history.length - 1].status = 'Transferred';
      history[history.length - 1].endDate = timestamp;
      history[history.length - 1].transferredTo = targetJobData.jobNumber;
    }
    
    // Add new assignment
    history.push({
      jobRecordId: targetJobData.recordId,
      jobNumber: targetJobData.jobNumber,
      projectId: targetJobData.projectId,
      client: targetJobData.client,
      startDate: timestamp,
      endDate: '',
      dailyRate: dailyRate,
      status: 'Active',
      assignedBy: userEmail,
      reason: transferData.reason || 'Transfer'
    });
    
    // Update inventory columns
    const invUpdates = [
      { col: lifecycleCol, value: 'On Rig' },
      { col: currentJobRecordIdCol, value: targetJobData.recordId },
      { col: currentJobNumberCol, value: targetJobData.jobNumber },
      { col: assignmentStartCol, value: timestamp },
      { col: assignmentHistoryCol, value: JSON.stringify(history) },
      { col: dailyRateCol, value: dailyRate },
      { col: leaseToCol, value: targetJobData.client },
      { col: currentRigCol, value: targetJobData.rigName }
    ];
    
    if (currentProjectIdCol >= 0) {
      invUpdates.push({ col: currentProjectIdCol, value: targetJobData.projectId });
    }
    if (currentProjectNameCol >= 0) {
      invUpdates.push({ col: currentProjectNameCol, value: targetJobData.projectName });
    }
    
    // Update change log
    if (changeLogCol >= 0) {
      const existingLog = invData[invRowIndex][changeLogCol] || '';
      const newLogEntry = `[${timestamp}] ${userEmail}: Transferred to ${targetJobData.jobNumber} (${targetJobData.client})`;
      invUpdates.push({ col: changeLogCol, value: newLogEntry + '\n' + existingLog });
    }
    
    invUpdates.forEach(u => {
      if (u.col >= 0) {
        invSheet.getRange(invRowIndex + 1, u.col + 1).setValue(u.value);
      }
    });
    
    // ═══════════════════════════════════════════════════════════
    // UPDATE TARGET JOB - Add equipment to list
    // ═══════════════════════════════════════════════════════════
    
    // Update Equipment List
    let equipList = targetJobData.equipmentList ? targetJobData.equipmentList.split(',').map(s => s.trim()).filter(s => s) : [];
    if (!equipList.includes(serialNo)) {
      equipList.push(serialNo);
      opsSheet.getRange(targetJobRow + 1, opsEquipListCol + 1).setValue(equipList.join(', '));
    }
    
    // Update Equipment Assignment Log
    let equipLog = {};
    try {
      if (targetJobData.equipmentLog && targetJobData.equipmentLog !== '{}') {
        equipLog = JSON.parse(targetJobData.equipmentLog);
      }
    } catch (e) {}
    
    equipLog[serialNo] = {
      dailyRate: dailyRate,
      assignedAt: timestamp,
      assignedBy: userEmail,
      reason: transferData.reason || 'Transfer'
    };
    
    opsSheet.getRange(targetJobRow + 1, opsEquipLogCol + 1).setValue(JSON.stringify(equipLog));
    
    // ═══════════════════════════════════════════════════════════
    // UPDATE SOURCE JOB - Remove equipment if from another job
    // ═══════════════════════════════════════════════════════════
    
    if (currentJobId && currentJobId !== targetJobRecordId) {
      for (let i = 1; i < opsData.length; i++) {
        if (String(opsData[i][opsRecordIdCol]).toLowerCase() === String(currentJobId).toLowerCase() &&
            opsData[i][opsRecordStatusCol] === 'Active') {
          
          // Remove from equipment list
          let sourceEquipList = String(opsData[i][opsEquipListCol] || '').split(',').map(s => s.trim()).filter(s => s);
          sourceEquipList = sourceEquipList.filter(s => s !== serialNo);
          opsSheet.getRange(i + 1, opsEquipListCol + 1).setValue(sourceEquipList.join(', '));
          
          // Update assignment log to mark as transferred
          let sourceLog = {};
          try {
            if (opsData[i][opsEquipLogCol]) sourceLog = JSON.parse(opsData[i][opsEquipLogCol]);
          } catch (e) {}
          
          if (sourceLog[serialNo]) {
            sourceLog[serialNo].transferredAt = timestamp;
            sourceLog[serialNo].transferredTo = targetJobData.jobNumber;
            sourceLog[serialNo].status = 'Transferred';
            opsSheet.getRange(i + 1, opsEquipLogCol + 1).setValue(JSON.stringify(sourceLog));
          }
          
          break;
        }
      }
    }
    
    SpreadsheetApp.flush();
    
    Logger.log('✅ Equipment transferred successfully');
    
    return {
      success: true,
      serialNo: serialNo,
      targetJob: targetJobData.jobNumber,
      client: targetJobData.client,
      dailyRate: dailyRate,
      transferredAt: timestamp,
      transferredBy: userEmail
    };
    
  } catch (error) {
    Logger.log('❌ Error in transferEquipmentToJob: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Release Equipment from Job (return to Available)
 * @param {string} serialNo - Equipment serial number
 * @param {Object} releaseData - Release details (reason, finalRevenue, etc.)
 * @returns {Object} Result of the release
 */
function releaseEquipmentFromJob(serialNo, releaseData = {}) {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('📤 releaseEquipmentFromJob');
  Logger.log('Serial: ' + serialNo);
  Logger.log('Release Data: ' + JSON.stringify(releaseData));
  Logger.log('═══════════════════════════════════════════════════════════');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    
    const invData = invSheet.getDataRange().getValues();
    const invHeaders = invData[0];
    
    // Find column indices
    const serialCol = invHeaders.indexOf('Ser. No.');
    const lifecycleCol = invHeaders.indexOf('Lifecycle Status');
    const recordStatusCol = invHeaders.indexOf('Record Status');
    const currentJobRecordIdCol = invHeaders.indexOf('Current Job Record ID');
    const currentJobNumberCol = invHeaders.indexOf('Current Job Number');
    const currentProjectIdCol = invHeaders.indexOf('Current Project ID');
    const currentProjectNameCol = invHeaders.indexOf('Current Project Name');
    const assignmentHistoryCol = invHeaders.indexOf('Assignment History');
    const totalJobsCol = invHeaders.indexOf('Total Jobs Assigned');
    const totalDaysCol = invHeaders.indexOf('Total Days On Rental');
    const lifetimeRevenueCol = invHeaders.indexOf('Lifetime Revenue (USD)');
    const lastActiveDateCol = invHeaders.indexOf('Last Active Date');
    const leaseActiveCol = invHeaders.indexOf('Lease Active');
    const assetStatusCol = invHeaders.indexOf('Asset Status');
    const changeLogCol = invHeaders.indexOf('Change Log');
    const dailyRateCol = invHeaders.indexOf('Daily Rental Rate (USD)');
    
    // Find equipment
    let invRowIndex = -1;
    let currentJobId = '';
    let currentJobNumber = '';
    let dailyRate = 0;
    
    for (let i = 1; i < invData.length; i++) {
      if (String(invData[i][serialCol]).trim() === String(serialNo).trim() &&
          invData[i][recordStatusCol] === 'Active') {
        invRowIndex = i;
        currentJobId = invData[i][currentJobRecordIdCol] || '';
        currentJobNumber = invData[i][currentJobNumberCol] || '';
        dailyRate = parseFloat(invData[i][dailyRateCol]) || 0;
        break;
      }
    }
    
    if (invRowIndex === -1) {
      return { success: false, message: 'Equipment not found: ' + serialNo };
    }
    
    const userEmail = Session.getActiveUser().getEmail();
    const timestamp = new Date().toISOString();
    
    // Update assignment history
    let history = [];
    let totalRevenue = 0;
    let totalDays = 0;
    
    try {
      const historyStr = invData[invRowIndex][assignmentHistoryCol];
      if (historyStr) history = JSON.parse(historyStr);
    } catch (e) {}
    
    // Close current assignment
    if (history.length > 0 && history[history.length - 1].status === 'Active') {
      const lastAssignment = history[history.length - 1];
      lastAssignment.status = 'Completed';
      lastAssignment.endDate = timestamp;
      lastAssignment.releasedBy = userEmail;
      lastAssignment.releaseReason = releaseData.reason || '';
      
      // Calculate days and revenue for this assignment
      if (lastAssignment.startDate) {
        const start = new Date(lastAssignment.startDate);
        const end = new Date(timestamp);
        const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
        lastAssignment.totalDays = days;
        lastAssignment.totalRevenue = days * (lastAssignment.dailyRate || dailyRate);
      }
    }
    
    // Calculate lifetime totals
    history.forEach(h => {
      totalDays += h.totalDays || 0;
      totalRevenue += h.totalRevenue || 0;
    });
    
    // Update inventory
    const invUpdates = [
      { col: lifecycleCol, value: 'Available' },
      { col: currentJobRecordIdCol, value: '' },
      { col: currentJobNumberCol, value: '' },
      { col: assignmentHistoryCol, value: JSON.stringify(history) },
      { col: leaseActiveCol, value: 'No' },
      { col: assetStatusCol, value: 'Standby' },
      { col: lastActiveDateCol, value: timestamp },
      { col: totalJobsCol, value: history.length },
      { col: totalDaysCol, value: totalDays },
      { col: lifetimeRevenueCol, value: totalRevenue }
    ];
    
    if (currentProjectIdCol >= 0) {
      invUpdates.push({ col: currentProjectIdCol, value: '' });
    }
    if (currentProjectNameCol >= 0) {
      invUpdates.push({ col: currentProjectNameCol, value: '' });
    }
    
    // Update change log
    if (changeLogCol >= 0) {
      const existingLog = invData[invRowIndex][changeLogCol] || '';
      const newLogEntry = `[${timestamp}] ${userEmail}: Released from ${currentJobNumber}${releaseData.reason ? ' - ' + releaseData.reason : ''}`;
      invUpdates.push({ col: changeLogCol, value: newLogEntry + '\n' + existingLog });
    }
    
    invUpdates.forEach(u => {
      if (u.col >= 0) {
        invSheet.getRange(invRowIndex + 1, u.col + 1).setValue(u.value);
      }
    });
    
    // Remove from job's equipment list
    if (currentJobId) {
      const opsData = opsSheet.getDataRange().getValues();
      const opsHeaders = opsData[0];
      const opsRecordIdCol = opsHeaders.indexOf('Record ID');
      const opsEquipListCol = opsHeaders.indexOf('Equipment List');
      const opsEquipLogCol = opsHeaders.indexOf('Equipment Assignment Log');
      const opsRecordStatusCol = opsHeaders.indexOf('Record Status');
      
      for (let i = 1; i < opsData.length; i++) {
        if (String(opsData[i][opsRecordIdCol]).toLowerCase() === String(currentJobId).toLowerCase() &&
            opsData[i][opsRecordStatusCol] === 'Active') {
          
          // Remove from list
          let equipList = String(opsData[i][opsEquipListCol] || '').split(',').map(s => s.trim()).filter(s => s && s !== serialNo);
          opsSheet.getRange(i + 1, opsEquipListCol + 1).setValue(equipList.join(', '));
          
          // Update log
          let equipLog = {};
          try {
            if (opsData[i][opsEquipLogCol]) equipLog = JSON.parse(opsData[i][opsEquipLogCol]);
          } catch (e) {}
          
          if (equipLog[serialNo]) {
            equipLog[serialNo].releasedAt = timestamp;
            equipLog[serialNo].releasedBy = userEmail;
            equipLog[serialNo].status = 'Released';
            opsSheet.getRange(i + 1, opsEquipLogCol + 1).setValue(JSON.stringify(equipLog));
          }
          
          break;
        }
      }
    }
    
    SpreadsheetApp.flush();
    
    Logger.log('✅ Equipment released successfully');
    
    return {
      success: true,
      serialNo: serialNo,
      previousJob: currentJobNumber,
      releasedAt: timestamp,
      releasedBy: userEmail,
      lifetimeStats: {
        totalJobs: history.length,
        totalDays: totalDays,
        totalRevenue: totalRevenue
      }
    };
    
  } catch (error) {
    Logger.log('❌ Error in releaseEquipmentFromJob: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Close Job - Release all equipment and mark job as completed
 * @param {string} jobRecordId - Job's Record ID
 * @param {Object} closureData - Closure details (completionDate, finalRemarks, etc.)
 * @returns {Object} Result of the closure
 */
function closeJob(jobRecordId, closureData = {}) {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('🏁 closeJob');
  Logger.log('Job Record ID: ' + jobRecordId);
  Logger.log('Closure Data: ' + JSON.stringify(closureData));
  Logger.log('═══════════════════════════════════════════════════════════');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    
    const opsData = opsSheet.getDataRange().getValues();
    const opsHeaders = opsData[0];
    
    // Find column indices
    const recordIdCol = opsHeaders.indexOf('Record ID');
    const jobNumberCol = opsHeaders.indexOf('Job Number');
    const equipListCol = opsHeaders.indexOf('Equipment List');
    const projectStatusCol = opsHeaders.indexOf('Project Status');
    const jobStatusCol = opsHeaders.indexOf('Job Status');
    const completionCol = opsHeaders.indexOf('Completion %');
    const endDateCol = opsHeaders.indexOf('End Date');
    const remarksCol = opsHeaders.indexOf('Overall Remarks');
    const recordStatusCol = opsHeaders.indexOf('Record Status');
    const changeLogCol = opsHeaders.indexOf('Change Log');
    
    // Find job
    let jobRowIndex = -1;
    let jobData = null;
    
    for (let i = 1; i < opsData.length; i++) {
      if (String(opsData[i][recordIdCol]).toLowerCase() === String(jobRecordId).toLowerCase() &&
          opsData[i][recordStatusCol] === 'Active') {
        jobRowIndex = i;
        jobData = {
          jobNumber: opsData[i][jobNumberCol],
          equipmentList: opsData[i][equipListCol] || ''
        };
        break;
      }
    }
    
    if (!jobData) {
      return { success: false, message: 'Job not found: ' + jobRecordId };
    }
    
    const userEmail = Session.getActiveUser().getEmail();
    const timestamp = new Date().toISOString();
    
    // Get equipment list
    const equipmentSerials = jobData.equipmentList 
      ? jobData.equipmentList.split(',').map(s => s.trim()).filter(s => s)
      : [];
    
    Logger.log('📦 Releasing ' + equipmentSerials.length + ' equipment items');
    
    // Release all equipment
    const releaseResults = [];
    for (const serial of equipmentSerials) {
      const result = releaseEquipmentFromJob(serial, { 
        reason: 'Job closure: ' + jobData.jobNumber 
      });
      releaseResults.push({ serial, result });
      Logger.log('  ' + serial + ': ' + (result.success ? '✅' : '❌'));
    }
    
    // Update job status
    const jobUpdates = [];
    
    if (projectStatusCol >= 0) {
      jobUpdates.push({ col: projectStatusCol, value: 'Completed' });
    }
    
    if (jobStatusCol >= 0) {
      jobUpdates.push({ col: jobStatusCol, value: 'Completed' });
    }
    
    if (completionCol >= 0) {
      jobUpdates.push({ col: completionCol, value: 100 });
    }
    
    if (endDateCol >= 0 && closureData.completionDate) {
      jobUpdates.push({ col: endDateCol, value: closureData.completionDate });
    }
    
    if (remarksCol >= 0 && closureData.finalRemarks) {
      const existingRemarks = opsData[jobRowIndex][remarksCol] || '';
      const newRemarks = closureData.finalRemarks + (existingRemarks ? '\n---\n' + existingRemarks : '');
      jobUpdates.push({ col: remarksCol, value: newRemarks });
    }
    
    // Update change log
    if (changeLogCol >= 0) {
      const existingLog = opsData[jobRowIndex][changeLogCol] || '';
      const newLogEntry = `[${timestamp}] ${userEmail}: Job closed. Released ${equipmentSerials.length} equipment items.`;
      jobUpdates.push({ col: changeLogCol, value: newLogEntry + '\n' + existingLog });
    }
    
    // Clear equipment list (all released)
    if (equipListCol >= 0) {
      jobUpdates.push({ col: equipListCol, value: '' });
    }
    
    // Apply updates
    jobUpdates.forEach(u => {
      if (u.col >= 0) {
        opsSheet.getRange(jobRowIndex + 1, u.col + 1).setValue(u.value);
      }
    });
    
    SpreadsheetApp.flush();
    
    Logger.log('✅ Job closed successfully');
    
    return {
      success: true,
      jobNumber: jobData.jobNumber,
      equipmentReleased: equipmentSerials.length,
      releaseResults: releaseResults,
      closedAt: timestamp,
      closedBy: userEmail
    };
    
  } catch (error) {
    Logger.log('❌ Error in closeJob: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Get Equipment Assignment History
 * @param {string} serialNo - Equipment serial number
 * @returns {Object} Assignment history and statistics
 */
function getEquipmentAssignmentHistory(serialNo) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    const data = invSheet.getDataRange().getValues();
    const headers = data[0];
    
    const serialCol = headers.indexOf('Ser. No.');
    const historyCol = headers.indexOf('Assignment History');
    const recordStatusCol = headers.indexOf('Record Status');
    const lifecycleCol = headers.indexOf('Lifecycle Status');
    const categoryCol = headers.indexOf('Asset Category');
    const modelCol = headers.indexOf('Model');
    const totalJobsCol = headers.indexOf('Total Jobs Assigned');
    const totalDaysCol = headers.indexOf('Total Days On Rental');
    const lifetimeRevenueCol = headers.indexOf('Lifetime Revenue (USD)');
    
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][serialCol]).trim() === String(serialNo).trim() &&
          data[i][recordStatusCol] === 'Active') {
        
        let history = [];
        try {
          const historyStr = data[i][historyCol];
          if (historyStr) history = JSON.parse(historyStr);
        } catch (e) {}
        
        return {
          success: true,
          serialNo: serialNo,
          category: data[i][categoryCol] || '',
          model: data[i][modelCol] || '',
          currentStatus: data[i][lifecycleCol] || 'Unknown',
          history: history,
          statistics: {
            totalJobs: data[i][totalJobsCol] || history.length,
            totalDays: data[i][totalDaysCol] || 0,
            lifetimeRevenue: data[i][lifetimeRevenueCol] || 0
          }
        };
      }
    }
    
    return { success: false, message: 'Equipment not found: ' + serialNo };
    
  } catch (error) {
    Logger.log('❌ Error in getEquipmentAssignmentHistory: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Get Active Jobs for Equipment Assignment dropdown
 * @param {string} countryFilter - Optional country filter
 * @returns {Object} List of active jobs
 */
function getActiveJobsForTransfer(countryFilter) {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    const data = opsSheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdCol = headers.indexOf('Record ID');
    const jobNumberCol = headers.indexOf('Job Number');
    const clientCol = headers.indexOf('Client');
    const rigCol = headers.indexOf('Rig Name');
    const countryCol = headers.indexOf('Country');
    const projectStatusCol = headers.indexOf('Project Status');
    const jobStatusCol = headers.indexOf('Job Status');
    const recordStatusCol = headers.indexOf('Record Status');
    const projectIdCol = headers.indexOf('Project ID');
    const projectNameCol = headers.indexOf('Project Name');
    
    const jobs = [];
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][recordStatusCol] !== 'Active') continue;
      
      // Skip completed jobs
      const projectStatus = String(data[i][projectStatusCol] || '').toLowerCase();
      const jobStatus = String(data[i][jobStatusCol] || '').toLowerCase();
      if (projectStatus === 'completed' || jobStatus === 'completed') continue;
      
      // Apply country filter if provided
      if (countryFilter && data[i][countryCol] !== countryFilter) continue;
      
      jobs.push({
        recordId: data[i][recordIdCol],
        jobNumber: data[i][jobNumberCol] || 'N/A',
        client: data[i][clientCol] || '',
        rigName: data[i][rigCol] || '',
        country: data[i][countryCol] || '',
        projectId: data[i][projectIdCol] || '',
        projectName: data[i][projectNameCol] || '',
        status: jobStatus || projectStatus || 'Active'
      });
    }
    
    // Sort by job number
    jobs.sort((a, b) => (a.jobNumber || '').localeCompare(b.jobNumber || ''));
    
    return {
      success: true,
      jobs: jobs,
      count: jobs.length
    };
    
  } catch (error) {
    Logger.log('❌ Error in getActiveJobsForTransfer: ' + error.toString());
    return { success: false, message: error.message, jobs: [] };
  }
}

/**
 * Get Job Equipment Summary for closure review
 * @param {string} jobRecordId - Job's Record ID
 * @returns {Object} Equipment and financial summary
 */
function getJobClosureSummary(jobRecordId) {
  try {
    // Reuse existing function
    const equipData = getEquipmentAndPersonnelForJob(jobRecordId);
    
    if (!equipData.success) {
      return equipData;
    }
    
    return {
      success: true,
      jobNumber: equipData.jobNumber,
      client: equipData.client,
      equipment: equipData.equipment,
      equipmentCount: equipData.equipmentCount,
      equipmentRevenue: equipData.equipmentRevenue,
      personnel: equipData.personnel,
      personnelCount: equipData.personnelCount,
      personnelCost: equipData.personnelCost,
      netMargin: equipData.netMargin,
      marginPercent: equipData.marginPercent
    };
    
  } catch (error) {
    Logger.log('❌ Error in getJobClosureSummary: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Bulk Update Equipment Status (for job closure or mass update)
 * @param {Array} serialNumbers - Array of serial numbers
 * @param {string} newStatus - New lifecycle status
 * @param {Object} options - Additional options
 * @returns {Object} Results of bulk update
 */
function bulkUpdateEquipmentStatus(serialNumbers, newStatus, options = {}) {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('📦 bulkUpdateEquipmentStatus');
  Logger.log('Equipment count: ' + serialNumbers.length);
  Logger.log('New Status: ' + newStatus);
  Logger.log('═══════════════════════════════════════════════════════════');
  
  const results = [];
  let successCount = 0;
  let failCount = 0;
  
  for (const serial of serialNumbers) {
    const result = updateEquipmentLifecycleStatus(serial, newStatus, options);
    results.push({ serialNo: serial, ...result });
    
    if (result.success) successCount++;
    else failCount++;
  }
  
  return {
    success: failCount === 0,
    totalProcessed: serialNumbers.length,
    successCount: successCount,
    failCount: failCount,
    results: results
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// TEST FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

function testGetValidTransitions() {
  const result = getValidLifecycleTransitions('1054');
  Logger.log(JSON.stringify(result, null, 2));
}

function testGetActiveJobs() {
  const result = getActiveJobsForTransfer();
  Logger.log(JSON.stringify(result, null, 2));
}

function testGetEquipmentHistory() {
  const result = getEquipmentAssignmentHistory('1054');
  Logger.log(JSON.stringify(result, null, 2));
}

Logger.log('✅ Equipment Lifecycle Management Module - LOADED');