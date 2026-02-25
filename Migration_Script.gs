/**
 * ═══════════════════════════════════════════════════════════════════════════
 * DATA MODEL MIGRATION SCRIPT
 * Operations Excellence System - Phase 2B
 * 
 * PURPOSE: Migrate existing data to new schema with Projects hierarchy
 * 
 * INSTRUCTIONS:
 * 1. First, manually add the new columns to your sheets (see Schema_Additions.txt)
 * 2. Create the new "Projects" sheet with headers (see Projects_Sheet_Headers.csv)
 * 3. Add dropdown options to Drop_Down sheet
 * 4. Copy this entire file to Apps Script
 * 5. Run the migration functions in order
 * ═══════════════════════════════════════════════════════════════════════════
 */

// Your spreadsheet ID
const MIGRATION_SPREADSHEET_ID = '1gF3wHxVDT3zx4dPIO99hwq4MIAcVfj2jRjtK041DYts';

/**
 * STEP 1: Create Projects from existing Jobs
 * Groups jobs by Client + Country and creates project records
 */
function migrateStep1_CreateProjects() {
  const ss = SpreadsheetApp.openById(MIGRATION_SPREADSHEET_ID);
  
  // Check if Projects sheet exists
  let projectsSheet = ss.getSheetByName('Projects');
  if (!projectsSheet) {
    Logger.log('❌ Projects sheet not found. Please create it first with the headers.');
    Logger.log('Headers: Record ID,Project ID,Project Name,Project Type,Main Client,End Client,...');
    return;
  }
  
  const opsSheet = ss.getSheetByName('Field_Ops');
  if (!opsSheet) {
    Logger.log('❌ Field_Ops sheet not found');
    return;
  }
  
  // Get Field_Ops data
  const opsData = opsSheet.getDataRange().getValues();
  const opsHeaders = opsData[0];
  
  // Find column indices
  const clientCol = opsHeaders.indexOf('Client');
  const countryCol = opsHeaders.indexOf('Country');
  const endClientCol = opsHeaders.indexOf('End Client');
  const scopeCol = opsHeaders.indexOf('Scope');
  const startDateCol = opsHeaders.indexOf('Start Date');
  const endDateCol = opsHeaders.indexOf('End Date');
  const statusCol = opsHeaders.indexOf('Record Status');
  const recordIdCol = opsHeaders.indexOf('Record ID');
  
  if (clientCol === -1 || countryCol === -1) {
    Logger.log('❌ Required columns not found');
    return;
  }
  
  // Group jobs by Client + Country
  const projectGroups = {};
  
  for (let i = 1; i < opsData.length; i++) {
    if (opsData[i][statusCol] !== 'Active') continue;
    
    const client = String(opsData[i][clientCol] || '').trim();
    const country = String(opsData[i][countryCol] || '').trim();
    
    if (!client) continue;
    
    const key = `${client}|||${country}`;
    
    if (!projectGroups[key]) {
      projectGroups[key] = {
        client: client,
        country: country,
        endClient: opsData[i][endClientCol] || '',
        scope: opsData[i][scopeCol] || '',
        jobs: [],
        startDate: null,
        endDate: null
      };
    }
    
    projectGroups[key].jobs.push({
      recordId: opsData[i][recordIdCol],
      rowIndex: i
    });
    
    // Track earliest start and latest end
    const startDate = opsData[i][startDateCol];
    const endDate = opsData[i][endDateCol];
    
    if (startDate && (!projectGroups[key].startDate || startDate < projectGroups[key].startDate)) {
      projectGroups[key].startDate = startDate;
    }
    if (endDate && (!projectGroups[key].endDate || endDate > projectGroups[key].endDate)) {
      projectGroups[key].endDate = endDate;
    }
  }
  
  Logger.log(`📊 Found ${Object.keys(projectGroups).length} unique Client+Country combinations`);
  
  // Get Projects headers
  const projectsData = projectsSheet.getDataRange().getValues();
  const projectsHeaders = projectsData[0];
  
  // Find Projects column indices
  const pRecordIdCol = projectsHeaders.indexOf('Record ID');
  const pProjectIdCol = projectsHeaders.indexOf('Project ID');
  const pProjectNameCol = projectsHeaders.indexOf('Project Name');
  const pProjectTypeCol = projectsHeaders.indexOf('Project Type');
  const pMainClientCol = projectsHeaders.indexOf('Main Client');
  const pEndClientCol = projectsHeaders.indexOf('End Client');
  const pCountryCol = projectsHeaders.indexOf('Country');
  const pStartDateCol = projectsHeaders.indexOf('Project Start Date');
  const pEndDateCol = projectsHeaders.indexOf('Project End Date');
  const pStatusCol = projectsHeaders.indexOf('Project Status');
  const pVersionCol = projectsHeaders.indexOf('Version');
  const pRecordStatusCol = projectsHeaders.indexOf('Record Status');
  const pCreatedAtCol = projectsHeaders.indexOf('Created At');
  const pCreatedByCol = projectsHeaders.indexOf('Created By');
  const pUpdatedAtCol = projectsHeaders.indexOf('Updated At');
  const pUpdatedByCol = projectsHeaders.indexOf('Updated By');
  
  // Create project records
  const newProjects = [];
  let projectCounter = 1;
  const year = new Date().getFullYear();
  const userEmail = Session.getActiveUser().getEmail();
  const now = new Date().toISOString();
  
  // Store mapping for later use
  const projectMapping = {};
  
  for (const key in projectGroups) {
    const group = projectGroups[key];
    const projectId = `PRJ-${year}-${String(projectCounter).padStart(3, '0')}`;
    const recordId = Utilities.getUuid();
    
    // Determine project type from scope
    let projectType = 'Other';
    const scope = String(group.scope).toLowerCase();
    if (scope.includes('df') && scope.includes('dwm')) {
      projectType = 'DF & DWM';
    } else if (scope.includes('df')) {
      projectType = 'DF Only';
    } else if (scope.includes('dwm')) {
      projectType = 'DWM Only';
    }
    
    const projectName = `${group.client} - ${group.country} Operations`;
    
    // Create row with correct column count
    const newRow = new Array(projectsHeaders.length).fill('');
    newRow[pRecordIdCol] = recordId;
    newRow[pProjectIdCol] = projectId;
    newRow[pProjectNameCol] = projectName;
    newRow[pProjectTypeCol] = projectType;
    newRow[pMainClientCol] = group.client;
    newRow[pEndClientCol] = group.endClient;
    newRow[pCountryCol] = group.country;
    newRow[pStartDateCol] = group.startDate || '';
    newRow[pEndDateCol] = group.endDate || '';
    newRow[pStatusCol] = 'Active';
    newRow[pVersionCol] = 1;
    newRow[pRecordStatusCol] = 'Active';
    newRow[pCreatedAtCol] = now;
    newRow[pCreatedByCol] = userEmail;
    newRow[pUpdatedAtCol] = now;
    newRow[pUpdatedByCol] = userEmail;
    
    newProjects.push(newRow);
    
    // Store mapping
    projectMapping[key] = {
      recordId: recordId,
      projectId: projectId,
      projectName: projectName,
      jobs: group.jobs
    };
    
    projectCounter++;
  }
  
  // Write projects to sheet
  if (newProjects.length > 0) {
    const startRow = projectsSheet.getLastRow() + 1;
    projectsSheet.getRange(startRow, 1, newProjects.length, projectsHeaders.length).setValues(newProjects);
    Logger.log(`✅ Created ${newProjects.length} projects`);
  }
  
  // Store mapping in script properties for Step 2
  const scriptProps = PropertiesService.getScriptProperties();
  scriptProps.setProperty('PROJECT_MAPPING', JSON.stringify(projectMapping));
  
  Logger.log('✅ Step 1 complete. Run migrateStep2_LinkJobsToProjects() next.');
  
  return projectMapping;
}

