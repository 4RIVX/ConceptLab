# Security policy

## Reporting a vulnerability

Please use [GitHub private vulnerability reporting](https://github.com/4RIVX/ConceptLab/security/advisories/new) for suspected vulnerabilities. Include the affected version, a concise impact description, and safe reproduction details. Do not publish exploit details or personal data before a fix is available.

## Scope and data

The in-scope application is the ConceptLab browser app and its dependency-free Node static server. The server does not store accounts, experiment inputs, or learning records. Learning progress is held in the student's browser `localStorage`; it is not authoritative or suitable for sensitive data. GitHub, Render, browsers, and third-party infrastructure are outside this repository's control.

## Response

Reports are reviewed by the repository maintainers. No response-time or remediation-time guarantee is made; reporters should avoid public disclosure until coordinated with maintainers.
