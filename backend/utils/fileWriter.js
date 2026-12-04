const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");

const fileQueues = new Map();

function withFileLock(filePath, operation) {
  const absolutePath = path.resolve(filePath);
  const previous = fileQueues.get(absolutePath) || Promise.resolve();
  const current = previous.catch(() => undefined).then(() => operation(absolutePath));
  fileQueues.set(absolutePath, current);

  return current.finally(() => {
    if (fileQueues.get(absolutePath) === current) {
      fileQueues.delete(absolutePath);
    }
  });
}

async function readJSONUnlocked(absolutePath, fallback) {
  let contents;

  try {
    contents = await fs.readFile(absolutePath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw error;
  }

  if (!contents.trim()) return fallback;

  try {
    return JSON.parse(contents);
  } catch (error) {
    throw new Error(`Invalid JSON in ${path.basename(absolutePath)}: ${error.message}`);
  }
}

async function writeJSONUnlocked(absolutePath, data) {
  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  const temporaryPath = `${absolutePath}.${process.pid}.${crypto.randomBytes(8).toString("hex")}.tmp`;
  let handle;

  try {
    handle = await fs.open(temporaryPath, "wx");
    await handle.writeFile(`${JSON.stringify(data, null, 2)}\n`, "utf8");
    await handle.sync();
    await handle.close();
    handle = undefined;
    await fs.rename(temporaryPath, absolutePath);
  } finally {
    if (handle) await handle.close();
    await fs.rm(temporaryPath, { force: true });
  }
}

async function readJSON(filePath, fallback) {
  return withFileLock(filePath, async (absolutePath) => {
    const data = await readJSONUnlocked(absolutePath, fallback);
    if (data === fallback) {
      await writeJSONUnlocked(absolutePath, fallback);
    }
    return data;
  });
}

async function writeJSON(filePath, data) {
  return withFileLock(filePath, async (absolutePath) => {
    await writeJSONUnlocked(absolutePath, data);
    return data;
  });
}

async function updateJSON(filePath, fallback, updater) {
  return withFileLock(filePath, async (absolutePath) => {
    const current = await readJSONUnlocked(absolutePath, fallback);
    const updated = await updater(current);
    await writeJSONUnlocked(absolutePath, updated);
    return updated;
  });
}

module.exports = { readJSON, writeJSON, updateJSON };