/**
 * STEP 2: Link existing Jobs to their Projects
 * Updates Field_Ops with Project ID references
 */
function migrateStep2_LinkJobsToProjects() {
  const ss = SpreadsheetApp.openById(MIGRATION_SPREADSHEET_ID);
  const opsSheet = ss.getSheetByName('Field_Ops');
  
  if (!opsSheet) {
    Logger.log('❌ Field_Ops sheet not found');
    return;
  }
  
  // Get mapping from Step 1
  const scriptProps = PropertiesService.getScriptProperties();
  const mappingJson = scriptProps.getProperty('PROJECT_MAPPING');
  
  if (!mappingJson) {
    Logger.log('❌ Project mapping not found. Run migrateStep1_CreateProjects() first.');
    return;
  }
  
  const projectMapping = JSON.parse(mappingJson);
  
  // Get Field_Ops data
  const opsData = opsSheet.getDataRange().getValues();
  const opsHeaders = opsData[0];
  
  // Find new column indices
  const projectIdCol = opsHeaders.indexOf('Project ID');
  const projectNameCol = opsHeaders.indexOf('Project Name');
  const jobSequenceCol = opsHeaders.indexOf('Job Sequence');
  const jobStatusCol = opsHeaders.indexOf('Job Status');
  
  if (projectIdCol === -1) {
    Logger.log('❌ "Project ID" column not found in Field_Ops. Please add the new columns first.');
    Logger.log('Required columns: Project ID, Project Name, Job Sequence, Job Status, Completion %');
    return;
  }
  
  let updatedCount = 0;
  
  // Update each job with its project reference
  for (const key in projectMapping) {
    const project = projectMapping[key];
    
    project.jobs.forEach((job, index) => {
      const rowNum = job.rowIndex + 1; // Convert to 1-based row number
      
      // Update Project ID
      if (projectIdCol >= 0) {
        opsSheet.getRange(rowNum, projectIdCol + 1).setValue(project.recordId);
      }
      
      // Update Project Name
      if (projectNameCol >= 0) {
        opsSheet.getRange(rowNum, projectNameCol + 1).setValue(project.projectName);
      }
      
      // Update Job Sequence
      if (jobSequenceCol >= 0) {
        opsSheet.getRange(rowNum, jobSequenceCol + 1).setValue(index + 1);
      }
      
      // Set default Job Status
      if (jobStatusCol >= 0) {
        opsSheet.getRange(rowNum, jobStatusCol + 1).setValue('Active');
      }
      
      updatedCount++;
    });
  }
  
  SpreadsheetApp.flush();
  Logger.log(`✅ Updated ${updatedCount} jobs with project references`);
  Logger.log('✅ Step 2 complete. Run migrateStep3_UpdateEquipmentLifecycle() next.');
}

