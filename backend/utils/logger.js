function info(message, data = "") {
  console.log(`[INFO] ${new Date().toISOString()} - ${message}`, data);
}

function error(message, err = "") {
  console.error(`[ERROR] ${new Date().toISOString()} - ${message}`, err);
}

function warn(message, data = "") {
  console.warn(`[WARN] ${new Date().toISOString()} - ${message}`, data);
}

module.exports = { info, error, warn };
