/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║   FILE UPLOAD SYSTEM - GOOGLE DRIVE INTEGRATION              ║
 * ╚══════════════════════════════════════════════════════════════╝
 * 
 * Features:
 * - Upload files to Google Drive
 * - Organize by job (folders per job)
 * - Track Project Files, Images, Documents
 * - Store metadata in Field_Ops sheet
 * - Generate shareable links
 * - FIXED: Direct sheet write (no versioning issues)
 */

/**
 * Get or create root folder for Field Ops files
 */
function getFieldOpsRootFolder() {
  const folderName = 'Field_Ops_Files';
  const folders = DriveApp.getFoldersByName(folderName);
  
  if (folders.hasNext()) {
    return folders.next();
  } else {
    Logger.log('Creating root folder: ' + folderName);
    return DriveApp.createFolder(folderName);
  }
}

/**
 * Get or create folder for specific job
 */
function getJobFolder(jobNumber, clientName) {
  const rootFolder = getFieldOpsRootFolder();
  const folderName = jobNumber + ' - ' + clientName;
  
  const folders = rootFolder.getFoldersByName(folderName);
  
  if (folders.hasNext()) {
    return folders.next();
  } else {
    Logger.log('Creating job folder: ' + folderName);
    return rootFolder.createFolder(folderName);
  }
}

/**
 * Get or create subfolder for file type
 */
function getFileTypeFolder(jobFolder, fileType) {
  // fileType: 'Project Files', 'Images', 'Documents'
  const folders = jobFolder.getFoldersByName(fileType);
  
  if (folders.hasNext()) {
    return folders.next();
  } else {
    return jobFolder.createFolder(fileType);
  }
}

/**
 * Upload file to Drive
 */
function uploadFileToDrive(recordId, fileData, fileType) {
  Logger.log('=== uploadFileToDrive ===');
  Logger.log('Record ID: ' + recordId);
  Logger.log('File Type: ' + fileType);
  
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
    
    // Get file type subfolder
    const typeFolder = getFileTypeFolder(jobFolder, fileType);
    
    // Decode base64 file data
    const fileBlob = Utilities.newBlob(
      Utilities.base64Decode(fileData.data),
      fileData.mimeType,
      fileData.fileName
    );
    
    // Upload file
    const file = typeFolder.createFile(fileBlob);
    
    // Make file accessible to anyone with link
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    
    const fileInfo = {
      name: file.getName(),
      driveId: file.getId(),
      url: file.getUrl(),
      size: file.getSize(),
      mimeType: file.getMimeType(),
      uploadedBy: Session.getActiveUser().getEmail(),
      uploadedAt: new Date().toISOString(),
      folderId: typeFolder.getId()
    };
    
    // Update record with file info
    updateFileMetadata(recordId, fileType, fileInfo);
    
    Logger.log('✅ File uploaded successfully: ' + file.getName());
    
    return {
      success: true,
      file: fileInfo,
      message: 'File uploaded successfully'
    };
    
  } catch (error) {
    Logger.log('❌ Error uploading file: ' + error.toString());
    throw error;
  }
}

/**
 * Update file metadata in Field_Ops sheet - DIRECT WRITE
 */
function updateFileMetadata(recordId, fileType, fileInfo) {
  Logger.log('=== updateFileMetadata ===');
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Field_Ops');
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdIdx = headers.indexOf('Record ID');
    const statusIdx = headers.indexOf('Record Status');
    const fileColumnIdx = headers.indexOf(fileType);
    
    if (fileColumnIdx < 0) {
      throw new Error('File type column not found: ' + fileType);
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
      throw new Error('Active record not found');
    }
    
    // Get existing files
    const currentFiles = data[targetRow][fileColumnIdx];
    let filesData = { files: [] };
    
    if (currentFiles && String(currentFiles).trim() !== '') {
      try {
        filesData = JSON.parse(currentFiles);
        if (!filesData.files) {
          filesData = { files: [] };
        }
      } catch (e) {
        Logger.log('Warning: Could not parse existing files, creating new');
        filesData = { files: [] };
      }
    }
    
    // Add new file
    filesData.files.push(fileInfo);
    
    // ✅ FIXED: Write directly to sheet cell (no versioning)
    sheet.getRange(targetRow + 1, fileColumnIdx + 1).setValue(JSON.stringify(filesData));
    SpreadsheetApp.flush();
    
    Logger.log('✅ File metadata updated');
    
  } catch (error) {
    Logger.log('❌ Error updating file metadata: ' + error.toString());
    throw error;
  }
}

/**
 * Get files for a record - ONLY from Active record
 */