/**
 * STEP 3: Update Equipment Lifecycle Status
 * Maps existing Asset Status to new Lifecycle Status
 */
function migrateStep3_UpdateEquipmentLifecycle() {
  const ss = SpreadsheetApp.openById(MIGRATION_SPREADSHEET_ID);
  const invSheet = ss.getSheetByName('Inventory');
  
  if (!invSheet) {
    Logger.log('❌ Inventory sheet not found');
    return;
  }
  
  const invData = invSheet.getDataRange().getValues();
  const invHeaders = invData[0];
  
  // Find column indices
  const assetStatusCol = invHeaders.indexOf('Asset Status');
  const lifecycleStatusCol = invHeaders.indexOf('Lifecycle Status');
  const recordStatusCol = invHeaders.indexOf('Record Status');
  const leaseToCol = invHeaders.indexOf('Lease To');
  const leaseActiveCol = invHeaders.indexOf('Lease Active');
  
  if (lifecycleStatusCol === -1) {
    Logger.log('❌ "Lifecycle Status" column not found in Inventory. Please add the new columns first.');
    return;
  }
  
  let updatedCount = 0;
  const updates = [];
  
  for (let i = 1; i < invData.length; i++) {
    if (invData[i][recordStatusCol] !== 'Active') continue;
    
    const assetStatus = String(invData[i][assetStatusCol] || '').trim().toLowerCase();
    const leaseTo = invData[i][leaseToCol];
    const leaseActive = String(invData[i][leaseActiveCol] || '').toLowerCase();
    
    let lifecycleStatus = 'Available';
    
    // Map status
    if (assetStatus === 'rental' || leaseActive === 'yes') {
      lifecycleStatus = 'On Rig';
    } else if (assetStatus === 'standby') {
      lifecycleStatus = 'Standby';
    } else if (assetStatus === 'in repair' || assetStatus === 'maintenance') {
      lifecycleStatus = 'In Repair';
    } else if (assetStatus === 'retired' || assetStatus === 'disposed') {
      lifecycleStatus = 'Retired';
    }
    
    updates.push({
      row: i + 1,
      status: lifecycleStatus
    });
    updatedCount++;
  }
  
  // Batch update
  updates.forEach(u => {
    invSheet.getRange(u.row, lifecycleStatusCol + 1).setValue(u.status);
  });
  
  SpreadsheetApp.flush();
  Logger.log(`✅ Updated ${updatedCount} equipment records with lifecycle status`);
  Logger.log('✅ Step 3 complete. Run migrateStep4_InitializeAssignmentHistory() next.');
}

