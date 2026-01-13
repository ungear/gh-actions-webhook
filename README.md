# Simple Webhook Server

A minimal webhook server that executes shell scripts based on HTTP requests with security header support and logging.

## Setup

1. Install Node.js (if not already installed)

2. Script support:
   - On Linux/Mac: `.sh` scripts (uses `sh`)
   - On Windows: `.bat` scripts (uses `cmd.exe`) or `.sh` scripts (requires `bash`)

3. Make scripts executable (on Linux/Mac):
   ```bash
   chmod +x scripts/*.sh
   ```

## Configuration

Edit `config.json` to configure your endpoints:

```json
{
  "port": 3000,
  "security_header_name": "X-Webhook-Secret",
  "endpoints": {
    "/webhook/deploy": {
      "script": "./scripts/deploy.sh",
      "method": "POST",
      "security_header_value": "your-secret-value"
    },
    "/webhook/build": {
      "script": "./scripts/build.bat",
      "method": "POST",
      "security_header_value": "your-secret-value"
    }
  }
}
```

### Configuration Options

- `port`: Server port number
- `security_header_name`: Name of the security header to check (optional, but recommended)
- `endpoints`: Object mapping endpoint paths to configurations
  - `script`: Path to the script file (relative to project root)
  - `method`: HTTP method (e.g., "POST", "GET") - optional, defaults to any method
  - `security_header_value`: Required value for the security header - optional, but recommended for security

## Usage

1. Start the server:
   ```bash
   npm start
   ```

2. Send a request to a configured endpoint:
   ```bash
   curl -X POST http://localhost:3000/webhook/deploy \
     -H "X-Webhook-Secret: your-secret-value"
   ```

## Response

The server returns a JSON response with:
- `success`: `true` if script exited with code 0, `false` otherwise
- `exitCode`: The exit code of the script
- `error`: Error message (only present if script execution failed)

HTTP status codes:
- `200`: Script executed successfully (exit code 0)
- `404`: Endpoint not found
- `405`: Method not allowed
- `401`: Unauthorized (invalid or missing security header)
- `500`: Script execution failed or script file not found

## Logging

The server automatically logs all requests and script executions to daily log files in the `logs/` directory:
- Format: `logs/server-YYYY-MM-DD.log`
- Logs include timestamps (UTC), script executions, stdout/stderr output, and errors
