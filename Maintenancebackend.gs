/**
 * MAINTENANCE MODULE BACKEND FUNCTIONS
 * Handles all maintenance-related operations
 * Version: 1.0
 * Created: January 2026
 */

// ==================== MAINTENANCE DASHBOARD ====================

/**
 * Get maintenance dashboard statistics
 */
function getMaintenanceDashboard() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const maintenanceSheet = ss.getSheetByName('Maintenance_History');
    
    if (!maintenanceSheet) {
      return {
        scheduled: 0,
        inProgress: 0,
        overdue: 0,
        completed: 0,
        totalCost: 0,
        totalDowntime: 0,
        upcoming: []
      };
    }

    const data = maintenanceSheet.getDataRange().getValues();
    const headers = data[0];
    const records = data.slice(1);
    
    // Get column indices
    const statusCol = headers.indexOf('Status');
    const dateCol = headers.indexOf('Maintenance Date');
    const costCol = headers.indexOf('Cost (USD)');
    const downtimeCol = headers.indexOf('Downtime Hours');
    const completedCol = headers.indexOf('Completed At');
    
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    
    let stats = {
      scheduled: 0,
      inProgress: 0,
      overdue: 0,
      completed: 0,
      totalCost: 0,
      totalDowntime: 0,
      upcoming: []
    };
    
    records.forEach((row, index) => {
      if (!row[0]) return; // Skip empty rows
      
      const status = row[statusCol] || '';
      const maintenanceDate = new Date(row[dateCol]);
      const cost = parseFloat(row[costCol]) || 0;
      const downtime = parseFloat(row[downtimeCol]) || 0;
      const completedAt = row[completedCol] ? new Date(row[completedCol]) : null;
      
      // Count by status
      if (status === 'Scheduled') {
        stats.scheduled++;
        
        // Check if overdue
        if (maintenanceDate < today) {
          stats.overdue++;
        } else {
          // Add to upcoming if within next 30 days
          const daysUntil = Math.ceil((maintenanceDate - today) / (1000 * 60 * 60 * 24));
          if (daysUntil <= 30) {
            stats.upcoming.push(rowToMaintenanceObject(row, headers));
          }
        }
      } else if (status === 'In Progress') {
        stats.inProgress++;
      } else if (status === 'Completed' && completedAt >= firstDayOfMonth) {
        stats.completed++;
        stats.totalCost += cost;
        stats.totalDowntime += downtime;
      }
    });
    
    // Sort upcoming by date
    stats.upcoming.sort((a, b) => new Date(a.maintenanceDate) - new Date(b.maintenanceDate));
    
    return stats;
  } catch (error) {
    Logger.log('Error in getMaintenanceDashboard: ' + error.toString());
    throw error;
  }
}

// ==================== WORK ORDERS ====================

/**
 * Get all work orders
 */
function getAllWorkOrders() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const maintenanceSheet = ss.getSheetByName('Maintenance_History');
    
    if (!maintenanceSheet) {
      return [];
    }

    const data = maintenanceSheet.getDataRange().getValues();
    const headers = data[0];
    const records = data.slice(1);
    
    const workOrders = records
      .filter(row => row[0]) // Filter empty rows
      .map(row => rowToMaintenanceObject(row, headers))
      .sort((a, b) => new Date(b.maintenanceDate) - new Date(a.maintenanceDate)); // Sort by date desc
    
    return workOrders;
  } catch (error) {
    Logger.log('Error in getAllWorkOrders: ' + error.toString());
    throw error;
  }
}

/**
 * Create new work order
 */