/**
 * STEP 4: Initialize Assignment History for equipment with existing leases
 */
function migrateStep4_InitializeAssignmentHistory() {
  const ss = SpreadsheetApp.openById(MIGRATION_SPREADSHEET_ID);
  const invSheet = ss.getSheetByName('Inventory');
  const opsSheet = ss.getSheetByName('Field_Ops');
  
  if (!invSheet || !opsSheet) {
    Logger.log('❌ Required sheets not found');
    return;
  }
  
  const invData = invSheet.getDataRange().getValues();
  const invHeaders = invData[0];
  const opsData = opsSheet.getDataRange().getValues();
  const opsHeaders = opsData[0];
  
  // Find Inventory columns
  const serialCol = invHeaders.indexOf('Ser. No.');
  const leaseToCol = invHeaders.indexOf('Lease To');
  const leaseStartCol = invHeaders.indexOf('Lease Start Date');
  const dailyRateCol = invHeaders.indexOf('Daily Rental Rate (USD)');
  const assignmentHistoryCol = invHeaders.indexOf('Assignment History');
  const currentJobRecordIdCol = invHeaders.indexOf('Current Job Record ID');
  const currentJobNumberCol = invHeaders.indexOf('Current Job Number');
  const recordStatusCol = invHeaders.indexOf('Record Status');
  
  if (assignmentHistoryCol === -1) {
    Logger.log('❌ "Assignment History" column not found. Please add new columns first.');
    return;
  }
  
  // Find Field_Ops columns
  const opsEquipListCol = opsHeaders.indexOf('Equipment List');
  const opsJobNumberCol = opsHeaders.indexOf('Job Number');
  const opsRecordIdCol = opsHeaders.indexOf('Record ID');
  const opsClientCol = opsHeaders.indexOf('Client');
  const opsStartCol = opsHeaders.indexOf('Start Date');
  const opsEndCol = opsHeaders.indexOf('End Date');
  const opsRecordStatusCol = opsHeaders.indexOf('Record Status');
  
  // Build equipment -> job mapping from Field_Ops
  const equipmentToJob = {};
  
  for (let i = 1; i < opsData.length; i++) {
    if (opsData[i][opsRecordStatusCol] !== 'Active') continue;
    
    const equipList = String(opsData[i][opsEquipListCol] || '');
    if (!equipList) continue;
    
    const serials = equipList.split(',').map(s => s.trim()).filter(s => s);
    
    serials.forEach(serial => {
      equipmentToJob[serial] = {
        jobRecordId: opsData[i][opsRecordIdCol],
        jobNumber: opsData[i][opsJobNumberCol] || 'N/A',
        client: opsData[i][opsClientCol] || '',
        startDate: opsData[i][opsStartCol] || '',
        endDate: opsData[i][opsEndCol] || ''
      };
    });
  }
  
  Logger.log(`📊 Found ${Object.keys(equipmentToJob).length} equipment-job relationships`);
  
  let updatedCount = 0;
  
  for (let i = 1; i < invData.length; i++) {
    if (invData[i][recordStatusCol] !== 'Active') continue;
    
    const serial = String(invData[i][serialCol] || '').trim();
    const leaseTo = invData[i][leaseToCol];
    const leaseStart = invData[i][leaseStartCol];
    const dailyRate = invData[i][dailyRateCol] || 0;
    
    // Check if this equipment is linked to a job
    const jobInfo = equipmentToJob[serial];
    
    if (jobInfo) {
      // Initialize assignment history
      const historyEntry = [{
        jobRecordId: jobInfo.jobRecordId,
        jobNumber: jobInfo.jobNumber,
        client: jobInfo.client,
        startDate: jobInfo.startDate ? new Date(jobInfo.startDate).toISOString() : '',
        endDate: jobInfo.endDate ? new Date(jobInfo.endDate).toISOString() : '',
        dailyRate: dailyRate,
        status: 'Active'
      }];
      
      // Update columns
      invSheet.getRange(i + 1, assignmentHistoryCol + 1).setValue(JSON.stringify(historyEntry));
      
      if (currentJobRecordIdCol >= 0) {
        invSheet.getRange(i + 1, currentJobRecordIdCol + 1).setValue(jobInfo.jobRecordId);
      }
      
      if (currentJobNumberCol >= 0) {
        invSheet.getRange(i + 1, currentJobNumberCol + 1).setValue(jobInfo.jobNumber);
      }
      
      updatedCount++;
    }
  }
  
  SpreadsheetApp.flush();
  Logger.log(`✅ Updated ${updatedCount} equipment records with assignment history`);
  Logger.log('✅ Step 4 complete. Migration finished!');
  Logger.log('');
  Logger.log('📋 SUMMARY:');
  Logger.log('1. Projects sheet created with grouped entries');
  Logger.log('2. Jobs linked to their projects');
  Logger.log('3. Equipment lifecycle status initialized');
  Logger.log('4. Assignment history created for linked equipment');
  Logger.log('');
  Logger.log('🎯 NEXT STEPS:');
  Logger.log('1. Review created projects and adjust names/details as needed');
  Logger.log('2. Update the Code.gs with new CRUD functions for Projects');
  Logger.log('3. Update Index.html with Projects UI');
}

