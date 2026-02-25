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
function getEquipmentAndPersonnelForJob(recordId) {
  try {
    Logger.log('═══════════════════════════════════════');
    Logger.log('📋 Getting Equipment & Personnel List');
    Logger.log('Record ID: ' + recordId);
    
    if (!recordId) {
      return {
        success: false,
        message: 'Record ID is required'
      };
    }
    
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    
    if (!opsSheet || !invSheet) {
      return {
        success: false,
        message: 'Required sheets not found'
      };
    }
    
    // Get Field Ops record
    const opsData = opsSheet.getDataRange().getValues();
    const opsHeaders = opsData[0];
    
    const recordIdCol = opsHeaders.indexOf('Record ID');
    const jobNumCol = opsHeaders.indexOf('Job Number');
    const clientCol = opsHeaders.indexOf('Client');
    const rigCol = opsHeaders.indexOf('Rig Name');
    const poNumberCol = opsHeaders.indexOf('PO Number');
    const startDateCol = opsHeaders.indexOf('Start Date');
    const endDateCol = opsHeaders.indexOf('End Date');
    const durationCol = opsHeaders.indexOf('Duration (Days)');
    const equipListCol = opsHeaders.indexOf('Equipment List');
    const equipAssignLogCol = opsHeaders.indexOf('Equipment Assignment Log');
    const personnelDetailsCol = opsHeaders.indexOf('Personnel Details');
    const personnelCountCol = opsHeaders.indexOf('Personnel Count');
    const personnelCostCol = opsHeaders.indexOf('Personnel Total Cost (USD)');
    
    // Find the record
    let jobData = null;
    for (let i = 1; i < opsData.length; i++) {
      if (String(opsData[i][recordIdCol]).toLowerCase() === String(recordId).toLowerCase()) {
        jobData = {
          recordId: opsData[i][recordIdCol],
          jobNumber: opsData[i][jobNumCol] || 'N/A',
          client: opsData[i][clientCol] || '',
          rigName: opsData[i][rigCol] || '',
          poNumber: opsData[i][poNumberCol] || '',
          startDate: opsData[i][startDateCol] || '',
          endDate: opsData[i][endDateCol] || '',
          duration: opsData[i][durationCol] || 0,
          equipmentList: opsData[i][equipListCol] || '',
          equipmentAssignmentLog: opsData[i][equipAssignLogCol] || '{}',
          personnelDetails: opsData[i][personnelDetailsCol] || '[]',
          personnelCount: opsData[i][personnelCountCol] || 0,
          personnelCost: opsData[i][personnelCostCol] || 0
        };
        break;
      }
    }
    
    if (!jobData) {
      Logger.log('❌ Record not found');
      return {
        success: false,
        message: 'Job record not found'
      };
    }
    
    Logger.log('✅ Job found: ' + jobData.client);
    
    // ═══════════════════════════════════════════════════════════════
    // GET EQUIPMENT DATA
    // ═══════════════════════════════════════════════════════════════
    
    const equipment = [];
    let equipmentRevenue = 0;
    
    // Parse equipment list
    const equipmentListStr = String(jobData.equipmentList || '');
    let serialNumbers = [];
    
    if (equipmentListStr && equipmentListStr.toLowerCase() !== 'none' && equipmentListStr.trim() !== '') {
      const parts = equipmentListStr.split(',').map(s => s.trim());
      serialNumbers = parts
        .map(part => {
          const match = part.match(/^([^\s\(]+)/);
          return match ? match[1].trim() : part.trim();
        })
        .filter(Boolean);
    }
    
    Logger.log('📦 Equipment serials: ' + serialNumbers.length);
    
    if (serialNumbers.length > 0) {
      // Parse assignment log for rates
      let assignmentLog = {};
      try {
        if (jobData.equipmentAssignmentLog && jobData.equipmentAssignmentLog !== '{}') {
          assignmentLog = JSON.parse(jobData.equipmentAssignmentLog);
        }
      } catch (e) {
        Logger.log('⚠️ Could not parse equipment assignment log');
      }
      
      // Get equipment details from Inventory
      const invData = invSheet.getDataRange().getValues();
      const invHeaders = invData[0];
      
      const serialCol = invHeaders.indexOf('Ser. No.');
      const categoryCol = invHeaders.indexOf('Asset Category');
      const modelCol = invHeaders.indexOf('Model');
      const specCol = invHeaders.indexOf('Size/ Spec.');
      const manufCol = invHeaders.indexOf('Manufac.');
      const ownerCountryCol = invHeaders.indexOf('Owner Country');
      const statusCol = invHeaders.indexOf('Asset Status');
      
      serialNumbers.forEach(serialNo => {
        for (let i = 1; i < invData.length; i++) {
          if (String(invData[i][serialCol]) === String(serialNo)) {
            const assignData = assignmentLog[serialNo] || {};
            const dailyRate = parseFloat(assignData.dailyRate) || 0;
            const leaseDays = parseInt(assignData.leaseDays) || parseInt(jobData.duration) || 0;
            const revenue = dailyRate * leaseDays;
            
            equipment.push({
              serialNo: serialNo,
              category: invData[i][categoryCol] || '',
              model: invData[i][modelCol] || '',
              specification: invData[i][specCol] || '',
              manufacturer: invData[i][manufCol] || '',
              ownerCountry: invData[i][ownerCountryCol] || '',
              status: invData[i][statusCol] || '',
              days: leaseDays,
              dailyRate: dailyRate,
              revenue: revenue
            });
            
            equipmentRevenue += revenue;
            break;
          }
        }
      });
    }
    
    Logger.log('✅ Equipment items: ' + equipment.length);
    Logger.log('💰 Equipment revenue: $' + equipmentRevenue);
    
    // ═══════════════════════════════════════════════════════════════
    // GET PERSONNEL DATA
    // ═══════════════════════════════════════════════════════════════
    
    let personnel = [];
    let personnelTotalCost = 0;
    
    try {
      if (jobData.personnelDetails && jobData.personnelDetails !== '[]') {
        personnel = JSON.parse(jobData.personnelDetails);
        personnelTotalCost = personnel.reduce((sum, p) => sum + (parseFloat(p.totalCost) || 0), 0);
      }
    } catch (e) {
      Logger.log('⚠️ Could not parse personnel details');
    }
    
    Logger.log('✅ Personnel count: ' + personnel.length);
    Logger.log('💰 Personnel cost: $' + personnelTotalCost);
    
    // ═══════════════════════════════════════════════════════════════
    // RETURN COMBINED DATA
    // ═══════════════════════════════════════════════════════════════
    
    const result = {
      success: true,
      
      // Job Info
      jobNumber: jobData.jobNumber,
      poNumber: jobData.poNumber,
      client: jobData.client,
      rigName: jobData.rigName,
      startDate: jobData.startDate,
      endDate: jobData.endDate,
      duration: jobData.duration,
      
      // Equipment
      equipment: equipment,
      equipmentCount: equipment.length,
      equipmentRevenue: equipmentRevenue,
      
      // Personnel
      personnel: personnel,
      personnelCount: personnel.length,
      personnelCost: personnelTotalCost,
      
      // Summary
      totalRevenue: equipmentRevenue,
      totalCost: personnelTotalCost,
      netMargin: equipmentRevenue - personnelTotalCost,
      marginPercent: equipmentRevenue > 0 ? 
        (((equipmentRevenue - personnelTotalCost) / equipmentRevenue) * 100).toFixed(2) : 0
    };
    
    Logger.log('✅ SUCCESS - Returning combined data');
    Logger.log('═══════════════════════════════════════');
    
    return result;
    
  } catch (error) {
    Logger.log('❌ Error in getEquipmentAndPersonnelForJob: ' + error.toString());
    return {
      success: false,
      message: 'Error: ' + error.message,
      equipment: [],
      personnel: []
    };
  }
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