function createWorkOrder(formData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let maintenanceSheet = ss.getSheetByName('Maintenance_History');
    
    // Create sheet if it doesn't exist
    if (!maintenanceSheet) {
      createNewSheets(); // Create all new sheets
      maintenanceSheet = ss.getSheetByName('Maintenance_History');
    }
    
    const user = Session.getActiveUser().getEmail();
    const timestamp = new Date().toISOString();
    const maintenanceId = 'MNT-' + Utilities.getUuid().substring(0, 8).toUpperCase();
    const workOrderNumber = 'WO-' + new Date().getFullYear() + '-' + 
                            String(maintenanceSheet.getLastRow()).padStart(5, '0');
    
    // Get inventory sheet to fetch equipment description
    const inventorySheet = ss.getSheetByName('Inventory');
    let equipmentDescription = '';
    
    if (inventorySheet) {
      const invData = inventorySheet.getDataRange().getValues();
      const invHeaders = invData[0];
      const serialCol = invHeaders.indexOf('Ser. No.');
      const descCol = invHeaders.indexOf('Asset Description');
      
      for (let i = 1; i < invData.length; i++) {
        if (invData[i][serialCol] === formData.equipmentSerial) {
          equipmentDescription = invData[i][descCol] || '';
          break;
        }
      }
    }
    
    // Prepare row data
    const rowData = [
      maintenanceId,
      workOrderNumber,
      formData.equipmentSerial,
      equipmentDescription,
      formData.jobNumber || '',
      formData.maintenanceDate,
      formData.maintenanceType,
      'Scheduled', // Initial status
      formData.priority,
      formData.description,
      formData.downtime || 0,
      formData.cost || 0,
      0, // Labor Cost
      0, // Parts Cost
      '', // Parts Replaced
      formData.technician || '',
      '', // Supervisor
      calculateNextServiceDue(formData.maintenanceDate, formData.maintenanceType),
      getServiceInterval(formData.maintenanceType),
      '', // Images
      '', // Documents
      '', // Before Photos
      '', // After Photos
      '', // Completion Notes
      formData.country || '',
      formData.location || '',
      timestamp,
      user,
      '', // Completed At
      '', // Completed By
      '', // Approved By
      ''  // Approved At
    ];
    
    // Append row
    maintenanceSheet.appendRow(rowData);
    
    // Send notification email
    sendMaintenanceNotification(workOrderNumber, formData);
    
    return {
      success: true,
      maintenanceId: maintenanceId,
      workOrderNumber: workOrderNumber
    };
  } catch (error) {
    Logger.log('Error in createWorkOrder: ' + error.toString());
    throw error;
  }
}

/**
 * Update work order status
 */
function updateWorkOrderStatus(maintenanceId, newStatus) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const maintenanceSheet = ss.getSheetByName('Maintenance_History');
    
    if (!maintenanceSheet) {
      throw new Error('Maintenance sheet not found');
    }

    const data = maintenanceSheet.getDataRange().getValues();
    const headers = data[0];
    const statusCol = headers.indexOf('Status');
    const idCol = headers.indexOf('Maintenance ID');
    const completedAtCol = headers.indexOf('Completed At');
    const completedByCol = headers.indexOf('Completed By');
    
    const user = Session.getActiveUser().getEmail();
    const timestamp = new Date().toISOString();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][idCol] === maintenanceId) {
        // Update status
        maintenanceSheet.getRange(i + 1, statusCol + 1).setValue(newStatus);
        
        // If completed, set completion timestamp
        if (newStatus === 'Completed') {
          maintenanceSheet.getRange(i + 1, completedAtCol + 1).setValue(timestamp);
          maintenanceSheet.getRange(i + 1, completedByCol + 1).setValue(user);
        }
        
        return { success: true };
      }
    }
    
    throw new Error('Work order not found');
  } catch (error) {
    Logger.log('Error in updateWorkOrderStatus: ' + error.toString());
    throw error;
  }
}

// ==================== MAINTENANCE HISTORY ====================

/**
 * Get completed maintenance history
 */
function getMaintenanceHistory() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const maintenanceSheet = ss.getSheetByName('Maintenance_History');
    
    if (!maintenanceSheet) {
      return [];
    }

    const data = maintenanceSheet.getDataRange().getValues();
    const headers = data[0];
    const records = data.slice(1);
    
    const statusCol = headers.indexOf('Status');
    
    const history = records
      .filter(row => row[0] && row[statusCol] === 'Completed') // Only completed
      .map(row => rowToMaintenanceObject(row, headers))
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt)); // Sort by completion date desc
    
    return history;
  } catch (error) {
    Logger.log('Error in getMaintenanceHistory: ' + error.toString());
    throw error;
  }
}

// ==================== MAINTENANCE ALERTS ====================

