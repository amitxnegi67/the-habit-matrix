/**
 * Google Apps Script to automatically generate a Habit Tracker Dashboard.
 * 
 * INSTRUCTIONS:
 * 1. Open Google Sheets and create a new blank spreadsheet.
 * 2. Click on "Extensions" -> "Apps Script".
 * 3. Delete any code in the editor and paste ALL of this code in.
 * 4. Click the "Save" icon (disk) or press Cmd+S/Ctrl+S.
 * 5. Click the "Run" button at the top menu.
 * 6. (Google will ask for permissions since it's a script accessing your sheet -> Review Permissions -> Allow).
 * 7. Go back to your Google Sheet! Your dashboard will be fully rendered with checkboxes and charts.
 */

function createHabitTracker() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetName = "Habit Dashboard";
  
  var existing = ss.getSheetByName(sheetName);
  if (existing) {
    ss.deleteSheet(existing);
  }
  
  var sheet = ss.insertSheet(sheetName);
  
  // Basic Formatting
  sheet.getRange("A1:AM50").setFontFamily("Inter, sans-serif").setVerticalAlignment("middle");
  
  // --- Dashboard Header ---
  sheet.getRange("A1:AF3").setBackground("#4f46e5");
  sheet.getRange("A2").setValue("Habit Dashboard").setFontSize(24).setFontWeight("bold").setFontColor("white");
  var ds = new Date();
  var monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  sheet.getRange("N2").setValue(monthNames[ds.getMonth()] + " " + ds.getFullYear()).setFontSize(20).setFontWeight("bold").setFontColor("white");
  
  // --- Habits & Top Row Headers ---
  var headerRow = 5;
  sheet.getRange("A" + headerRow).setValue("Habit").setFontWeight("bold").setBackground("#1e293b").setFontColor("white");
  
  // Generate Days 1-31
  var days = [];
  for(var i=1; i<=31; i++) { days.push(i); }
  sheet.getRange(headerRow, 2, 1, 31).setValues([days])
       .setFontWeight("bold").setBackground("#1e293b").setFontColor("white").setHorizontalAlignment("center");
       
  // Set column widths
  sheet.setColumnWidth(1, 200);
  for(var c=2; c<=32; c++){
    sheet.setColumnWidth(c, 28);
  }
  
  // --- Populate Top 5 Habits ---
  var top5 = ["Exercise 30 mins", "Read 20 pages", "Meditate 10 mins", "Drink 2L Water", "Sleep 8 Hours", "", "", "", "", ""];
  var habitRange = sheet.getRange(headerRow + 1, 1, 10, 1);
  var habitsData = [];
  for(var i=0; i<10; i++) { habitsData.push([top5[i]]); }
  habitRange.setValues(habitsData).setBackground("#f8fafc");
  
  // --- Insert Checkboxes ---
  var checkRange = sheet.getRange(headerRow + 1, 2, 10, 31);
  var rule = SpreadsheetApp.newDataValidation().requireCheckbox().build();
  checkRange.setDataValidation(rule).setHorizontalAlignment("center");
  
  // Row banding colors for checkboxes
  for(var r=0; r<10; r+=2) {
    sheet.getRange(headerRow + 1 + r, 2, 1, 31).setBackground("#f1f5f9");
    sheet.getRange(headerRow + 2 + r, 2, 1, 31).setBackground("#ffffff");
  }

  // --- Statistics Columns ---
  sheet.getRange(headerRow, 33).setValue("Total %").setFontWeight("bold").setBackground("#1e293b").setFontColor("white");
  sheet.setColumnWidth(33, 80);
  
  // Formulas for Total % for each habit row
  for(var r=0; r<10; r++) {
    var rowNum = headerRow + 1 + r;
    sheet.getRange(rowNum, 33).setFormula("=IF(ISBLANK(A" + rowNum + "), \"\", COUNTIF(B" + rowNum + ":AF" + rowNum + ", TRUE) / 31)")
         .setNumberFormat("0%").setFontWeight("bold");
  }

  // --- Daily Completion Bottom Row ---
  var dailyRow = headerRow + 11;
  sheet.getRange(dailyRow, 1).setValue("Daily Completion %").setFontWeight("bold").setBackground("#e2e8f0");
  for (var c=2; c<=32; c++) {
    var startCell = sheet.getRange(headerRow + 1, c).getA1Notation();
    var endCell = sheet.getRange(headerRow + 10, c).getA1Notation();
    sheet.getRange(dailyRow, c).setFormula("=IF(COUNTA(A" + (headerRow+1) + ":A" + (headerRow+10) + ")>0, COUNTIF(" + startCell + ":" + endCell + ", TRUE)/COUNTA($A$" + (headerRow+1) + ":$A$" + (headerRow+10) + "), 0)")
         .setNumberFormat("0%").setFontSize(9).setFontWeight("bold");
  }
  
  // Conditional formatting for Checkboxes (Green when checked)
  var condRule = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=B6=TRUE')
    .setBackground("#10b981") // Green
    .setFontColor("#10b981")
    .setRanges([checkRange])
    .build();
  var rules = sheet.getConditionalFormatRules();
  rules.push(condRule);
  sheet.setConditionalFormatRules(rules);

  // --- Monthly Goals / Notes Widget (Below Daily Tracker) ---
  sheet.getRange("A20").setValue("Monthly Goals").setFontWeight("bold").setBackground("#1e293b").setFontColor("white");
  sheet.getRange("A21:A25").insertCheckboxes();
  sheet.getRange("B21:E25").mergeAcross();
  sheet.getRange("B21").setValue("Save $500 this month");
  sheet.getRange("B22").setValue("Read a new book");
  
  sheet.getRange("G20").setValue("General Notes").setFontWeight("bold").setBackground("#1e293b").setFontColor("white");
  sheet.getRange("G21:K25").merge().setBackground("#f8fafc").setVerticalAlignment("top").setWrap(true).setValue("Write your reflections and notes here...");

  // --- Insert Progress Line Chart ---
  var chartBuilder = sheet.newChart()
    .asLineChart()
    .addRange(sheet.getRange(dailyRow, 2, 1, 31)) // Selecting the Daily % row
    .setPosition(19, 13, 0, 0) // Place chart to the right
    .setOption('title', 'Overall Month Progress')
    .setOption('vAxis', {minValue: 0, maxValue: 1, textStyle: {color: '#64748b'}})
    .setOption('hAxis', {title: 'Days of the Month'})
    .setOption('colors', ['#4f46e5'])
    .setOption('curveType', 'function')
    .setOption('width', 600)
    .setOption('height', 250)
    .build();
    
  sheet.insertChart(chartBuilder);
  
  // Freeze Headers
  sheet.setFrozenRows(headerRow);
  sheet.setFrozenColumns(1);
}
