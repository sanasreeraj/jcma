const SCOPE_SCHEMAS = {
  local: {
    title: 'JCMA Local Member Directory (Jeypore & Koraput)',
    sheetName: 'JCMA Local Members',
    columns: [
      { header: 'Sl No', width: 8, pdfWidth: 14, get: (m, i) => m.slNo ?? i + 1 },
      { header: 'Industry / Company Name', width: 34, pdfWidth: 56, get: (m) => m.companyName || '' },
      { header: 'Proprietor / Contact', width: 26, pdfWidth: 44, get: (m) => m.proprietor || '' },
      { header: 'Cluster', width: 16, pdfWidth: 26, get: (m) => m.cluster || '' },
      { header: 'Address', width: 40, pdfWidth: 68, get: (m) => m.address || '' },
      { header: 'Mobile', width: 20, pdfWidth: 32, get: (m) => m.mobile || '' },
      { header: 'District', width: 14, pdfWidth: 22, get: (m) => m.district || 'Koraput' },
      { header: 'State', width: 12, pdfWidth: 15, get: (m) => m.state || 'Odisha' },
    ],
  },
  national: {
    title: 'All India Cashew Directory (AICA 2025)',
    sheetName: 'All India Members',
    columns: [
      { header: '#', width: 7, pdfWidth: 11, get: (_m, i) => i + 1 },
      { header: 'Body', width: 10, pdfWidth: 17, get: (m) => m.association || '' },
      { header: 'Company Name', width: 34, pdfWidth: 52, get: (m) => m.companyName || '' },
      { header: 'Proprietor', width: 24, pdfWidth: 38, get: (m) => m.proprietor || '' },
      {
        header: 'Address / City',
        width: 38,
        pdfWidth: 56,
        get: (m) => [m.address, m.city].filter(Boolean).join(', '),
      },
      {
        header: 'State / PIN',
        width: 20,
        pdfWidth: 29,
        get: (m) => [m.state, m.pin].filter(Boolean).join(' - '),
      },
      { header: 'Mobile', width: 22, pdfWidth: 32, get: (m) => m.mobile || '' },
      { header: 'Activity', width: 24, pdfWidth: 22, get: (m) => m.activity || '' },
      { header: 'Email', width: 24, pdfWidth: 20, get: (m) => m.email || '' },
    ],
  },
  aocpa: {
    title: 'All Odisha Cashew Processors Association (AOCPA)',
    sheetName: 'AOCPA Directory',
    columns: [
      { header: 'Pass ID', width: 14, pdfWidth: 24, get: (m) => m.passId || '' },
      { header: 'Name / Unit', width: 30, pdfWidth: 48, get: (m) => m.name || '' },
      { header: 'Category', width: 16, pdfWidth: 26, get: (m) => m.category || '' },
      { header: 'Zone', width: 14, pdfWidth: 24, get: (m) => m.zone || '' },
      { header: 'District', width: 14, pdfWidth: 24, get: (m) => m.district || '' },
      { header: 'Mobile', width: 16, pdfWidth: 26, get: (m) => m.mobile || '' },
      { header: 'Email', width: 28, pdfWidth: 44, get: (m) => m.email || '' },
      { header: 'Supporting Banker', width: 24, pdfWidth: 36, get: (m) => m.supportingBanker || '' },
      { header: 'Registered', width: 22, pdfWidth: 25, get: (m) => m.registeredAt || '' },
    ],
  },
};