/**
 * Send maintenance alerts for overdue items
 */
function sendMaintenanceAlerts() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const maintenanceSheet = ss.getSheetByName('Maintenance_History');
    
    if (!maintenanceSheet) {
      return { success: false, message: 'Maintenance sheet not found' };
    }

    const data = maintenanceSheet.getDataRange().getValues();
    const headers = data[0];
    const records = data.slice(1);
    
    const statusCol = headers.indexOf('Status');
    const dateCol = headers.indexOf('Maintenance Date');
    const equipmentCol = headers.indexOf('Equipment Serial No');
    const typeCol = headers.indexOf('Maintenance Type');
    const priorityCol = headers.indexOf('Priority');
    const woCol = headers.indexOf('Work Order Number');
    
    const today = new Date();
    let overdueCount = 0;
    let alertsSent = 0;
    const overdueItems = [];
    
    records.forEach(row => {
      if (!row[0]) return;
      
      const status = row[statusCol];
      const maintenanceDate = new Date(row[dateCol]);
      
      if (status === 'Scheduled' && maintenanceDate < today) {
        overdueCount++;
        overdueItems.push({
          workOrderNumber: row[woCol],
          equipment: row[equipmentCol],
          type: row[typeCol],
          priority: row[priorityCol],
          daysOverdue: Math.ceil((today - maintenanceDate) / (1000 * 60 * 60 * 24))
        });
      }
    });
    
    // Send alert email if there are overdue items
    if (overdueItems.length > 0) {
      const emailBody = `
        <h2>⚠️ Maintenance Alert: ${overdueItems.length} Overdue Work Orders</h2>
        <p>The following maintenance items are overdue:</p>
        <table border="1" cellpadding="10" style="border-collapse: collapse;">
          <tr style="background-color: #1e40af; color: white;">
            <th>Work Order</th>
            <th>Equipment</th>
            <th>Type</th>
            <th>Priority</th>
            <th>Days Overdue</th>
          </tr>
          ${overdueItems.map(item => `
            <tr>
              <td>${item.workOrderNumber}</td>
              <td>${item.equipment}</td>
              <td>${item.type}</td>
              <td style="color: ${item.priority === 'Critical' ? 'red' : item.priority === 'High' ? 'orange' : 'black'}">
                ${item.priority}
              </td>
              <td style="color: red; font-weight: bold;">${item.daysOverdue}</td>
            </tr>
          `).join('')}
        </table>
        <p><strong>Action Required:</strong> Please review and address these overdue maintenance tasks.</p>
      `;
      
      // Get admin emails
      const adminSheet = ss.getSheetByName('Admins');
      const recipients = [];
      
      if (adminSheet) {
        const adminData = adminSheet.getDataRange().getValues();
        for (let i = 1; i < adminData.length; i++) {
          if (adminData[i][0]) {
            recipients.push(adminData[i][0]);
          }
        }
      }
      
      if (recipients.length > 0) {
        MailApp.sendEmail({
          to: recipients.join(','),
          subject: `⚠️ Maintenance Alert: ${overdueItems.length} Overdue Work Orders`,
          htmlBody: emailBody
        });
        alertsSent = recipients.length;
      }
    }
    
    return {
      success: true,
      overdueCount: overdueCount,
      alertsSent: alertsSent
    };
  } catch (error) {
    Logger.log('Error in sendMaintenanceAlerts: ' + error.toString());
    return {
      success: false,
      message: error.toString()
    };
  }
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Convert row array to maintenance object
 */
function rowToMaintenanceObject(row, headers) {
  const obj = {};
  headers.forEach((header, index) => {
    obj[toCamelCase(header)] = row[index];
  });
  return obj;
}

/**
 * Convert header to camelCase
 */
function toCamelCase(str) {
  return str
    .replace(/[^a-zA-Z0-9]+(.)/g, (match, chr) => chr.toUpperCase())
    .replace(/^./, (chr) => chr.toLowerCase());
}

/**
 * Calculate next service due date
 */
