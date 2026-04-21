// ================================================================
// Google Apps Script - SIMRS Pegawai V2 (Lengkap + Upload File)
// SALIN SELURUH KODE INI ke https://script.google.com
// ================================================================

const SHEET_NAME = 'Pegawai';
const USERS_SHEET_NAME = 'Pengguna';

function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    const headers = [
      'ID', 'Nama', 'NIP', 'JenisPegawai', 'UnitKerja',
      'SubUnit', 'Ruangan', 'Jabatan', 'TanggalMasuk',
      'LinkSTR', 'LinkSIP', 'LinkIjazah', 'LinkSK', 'LinkSertifikat',
      'DokumenTambahan', 'CreatedAt', 'UpdatedAt'
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#1e40af')
      .setFontColor('#ffffff')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, headers.length);
  }
  return sheet;
}

function setupUsersSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(USERS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(USERS_SHEET_NAME);
    const headers = [
      'ID', 'Username', 'Password', 'LevelAkses',
      'NamaLengkap', 'Aktif', 'CreatedAt', 'UpdatedAt'
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#065f46')
      .setFontColor('#ffffff')
      .setHorizontalAlignment('center');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, headers.length);
  }
  return sheet;
}

function doGet(e) {
  try {
    const action = e.parameter.action || 'getAll';
    const sheet = setupSheet();
    const usersSheet = setupUsersSheet();
    
    if (action === 'ping') {
      return ContentService.createTextOutput(JSON.stringify({success: true, message: 'SIMRS API siap!'})).setMimeType(ContentService.MimeType.JSON);
    }
    
    if (action === 'getAll') {
      return ContentService.createTextOutput(JSON.stringify({success: true, data: readAllData(sheet)})).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === 'getUsers') {
      return ContentService.createTextOutput(JSON.stringify({success: true, data: readAllUsers(usersSheet)})).setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({success: false, error: 'Action tidak dikenali'})).setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({success: false, error: error.toString()})).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    const sheet = setupSheet();
    const usersSheet = setupUsersSheet();
    const data = JSON.parse(e.postData.contents);
    const action = data.action;

    if (action === 'create') {
      const item = data.data;
      const id = Utilities.getUuid();
      const now = new Date().toISOString();
      const row = [
        id, item.nama, item.nip, item.jenisPegawai, item.unitKerja,
        item.subUnit || '', item.ruangan || '', item.jabatan || '',
        item.tanggalMasuk || '', item.linkSTR || '', item.linkSIP || '',
        item.linkIjazah || '', item.linkSK || '', item.linkSertifikat || '',
        JSON.stringify(item.dokumenTambahan || []),
        now, now
      ];
      sheet.appendRow(row);
      return ContentService.createTextOutput(JSON.stringify({success: true, id})).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === 'bulkCreate') {
      const items = data.data;
      const now = new Date().toISOString();
      const rows = items.map(item => [
        Utilities.getUuid(),
        item.nama, item.nip, item.jenisPegawai, item.unitKerja,
        item.subUnit || '', item.ruangan || '', item.jabatan || '',
        item.tanggalMasuk || '', item.linkSTR || '', item.linkSIP || '',
        item.linkIjazah || '', item.linkSK || '', item.linkSertifikat || '',
        JSON.stringify(item.dokumenTambahan || []),
        now, now
      ]);
      if (rows.length > 0) {
        sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, 17).setValues(rows);
      }
      return ContentService.createTextOutput(JSON.stringify({success: true, count: rows.length})).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === 'update') {
      const id = data.id;
      const item = data.data;
      const now = new Date().toISOString();
      const range = sheet.getDataRange();
      const values = range.getValues();
      
      for (let i = 1; i < values.length; i++) {
        if (values[i][0] === id) {
          const row = [
            values[i][0], // ID tetap
            item.nama, item.nip, item.jenisPegawai, item.unitKerja,
            item.subUnit || '', item.ruangan || '', item.jabatan || '',
            item.tanggalMasuk || '', item.linkSTR || '', item.linkSIP || '',
            item.linkIjazah || '', item.linkSK || '', item.linkSertifikat || '',
            JSON.stringify(item.dokumenTambahan || []),
            now
          ];
          sheet.getRange(i + 1, 1, 1, 17).setValues([row]);
          return ContentService.createTextOutput(JSON.stringify({success: true})).setMimeType(ContentService.MimeType.JSON);
        }
      }
      return ContentService.createTextOutput(JSON.stringify({success: false, error: 'ID tidak ditemukan'})).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === 'delete') {
      const id = data.id;
      const range = sheet.getDataRange();
      const values = range.getValues();
      
      for (let i = 1; i < values.length; i++) {
        if (values[i][0] === id) {
          sheet.deleteRow(i + 1);
          return ContentService.createTextOutput(JSON.stringify({success: true})).setMimeType(ContentService.MimeType.JSON);
        }
      }
      return ContentService.createTextOutput(JSON.stringify({success: false, error: 'ID tidak ditemukan'})).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === 'createUser') {
      const u = data.data || {};
      const username = String(u.username || '').trim();
      const password = String(u.password || '').trim();
      const levelAkses = String(u.levelAkses || '').trim();
      const namaLengkap = String(u.namaLengkap || '').trim();
      const aktif = u.aktif === false ? false : true;

      if (!username || !password || !levelAkses) {
        return ContentService.createTextOutput(JSON.stringify({
          success: false,
          error: 'username, password, dan levelAkses wajib diisi'
        })).setMimeType(ContentService.MimeType.JSON);
      }

      const users = readAllUsers(usersSheet);
      const exists = users.some(x => String(x.username).toLowerCase() === username.toLowerCase());
      if (exists) {
        return ContentService.createTextOutput(JSON.stringify({
          success: false,
          error: 'Username sudah digunakan'
        })).setMimeType(ContentService.MimeType.JSON);
      }

      const id = Utilities.getUuid();
      const now = new Date().toISOString();
      usersSheet.appendRow([
        id, username, password, levelAkses,
        namaLengkap, aktif ? 'TRUE' : 'FALSE', now, now
      ]);

      return ContentService.createTextOutput(JSON.stringify({
        success: true,
        data: { id, username, levelAkses, namaLengkap, aktif, createdAt: now, updatedAt: now }
      })).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === 'updateUser') {
      const id = data.id;
      const u = data.data || {};
      const username = u.username != null ? String(u.username).trim() : null;
      const password = u.password != null ? String(u.password).trim() : null;
      const levelAkses = u.levelAkses != null ? String(u.levelAkses).trim() : null;
      const namaLengkap = u.namaLengkap != null ? String(u.namaLengkap).trim() : null;
      const aktif = u.aktif != null ? !!u.aktif : null;

      const range = usersSheet.getDataRange();
      const values = range.getValues();

      for (let i = 1; i < values.length; i++) {
        if (values[i][0] === id) {
          if (username) {
            for (let j = 1; j < values.length; j++) {
              if (j !== i && String(values[j][1]).toLowerCase() === username.toLowerCase()) {
                return ContentService.createTextOutput(JSON.stringify({
                  success: false,
                  error: 'Username sudah digunakan'
                })).setMimeType(ContentService.MimeType.JSON);
              }
            }
          }

          const now = new Date().toISOString();
          const nextUsername = username != null ? username : values[i][1];
          const nextPassword = password != null ? password : values[i][2];
          const nextLevel = levelAkses != null ? levelAkses : values[i][3];
          const nextNama = namaLengkap != null ? namaLengkap : values[i][4];
          const nextAktif = aktif != null ? (aktif ? 'TRUE' : 'FALSE') : values[i][5];
          const createdAt = values[i][6] || now;

          usersSheet.getRange(i + 1, 1, 1, 8).setValues([[
            values[i][0], nextUsername, nextPassword, nextLevel,
            nextNama, nextAktif, createdAt, now
          ]]);

          return ContentService.createTextOutput(JSON.stringify({ success: true })).setMimeType(ContentService.MimeType.JSON);
        }
      }

      return ContentService.createTextOutput(JSON.stringify({
        success: false,
        error: 'User tidak ditemukan'
      })).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === 'deleteUser') {
      const id = data.id;
      const values = usersSheet.getDataRange().getValues();
      for (let i = 1; i < values.length; i++) {
        if (values[i][0] === id) {
          usersSheet.deleteRow(i + 1);
          return ContentService.createTextOutput(JSON.stringify({ success: true })).setMimeType(ContentService.MimeType.JSON);
        }
      }
      return ContentService.createTextOutput(JSON.stringify({
        success: false,
        error: 'User tidak ditemukan'
      })).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === 'uploadFile') {
      const fileData = data.data;
      const folderName = fileData.folderName || 'Dokumen';
      
      // Buat folder SIMRS jika belum ada
      const root = DriveApp.getRootFolder();
      let simrsFolder = null;
      const folders = root.getFoldersByName('SIMRS_Dokumen');
      if (folders.hasNext()) {
        simrsFolder = folders.next();
      } else {
        simrsFolder = root.createFolder('SIMRS_Dokumen');
      }
      
      // Buat subfolder
      let subFolder = null;
      const subFolders = simrsFolder.getFoldersByName(folderName);
      if (subFolders.hasNext()) {
        subFolder = subFolders.next();
      } else {
        subFolder = simrsFolder.createFolder(folderName);
      }
      
      // Upload file
      const decoded = Utilities.base64Decode(fileData.base64Content);
      const blob = Utilities.newBlob(decoded, fileData.mimeType, fileData.fileName);
      const file = subFolder.createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      
      const viewUrl = `https://drive.google.com/file/d/${file.getId()}/view?usp=sharing`;
      return ContentService.createTextOutput(JSON.stringify({
        success: true,
        url: viewUrl,
        id: file.getId(),
        name: file.getName()
      })).setMimeType(ContentService.MimeType.JSON);
    }

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false, 
      error: error.toString(),
      stack: error.stack
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function readAllData(sheet) {
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  
  return data.slice(1).map(row => ({
    id: row[0] || '',
    nama: row[1] || '',
    nip: row[2] || '',
    jenisPegawai: row[3] || '',
    unitKerja: row[4] || '',
    subUnit: row[5] || '',
    ruangan: row[6] || '',
    jabatan: row[7] || '',
    tanggalMasuk: row[8] || '',
    linkSTR: row[9] || '',
    linkSIP: row[10] || '',
    linkIjazah: row[11] || '',
    linkSK: row[12] || '',
    linkSertifikat: row[13] || '',
    dokumenTambahan: row[14] ? JSON.parse(row[14]) : [],
    createdAt: row[15] || '',
    updatedAt: row[16] || ''
  }));
}

function readAllUsers(sheet) {
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];

  return data.slice(1).map(row => ({
    id: row[0] || '',
    username: row[1] || '',
    password: row[2] || '',
    levelAkses: row[3] || '',
    namaLengkap: row[4] || '',
    aktif: String(row[5]).toUpperCase() === 'TRUE',
    createdAt: row[6] || '',
    updatedAt: row[7] || ''
  }));
}

// Test function - jalankan di Apps Script Editor
function testAPI() {
  console.log('Testing...');
  setupSheet();
  setupUsersSheet();
  console.log('Sheets ready');
}

