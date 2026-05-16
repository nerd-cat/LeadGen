# Fingerprint Scanner

## Configuration
- Set `SCANNER_TOKEN` in the backend environment.

## Scanner Payload
Submit to `scan_student` event:
```json
{
  "fingerprint": "<fingerprint-id>",
  "scanner_token": "your-secret-token-here"
}
```

## Behavior
- Unauthenticated scanner sockets are accepted if `scanner_token` matches the backend `SCANNER_TOKEN`.
- If `SCANNER_TOKEN` is unset, unauthenticated scans are rejected.