function calculateNextServiceDue(maintenanceDate, maintenanceType) {
  const date = new Date(maintenanceDate);
  const interval = getServiceInterval(maintenanceType);
  
  date.setDate(date.getDate() + interval);
  return Utilities.formatDate(date, Session.getScriptTimeZone(), 'yyyy-MM-dd');
}

/**
 * Get service interval based on maintenance type
 */
function getServiceInterval(maintenanceType) {
  const intervals = {
    'Preventive': 90,      // 3 months
    'Corrective': 0,       // No recurring
    'Emergency': 0,        // No recurring
    'Inspection': 30,      // 1 month
    'Calibration': 180,    // 6 months
    'Overhaul': 365        // 1 year
  };
  
  return intervals[maintenanceType] || 90;
}

/**
 * Send maintenance notification email
 */
function sendMaintenanceNotification(workOrderNumber, formData) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const adminSheet = ss.getSheetByName('Admins');
    
    if (!adminSheet) return;
    
    const adminData = adminSheet.getDataRange().getValues();
    const recipients = [];
    
    for (let i = 1; i < adminData.length; i++) {
      if (adminData[i][0]) {
        recipients.push(adminData[i][0]);
      }
    }
    
    if (recipients.length === 0) return;
    
    const emailBody = `
      <h2>🔧 New Work Order Created</h2>
      <p><strong>Work Order Number:</strong> ${workOrderNumber}</p>
      <p><strong>Equipment:</strong> ${formData.equipmentSerial}</p>
      <p><strong>Type:</strong> ${formData.maintenanceType}</p>
      <p><strong>Priority:</strong> ${formData.priority}</p>
      <p><strong>Scheduled Date:</strong> ${formData.maintenanceDate}</p>
      <p><strong>Technician:</strong> ${formData.technician || 'Not assigned'}</p>
      <p><strong>Description:</strong> ${formData.description}</p>
      <hr>
      <p><small>This is an automated notification from the Operations Excellence System.</small></p>
    `;
    
    MailApp.sendEmail({
      to: recipients.join(','),
      subject: `New Work Order: ${workOrderNumber}`,
      htmlBody: emailBody
    });
  } catch (error) {
    Logger.log('Error sending maintenance notification: ' + error.toString());
    // Don't throw - notification failure shouldn't break work order creation
  }
}

/**
 * Get maintenance statistics for equipment
 */
function getEquipmentMaintenanceStats(serialNo) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const maintenanceSheet = ss.getSheetByName('Maintenance_History');
    
    if (!maintenanceSheet) {
      return {
        totalMaintenance: 0,
        totalCost: 0,
        totalDowntime: 0,
        lastMaintenanceDate: null,
        nextServiceDue: null
      };
    }

    const data = maintenanceSheet.getDataRange().getValues();
    const headers = data[0];
    const records = data.slice(1);
    
    const serialCol = headers.indexOf('Equipment Serial No');
    const costCol = headers.indexOf('Cost (USD)');
    const downtimeCol = headers.indexOf('Downtime Hours');
    const dateCol = headers.indexOf('Maintenance Date');
    const nextServiceCol = headers.indexOf('Next Service Due');
    const statusCol = headers.indexOf('Status');
    
    let stats = {
      totalMaintenance: 0,
      totalCost: 0,
      totalDowntime: 0,
      lastMaintenanceDate: null,
      nextServiceDue: null
    };
    
    records.forEach(row => {
      if (row[serialCol] === serialNo) {
        stats.totalMaintenance++;
        stats.totalCost += parseFloat(row[costCol]) || 0;
        stats.totalDowntime += parseFloat(row[downtimeCol]) || 0;
        
        const maintenanceDate = new Date(row[dateCol]);
        if (!stats.lastMaintenanceDate || maintenanceDate > stats.lastMaintenanceDate) {
          stats.lastMaintenanceDate = maintenanceDate;
          if (row[statusCol] === 'Completed') {
            stats.nextServiceDue = row[nextServiceCol];
          }
        }
      }
    });
    
    return stats;
  } catch (error) {
    Logger.log('Error in getEquipmentMaintenanceStats: ' + error.toString());
    return {
      totalMaintenance: 0,
      totalCost: 0,
      totalDowntime: 0,
      lastMaintenanceDate: null,
      nextServiceDue: null
    };
  }
}