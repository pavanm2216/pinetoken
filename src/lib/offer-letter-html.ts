import { readOfferType, type OfferType } from "./offer-type";
import { offerMonthlyCTC } from "./offer-salary";
import { OFFER_HEADER_B64 } from './offer-header-b64';

export type OfferLetterData = {
  offerType?: OfferType;
  // Page 1
  date: string;
  salutation: string;
  address: string;
  candidateName: string;
  designation: string;
  band: string;
  level: string;
  grossSalaryFigure: string;
  grossSalaryWords: string;
  joiningDate: string;
  joiningOffice: string;
  acceptanceDeadline: string;

  // Page 2 — Salary components (monthly / annual)
  basicMonthly: string;
  basicAnnual: string;
  caMonthly: string;
  caAnnual: string;
  hraMonthly: string;
  hraAnnual: string;
  otherAllowancesMonthly: string;
  otherAllowancesAnnual: string;
  baseCompMonthly: string;
  baseCompAnnual: string;
  pfMonthly: string;
  pfAnnual: string;
  healthInsMonthly: string;
  healthInsAnnual: string;
  gratuityMonthly: string;
  gratuityAnnual: string;
  grossCompMonthly: string;
  grossCompAnnual: string;
  employerPfMonthly: string;
  employerPfAnnual: string;
  variablePayMonthly: string;
  variablePayAnnual: string;
  totalMonthly: string;
  totalAnnual: string;

  // Page 3 — Additional Benefits
  additionalBenefit: string;

  // Optional: raw salary components for dynamic rows
  salaryComponents?: { label: string; monthly: number }[];
};

const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];

function wordsBelow1000(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ones[n];
  if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
  return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + wordsBelow1000(n % 100) : '');
}

export function indianNumberToWords(n: number): string {
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(n / 10000000); n %= 10000000;
  const lakh  = Math.floor(n / 100000);   n %= 100000;
  const thou  = Math.floor(n / 1000);     n %= 1000;
  const rest  = n;
  if (crore) parts.push(wordsBelow1000(crore) + ' Crore');
  if (lakh)  parts.push(wordsBelow1000(lakh)  + ' Lakh');
  if (thou)  parts.push(wordsBelow1000(thou)  + ' Thousand');
  if (rest)  parts.push(wordsBelow1000(rest));
  return parts.join(' ');
}

async function fetchLogoBase64(): Promise<string> {
  return OFFER_HEADER_B64;
}

function HEADER(logo: string) {
  return `<div class="header"><img src="${logo}" alt="PineXtoken Labs Private Limited" style="width:180px; height:auto; display:block;" /></div>`;
}

const FOOTER = `
    <div class="footer-wrap">
      <div class="footer-bar">
        <div class="footer-col">
          <div>&#9990;&nbsp; +91 9493945440</div>
          <div>&#9993;&nbsp; connect@pinextoken labs private limited</div>
        </div>
        <div class="footer-col footer-col-right">
          <div>&#128205;&nbsp; Ardente Office One, Hoodi Main Rd,</div>
          <div style="padding-left:16px;">Hoodi, Mahadevapura, Bengaluru,</div>
          <div style="padding-left:16px;">Karnataka 560048</div>
        </div>
      </div>
    </div>
    <div class="footer-strip"><div style="display:inline-block;width:57%;height:14px;background:#087fcb;"></div><div style="display:inline-block;width:43%;height:14px;background:#16bdeb;"></div></div>`;

const styles = `
  <style>
    @page { size: A4; margin: 0; }
    * { margin: 0; padding: 0; box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; font-size: 10pt; color: #000; line-height: 1.55; }
    .page { width: 210mm; height: 297mm; padding: 12mm 0 0 0; break-after: page; page-break-after: always; page-break-inside: avoid; display: flex; flex-direction: column; }
    .page:last-child { break-after: avoid; page-break-after: avoid; }
    .page-content { flex: 1; min-height: 0; padding: 0 18mm; }
    .header { display: flex; justify-content: flex-start; align-items: center; padding: 0 18mm 10px 18mm; margin-bottom: 20px; }
    .confidential { font-weight: bold; font-size: 10pt; margin-bottom: 6px; text-align: center; }
    .date-line { margin-bottom: 14px; }
    .address-block { margin-bottom: 18px; line-height: 1.5; }
    .salutation { margin-bottom: 14px; font-weight: bold; }
    p { margin-bottom: 12px; text-align: justify; }
    .footer-wrap { margin-top: auto; padding: 8px 18mm 0 18mm; }
    .footer-bar { display:flex; justify-content:space-between; align-items:flex-start; padding: 7px 0 5px; font-size: 8pt; color: #222; gap: 8px; }
    .footer-col { flex:1; line-height:1.7; }
    .footer-col-center { text-align: center; }
    .footer-col-right { text-align: left; flex: 1.4; }
    .footer-strip { height: 14px; width: 100%; flex-shrink: 0; }
    .footer-strip-red { position: absolute; top: 0; left: 0; height: 100%; width: 58%; background: #c0392b; }
    .footer-strip-black { position: absolute; top: 0; right: 0; height: 100%; width: 44%; background: #1a1a1a; }
    .annexure-title { font-size: 13pt; font-weight: bold; text-align: center; margin-bottom: 16px; color: #1a1a1a; }
    .info-grid { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 10pt; }
    .info-grid td { padding: 6px 12px; border: 1px solid #ccc; }
    .info-grid td.lbl { font-weight: bold; background: #f5f5f5; width: 35%; }
    .salary-table { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin-bottom: 14px; }
    .salary-table th { background: #E8E8D0; color: #000; padding: 7px 10px; text-align: left; border: 1px solid #ccc; font-weight: bold; }
    .salary-table th.right { text-align: right; }
    .salary-table td { padding: 6px 10px; border: 1px solid #ccc; }
    .salary-table td.right { text-align: right; }
    .salary-table tr.subtotal td { background: #fff; font-weight: bold; }
    .salary-table tr.total td { background: #fff; color: #000; font-weight: bold; }
    .notes { font-size: 9pt; color: #333; margin-top: 10px; }
    .notes p { margin-bottom: 6px; text-align: left; }
    .sh { font-size: 10.5pt; font-weight: bold; margin: 12px 0 4px; color: #1a3c6e; }
    .cl { list-style: none; padding-left: 0; margin-bottom: 8px; }
    .cl li { font-size: 10pt; text-align: justify; margin-bottom: 5px; padding-left: 32px; position: relative; }
    .cl li .cn { position: absolute; left: 0; font-weight: bold; }
    .cl.nested { margin-top: 4px; }
  </style>`;

