# EHS Readiness Dashboard

[![EHS readiness dashboard overview with safety evidence figures](docs/screenshot.png)](https://rmilburn1980.github.io/ehs-dashboard/)

[Try it live](https://rmilburn1980.github.io/ehs-dashboard/) · [Portfolio hub](https://rmilburn1980.github.io/)

Live: https://rmilburn1980.github.io/ehs-dashboard/

Five tabs: an overview of my safety evidence, safety reporting figures from SafetyQube (an EHS management system), an ISO 14001:2026 self-assessment, the H&S management system laid out on the POPMAR model, and a qualifications roadmap.

The self-assessment is a self-assessment only. It is not an audit and does not show that any system meets a standard.

It is a single HTML page with no build step and no server. Data stays in your browser.

## About the figures

The figures in this project are my own. They come from my CV, an export of the SafetyQube incident log (April 2025 to March 2026) and my line performance tracker (August 2023 to July 2025). Where a figure rests on my own records and has not been independently checked, the page says so. Person-level skills detail is illustrative and names are anonymised. Nothing here is a statement that any process, site or person is safe or compliant.

**Tests.** Browser tests run on every pull request in Chromium, Firefox and WebKit. To run them yourself: `npm ci`, `npx playwright install chromium`, then `npm test`.

Part of my portfolio: https://rmilburn1980.github.io/
