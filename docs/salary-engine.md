# Offer letter salary calculator

Scope: generate a salary breakup for offer letters only. No new database migration, salary approval endpoint, employee salary assignment, or payroll integration is required.

In HR > Offer Letters, entering Annual CTC automatically generates the breakup without confirmation. Alternatively, upload a CSV with headers `Particulars,Monthly,Annual` (either Monthly or Annual is sufficient). Quote cells containing commas. Edit either amount column, rename rows, add rows or delete any row, including Basic and Total. Review the letter and use the existing PDF generation flow.

Only the supplied salary rows appear in the generated letter, in their supplied order, with whole-rupee display. An explicit Total/CTC row is authoritative; without one, the letter's annual compensation is derived from component amounts excluding recognized subtotals. The renderer never inserts a missing total row or replaces an entered amount. An intentionally empty saved structure stays empty. Offer generation/editing does not copy CTC into employee gross/net salary or payroll deductions.

Reference statutory values are unverified historical estimates. Review applicable current rules and the offer amounts before issuing a letter. The preview does not certify payroll compliance. The statutory services are calculation utilities; production rule administration and payroll integration are outside this offer-only scope.

Validation: `npm run test:salary`, `node tests/offer-letter-render.test.mjs` and `npm run build`. Tests cover CSV parsing, supplied CTC, deleted and custom rows, empty structures and generated salary HTML. Browser/PDF interaction has not been verified in this environment.