function getJobFiles(recordId) {
  Logger.log('=== getJobFiles ===');
  Logger.log('Record ID: ' + recordId);
  
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Field_Ops');
    
    if (!sheet) {
      return { projectFiles: [], images: [], documents: [] };
    }
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdIdx = headers.indexOf('Record ID');
    const statusIdx = headers.indexOf('Record Status');
    const projectFilesIdx = headers.indexOf('Project Files');
    const imagesIdx = headers.indexOf('Images');
    const documentsIdx = headers.indexOf('Documents');
    
    // Find Active record
    for (let i = 1; i < data.length; i++) {
      const rowRecordId = String(data[i][recordIdIdx] || '').trim();
      const rowStatus = String(data[i][statusIdx] || '').trim();
      
      if (rowRecordId === recordId && rowStatus === 'Active') {
        const parseFiles = (jsonStr) => {
          if (!jsonStr || String(jsonStr).trim() === '') {
            return [];
          }
          try {
            const parsed = JSON.parse(jsonStr);
            return parsed.files || [];
          } catch (e) {
            return [];
          }
        };
        
        return {
          projectFiles: projectFilesIdx >= 0 ? parseFiles(data[i][projectFilesIdx]) : [],
          images: imagesIdx >= 0 ? parseFiles(data[i][imagesIdx]) : [],
          documents: documentsIdx >= 0 ? parseFiles(data[i][documentsIdx]) : []
        };
      }
    }
    
    return { projectFiles: [], images: [], documents: [] };
    
  } catch (error) {
    Logger.log('Error getting job files: ' + error.toString());
    return { projectFiles: [], images: [], documents: [] };
  }
}

/**
 * Delete file from Drive and metadata - FIXED: Direct sheet write
 */
function deleteJobFile(recordId, fileType, driveId) {
  Logger.log('=== deleteJobFile ===');
  Logger.log('Record ID: ' + recordId);
  Logger.log('File Type: ' + fileType);
  Logger.log('Drive ID: ' + driveId);
  
  try {
    // Delete from Drive
    try {
      const file = DriveApp.getFileById(driveId);
      file.setTrashed(true);
      Logger.log('✅ File moved to trash in Drive');
    } catch (e) {
      Logger.log('⚠️ Could not delete file from Drive: ' + e.toString());
      // Continue anyway to remove from metadata
    }
    
    // Remove from metadata
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Field_Ops');
    
    const data = sheet.getDataRange().getValues();
    const headers = data[0];
    
    const recordIdIdx = headers.indexOf('Record ID');
    const statusIdx = headers.indexOf('Record Status');
    const fileColumnIdx = headers.indexOf(fileType);
    
    if (fileColumnIdx < 0) {
      throw new Error('File type column not found: ' + fileType);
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
      throw new Error('Active record not found');
    }
    
    // Get current files
    const currentFiles = data[targetRow][fileColumnIdx];
    let filesData = { files: [] };
    
    if (currentFiles && String(currentFiles).trim() !== '') {
      try {
        filesData = JSON.parse(currentFiles);
        if (!filesData.files) {
          filesData = { files: [] };
        }
      } catch (e) {
        throw new Error('Could not parse file data');
      }
    }
    
    Logger.log('Before delete - Files count: ' + filesData.files.length);
    
    // Remove file with matching driveId
    const filteredFiles = filesData.files.filter(f => f.driveId !== driveId);
    
    if (filteredFiles.length === filesData.files.length) {
      Logger.log('⚠️ File not found with Drive ID: ' + driveId);
    }
    
    filesData.files = filteredFiles;
    
    Logger.log('After delete - Files count: ' + filesData.files.length);
    
    // ✅ FIXED: Write directly to sheet cell (no versioning)
    sheet.getRange(targetRow + 1, fileColumnIdx + 1).setValue(JSON.stringify(filesData));
    SpreadsheetApp.flush(); // Force write
    
    Logger.log('✅ File deleted and saved to sheet');
    
    return {
      success: true,
      message: 'File deleted successfully',
      remainingFiles: filteredFiles.length,
      projectFiles: fileType === 'Project Files' ? filteredFiles : undefined,
      images: fileType === 'Images' ? filteredFiles : undefined,
      documents: fileType === 'Documents' ? filteredFiles : undefined
    };
    
  } catch (error) {
    Logger.log('❌ Error deleting file: ' + error.toString());
    throw error;
  }
}

/**
 * Get Drive folder URL for a job
 */
function getJobFolderUrl(recordId) {
  try {
    const record = getRecord('OPS', recordId);
    
    if (!record) {
      return null;
    }
    
    const jobNumber = record['Job Number'] || 'Unknown';
    const client = record['Client'] || 'Unknown';
    
    const jobFolder = getJobFolder(jobNumber, client);
    
    return {
      url: jobFolder.getUrl(),
      id: jobFolder.getId(),
      name: jobFolder.getName()
    };
    
  } catch (error) {
    Logger.log('Error getting job folder: ' + error.toString());
    return null;
  }
}