function page1(d: OfferLetterData, logo: string): string {
  const lines = [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<div class="confidential">PRIVATE AND CONFIDENTIAL</div>',
    '<div class="date-line">' + d.date + '</div>',
    '<div class="address-block"><strong>' + (d.salutation) + '</strong><br/><strong>' + d.address + '</strong></div>',
    '<div class="salutation">Dear ' + d.candidateName + ',</div>',
    '<p><strong>Welcome to PineXtoken Labs Private Limited!</strong></p>',
    '<p>It was a pleasure meeting you to explore a career opportunity with PineXtoken Labs Private Limited. Based on our discussions, we are pleased to offer you the position of <strong>' + d.designation + '</strong>, in  <strong>Band ' + d.band + ', Level ' + d.level + '</strong> with our organization. The gross compensation will be INR <strong>' + d.grossSalaryFigure + '/-</strong> (<em>' + d.grossSalaryWords + ' <strong>rupees only</strong></em>) per annum. The details of the terms and conditions of the offer of employment are detailed in the enclosed annexure.</p>',
    '<p>PineXtoken Labs Private Limited is defined by a strong and intrinsic culture that sets us apart. Our DNA, while evolving through various transformations, has still fundamentally been driven by the same core values. <strong>Customer centricity</strong> has been one such tenet that influences every PineXtoken Labs Private Limited. We strive to understand our customer\'s need, staying ahead of the curve to deliver best-in-class service. Equally crucial, is our <strong>outcome focus</strong>, wherein our eyes stay on the end result without compromising on our quality, ethics and people. We draw our greatest strength from our people. Hence, <strong>empowering</strong> our workforce has gone hand-in-hand with greater accountability, thereby creating responsible citizens of the world. As we redefine what business success means in the changing landscape, we believe in inculcating the spirit of <strong>experimentation</strong> so that established systems and ways of doing things are constantly tested, questioned and disrupted. Imagination, innovation and the ability to take risks are fundamental characteristics that make us shatter boundaries.</p>',
    '<p>These shared values and beliefs are the influencers of everyday work culture at PineXtoken Labs Private Limited that has eventually built our ethos. It is what integrates us across technologies, platforms and geographies. We are proud of it and we eagerly welcome you to the PineXtoken Labs Private Limited way of life.</p>',
    '<p>This offer of employment is contingent upon you fulfilling the background verification process that the organization will conduct. We look forward to you joining us at our <strong>' + d.joiningOffice + '</strong> office on <strong>' + d.joiningDate + '</strong>. The reporting time is <strong>12:00 pm</strong>. Please keep your recruiter informed, in case of an advancement in the joining date.</p>',
    '<p>Please endorse your acceptance on or before <strong>' + d.acceptanceDeadline + '</strong>.</p>',
    '</div>',
    FOOTER,
    '</div>',
  ];
  return lines.join('\n');
}

