/**
 * ═══════════════════════════════════════════════════════════════════════════
 * COMMERCIAL ANALYTICS MODULE
 * Operations Excellence System - Phase 2B Day 7
 * 
 * Features:
 * 1. Project-level revenue tracking
 * 2. Job-level cost tracking
 * 3. Basic financial reports
 * 4. Dashboard analytics
 * 5. Equipment utilization metrics
 * ═══════════════════════════════════════════════════════════════════════════
 */

/**
 * Get Commercial Dashboard Summary
 * Returns high-level KPIs for the commercial dashboard
 * @param {string} countryFilter - Optional country filter
 * @returns {Object} Dashboard summary data
 */
function getCommercialDashboardSummary(countryFilter) {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('📊 getCommercialDashboardSummary');
  Logger.log('Country Filter: ' + (countryFilter || 'All'));
  Logger.log('═══════════════════════════════════════════════════════════');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const projSheet = ss.getSheetByName('Projects');
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    
    const projData = projSheet ? projSheet.getDataRange().getValues() : [[]];
    const opsData = opsSheet.getDataRange().getValues();
    const invData = invSheet.getDataRange().getValues();
    
    const projHeaders = projData[0] || [];
    const opsHeaders = opsData[0];
    const invHeaders = invData[0];
    
    // Project columns
    const projRecordIdCol = projHeaders.indexOf('Record ID');
    const projNameCol = projHeaders.indexOf('Project Name');
    const projStatusCol = projHeaders.indexOf('Project Status');
    const projCountryCol = projHeaders.indexOf('Country');
    const projClientCol = projHeaders.indexOf('Main Client');
    
    // Ops columns
    const opsProjectIdCol = opsHeaders.indexOf('Project ID');
    const opsRecordStatusCol = opsHeaders.indexOf('Record Status');
    const opsCountryCol = opsHeaders.indexOf('Country');
    const opsEquipLogCol = opsHeaders.indexOf('Equipment Assignment Log');
    const opsPersonnelCostCol = opsHeaders.indexOf('Personnel Total Cost (USD)');
    const opsJobStatusCol = opsHeaders.indexOf('Job Status') >= 0 ? opsHeaders.indexOf('Job Status') : opsHeaders.indexOf('Project Status');
    
    // Inventory columns
    const invLifecycleCol = invHeaders.indexOf('Lifecycle Status');
    const invCountryCol = invHeaders.indexOf('Country');
    const invRecordStatusCol = invHeaders.indexOf('Record Status');
    const invDailyRateCol = invHeaders.indexOf('Daily Rental Rate (USD)');
    const invTotalRevenueCol = invHeaders.indexOf('Total Lease Revenue (USD)');
    const invLifetimeRevenueCol = invHeaders.indexOf('Lifetime Revenue (USD)');
    
    // Initialize counters
    let totalProjects = 0;
    let activeProjects = 0;
    let totalJobs = 0;
    let activeJobs = 0;
    let completedJobs = 0;
    let totalEquipmentRevenue = 0;
    let totalPersonnelCost = 0;
    let totalEquipment = 0;
    let equipmentOnRig = 0;
    let equipmentAvailable = 0;
    
    // Count projects
    const projectFinancials = {};
    for (let i = 1; i < projData.length; i++) {
      const country = projData[i][projCountryCol];
      if (countryFilter && country !== countryFilter) continue;
      
      totalProjects++;
      if (projData[i][projStatusCol] === 'Active') activeProjects++;
      
      projectFinancials[projData[i][projRecordIdCol]] = {
        name: projData[i][projNameCol],
        client: projData[i][projClientCol],
        country: country,
        status: projData[i][projStatusCol],
        equipmentRevenue: 0,
        personnelCost: 0,
        jobCount: 0
      };
    }
    
    // Process jobs
    for (let i = 1; i < opsData.length; i++) {
      if (opsData[i][opsRecordStatusCol] !== 'Active') continue;
      
      const country = opsData[i][opsCountryCol];
      if (countryFilter && country !== countryFilter) continue;
      
      totalJobs++;
      
      const jobStatus = String(opsData[i][opsJobStatusCol] || '').toLowerCase();
      if (jobStatus === 'completed') {
        completedJobs++;
      } else {
        activeJobs++;
      }
      
      // Parse equipment assignment log for revenue
      const equipLog = opsData[i][opsEquipLogCol];
      let jobEquipRevenue = 0;
      if (equipLog && String(equipLog) !== '' && String(equipLog) !== 'nan') {
        try {
          const log = JSON.parse(String(equipLog));
          for (const serial in log) {
            const data = log[serial];
            if (typeof data === 'object') {
              jobEquipRevenue += parseFloat(data.leaseRevenue || data.revenue || 0);
            }
          }
        } catch (e) {}
      }
      totalEquipmentRevenue += jobEquipRevenue;
      
      // Personnel cost
      const personnelCost = parseFloat(opsData[i][opsPersonnelCostCol]) || 0;
      totalPersonnelCost += personnelCost;
      
      // Update project financials
      const projectId = opsData[i][opsProjectIdCol];
      if (projectFinancials[projectId]) {
        projectFinancials[projectId].equipmentRevenue += jobEquipRevenue;
        projectFinancials[projectId].personnelCost += personnelCost;
        projectFinancials[projectId].jobCount++;
      }
    }
    
    // Process equipment
    for (let i = 1; i < invData.length; i++) {
      if (invData[i][invRecordStatusCol] !== 'Active') continue;
      
      const country = invData[i][invCountryCol];
      if (countryFilter && country !== countryFilter) continue;
      
      totalEquipment++;
      
      const lifecycle = invData[i][invLifecycleCol] || '';
      if (lifecycle === 'On Rig' || lifecycle === 'Mobilizing') {
        equipmentOnRig++;
      } else if (lifecycle === 'Available' || lifecycle === 'Standby') {
        equipmentAvailable++;
      }
    }
    
    // Calculate metrics
    const netMargin = totalEquipmentRevenue - totalPersonnelCost;
    const marginPercent = totalEquipmentRevenue > 0 
      ? ((netMargin / totalEquipmentRevenue) * 100).toFixed(1) 
      : 0;
    const utilizationRate = totalEquipment > 0 
      ? ((equipmentOnRig / totalEquipment) * 100).toFixed(1) 
      : 0;
    
    // Get top projects by revenue
    const topProjects = Object.values(projectFinancials)
      .filter(p => p.equipmentRevenue > 0 || p.personnelCost > 0)
      .sort((a, b) => b.equipmentRevenue - a.equipmentRevenue)
      .slice(0, 10);
    
    const result = {
      success: true,
      summary: {
        totalProjects: totalProjects,
        activeProjects: activeProjects,
        totalJobs: totalJobs,
        activeJobs: activeJobs,
        completedJobs: completedJobs,
        totalEquipment: totalEquipment,
        equipmentOnRig: equipmentOnRig,
        equipmentAvailable: equipmentAvailable,
        utilizationRate: parseFloat(utilizationRate)
      },
      financials: {
        totalRevenue: totalEquipmentRevenue,
        totalCost: totalPersonnelCost,
        netMargin: netMargin,
        marginPercent: parseFloat(marginPercent)
      },
      topProjects: topProjects
    };
    
    Logger.log('✅ Dashboard summary generated');
    return JSON.parse(JSON.stringify(result));
    
  } catch (error) {
    Logger.log('❌ Error in getCommercialDashboardSummary: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Get Project Financial Report
 * Returns detailed financial breakdown for all projects
 * @param {string} countryFilter - Optional country filter
 * @returns {Object} Project financial data
 */
function getProjectFinancialReport(countryFilter) {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('📊 getProjectFinancialReport');
  Logger.log('═══════════════════════════════════════════════════════════');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const projSheet = ss.getSheetByName('Projects');
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    
    if (!projSheet) {
      return { success: false, message: 'Projects sheet not found' };
    }
    
    const projData = projSheet.getDataRange().getValues();
    const opsData = opsSheet.getDataRange().getValues();
    
    const projHeaders = projData[0];
    const opsHeaders = opsData[0];
    
    // Column indices
    const projRecordIdCol = projHeaders.indexOf('Record ID');
    const projIdCol = projHeaders.indexOf('Project ID');
    const projNameCol = projHeaders.indexOf('Project Name');
    const projTypeCol = projHeaders.indexOf('Project Type');
    const projClientCol = projHeaders.indexOf('Main Client');
    const projCountryCol = projHeaders.indexOf('Country');
    const projStatusCol = projHeaders.indexOf('Project Status');
    const projStartCol = projHeaders.indexOf('Project Start Date');
    const projEndCol = projHeaders.indexOf('Project End Date');
    
    const opsProjectIdCol = opsHeaders.indexOf('Project ID');
    const opsRecordStatusCol = opsHeaders.indexOf('Record Status');
    const opsJobNumberCol = opsHeaders.indexOf('Job Number');
    const opsEquipLogCol = opsHeaders.indexOf('Equipment Assignment Log');
    const opsEquipCountCol = opsHeaders.indexOf('Equipment Count');
    const opsPersonnelCostCol = opsHeaders.indexOf('Personnel Total Cost (USD)');
    const opsPersonnelCountCol = opsHeaders.indexOf('Personnel Count');
    const opsJobStatusCol = opsHeaders.indexOf('Job Status') >= 0 ? opsHeaders.indexOf('Job Status') : opsHeaders.indexOf('Project Status');
    
    // Build job data by project
    const jobsByProject = {};
    for (let i = 1; i < opsData.length; i++) {
      if (opsData[i][opsRecordStatusCol] !== 'Active') continue;
      
      const projectId = opsData[i][opsProjectIdCol];
      if (!projectId) continue;
      
      if (!jobsByProject[projectId]) {
        jobsByProject[projectId] = [];
      }
      
      // Parse equipment revenue
      let equipRevenue = 0;
      let equipCount = parseInt(opsData[i][opsEquipCountCol]) || 0;
      const equipLog = opsData[i][opsEquipLogCol];
      if (equipLog && String(equipLog) !== '' && String(equipLog) !== 'nan') {
        try {
          const log = JSON.parse(String(equipLog));
          equipCount = Object.keys(log).length;
          for (const serial in log) {
            if (typeof log[serial] === 'object') {
              equipRevenue += parseFloat(log[serial].leaseRevenue || log[serial].revenue || 0);
            }
          }
        } catch (e) {}
      }
      
      jobsByProject[projectId].push({
        jobNumber: opsData[i][opsJobNumberCol],
        status: opsData[i][opsJobStatusCol] || 'Active',
        equipmentCount: equipCount,
        equipmentRevenue: equipRevenue,
        personnelCount: parseInt(opsData[i][opsPersonnelCountCol]) || 0,
        personnelCost: parseFloat(opsData[i][opsPersonnelCostCol]) || 0
      });
    }
    
    // Build project report
    const projects = [];
    for (let i = 1; i < projData.length; i++) {
      const recordId = projData[i][projRecordIdCol];
      const country = projData[i][projCountryCol];
      
      if (countryFilter && country !== countryFilter) continue;
      
      const jobs = jobsByProject[recordId] || [];
      
      // Aggregate job financials
      let totalEquipRevenue = 0;
      let totalPersonnelCost = 0;
      let totalEquipCount = 0;
      let totalPersonnelCount = 0;
      let completedJobs = 0;
      
      jobs.forEach(job => {
        totalEquipRevenue += job.equipmentRevenue;
        totalPersonnelCost += job.personnelCost;
        totalEquipCount += job.equipmentCount;
        totalPersonnelCount += job.personnelCount;
        if (String(job.status).toLowerCase() === 'completed') completedJobs++;
      });
      
      const netMargin = totalEquipRevenue - totalPersonnelCost;
      const marginPercent = totalEquipRevenue > 0 
        ? ((netMargin / totalEquipRevenue) * 100).toFixed(1) 
        : 0;
      
      projects.push({
        recordId: recordId,
        projectId: projData[i][projIdCol],
        projectName: projData[i][projNameCol],
        projectType: projData[i][projTypeCol],
        client: projData[i][projClientCol],
        country: country,
        status: projData[i][projStatusCol],
        startDate: projData[i][projStartCol] ? new Date(projData[i][projStartCol]).toISOString() : '',
        endDate: projData[i][projEndCol] ? new Date(projData[i][projEndCol]).toISOString() : '',
        jobCount: jobs.length,
        completedJobs: completedJobs,
        activeJobs: jobs.length - completedJobs,
        equipmentCount: totalEquipCount,
        personnelCount: totalPersonnelCount,
        equipmentRevenue: totalEquipRevenue,
        personnelCost: totalPersonnelCost,
        netMargin: netMargin,
        marginPercent: parseFloat(marginPercent)
      });
    }
    
    // Sort by revenue descending
    projects.sort((a, b) => b.equipmentRevenue - a.equipmentRevenue);
    
    // Calculate totals
    const totals = {
      projects: projects.length,
      jobs: projects.reduce((sum, p) => sum + p.jobCount, 0),
      equipmentRevenue: projects.reduce((sum, p) => sum + p.equipmentRevenue, 0),
      personnelCost: projects.reduce((sum, p) => sum + p.personnelCost, 0),
      netMargin: projects.reduce((sum, p) => sum + p.netMargin, 0)
    };
    totals.marginPercent = totals.equipmentRevenue > 0 
      ? ((totals.netMargin / totals.equipmentRevenue) * 100).toFixed(1) 
      : 0;
    
    const result = {
      success: true,
      projects: projects,
      totals: totals
    };
    
    Logger.log('✅ Project financial report generated: ' + projects.length + ' projects');
    return JSON.parse(JSON.stringify(result));
    
  } catch (error) {
    Logger.log('❌ Error in getProjectFinancialReport: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Get Job Financial Report for a specific project
 * @param {string} projectRecordId - Project's Record ID
 * @returns {Object} Job-level financial data
 */
function getJobFinancialReport(projectRecordId) {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('📊 getJobFinancialReport for Project: ' + projectRecordId);
  Logger.log('═══════════════════════════════════════════════════════════');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const projSheet = ss.getSheetByName('Projects');
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    
    const projData = projSheet ? projSheet.getDataRange().getValues() : [[]];
    const opsData = opsSheet.getDataRange().getValues();
    
    const projHeaders = projData[0] || [];
    const opsHeaders = opsData[0];
    
    // Get project info
    const projRecordIdCol = projHeaders.indexOf('Record ID');
    const projIdCol = projHeaders.indexOf('Project ID');
    const projNameCol = projHeaders.indexOf('Project Name');
    const projClientCol = projHeaders.indexOf('Main Client');
    
    let projectInfo = null;
    for (let i = 1; i < projData.length; i++) {
      if (projData[i][projRecordIdCol] === projectRecordId) {
        projectInfo = {
          projectId: projData[i][projIdCol],
          projectName: projData[i][projNameCol],
          client: projData[i][projClientCol]
        };
        break;
      }
    }
    
    // Ops columns
    const opsProjectIdCol = opsHeaders.indexOf('Project ID');
    const opsRecordIdCol = opsHeaders.indexOf('Record ID');
    const opsRecordStatusCol = opsHeaders.indexOf('Record Status');
    const opsJobNumberCol = opsHeaders.indexOf('Job Number');
    const opsClientCol = opsHeaders.indexOf('Client');
    const opsRigCol = opsHeaders.indexOf('Rig Name');
    const opsCountryCol = opsHeaders.indexOf('Country');
    const opsStartCol = opsHeaders.indexOf('Start Date');
    const opsEndCol = opsHeaders.indexOf('End Date');
    const opsDurationCol = opsHeaders.indexOf('Duration (Days)');
    const opsEquipListCol = opsHeaders.indexOf('Equipment List');
    const opsEquipLogCol = opsHeaders.indexOf('Equipment Assignment Log');
    const opsEquipCountCol = opsHeaders.indexOf('Equipment Count');
    const opsPersonnelDetailsCol = opsHeaders.indexOf('Personnel Details');
    const opsPersonnelCostCol = opsHeaders.indexOf('Personnel Total Cost (USD)');
    const opsPersonnelCountCol = opsHeaders.indexOf('Personnel Count');
    const opsJobStatusCol = opsHeaders.indexOf('Job Status') >= 0 ? opsHeaders.indexOf('Job Status') : opsHeaders.indexOf('Project Status');
    
    const jobs = [];
    
    for (let i = 1; i < opsData.length; i++) {
      if (opsData[i][opsRecordStatusCol] !== 'Active') continue;
      if (opsData[i][opsProjectIdCol] !== projectRecordId) continue;
      
      // Parse equipment data
      let equipRevenue = 0;
      let equipCount = 0;
      const equipDetails = [];
      
      const equipLog = opsData[i][opsEquipLogCol];
      if (equipLog && String(equipLog) !== '' && String(equipLog) !== 'nan') {
        try {
          const log = JSON.parse(String(equipLog));
          for (const serial in log) {
            const data = log[serial];
            if (typeof data === 'object') {
              const revenue = parseFloat(data.leaseRevenue || data.revenue || 0);
              equipRevenue += revenue;
              equipDetails.push({
                serialNo: serial,
                dailyRate: parseFloat(data.dailyRate || 0),
                days: parseInt(data.leaseDays || data.days || 0),
                revenue: revenue
              });
            }
          }
          equipCount = equipDetails.length;
        } catch (e) {}
      }
      
      // Parse personnel data
      let personnelCost = parseFloat(opsData[i][opsPersonnelCostCol]) || 0;
      let personnelCount = parseInt(opsData[i][opsPersonnelCountCol]) || 0;
      const personnelDetails = [];
      
      const personnelData = opsData[i][opsPersonnelDetailsCol];
      if (personnelData && String(personnelData) !== '' && String(personnelData) !== 'nan') {
        try {
          const pList = JSON.parse(String(personnelData));
          if (Array.isArray(pList)) {
            pList.forEach(p => {
              personnelDetails.push({
                name: p.name || '',
                designation: p.designation || '',
                dailyRate: parseFloat(p.dailyRate || 0),
                days: parseInt(p.days || 0),
                cost: parseFloat(p.totalCost || 0)
              });
            });
            personnelCount = personnelDetails.length;
            if (personnelCost === 0) {
              personnelCost = personnelDetails.reduce((sum, p) => sum + p.cost, 0);
            }
          }
        } catch (e) {}
      }
      
      const netMargin = equipRevenue - personnelCost;
      const marginPercent = equipRevenue > 0 
        ? ((netMargin / equipRevenue) * 100).toFixed(1) 
        : 0;
      
      jobs.push({
        recordId: opsData[i][opsRecordIdCol],
        jobNumber: opsData[i][opsJobNumberCol],
        client: opsData[i][opsClientCol],
        rigName: opsData[i][opsRigCol],
        country: opsData[i][opsCountryCol],
        status: opsData[i][opsJobStatusCol] || 'Active',
        startDate: opsData[i][opsStartCol] ? new Date(opsData[i][opsStartCol]).toISOString() : '',
        endDate: opsData[i][opsEndCol] ? new Date(opsData[i][opsEndCol]).toISOString() : '',
        duration: parseInt(opsData[i][opsDurationCol]) || 0,
        equipmentCount: equipCount,
        equipmentRevenue: equipRevenue,
        equipmentDetails: equipDetails,
        personnelCount: personnelCount,
        personnelCost: personnelCost,
        personnelDetails: personnelDetails,
        netMargin: netMargin,
        marginPercent: parseFloat(marginPercent)
      });
    }
    
    // Sort by job number
    jobs.sort((a, b) => (a.jobNumber || '').localeCompare(b.jobNumber || ''));
    
    // Calculate totals
    const totals = {
      jobs: jobs.length,
      equipmentRevenue: jobs.reduce((sum, j) => sum + j.equipmentRevenue, 0),
      personnelCost: jobs.reduce((sum, j) => sum + j.personnelCost, 0),
      netMargin: jobs.reduce((sum, j) => sum + j.netMargin, 0)
    };
    totals.marginPercent = totals.equipmentRevenue > 0 
      ? ((totals.netMargin / totals.equipmentRevenue) * 100).toFixed(1) 
      : 0;
    
    const result = {
      success: true,
      project: projectInfo,
      jobs: jobs,
      totals: totals
    };
    
    Logger.log('✅ Job financial report generated: ' + jobs.length + ' jobs');
    return JSON.parse(JSON.stringify(result));
    
  } catch (error) {
    Logger.log('❌ Error in getJobFinancialReport: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Get Equipment Utilization Report
 * @param {string} countryFilter - Optional country filter
 * @returns {Object} Equipment utilization data
 */
function getEquipmentUtilizationReport(countryFilter) {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('📊 getEquipmentUtilizationReport');
  Logger.log('═══════════════════════════════════════════════════════════');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const invSheet = ss.getSheetByName(SHEETS.INV);
    const invData = invSheet.getDataRange().getValues();
    const invHeaders = invData[0];
    
    // Column indices
    const categoryCol = invHeaders.indexOf('Asset Category');
    const serialCol = invHeaders.indexOf('Ser. No.');
    const countryCol = invHeaders.indexOf('Country');
    const ownerCountryCol = invHeaders.indexOf('Owner Country');
    const lifecycleCol = invHeaders.indexOf('Lifecycle Status');
    const assetStatusCol = invHeaders.indexOf('Asset Status');
    const recordStatusCol = invHeaders.indexOf('Record Status');
    const dailyRateCol = invHeaders.indexOf('Daily Rental Rate (USD)');
    const totalDaysCol = invHeaders.indexOf('Total Days On Rental');
    const lifetimeRevenueCol = invHeaders.indexOf('Lifetime Revenue (USD)');
    const totalJobsCol = invHeaders.indexOf('Total Jobs Assigned');
    
    // Group by category
    const categoryStats = {};
    const countryStats = {};
    let totalEquipment = 0;
    let totalOnRig = 0;
    let totalAvailable = 0;
    let totalInRepair = 0;
    let totalRevenue = 0;
    
    for (let i = 1; i < invData.length; i++) {
      if (invData[i][recordStatusCol] !== 'Active') continue;
      
      const eqCountry = invData[i][ownerCountryCol] || invData[i][countryCol];
      if (countryFilter && eqCountry !== countryFilter) continue;
      
      totalEquipment++;
      
      const category = invData[i][categoryCol] || 'Unknown';
      const lifecycle = invData[i][lifecycleCol] || invData[i][assetStatusCol] || 'Unknown';
      const revenue = parseFloat(invData[i][lifetimeRevenueCol]) || 0;
      const days = parseFloat(invData[i][totalDaysCol]) || 0;
      
      // Initialize category if not exists
      if (!categoryStats[category]) {
        categoryStats[category] = {
          total: 0,
          onRig: 0,
          available: 0,
          inRepair: 0,
          revenue: 0,
          days: 0
        };
      }
      
      // Initialize country if not exists
      if (!countryStats[eqCountry]) {
        countryStats[eqCountry] = {
          total: 0,
          onRig: 0,
          available: 0,
          revenue: 0
        };
      }
      
      categoryStats[category].total++;
      categoryStats[category].revenue += revenue;
      categoryStats[category].days += days;
      countryStats[eqCountry].total++;
      countryStats[eqCountry].revenue += revenue;
      
      totalRevenue += revenue;
      
      // Count by status
      if (lifecycle === 'On Rig' || lifecycle === 'Mobilizing' || lifecycle === 'Rental') {
        totalOnRig++;
        categoryStats[category].onRig++;
        countryStats[eqCountry].onRig++;
      } else if (lifecycle === 'Available' || lifecycle === 'Standby') {
        totalAvailable++;
        categoryStats[category].available++;
        countryStats[eqCountry].available++;
      } else if (lifecycle === 'In Repair') {
        totalInRepair++;
        categoryStats[category].inRepair++;
      }
    }
    
    // Calculate utilization rates
    const categories = Object.entries(categoryStats).map(([name, stats]) => ({
      category: name,
      total: stats.total,
      onRig: stats.onRig,
      available: stats.available,
      inRepair: stats.inRepair,
      utilizationRate: stats.total > 0 ? ((stats.onRig / stats.total) * 100).toFixed(1) : 0,
      totalRevenue: stats.revenue,
      totalDays: stats.days,
      avgRevenuePerUnit: stats.total > 0 ? (stats.revenue / stats.total).toFixed(2) : 0
    })).sort((a, b) => b.total - a.total);
    
    const countries = Object.entries(countryStats).map(([name, stats]) => ({
      country: name,
      total: stats.total,
      onRig: stats.onRig,
      available: stats.available,
      utilizationRate: stats.total > 0 ? ((stats.onRig / stats.total) * 100).toFixed(1) : 0,
      revenue: stats.revenue
    })).sort((a, b) => b.total - a.total);
    
    const result = {
      success: true,
      summary: {
        totalEquipment: totalEquipment,
        onRig: totalOnRig,
        available: totalAvailable,
        inRepair: totalInRepair,
        utilizationRate: totalEquipment > 0 ? ((totalOnRig / totalEquipment) * 100).toFixed(1) : 0,
        totalRevenue: totalRevenue
      },
      byCategory: categories,
      byCountry: countries
    };
    
    Logger.log('✅ Equipment utilization report generated');
    return JSON.parse(JSON.stringify(result));
    
  } catch (error) {
    Logger.log('❌ Error in getEquipmentUtilizationReport: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Get Revenue by Country
 * @returns {Object} Revenue breakdown by country
 */
function getRevenueByCountry() {
  Logger.log('📊 getRevenueByCountry');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    const opsData = opsSheet.getDataRange().getValues();
    const opsHeaders = opsData[0];
    
    const countryCol = opsHeaders.indexOf('Country');
    const recordStatusCol = opsHeaders.indexOf('Record Status');
    const equipLogCol = opsHeaders.indexOf('Equipment Assignment Log');
    const personnelCostCol = opsHeaders.indexOf('Personnel Total Cost (USD)');
    
    const countryData = {};
    
    for (let i = 1; i < opsData.length; i++) {
      if (opsData[i][recordStatusCol] !== 'Active') continue;
      
      const country = opsData[i][countryCol] || 'Unknown';
      
      if (!countryData[country]) {
        countryData[country] = {
          jobs: 0,
          equipmentRevenue: 0,
          personnelCost: 0
        };
      }
      
      countryData[country].jobs++;
      
      // Parse equipment revenue
      const equipLog = opsData[i][equipLogCol];
      if (equipLog && String(equipLog) !== '' && String(equipLog) !== 'nan') {
        try {
          const log = JSON.parse(String(equipLog));
          for (const serial in log) {
            if (typeof log[serial] === 'object') {
              countryData[country].equipmentRevenue += parseFloat(log[serial].leaseRevenue || log[serial].revenue || 0);
            }
          }
        } catch (e) {}
      }
      
      countryData[country].personnelCost += parseFloat(opsData[i][personnelCostCol]) || 0;
    }
    
    const countries = Object.entries(countryData).map(([name, data]) => ({
      country: name,
      jobs: data.jobs,
      revenue: data.equipmentRevenue,
      cost: data.personnelCost,
      margin: data.equipmentRevenue - data.personnelCost,
      marginPercent: data.equipmentRevenue > 0 
        ? (((data.equipmentRevenue - data.personnelCost) / data.equipmentRevenue) * 100).toFixed(1) 
        : 0
    })).sort((a, b) => b.revenue - a.revenue);
    
    const totals = {
      jobs: countries.reduce((sum, c) => sum + c.jobs, 0),
      revenue: countries.reduce((sum, c) => sum + c.revenue, 0),
      cost: countries.reduce((sum, c) => sum + c.cost, 0),
      margin: countries.reduce((sum, c) => sum + c.margin, 0)
    };
    
    return {
      success: true,
      countries: countries,
      totals: totals
    };
    
  } catch (error) {
    Logger.log('❌ Error in getRevenueByCountry: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Get Monthly Revenue Trend
 * @param {number} months - Number of months to retrieve (default 12)
 * @returns {Object} Monthly revenue data
 */
function getMonthlyRevenueTrend(months) {
  Logger.log('📊 getMonthlyRevenueTrend');
  months = months || 12;
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    const opsData = opsSheet.getDataRange().getValues();
    const opsHeaders = opsData[0];
    
    const recordStatusCol = opsHeaders.indexOf('Record Status');
    const startDateCol = opsHeaders.indexOf('Start Date');
    const equipLogCol = opsHeaders.indexOf('Equipment Assignment Log');
    const personnelCostCol = opsHeaders.indexOf('Personnel Total Cost (USD)');
    
    // Initialize monthly data
    const monthlyData = {};
    const now = new Date();
    
    for (let i = 0; i < months; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyData[key] = {
        month: key,
        label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        revenue: 0,
        cost: 0,
        jobs: 0
      };
    }
    
    // Process jobs
    for (let i = 1; i < opsData.length; i++) {
      if (opsData[i][recordStatusCol] !== 'Active') continue;
      
      const startDate = opsData[i][startDateCol];
      if (!startDate) continue;
      
      const d = new Date(startDate);
      if (isNaN(d.getTime())) continue;
      
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyData[key]) continue;
      
      monthlyData[key].jobs++;
      
      // Parse equipment revenue
      const equipLog = opsData[i][equipLogCol];
      if (equipLog && String(equipLog) !== '' && String(equipLog) !== 'nan') {
        try {
          const log = JSON.parse(String(equipLog));
          for (const serial in log) {
            if (typeof log[serial] === 'object') {
              monthlyData[key].revenue += parseFloat(log[serial].leaseRevenue || log[serial].revenue || 0);
            }
          }
        } catch (e) {}
      }
      
      monthlyData[key].cost += parseFloat(opsData[i][personnelCostCol]) || 0;
    }
    
    // Convert to array and sort by month
    const trend = Object.values(monthlyData)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map(m => ({
        ...m,
        margin: m.revenue - m.cost
      }));
    
    return {
      success: true,
      trend: trend
    };
    
  } catch (error) {
    Logger.log('❌ Error in getMonthlyRevenueTrend: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Update Project Financials
 * Recalculates and updates project-level financial totals
 * @param {string} projectRecordId - Project Record ID (optional, updates all if not provided)
 * @returns {Object} Update result
 */
function updateProjectFinancials(projectRecordId) {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('🔄 updateProjectFinancials');
  Logger.log('═══════════════════════════════════════════════════════════');
  
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const projSheet = ss.getSheetByName('Projects');
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    
    if (!projSheet) {
      return { success: false, message: 'Projects sheet not found' };
    }
    
    const projData = projSheet.getDataRange().getValues();
    const opsData = opsSheet.getDataRange().getValues();
    
    const projHeaders = projData[0];
    const opsHeaders = opsData[0];
    
    // Project columns
    const projRecordIdCol = projHeaders.indexOf('Record ID');
    const projRevenueCol = projHeaders.indexOf('Total Equipment Revenue');
    const projCostCol = projHeaders.indexOf('Total Personnel Cost');
    const projMarginCol = projHeaders.indexOf('Gross Margin');
    const projMarginPctCol = projHeaders.indexOf('Margin %');
    
    // Ops columns
    const opsProjectIdCol = opsHeaders.indexOf('Project ID');
    const opsRecordStatusCol = opsHeaders.indexOf('Record Status');
    const opsEquipLogCol = opsHeaders.indexOf('Equipment Assignment Log');
    const opsPersonnelCostCol = opsHeaders.indexOf('Personnel Total Cost (USD)');
    
    // Build job financials by project
    const projectFinancials = {};
    
    for (let i = 1; i < opsData.length; i++) {
      if (opsData[i][opsRecordStatusCol] !== 'Active') continue;
      
      const projId = opsData[i][opsProjectIdCol];
      if (!projId) continue;
      if (projectRecordId && projId !== projectRecordId) continue;
      
      if (!projectFinancials[projId]) {
        projectFinancials[projId] = { revenue: 0, cost: 0 };
      }
      
      // Parse equipment revenue
      const equipLog = opsData[i][opsEquipLogCol];
      if (equipLog && String(equipLog) !== '' && String(equipLog) !== 'nan') {
        try {
          const log = JSON.parse(String(equipLog));
          for (const serial in log) {
            if (typeof log[serial] === 'object') {
              projectFinancials[projId].revenue += parseFloat(log[serial].leaseRevenue || log[serial].revenue || 0);
            }
          }
        } catch (e) {}
      }
      
      projectFinancials[projId].cost += parseFloat(opsData[i][opsPersonnelCostCol]) || 0;
    }
    
    // Update project rows
    let updatedCount = 0;
    
    for (let i = 1; i < projData.length; i++) {
      const recordId = projData[i][projRecordIdCol];
      if (projectRecordId && recordId !== projectRecordId) continue;
      
      const financials = projectFinancials[recordId] || { revenue: 0, cost: 0 };
      const margin = financials.revenue - financials.cost;
      const marginPct = financials.revenue > 0 
        ? ((margin / financials.revenue) * 100).toFixed(1) 
        : 0;
      
      if (projRevenueCol >= 0) {
        projSheet.getRange(i + 1, projRevenueCol + 1).setValue(financials.revenue);
      }
      if (projCostCol >= 0) {
        projSheet.getRange(i + 1, projCostCol + 1).setValue(financials.cost);
      }
      if (projMarginCol >= 0) {
        projSheet.getRange(i + 1, projMarginCol + 1).setValue(margin);
      }
      if (projMarginPctCol >= 0) {
        projSheet.getRange(i + 1, projMarginPctCol + 1).setValue(parseFloat(marginPct));
      }
      
      updatedCount++;
    }
    
    SpreadsheetApp.flush();
    
    Logger.log('✅ Updated ' + updatedCount + ' project records');
    
    return {
      success: true,
      updatedCount: updatedCount
    };
    
  } catch (error) {
    Logger.log('❌ Error in updateProjectFinancials: ' + error.toString());
    return { success: false, message: error.message };
  }
}

/**
 * Get Available Countries for filter dropdown
 */
function getAvailableCountries() {
  try {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const opsSheet = ss.getSheetByName(SHEETS.OPS);
    const opsData = opsSheet.getDataRange().getValues();
    const opsHeaders = opsData[0];
    
    const countryCol = opsHeaders.indexOf('Country');
    const recordStatusCol = opsHeaders.indexOf('Record Status');
    
    const countries = new Set();
    
    for (let i = 1; i < opsData.length; i++) {
      if (opsData[i][recordStatusCol] === 'Active') {
        const country = opsData[i][countryCol];
        if (country) countries.add(country);
      }
    }
    
    return {
      success: true,
      countries: Array.from(countries).sort()
    };
    
  } catch (error) {
    return { success: false, message: error.message, countries: [] };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// TEST FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

function testCommercialDashboard() {
  const result = getCommercialDashboardSummary();
  Logger.log(JSON.stringify(result, null, 2));
}

function testProjectReport() {
  const result = getProjectFinancialReport();
  Logger.log(JSON.stringify(result, null, 2));
}

function testEquipmentUtilization() {
  const result = getEquipmentUtilizationReport();
  Logger.log(JSON.stringify(result, null, 2));
}

function testUpdateProjectFinancials() {
  const result = updateProjectFinancials();
  Logger.log(JSON.stringify(result, null, 2));
}

Logger.log('✅ Commercial Analytics Module - LOADED');