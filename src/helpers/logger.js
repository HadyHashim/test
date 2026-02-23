const fs = require('fs');
const path = require('path');

const logPath = path.join(__dirname, '../../keys/generateKeys.log');

function logKeyEvent(event) {
  const logEntry = {
    timestamp: new Date().toISOString(),
    ...event
  };
  fs.appendFileSync(logPath, JSON.stringify(logEntry) + '\n');
}

module.exports = { logKeyEvent };