/**
 * RUN ALL MIGRATION STEPS IN SEQUENCE
 * Use this after adding all new columns to sheets
 */
function runFullMigration() {
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('🚀 STARTING FULL DATA MODEL MIGRATION');
  Logger.log('═══════════════════════════════════════════════════════════');
  
  Logger.log('\n📌 STEP 1: Creating Projects...');
  migrateStep1_CreateProjects();
  
  Logger.log('\n📌 STEP 2: Linking Jobs to Projects...');
  migrateStep2_LinkJobsToProjects();
  
  Logger.log('\n📌 STEP 3: Updating Equipment Lifecycle...');
  migrateStep3_UpdateEquipmentLifecycle();
  
  Logger.log('\n📌 STEP 4: Initializing Assignment History...');
  migrateStep4_InitializeAssignmentHistory();
  
  Logger.log('\n═══════════════════════════════════════════════════════════');
  Logger.log('✅ MIGRATION COMPLETE');
  Logger.log('═══════════════════════════════════════════════════════════');
}

/**
 * VERIFICATION: Check migration results
 */
function verifyMigration() {
  const ss = SpreadsheetApp.openById(MIGRATION_SPREADSHEET_ID);
  
  Logger.log('═══════════════════════════════════════════════════════════');
  Logger.log('🔍 MIGRATION VERIFICATION');
  Logger.log('═══════════════════════════════════════════════════════════');
  
  // Check Projects
  const projectsSheet = ss.getSheetByName('Projects');
  if (projectsSheet) {
    const projectCount = projectsSheet.getLastRow() - 1;
    Logger.log(`✅ Projects sheet: ${projectCount} projects`);
  } else {
    Logger.log('❌ Projects sheet not found');
  }
  
  // Check Field_Ops
  const opsSheet = ss.getSheetByName('Field_Ops');
  if (opsSheet) {
    const opsData = opsSheet.getDataRange().getValues();
    const opsHeaders = opsData[0];
    const projectIdCol = opsHeaders.indexOf('Project ID');
    
    if (projectIdCol >= 0) {
      let linkedJobs = 0;
      for (let i = 1; i < opsData.length; i++) {
        if (opsData[i][projectIdCol]) linkedJobs++;
      }
      Logger.log(`✅ Field_Ops: ${linkedJobs} jobs linked to projects`);
    } else {
      Logger.log('⚠️ Field_Ops: Project ID column not found');
    }
  }
  
  // Check Inventory
  const invSheet = ss.getSheetByName('Inventory');
  if (invSheet) {
    const invData = invSheet.getDataRange().getValues();
    const invHeaders = invData[0];
    const lifecycleCol = invHeaders.indexOf('Lifecycle Status');
    const historyCol = invHeaders.indexOf('Assignment History');
    
    if (lifecycleCol >= 0) {
      const statusCounts = {};
      for (let i = 1; i < invData.length; i++) {
        const status = invData[i][lifecycleCol] || 'Not Set';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
      }
      Logger.log('✅ Inventory Lifecycle Status Distribution:');
      for (const s in statusCounts) {
        Logger.log(`   ${s}: ${statusCounts[s]}`);
      }
    } else {
      Logger.log('⚠️ Inventory: Lifecycle Status column not found');
    }
    
    if (historyCol >= 0) {
      let withHistory = 0;
      for (let i = 1; i < invData.length; i++) {
        if (invData[i][historyCol]) withHistory++;
      }
      Logger.log(`✅ Inventory: ${withHistory} equipment with assignment history`);
    }
  }
  
  Logger.log('═══════════════════════════════════════════════════════════');
}