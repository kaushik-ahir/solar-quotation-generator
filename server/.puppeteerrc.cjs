const { join } = require('path');

/**
 * Store Puppeteer's Chromium cache inside the project directory so PaaS hosts
 * (like Render) preserve it between build and runtime.
 */
module.exports = {
  cacheDirectory: join(__dirname, '.cache', 'puppeteer'),
};