function columnLetter(colIndex) {
  let n = colIndex;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function escapeCsvCell(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Base exporter implementing shared schema resolution and file download behavior.
 */
class BaseDirectoryExporter {
  constructor(records, scope, filterSummary = 'All records') {
    this.records = records;
    this.scope = scope;
    this.filterSummary = filterSummary;
    this.schema = SCOPE_SCHEMAS[scope] || SCOPE_SCHEMAS.local;
  }

  getFilename(ext) {
    const dateStamp = new Date().toISOString().slice(0, 10);
    return `jcma-${this.scope}-directory-${dateStamp}.${ext}`;
  }

  downloadBlob(blob, ext) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = this.getFilename(ext);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async export() {
    throw new Error('Exporter subclass must implement export().');
  }
}

export class CsvDirectoryExporter extends BaseDirectoryExporter {
  async export() {
    const cols = this.schema.columns;
    const headerLine = cols.map((c) => escapeCsvCell(c.header)).join(',');
    const lines = this.records.map((row, idx) =>
      cols.map((c) => escapeCsvCell(c.get(row, idx))).join(',')
    );
    const csvContent = `\uFEFF${[headerLine, ...lines].join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    this.downloadBlob(blob, 'csv');
  }
}

export class ExcelDirectoryExporter extends BaseDirectoryExporter {
  async export() {
    const ExcelJSModule = await import('exceljs');
    const ExcelJS = ExcelJSModule.default || ExcelJSModule;
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'JCMA Directory Admin';
    workbook.created = new Date();

    const cols = this.schema.columns;
    const lastCol = columnLetter(cols.length);
    const sheet = workbook.addWorksheet(this.schema.sheetName, {
      views: [{ state: 'frozen', ySplit: 4 }],
      pageSetup: {
        paperSize: 9,
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        margins: {
          left: 0.45,
          right: 0.45,
          top: 0.55,
          bottom: 0.55,
          header: 0.25,
          footer: 0.25,
        },
      },
    });

    sheet.columns = cols.map((c) => ({ width: c.width }));

    sheet.mergeCells(`A1:${lastCol}1`);
    const titleCell = sheet.getCell('A1');
    titleCell.value = `Jeypore Cashew Manufacturers Association — ${this.schema.title}`;
    titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF1D1D1F' } };
    titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    sheet.getRow(1).height = 28;

    sheet.mergeCells(`A2:${lastCol}2`);
    const metaCell = sheet.getCell('A2');
    metaCell.value = `Exported: ${new Date().toLocaleString('en-IN')}   |   Filter: ${this.filterSummary}   |   Records: ${this.records.length}`;
    metaCell.font = { name: 'Calibri', size: 10, color: { argb: 'FF6E6E73' } };
    metaCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
    sheet.getRow(2).height = 20;

    sheet.getRow(3).height = 8;

    const headerRow = sheet.getRow(4);
    headerRow.height = 24;
    cols.forEach((col, i) => {
      const cell = headerRow.getCell(i + 1);
      cell.value = col.header;
      cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D1D1F' } };
      cell.alignment = { vertical: 'middle', horizontal: i === 0 ? 'center' : 'left', wrapText: true };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF1D1D1F' } },
        bottom: { style: 'thin', color: { argb: 'FF1D1D1F' } },
        left: { style: 'thin', color: { argb: 'FF3A3A3C' } },
        right: { style: 'thin', color: { argb: 'FF3A3A3C' } },
      };
    });

    this.records.forEach((rec, idx) => {
      const row = sheet.getRow(idx + 5);
      const isAlt = idx % 2 === 1;
      cols.forEach((col, colIdx) => {
        const cell = row.getCell(colIdx + 1);
        cell.value = col.get(rec, idx);
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1D1D1F' } };
        if (isAlt) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F7' } };
        }
        cell.alignment = {
          vertical: 'middle',
          horizontal: colIdx === 0 ? 'center' : 'left',
          wrapText: true,
        };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE5E5EA' } },
          bottom: { style: 'thin', color: { argb: 'FFE5E5EA' } },
          left: { style: 'thin', color: { argb: 'FFE5E5EA' } },
          right: { style: 'thin', color: { argb: 'FFE5E5EA' } },
        };
      });
    });

    sheet.autoFilter = `A4:${lastCol}4`;
    sheet.headerFooter.oddFooter = '&LJCMA Directory&RPage &P of &N';

    const buffer = await workbook.xlsx.writeBuffer();
    this.downloadBlob(
      new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
      'xlsx'
    );
  }
}

export class PdfDirectoryExporter extends BaseDirectoryExporter {
  async export() {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);

    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const cols = this.schema.columns;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginX = 10;
    const generatedText = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const columnStyles = {};
    cols.forEach((col, idx) => {
      columnStyles[idx] = {
        cellWidth: col.pdfWidth,
        halign: idx === 0 ? 'center' : 'left',
      };
    });

    autoTable(doc, {
      head: [cols.map((c) => c.header)],
      body: this.records.map((row, idx) => cols.map((c) => String(c.get(row, idx) ?? ''))),
      margin: { top: 27, right: marginX, bottom: 15, left: marginX },
      theme: 'grid',
      showHead: 'everyPage',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        textColor: [29, 29, 31],
        lineColor: [224, 224, 228],
        lineWidth: 0.2,
        cellPadding: { top: 2.2, right: 2.2, bottom: 2.2, left: 2.2 },
        valign: 'middle',
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [29, 29, 31],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8.2,
        cellPadding: { top: 2.6, right: 2.2, bottom: 2.6, left: 2.2 },
      },
      alternateRowStyles: {
        fillColor: [248, 248, 250],
      },
      columnStyles,
      didDrawPage: () => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(29, 29, 31);
        doc.text(this.schema.title, marginX, 12);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(110, 110, 115);
        doc.text(
          `Jeypore Cashew Manufacturers Association   |   Filter: ${this.filterSummary}   |   Records: ${this.records.length}   |   Exported: ${generatedText}`,
          marginX,
          18
        );

        doc.setDrawColor(220, 220, 226);
        doc.setLineWidth(0.3);
        doc.line(marginX, 21.5, pageWidth - marginX, 21.5);
      },
    });

    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p += 1) {
      doc.setPage(p);
      doc.setDrawColor(228, 228, 232);
      doc.setLineWidth(0.25);
      doc.line(marginX, pageHeight - 11.5, pageWidth - marginX, pageHeight - 11.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(110, 110, 115);
      doc.text('Jeypore Cashew Manufacturers Association (JCMA)', marginX, pageHeight - 7);
      doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 7, {
        align: 'right',
      });
    }

    doc.save(this.getFilename('pdf'));
  }
}

const EXPORTERS = {
  csv: CsvDirectoryExporter,
  excel: ExcelDirectoryExporter,
  pdf: PdfDirectoryExporter,
};

export async function exportDirectory(format, records, scope, filterSummary = 'All records') {
  const ExporterClass = EXPORTERS[format];
  if (!ExporterClass) {
    throw new Error(`Unsupported export format: ${format}`);
  }
  const exporter = new ExporterClass(records, scope, filterSummary);
  await exporter.export();
}