function page2(d: OfferLetterData, logo: string): string {
  const fmt = (n: number) => (isNaN(n) || n == null) ? '0' : n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  const v = (s: string | undefined) => s || '0';

  let allRows: string;

  if (Array.isArray(d.salaryComponents)) {
    const escapeLabel = (label: string) => label.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
    const isTotal = (label: string) => /^total(?: \(ctc\))?$/i.test(label.trim());
    const isSubtotal = (label: string) => /^(base compensation|gross compensation)$/i.test(label.trim());
    const total = d.salaryComponents.filter(c => !isTotal(c.label) && !isSubtotal(c.label)).reduce((sum,c) => sum + (Number(c.monthly) || 0), 0);
    const rows = d.salaryComponents.filter(c => Number(c.monthly) !== 0 && Number.isFinite(Number(c.monthly))).map(c => {
      const monthly = Number(c.monthly) || 0;
      const cls = isTotal(c.label) ? 'total' : isSubtotal(c.label) ? 'subtotal' : '';
      return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + escapeLabel(c.label) + '</td><td class="right">' + fmt(monthly) + '</td><td class="right">' + fmt(monthly * 12) + '</td></tr>';
    });
    allRows = rows.join('\n');
  } else {
    const rows: [string, string, string, string][] = [
      ['Basic (Inclusive of D.A.)', v(d.basicMonthly), v(d.basicAnnual), ''],
      ['C.A', v(d.caMonthly), v(d.caAnnual), ''],
      ['H.R.A', v(d.hraMonthly), v(d.hraAnnual), ''],
      ['Other Allowances', v(d.otherAllowancesMonthly), v(d.otherAllowancesAnnual), ''],
      ['Base Compensation', v(d.baseCompMonthly), v(d.baseCompAnnual), 'subtotal'],
      ['Provident Fund', v(d.pfMonthly), v(d.pfAnnual), ''],
      ['Health Insurance', v(d.healthInsMonthly), v(d.healthInsAnnual), ''],
      ['Gratuity Fund', v(d.gratuityMonthly), v(d.gratuityAnnual), ''],
      ['Gross Compensation', v(d.grossCompMonthly), v(d.grossCompAnnual), 'subtotal'],
      ['Employer Provident Fund', v(d.employerPfMonthly), v(d.employerPfAnnual), ''],
      ['Variable Pay', v(d.variablePayMonthly), v(d.variablePayAnnual), ''],
      ['Total', v(d.totalMonthly), v(d.totalAnnual), 'total'],
    ];
    allRows = rows.filter(([, monthly, annual]) => Number(monthly.replace(/,/g, '')) !== 0 || Number(annual.replace(/,/g, '')) !== 0).map(([label, monthly, annual, cls]) =>
      '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + label + '</td><td class="right">' + monthly + '</td><td class="right">' + annual + '</td></tr>'
    ).join('\n');
  }

  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<div class="annexure-title">ANNEXURE - 1</div>',
    '<table class="info-grid"><tr><td class="lbl">Name</td><td>' + d.candidateName + '</td></tr><tr><td class="lbl">Band</td><td>Band ' + d.band + '</td></tr><tr><td class="lbl">Level</td><td>Level ' + d.level + '</td></tr><tr><td class="lbl">Designation</td><td>' + d.designation + '</td></tr></table>',
    '<table class="salary-table"><thead><tr><th>SALARY COMPONENT</th><th class="right">MONTHLY GROSS</th><th class="right">ANNUAL GROSS</th></tr></thead><tbody>',
    allRows,
    '</tbody></table>',
    '<div class="notes">',
    '  <p><strong>Note:</strong></p>',
    '  <p>1. As per Statutory regulations, if you are covered under Payment of Bonus act, this component will be paid as "Bonus"; if not, it will be paid as "Ex-Gratia".</p>',
    '  <p>2. Variable Pay (if applicable) will be payable on Quarterly basis. Amount shown is payable on 100% Target achievement. The company and unit/function performance achievement against the target measured quarterly shall determine the payout under the Variable Pay Plan.</p>',
    '  <p><strong>Note:</strong> Variable Pay is governed by the provisions of Variable Pay Plan (available on PineXtoken Labs Private Limited Intranet) and the same will be reviewed from time to time.</p>',
    '</div>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

function page3(d: OfferLetterData, logo: string): string {
  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<div class="sh" style="font-size:12pt; margin-bottom:14px;">Additional Benefits</div>',
    '<ul style="padding-left:18px; font-size:10.5pt; line-height:1.9;">',
    '  <li>Additionally, you shall be eligible for gratuity as per the gratuity act, subject to 5 years of continuous employment with the organization.</li>',
    '  <li>You are covered under the Company\'s Group Mediclaim Insurance policy. This mandatory coverage also includes your spouse and up to two children. As per the policy, you also have the option to enroll your dependents (parents/parents-in-law) by paying the applicable additional premium.</li>',
    '  <li>You are covered under the Company\'s Group Personal Accident Insurance policy.</li>',
    '  <li>You are covered under the Company\'s Standard Group Term Life Insurance policy. This benefit is extended only to the employee.</li>',
    '  <li>As per the Maternity Benefit (Amendment) Act, 2017, women employees are eligible for Maternity Leave of 26 weeks. Adoption Leave and Paternity Leave are also applicable as the case may be. Please refer to the Company Policy for more details.</li>',
    '  <li>' + d.additionalBenefit + '</li>',
    '</ul>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

function page4(logo: string): string {
  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<div class="annexure-title">ANNEXURE - 2</div>',
    '<div style="font-weight:bold; font-size:11pt; margin-bottom:12px; text-align:center;">TERMS OF EMPLOYMENT</div>',
    '<p>Your employment at PineXtoken Labs Private Limited ("The Company") will be governed by the Company\'s policies as modified from time to time. Copy of the present policy will be made available to you on your joining the Company. In particular and without prejudice to the foregoing statement, some of the more significant terms and conditions that govern your employment, subject to modifications from time to time, are detailed below.</p>',
    '<div class="sh">1) Hours of Work</div>',
    '<ul class="cl">',
    '  <li><span class="cn">1.1.</span>A working day shall comprise of nine hours.</li>',
    '  <li><span class="cn">1.2.</span>You may be required to work on a shift basis. Shifts may be scheduled across 24 hours a day, 7 days a week and 365 days a year, subject to applicable laws. The shift timings may change from time to time which you will be notified of in advance.</li>',
    '  <li><span class="cn">1.3.</span>At times you may be required to work beyond eight working hours.</li>',
    '  <li><span class="cn">1.4.</span>Employees at the client site shall follow the working hours as applicable at client site.</li>',
    '</ul>',
    '<div class="sh">2) Place of Employment</div>',
    '<ul class="cl">',
    '  <li><span class="cn">2.1.</span>During your employment with the company, you will be liable to be transferred or deputed to any of the offices, departments of the Company or its Associates, Subsidiaries or Group Companies, whether in India or abroad.</li>',
    '  <li><span class="cn">2.2.</span>In the event of transfer or deputation of your services your salary and other benefits will be determined in accordance with the Company\'s policies prevalent at that time.</li>',
    '</ul>',
    '<div class="sh">3) Travel</div>',
    '<ul class="cl">',
    '  <li>You may be required to travel, whether in India or overseas, in connection with office work at short notice.</li>',
    '</ul>',
    '<div class="sh">4) Salary and Benefits</div>',
    '<ul class="cl">',
    '  <li><span class="cn">4.1.</span>Salary shall be reviewed on an annual basis depending on the date of joining and you shall be notified of the amount of your salary entitlement for the succeeding year, depending upon your performance during the year.</li>',
    '  <li><span class="cn">4.2.</span>Notwithstanding the provisions of Clause 4.1, you acknowledge that it is the Company policy to review the salary payable to its employees for successive financial years and such reviewed salary may be higher or lower than the salary received for the previous financial year depending upon the overall performance of the Company.</li>',
    '  <li><span class="cn">4.3.</span>In addition to salary, you shall also be entitled to receive other benefits as applicable under the Company policy. The Company shall, in its sole discretion, be entitled to amend, vary, and modify any of the terms and conditions of the policy with regard to the benefits that are offered to you.</li>',
    '</ul>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

function page5(logo: string): string {
  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<div class="sh">5) Relocation</div>',
    '<ul class="cl">',
    '  <li><span class="cn">5.1.</span>You are eligible for relocation expenses reimbursement as per the company policy. In the event of your separation within 12 months of joining PineXtoken Labs Private Limited, this amount has to be paid back to the company.</li>',
    '</ul>',
    '<div class="sh">6) Leave Entitlement Policy</div>',
    '<ul class="cl">',
    '  <li>All employees are eligible for an annual paid vacation. Please refer to the employee handbook or contact the HR department for further details regarding the Company\'s leave and vacation policy.</li>',
    '</ul>',
    '<div class="sh">7) Termination</div>',
    '<ul class="cl">',
    '  <li><span class="cn">7.1.</span>Your employment with the Company is subject to termination on:',
    '    <ul class="cl nested">',
    '      <li><span class="cn">7.1.1.</span>Three months prior notice by either side.</li>',
    '    </ul>',
    '  </li>',
    '  <li><span class="cn">7.2.</span>The Company reserves the right to, at its sole discretion, substitute the notice period by paying you salary in lieu of the notice period.</li>',
    '  <li><span class="cn">7.3.</span>For abundant caution, it is hereby clarified that you cannot waive the notice period requirement in the event you wish to terminate your employment with the Company, and that your termination/resignation letter (by whatever name it is called) will be accepted by the Company only on your satisfying the mandatory Three months\' notice period as stated in our Company\'s HR handbook. Further, till such time as the Company accepts your resignation letter, you will be deemed to be an employee of the Company and the terms and conditions of your employment will still continue to bind you.</li>',
    '  <li><span class="cn">7.4.</span>The Company shall have the right to terminate your employment immediately without notice or payment in lieu of notice if:',
    '    <ul class="cl nested">',
    '      <li><span class="cn">7.4.1.</span>You neglect, refuse, fail or for any reason become unable to perform any of your duties under this agreement or comply with the Company policies and code of conduct; or</li>',
    '      <li><span class="cn">7.4.2.</span>You are guilty of any misconduct whether or not in the performance of your duties (including but not limited to being an undischarged insolvent, being convicted by any criminal court, being involved in fraudulent acts, etc.) or commit any act which in the opinion of the Company is likely to bring the Company any disrepute whether or not such act is directly related to the affairs of the Company; or</li>',
    '      <li><span class="cn">7.4.3.</span>You commit any breach of any of your duties or obligations under this agreement or the policies of the Company.</li>',
    '      <li><span class="cn">7.4.4.</span>There is a discrepancy in the copies of the documents/certificates given by you as a proof in support of the information provided by you.</li>',
    '    </ul>',
    '  </li>',
    '  <li>In the event of termination under Clause 7.4.2, you shall not be entitled to any benefits whatsoever.</li>',
    '</ul>',
    '<div class="sh">8) Mode of Communication</div>',
    '<ul class="cl">',
    '  <li>For any service of notice or communications of any kind, you will be informed by email or through any other mode of communication as deemed appropriate by the Company.</li>',
    '</ul>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

export function generateOfferLetterHTML(d: OfferLetterData, logo = ''): string {
  if (Array.isArray(d.salaryComponents)) {
    const monthly = offerMonthlyCTC(d.salaryComponents);
    const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
    d = { ...d, grossSalaryFigure: fmt(monthly * 12), grossSalaryWords: indianNumberToWords(Math.round(monthly * 12)), totalMonthly: fmt(monthly), totalAnnual: fmt(monthly * 12) };
  }
  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="UTF-8"/>',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>',
    '  <title>Offer Letter - ' + d.candidateName + '</title>',
    styles,
    '</head>',
    '<body>',
    page1(d, logo),
    page2(d, logo),
    page3(d, logo),
    page4(logo),
    page5(logo),
    page6(logo),
    page7(logo),
    page8(logo),
    page9(d, logo),
    page10(logo),
    page11(d, logo),
    page12(d, logo),
    '</body>',
    '</html>',
  ].join('\n');
}

export async function generateOfferLetterHTMLWithLogo(d: OfferLetterData): Promise<string> {
  const logo = await fetchLogoBase64();
  return generateOfferLetterHTML(d, logo);
}

// ── Legacy compatibility exports used by admin/offer-letters and employee/documents ──
type LegacyOfferInput = {
  salary_components?: { label: string; monthly: number }[] | null;
  created_at: string;
  letter_date: string | null;
  offer_text: string | null;
  employees: {
    first_name: string; last_name: string;
    job_title: string | null; department: string | null;
    location: string | null; address: string | null;
    join_date: string | null; gross_salary: number | string | null;
    deductions: unknown;
  };
};

export async function fetchOfferImages(): Promise<string> {
  return fetchLogoBase64();
}

export function generateOfferHTML(input: LegacyOfferInput, logo: string): string {
  const emp = input.employees;
  const comps: { label: string; monthly: number }[] = (() => {
    const raw = Array.isArray(input.salary_components) ? input.salary_components : emp.deductions;
    if (!raw) return [];
    if (typeof raw === 'string') { try { return JSON.parse(raw); } catch { return []; } }
    if (Array.isArray(raw)) return raw as { label: string; monthly: number }[];
    return [];
  })();
  const get = (kw: RegExp) => Number(comps.find(c => kw.test(c.label))?.monthly) || 0;
  const total = get(/^total$/i) || get(/gross compensation/i) || Number(emp.gross_salary) || 0;
  const annualCTC = total > 50000 ? total : total * 12;
  const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  const fmtA = (n: number) => fmt(n * 12);
  const basic = get(/basic salary/i); const da = get(/dearness allowance/i);
  const ca = get(/conveyance/i); const hra = get(/house rent/i);
  const other = get(/other allowance/i); const baseComp = get(/base compensation/i);
  const epf = get(/employee provident fund.*epf/i); const hi = get(/health insurance/i);
  const grat = get(/gratuity/i); const grossComp = get(/gross compensation/i);
  const empPf = get(/employer provident/i); const varPay = get(/variable pay/i);
  const totalM = get(/^total$/i) || (grossComp + empPf + varPay);
  const letterDate = input.letter_date ?? input.created_at.slice(0, 10);
  const joinDate = emp.join_date ?? letterDate;
  const deadline = new Date(new Date(letterDate).getTime() + 2 * 86400000).toISOString().slice(0, 10);
  const d: OfferLetterData = {
    date: new Date(letterDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    salutation: `${emp.first_name} ${emp.last_name}`,
    address: emp.address ?? '',
    candidateName: `${emp.first_name} ${emp.last_name}`,
    offerType: readOfferType(input.offer_text),
    designation: emp.job_title ?? 'Associate',
    band: '5', level: '5',
    grossSalaryFigure: fmt(annualCTC),
    grossSalaryWords: indianNumberToWords(annualCTC),
    joiningDate: new Date(joinDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    joiningOffice: emp.location ?? 'Hyderabad',
    acceptanceDeadline: new Date(deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }),
    basicMonthly: fmt(basic + da), basicAnnual: fmtA(basic + da),
    caMonthly: fmt(ca), caAnnual: fmtA(ca),
    hraMonthly: fmt(hra), hraAnnual: fmtA(hra),
    otherAllowancesMonthly: fmt(other), otherAllowancesAnnual: fmtA(other),
    baseCompMonthly: fmt(baseComp), baseCompAnnual: fmtA(baseComp),
    pfMonthly: fmt(epf), pfAnnual: fmtA(epf),
    healthInsMonthly: fmt(hi), healthInsAnnual: fmtA(hi),
    gratuityMonthly: fmt(grat), gratuityAnnual: fmtA(grat),
    grossCompMonthly: fmt(grossComp), grossCompAnnual: fmtA(grossComp),
    employerPfMonthly: fmt(empPf), employerPfAnnual: fmtA(empPf),
    variablePayMonthly: fmt(varPay), variablePayAnnual: fmtA(varPay),
    totalMonthly: fmt(totalM), totalAnnual: fmtA(totalM),
    additionalBenefit: 'NA',
    salaryComponents: Array.isArray(input.salary_components) || comps.length > 0 ? comps : undefined,
  };
  return generateOfferLetterHTML(d, logo);
}

function page6(logo: string): string {
  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<div class="sh">8) Mode of Communication (continued)</div>',
    '<ul class="cl">',
    '  <li>...ordinary post at the address given by you at the time of your employment or such other address as may be intimated by you to the management thereafter.</li>',
    '</ul>',
    '<div class="sh">9) Confidentiality</div>',
    '<ul class="cl">',
    '  <li><span class="cn">9.1.</span>You agree at all times during the term of your employment and thereafter (Without limit of time);',
    '    <ul class="cl nested">',
    '      <li><span class="cn">9.1.1.</span>To hold the Confidential Information in strictest confidence, and not to use or attempt to use the same, except for the benefit of the Company, and</li>',
    '      <li><span class="cn">9.1.2.</span>Not to disclose or divulge the Confidential Information to any person or entity without written authorization of the Company.</li>',
    '      <li><span class="cn">9.1.3.</span>You agree to return to PineXtoken Labs Private Limited all proprietary information, including copies on paper, hard drive, disk, tape and other media, upon completion or termination of any project or upon cessation of your employment with PineXtoken Labs Private Limited IT Services.</li>',
    '    </ul>',
    '  </li>',
    '  <li><span class="cn">9.2.</span>For the purposes of Clause 9.1., "Confidential Information" means any Company proprietary or confidential information, technical data, trade secrets or know-how, whether (oral or written or in electronic format and whether marked confidential or not), including but not limited to; research, business plans, products, product improvements, processes and process documents, services, projects, proposals, all work produced by you whether during normal working hours or not, computer program, documentation, customer lists and customers (including, but not limited to, customers of the Company with whom you become acquainted), markets, software, developments, inventions processes, formulas, technology, designs, drawings, engineering, marketing, distribution and sales methods, sales and profit figures, finances, techniques, strategies, discoveries, the title and description of any patents or patent applications filed by the Company in any country or jurisdiction (until the same is generally available to the public), and any other business information of the Company including its business plans, practice methodologies and technologies (including computer software), training materials, personnel information, client lists and information regarding the business needs, strategies and technologies of present and prospective clients and internal Company publications, whether directly or indirectly, or by drawings or inspection of documents or other tangible property and all information that comes to your knowledge which would but for this employment would not have been accessed by you, whether such information is in tangible form or not, written or otherwise and formal or not. Confidential Information however shall not include knowledge, skills, or information which is common to the business of the Company, or which is generally known outside the Company.</li>',
    '</ul>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

function page7(logo: string): string {
  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<ul class="cl">',
    '  <li><span class="cn">9.3.</span>You understand that retaining the confidential nature of the confidential information is of utmost importance to the business of the Company and in addition to the terms stipulated in this agreement herein you agree to execute a Non-Disclosure Agreement with the company.</li>',
    '</ul>',
    '<div class="sh">10) Intellectual Property</div>',
    '<ul class="cl">',
    '  <li><span class="cn">10.1.</span>You agree that any proprietary rights whatsoever, including but not limited to, patents, copyright and design rights as a result of the development of and/or the application of all work produced by you during or as a consequence of your employment, whether alone or in conjunction with others and whether during normal working hours or not, including but not limited to any invention, design, discovery or improvement, computer program, documentation, confidential information, copyright work or other material which you conceive, discover or create during or in consequence of this employment with the Company shall belong to the Company absolutely.</li>',
    '  <li><span class="cn">10.2.</span>You agree, at the Company\'s expense, to provide, during and after this employment, all such assistance as the Company reasonably considers necessary, to secure the vesting of such rights in the Company or Terms of Employment PineXtoken Labs Private Limited its nominees (including waiver of any such rights including author\'s special rights under Section 57 of the Copyright Act 1957).</li>',
    '</ul>',
    '<div class="sh">11) Data Privacy Compliance Policy</div>',
    '<p style="font-size:10pt;">You consent to the terms and conditions of the Data Privacy Compliance Policy stated below:</p>',
    '<ul class="cl">',
    '  <li><span class="cn">11.1.</span>You consent to the processing of your personal data in accordance with the Company data privacy policy (the "Policy"), a copy of which can be obtained upon request.</li>',
    '  <li><span class="cn">11.2.</span>In particular, you explicitly consent to:',
    '    <ul style="padding-left:18px; margin-top:4px; font-size:10pt; line-height:1.7;">',
    '      <li>The collection and processing of sensitive personal data about you to the limited extent and for the purposes described in the Policy;</li>',
    '      <li>The transfer worldwide of personal data held about you by the Company to other employees and offices of the Company\'s worldwide organization and to third parties where disclosure to such third parties is required in the normal course of business or by law; and use of your personal images and voices in marketing material, videos, etc.</li>',
    '    </ul>',
    '  </li>',
    '  <li><span class="cn">11.3.</span>The reference to information "about you" includes reference to information about third parties, such as spouse and children (if any), which are provided to the Company by you on their behalf. The reference to "sensitive personal Data" may be understood to include reference to the various categories of personal data identified by European and Other applicable data privacy laws as requiring special treatment, including in some circumstances, the need to obtain explicit consent. These categories comprise personal data about racial or ethnic origin, political opinions, religious or other similar beliefs, trade union membership, physical or mental health, sexual life or criminal record.</li>',
    '  <li><span class="cn">11.4.</span>In addition, you agree to treat any personal data to which you have access in the course of your employment strictly in accordance with this Policy and other Company policies and procedures. In particular, you will not use any such data other than in connection with and to the extent necessary for the purposes of your employment.</li>',
    '</ul>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

function page8(logo: string): string {
  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<div class="sh">12) Non-Compete</div>',
    '<ul class="cl">',
    '  <li>You will certify to maintain Customer exclusivity and to this end, during the validity of this agreement and for a minimum of 1 year thereafter, you shall neither solicit business nor offer product/services and/or conduct any business, that directly competes with the kind of product/services that is offered by the Company to such client, either directly or indirectly with any of PineXtoken Labs Private Limited, client or any third party exposed to you. In case you violate this provision, a minimum amount of Rs.3 lakhs shall be payable by you to PineXtoken Labs Private Limited as damages.</li>',
    '</ul>',
    '<div class="sh">13) Non-Solicitation of Employees and Clients</div>',
    '<ul class="cl">',
    '  <li>You agree that during the period of your employment with the Company, and for one year after the date of termination of such employment (regardless of whether this cessation of employment is voluntary or involuntary, or caused by the breach of this Agreement by either party), other than on behalf of the Company, you will not, either directly or indirectly:',
    '    <ul class="cl nested">',
    '      <li><span class="cn">(A)</span>Solicit, divert, take away, hire, or recruit, or attempt to solicit, divert, take away, hire, or recruit, any employee of the Company; or</li>',
    '      <li><span class="cn">(B)</span>Solicit, divert, take away, hire, or recruit, or attempt to solicit, divert, take away, hire, or recruit, the business of any client, customer, potential client, potential customer, person, or entity with whom Employee had dealings as an Employee of the Company for any purpose related in any manner to the business of the Company.</li>',
    '      <li><span class="cn">(C)</span>You agree the foregoing restrictions are reasonable both as to time and extent given the nature and scope of the Company\'s present business and the duties of your employment.</li>',
    '    </ul>',
    '  </li>',
    '</ul>',
    '<div class="sh">14) Warranty</div>',
    '<ul class="cl">',
    '  <li><span class="cn">14.1.</span>You warrant that your joining the Company will not violate any agreement to which you are or have been a party to.</li>',
    '  <li><span class="cn">14.2.</span>You warrant that you will not use or disclose any confidential or proprietary information obtained from a third party prior to your employment with the Company.</li>',
    '  <li><span class="cn">14.3.</span>You warrant that you will comply with all PineXtoken Labs Private Limited applicable policies and standards.</li>',
    '</ul>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

function page9(d: OfferLetterData, logo: string): string {
  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<ul class="cl">',
    '  <li>...and shall perform your services in a manner consistent with the ethical and professional standards of PineXtoken Labs Private Limited.</li>',
    '  <li><span class="cn">14.4.</span>You warrant that you possess all the requisite certificates, licenses, permits, work visas, clearances to be able to lawfully perform the services.</li>',
    '</ul>',
    '<div class="sh">15) Indemnification</div>',
    '<ul class="cl">',
    '  <li>You agree to indemnify the Company for any losses or damages sustained by the Company caused by or related to your breach of any of the provisions contained in this Terms of Employment.</li>',
    '</ul>',
    '<div class="sh">16) Retirement</div>',
    '<ul class="cl">',
    '  <li>Your age of retirement from the service will be on completion of sixty years. However, you may opt for voluntary retirement at any age before sixty years during your services in the establishment if you are unable to continue in service satisfactorily. The actual date of retirement shall be the last working day of the calendar month in which your 60th birthday falls.</li>',
    '</ul>',
    ...(d.offerType === "experienced" ? [
      '<div class="sh">17) Employment Terms and Probation Period</div>',
      '<ul class="cl">',
      '<li>You will be appointed as an <strong>Associate Software Engineer</strong> from your date of joining, with the salary and benefits specified in this offer letter.</li>',
      '<li>You will be subject to an initial probation period of <strong>three (3) months</strong> from your date of joining. During this period, the Company will evaluate your technical expertise, work performance, professional conduct, attendance, and ability to fulfil the responsibilities assigned to you.</li>',
      '<li>Your previous professional experience will be duly acknowledged, and your employment experience with the Company will be calculated from your actual date of joining.</li>',
      '<li>Upon satisfactory completion of the probation period, your employment will be formally confirmed in writing by the Company.</li>',
      '<li>The Company reserves the right to extend the probation period or discontinue employment during probation based on performance, conduct, or business requirements, subject to applicable employment laws and company policies.</li>',
      '</ul>',
    ] : [
    '<div class="sh">17) Training Period and Stipend</div>',
    '<ul class="cl">',
    '  <li>You will undergo a mandatory training period from the date of joining. During this period, you will receive a consolidated monthly stipend of <strong>INR 22,000 (Rupees Twenty-Two Thousand Only)</strong>. Upon successful completion of the training period and satisfactory performance, you will continue in your role as Associate Software Engineer under the applicable terms of employment and compensation structure of the company. The company reserves the right to extend the training period or discontinue employment during the training period based on performance, conduct, or business requirements.</li>',
    '</ul>',
    ]),
    '<div class="sh">18) General</div>',
    '<ul class="cl">',
    '  <li><span class="cn">16.1.</span>This agreement contains the entire agreement between the employee and PineXtoken Labs Private Limited, and no alteration or variations of the terms of this agreement shall be valid unless made in writing and signed by both the parties here to. This agreement supersedes any prior agreements or understandings between the parties relating to the matter of proprietary rights and/or non-disclosure.</li>',
    '  <li><span class="cn">16.2.</span>This agreement is made under and shall be construed according to the laws of India. Employee agrees to submit to the jurisdiction of the courts of Bangalore (Karnataka).</li>',
    '  <li><span class="cn">16.3.</span>This agreement shall remain current and in force, irrespective of whether you are under employment of PineXtoken Labs Private Limited or not.</li>',
    '</ul>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

function page10(logo: string): string {
  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<ul class="cl">',
    '  <li><span class="cn">16.4.</span>Should any part of this agreement be declared illegal or unenforceable, the parties hereto will co-operate in all ways open to them to obtain substantially the same result or as much thereof as may be possible, including taking appropriate steps to amend, modify or alter this agreement. If any term or provision of this Agreement shall be hereafter declared by a final adjudication of any tribunal or court of competent jurisdiction to be illegal, such adjudication shall not alter the validity or enforceability of any other term or provision unless the terms and provisions so declared are expressly defined as a conditions precedent or as of the essence of this agreement, or comprising an integral part of, or inseparable from the remainder of this agreement.</li>',
    '</ul>',
    '<div class="sh">19) Background Verification Clause</div>',
    '<ul class="cl">',
    '  <li>We are considering all the details given by you in your resume and references provided are to the best of your knowledge. This offer letter can be withdrawn anytime if any of the details provided in the resume or reference check happens to be negative.</li>',
    '</ul>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

function page11(d: OfferLetterData, logo: string): string {
  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<div class="sh" style="font-size:12pt; margin-bottom:16px;">Acknowledgement and Acceptance of Appointment with PineXtoken Labs Private Limited</div>',
    '<p style="font-size:10.5pt;">I, <strong>' + d.candidateName + '</strong>, have read and understood the above terms and conditions governing my employment with the company and hereby accept the above-mentioned appointment in totality. I confirm my acceptance of the offer and shall report for work on <strong>' + d.joiningDate + '</strong>.</p>',
    '<table style="width:100%; margin-top:40px; font-size:10.5pt; border-collapse:collapse;">',
    '  <tr>',
    '    <td style="width:50%; padding:10px 0; vertical-align:bottom;">Signature: <span style="display:inline-block; width:160px; border-bottom:1px solid #000;">&nbsp;</span></td>',
    '    <td style="width:50%; padding:10px 0; vertical-align:bottom;">Name: <span style="display:inline-block; width:160px; border-bottom:1px solid #000;">&nbsp;</span></td>',
    '  </tr>',
    '  <tr>',
    '    <td style="padding:20px 0 10px; vertical-align:bottom;">Date: <span style="display:inline-block; width:170px; border-bottom:1px solid #000;">&nbsp;</span></td>',
    '    <td style="padding:20px 0 10px; vertical-align:bottom;">Place: <span style="display:inline-block; width:165px; border-bottom:1px solid #000;">&nbsp;</span></td>',
    '  </tr>',
    '</table>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

function page12(d: OfferLetterData, logo: string): string {
  const docRows = [
    ['1', 'Photograph', 'Soft copy of white background passport size photograph'],
    ['2', 'Education Documents', 'Highest education; i.e.; degree / post-graduation completion certificate (Provisional Certificate / Consolidated Marks sheets / all semester marks card)'],
    ['3', 'Identity Proof', 'Passport / PAN Card / Election ID / Driving License'],
    ['4', 'Employment Details', 'Current Employment: last 3 months salary slip along with a copy of the offer letter. Previous Employment: Relieving letter / experience letter (which captures start date, end date &amp; position details)'],
    ['5', 'LOA', 'Signed Scanned copy of - Letter of Authorization (LOA)'],
  ];
  const tableRows = docRows.map(([sl, detail, desc]) =>
    '<tr><td style="padding:7px 10px; border:1px solid #ccc; text-align:center;">' + sl + '</td><td style="padding:7px 10px; border:1px solid #ccc; font-weight:bold;">' + detail + '</td><td style="padding:7px 10px; border:1px solid #ccc;">' + desc + '</td></tr>'
  ).join('\n    ');

  return [
    '<div class="page">',
    HEADER(logo),
    '<div class="page-content">',
    '<div class="annexure-title">ANNEXURE - 3</div>',
    '<p style="font-size:10pt; margin-bottom:12px;">List of mandatory documents that needs to be uploaded in the tool as part of your offer release process and to proceed further with your onboarding formalities.</p>',
    '<table style="width:100%; border-collapse:collapse; font-size:10pt; margin-bottom:16px;">',
    '  <thead>',
    '    <tr>',
    '      <th style="background:#1a3c6e; color:#fff; padding:7px 10px; border:1px solid #1a3c6e; width:5%;">Sl. No</th>',
    '      <th style="background:#1a3c6e; color:#fff; padding:7px 10px; border:1px solid #1a3c6e; width:20%;">Details</th>',
    '      <th style="background:#1a3c6e; color:#fff; padding:7px 10px; border:1px solid #1a3c6e;">Description</th>',
    '    </tr>',
    '  </thead>',
    '  <tbody>',
    '    ' + tableRows,
    '  </tbody>',
    '</table>',
    '<p style="font-size:9.5pt; text-align:justify; margin-bottom:10px;">Please note, your offer has been made based on the information furnished by you. However, if there is a discrepancy in the copies of the documents/certificates given by you as a proof in support of the above, the company reserves the right to revoke the offer. Being an ISO certified company, it is important for you to submit these documents on or before your date of joining us. Your joining the Company is subjected to you furnishing all of the above documents and duly verified by PineXtoken Labs Private Limited.</p>',
    '<p style="font-size:9.5pt; margin-bottom:14px;">You are required to report to the HR department on your day of joining.</p>',
    '<table style="width:100%; border-collapse:collapse; font-size:10pt;">',
    '  <tr><td style="padding:6px 10px; font-weight:bold; width:35%; border:1px solid #ccc; background:#eef2f8;">Contact Person</td><td style="padding:6px 10px; border:1px solid #ccc;">Sreekanth</td></tr>',
    '  <tr><td style="padding:6px 10px; font-weight:bold; border:1px solid #ccc; background:#eef2f8;">Contact Email ID</td><td style="padding:6px 10px; border:1px solid #ccc;">connect@pinextoken labs private limited</td></tr>',
    '  <tr><td style="padding:6px 10px; font-weight:bold; border:1px solid #ccc; background:#eef2f8;">Office Address</td><td style="padding:6px 10px; border:1px solid #ccc;">Ardente Office One, Hoodi Main Rd, Hoodi, Mahadevapura, Bengaluru, Karnataka 560048</td></tr>',
    '  <tr><td style="padding:6px 10px; font-weight:bold; border:1px solid #ccc; background:#eef2f8;">Reporting Time</td><td style="padding:6px 10px; border:1px solid #ccc;">12:00 pm</td></tr>',
    '</table>',
    '</div>',
    FOOTER,
    '</div>',
  ].join('\n');
}

export { downloadOfferHTMLPDF } from "./offer-pdf";

export async function downloadOfferLetterPDF(d: OfferLetterData): Promise<void> {
  const html = await generateOfferLetterHTMLWithLogo(d);
  // Use print-to-PDF via a hidden iframe triggered by the browser
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:210mm;height:297mm;border:none;';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument!;
  doc.open();
  doc.write(html);
  doc.close();
  await new Promise<void>((resolve) => {
    iframe.onload = () => {
      setTimeout(() => {
        iframe.contentWindow!.focus();
        iframe.contentWindow!.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
          resolve();
        }, 1000);
      }, 500);
    };
  });
}
