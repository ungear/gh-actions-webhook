const path = require('path');
const fs = require('fs');

// Logging function - creates a new log file for each day
let currentLogDate = null;
let currentLogFile = null;

function getLogFile() {
  const now = new Date();
  const today = now.toISOString().substring(0, 10); // YYYY-MM-DD format
  
  // If date changed, update the log file path
  if (currentLogDate !== today) {
    currentLogDate = today;
    const logDir = path.join(__dirname, 'logs');
    // Ensure log directory exists
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    currentLogFile = path.join(logDir, `server-${today}.log`);
  }
  
  return currentLogFile;
}

function log(message) {
  const utcDateTime = new Date().toISOString().replace('T', ' ').substring(0, 19);
  const logMessage = `[${utcDateTime}] - ${message}\n`;
  const logFile = getLogFile();
  fs.appendFileSync(logFile, logMessage, 'utf8');
}

module.exports = { log };
