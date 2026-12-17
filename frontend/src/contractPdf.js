import { api } from './api';
import logoUrl from './assets/watoto-logo.png';

const PAGE_WIDTH = 210; // A4, in millimetres
const MARGIN = 20;
const TEXT_WIDTH = PAGE_WIDTH - MARGIN * 2;

// 2026-01-01 -> 1 January 2026
function longDate(date) {
  return new Date(date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Lays out the contract document and returns the jsPDF document.
// `logo` is { data, width, height }, where data is an image element or a data URL.
export function buildContractPdf({ jsPDF, contract, employee, logo, generatedOn }) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  let y = MARGIN;

  function paragraph(text, { size = 10.5, style = 'normal', gap = 4 } = {}) {
    doc.setFont('helvetica', style);
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(text, TEXT_WIDTH);
    doc.text(lines, MARGIN, y);
    y += lines.length * size * 0.42 + gap;
  }

  // Header: logo, title and reference
  const logoWidth = 38;
  doc.addImage(logo.data, 'PNG', MARGIN, y, logoWidth, (logoWidth * logo.height) / logo.width, 'logo', 'FAST');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('EMPLOYMENT CONTRACT', PAGE_WIDTH - MARGIN, y + 6, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('Watoto Church Ministries', PAGE_WIDTH - MARGIN, y + 12, { align: 'right' });
  doc.text(`Contract reference: C-${String(contract.id).padStart(4, '0')}`, PAGE_WIDTH - MARGIN, y + 17, { align: 'right' });
  y += 26;
  doc.setLineWidth(0.4);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  y += 10;

  // A cancelled or expired contract is marked clearly, so a copy is not mistaken for a current one.
  if (contract.contract_status !== 'Ongoing') {
    const note = contract.contract_status === 'Cancelled'
      ? `CANCELLED${contract.cancelled_on ? ` ON ${longDate(contract.cancelled_on).toUpperCase()}` : ''}`
      : `EXPIRED ON ${longDate(contract.end_date).toUpperCase()}`;
    doc.setFillColor(0, 0, 0);
    doc.rect(MARGIN, y - 5, TEXT_WIDTH, 9, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(`THIS CONTRACT IS ${note}`, PAGE_WIDTH / 2, y + 1, { align: 'center' });
    doc.setTextColor(0, 0, 0);
    y += 12;
  }

  const name = `${employee.first_name} ${employee.last_name}`;
  paragraph(
    `This contract is made between Watoto Church Ministries ("the Employer") and ${name}, ` +
      `employee number ${employee.employee_no} ("the Employee").`
  );

  // Contract details
  const details = [
    ['Employee', name],
    ['Employee number', employee.employee_no],
    ['Department', employee.department || 'Not set'],
    ['Position', contract.job_title],
    ['Start date', longDate(contract.start_date)],
    ['End date', longDate(contract.end_date)],
    ['Status', contract.contract_status],
  ];
  y += 2;
  doc.setFontSize(10.5);
  for (const [label, value] of details) {
    doc.setFont('helvetica', 'bold');
    doc.text(label, MARGIN, y);
    doc.setFont('helvetica', 'normal');
    doc.text(String(value), MARGIN + 45, y);
    y += 6.5;
  }
  y += 6;

  // Terms
  paragraph('Terms', { size: 12, style: 'bold', gap: 3 });
  const terms = [
    `Position. The Employee is employed as ${contract.job_title}` +
      `${employee.department ? ` in the ${employee.department} department` : ''} of Watoto Church Ministries.`,
    `Term. This contract begins on ${longDate(contract.start_date)} and ends on ${longDate(contract.end_date)}, ` +
      'unless it is ended earlier under these terms.',
    'Duties. The Employee will carry out the duties of the position as assigned by their supervisor ' +
      'and will follow the policies of Watoto Church Ministries.',
    'Confidentiality. The Employee will keep confidential any information about Watoto Church Ministries, ' +
      'its members and its work that they receive in the course of their employment.',
    'Ending the contract. Either party may end this contract by giving written notice in line with the ' +
      'policies of Watoto Church Ministries and the laws of Uganda.',
  ];
  terms.forEach((term, i) => paragraph(`${i + 1}. ${term}`, { gap: 3 }));
  y += 12;

  // Signatures
  const columnWidth = (TEXT_WIDTH - 20) / 2;
  const signatures = [
    ['Employee', name],
    ['For Watoto Church Ministries', 'Human Resources'],
  ];
  signatures.forEach(([heading, signer], i) => {
    const x = MARGIN + i * (columnWidth + 20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(heading, x, y);
    doc.setLineWidth(0.3);
    doc.line(x, y + 16, x + columnWidth, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Signature (${signer})`, x, y + 21);
    doc.line(x, y + 33, x + columnWidth, y + 33);
    doc.text('Date', x, y + 38);
  });

  // Footer
  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 110);
  doc.text(`Generated by the Watoto HR Management System on ${longDate(generatedOn)}.`, PAGE_WIDTH / 2, 287, {
    align: 'center',
  });

  return doc;
}

export function contractPdfFileName(contract, employee) {
  return `Contract-${employee.employee_no}-${contract.job_title.replace(/[^A-Za-z0-9]+/g, '-')}.pdf`;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The logo could not be loaded'));
    img.src = src;
  });
}

// Builds the document for a contract in the browser and downloads it.
export async function downloadContractPdf(contract) {
  // jsPDF is loaded only when needed, so it does not slow down the rest of the app.
  const [{ jsPDF }, employeeRes, img] = await Promise.all([
    import('jspdf'),
    api.getEmployee(contract.staff_id),
    loadImage(logoUrl),
  ]);
  const employee = employeeRes.data;
  const doc = buildContractPdf({
    jsPDF,
    contract,
    employee,
    logo: { data: img, width: img.naturalWidth, height: img.naturalHeight },
    generatedOn: new Date().toLocaleDateString('en-CA'),
  });
  doc.save(contractPdfFileName(contract, employee));
}
