const http = require('http');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { log } = require('./logger');

// Load config
const configPath = path.join(__dirname, 'config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const endpoint = url.pathname;
  const method = req.method.toUpperCase();

  // Healthcheck endpoint - always returns 200
  if (endpoint === '/health' && method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  // Find matching endpoint in config
  const endpointConfig = config.endpoints[endpoint];

  if (!endpointConfig) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Endpoint not found' }));
    return;
  }

  // Check if method matches
  if (endpointConfig.method && endpointConfig.method.toUpperCase() !== method) {
    res.writeHead(405, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  // Check security header if configured
  if (endpointConfig.security_header_value) {
    const headerName = config.security_header_name;
    const expectedValue = endpointConfig.security_header_value;
    const actualValue = req.headers[headerName.toLowerCase()];
    
    if (!actualValue || actualValue !== expectedValue) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized: Invalid or missing security header' }));
      return;
    }
  }

  // Check if script file exists
  // Use path.join for better cross-platform compatibility, then normalize
  const scriptPath = path.normalize(path.join(__dirname, endpointConfig.script));
  if (!fs.existsSync(scriptPath)) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: `Script not found: ${scriptPath}` }));
    return;
  }

  // Execute the script
  log(`Executing script: ${scriptPath} for endpoint: ${endpoint}`);
  
  // Determine the correct shell/executor based on script extension and platform
  const scriptExt = path.extname(scriptPath).toLowerCase();
  let shell, args;
  
  if (process.platform === 'win32') {
    // Windows: use cmd.exe for .bat files, bash for .sh files
    if (scriptExt === '.bat') {
      shell = 'cmd.exe';
      args = ['/c', scriptPath];
    } else if (scriptExt === '.sh') {
      shell = 'bash';
      // Convert Windows path to forward slashes for bash
      const scriptPathForBash = scriptPath.replace(/\\/g, '/');
      args = [scriptPathForBash];
    } else {
      // Default on Windows: use cmd.exe
      shell = 'cmd.exe';
      args = ['/c', scriptPath];
    }
  } else {
    // Linux/Unix: use sh for shell scripts
    if (scriptExt === '.sh' || scriptExt === '') {
      shell = 'sh';
      args = [scriptPath];
    } else {
      // For other extensions on Unix, try sh
      shell = 'sh';
      args = [scriptPath];
    }
  }
  
  const child = spawn(shell, args, {
    cwd: __dirname,
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stdout = '';
  let stderr = '';

  child.stdout.on('data', (data) => {
    stdout += data.toString();
    log(`[stdout] ${data.toString()}`);
  });

  child.stderr.on('data', (data) => {
    stderr += data.toString();
    log(`[stderr] ${data.toString()}`);
  });

  child.on('close', (code) => {
    const statusCode = code === 0 ? 200 : 500;
    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      success: code === 0,
      exitCode: code,
      // stdout: stdout.trim(),
      // stderr: stderr.trim()
    }));
  });

  child.on('error', (error) => {
    log(`Failed to execute script: ${error.message}`);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      success: false,
      error: error.message
    }));
  });
});

server.listen(config.port, () => {
  log(`Webhook server listening on port ${config.port}`);
  log(`Configured endpoints:`);
  Object.keys(config.endpoints).forEach(endpoint => {
    log(`  ${config.endpoints[endpoint].method || 'ANY'} ${endpoint} -> ${config.endpoints[endpoint].script}`);
  });
});
