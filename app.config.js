/* global __dirname */
const fs = require('node:fs');
const path = require('node:path');

module.exports = ({ config }) => {
  const firebaseFile = process.env.DEEP_WORK_GOOGLE_SERVICES ?? './google-services.json';
  const configured = fs.existsSync(path.resolve(__dirname, firebaseFile));
  if (process.env.DEEP_WORK_GOOGLE_SERVICES && !configured) {
    throw new Error('DEEP_WORK_GOOGLE_SERVICES must point to an existing Firebase Android config file.');
  }
  return {
    ...config,
    android: { ...config.android, ...(configured && { googleServicesFile: firebaseFile }) },
  };
};
