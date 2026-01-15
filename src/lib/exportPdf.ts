// ============================================================================
// PDF Export Utility for CompCalc Engineering Reports
// Compressor Design & Verification Calculator
// ============================================================================

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Project } from '@/types';

// Extend jsPDF type to include autoTable
declare module 'jspdf' {
    interface jsPDF {
        lastAutoTable: { finalY: number };
    }
}

// RE Brand Colors
const RE_BLUE = [30, 90, 160] as const;
const RE_GREEN = [45, 157, 79] as const;
const RE_YELLOW = [240, 165, 0] as const;
const RE_ORANGE = [232, 93, 4] as const;
const GRAY = [100, 100, 100] as const;

function addHeader(doc: jsPDF, project: Project, pageNum: number, totalPages: number) {
    const pageWidth = doc.internal.pageSize.width;

    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, pageWidth, 25, 'F');

    doc.setDrawColor(...RE_BLUE);
    doc.setLineWidth(0.5);
    doc.line(14, 25, pageWidth - 14, 25);

    doc.setFontSize(12);
    doc.setTextColor(...RE_BLUE);
    doc.setFont('helvetica', 'bold');
    doc.text('REKAYASA ENGINEERING', 14, 12);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...GRAY);
    doc.text('RE Mechanical — Compressor Calculation Report', 14, 18);

    doc.setFontSize(9);
    doc.setTextColor(0);
    doc.text(`${project.metadata.equipmentTag}`, pageWidth - 14, 12, { align: 'right' });
    doc.setTextColor(...GRAY);
    doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - 14, 18, { align: 'right' });
}

function addFooter(doc: jsPDF) {
    const pageHeight = doc.internal.pageSize.height;
    const pageWidth = doc.internal.pageSize.width;

    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.3);
    doc.line(14, pageHeight - 15, pageWidth - 14, pageHeight - 15);

    doc.setFontSize(7);
    doc.setTextColor(...GRAY);
    doc.text(
        `CompCalc v1.0 — Generated: ${new Date().toLocaleDateString('id-ID')} ${new Date().toLocaleTimeString('id-ID')}`,
        14,
        pageHeight - 10
    );
    doc.text(
        '© Rekayasa Engineering — Internal Use Only',
        pageWidth - 14,
        pageHeight - 10,
        { align: 'right' }
    );
}

function addSectionTitle(doc: jsPDF, title: string, yPos: number, sectionNum?: string): number {
    doc.setFontSize(12);
    doc.setTextColor(...RE_BLUE);
    doc.setFont('helvetica', 'bold');

    const displayTitle = sectionNum ? `${sectionNum}. ${title}` : title;
    doc.text(displayTitle, 14, yPos);

    doc.setFont('helvetica', 'normal');
    return yPos + 6;
}

function checkNewPage(doc: jsPDF, yPos: number, neededSpace: number = 40): number {
    const pageHeight = doc.internal.pageSize.height;
    if (yPos + neededSpace > pageHeight - 20) {
        doc.addPage();
        return 35;
    }
    return yPos;
}

/**
 * Export compressor calculation report to PDF
 */
/**
 * Export compressor calculation report to PDF
 */
export async function exportToPDF(project: Project, sketchImage?: string): Promise<void> {
    try {
        const doc = new jsPDF();
        const units = project.units;
        let yPos = 35;

        const results = project.results || [];
        const cases = project.cases;
        const config = project.compressorConfig;
        const driver = project.driverSelection;
        const governingCases = project.governingCases;

        // Find governing case values
        const governingPowerResult = results.find(r => r.caseId === governingCases?.power);
        const governingTempResult = results.find(r => r.caseId === governingCases?.temperature);
        const normalCase = cases.find(c => c.name === 'Normal') || cases[0];

        // ========================================================================
        // COVER PAGE
        // ========================================================================
        doc.setFillColor(248, 250, 252);
        doc.rect(0, 0, 210, 297, 'F');

        doc.setFillColor(...RE_BLUE);
        doc.rect(0, 0, 210, 8, 'F');

        doc.setFontSize(14);
        doc.setTextColor(...RE_BLUE);
        doc.setFont('helvetica', 'bold');
        doc.text('REKAYASA ENGINEERING', 105, 50, { align: 'center' });

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...GRAY);
        doc.text('RE Mechanical Division', 105, 58, { align: 'center' });

        doc.setFontSize(28);
        doc.setTextColor(0);
        doc.setFont('helvetica', 'bold');
        doc.text('COMPRESSOR', 105, 90, { align: 'center' });
        doc.text('CALCULATION REPORT', 105, 103, { align: 'center' });

        // Project details box
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(30, 120, 150, 80, 3, 3, 'F');
        doc.setDrawColor(...RE_BLUE);
        doc.setLineWidth(0.5);
        doc.roundedRect(30, 120, 150, 80, 3, 3, 'S');

        const detailsStartY = 135;
        doc.setFontSize(10);
        doc.setTextColor(...GRAY);
        doc.text('Project Name:', 40, detailsStartY);
        doc.text('Equipment Tag:', 40, detailsStartY + 12);
        doc.text('Client:', 40, detailsStartY + 24);
        doc.text('Standard:', 40, detailsStartY + 36);
        doc.text('Type:', 40, detailsStartY + 48);
        doc.text('Date:', 40, detailsStartY + 60);

        doc.setTextColor(0);
        doc.setFont('helvetica', 'bold');
        doc.text(project.metadata.projectName, 95, detailsStartY);
        doc.text(project.metadata.equipmentTag, 95, detailsStartY + 12);
        doc.text(project.metadata.client || '-', 95, detailsStartY + 24);
        doc.text((project.selectedStandard as string)?.replace('API', 'API ') || 'TBD', 95, detailsStartY + 36);
        doc.text(config?.compressorType?.replace(/_/g, ' ') || 'TBD', 95, detailsStartY + 48);
        doc.text(new Date(project.metadata.createdDate).toLocaleDateString('id-ID'), 95, detailsStartY + 60);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...GRAY);
        doc.text(`Prepared by: ${project.metadata.createdBy}`, 105, 220, { align: 'center' });

        doc.setFillColor(...RE_BLUE);
        doc.rect(0, 289, 210, 8, 'F');

        // ========================================================================
        // PAGE 2: EXECUTIVE SUMMARY
        // ========================================================================
        doc.addPage();
        yPos = 35;

        yPos = addSectionTitle(doc, 'EXECUTIVE SUMMARY', yPos, '1');

        doc.setFillColor(232, 240, 248);
        doc.roundedRect(14, yPos, 182, 35, 2, 2, 'F');

        doc.setFontSize(10);
        doc.setTextColor(0);
        doc.text(`This report presents the compression calculations for ${project.metadata.equipmentTag}.`, 20, yPos + 10);
        doc.text(`The compressor is specified per ${(project.selectedStandard as string)?.replace('API', 'API ') || 'API standard'}.`, 20, yPos + 18);
        doc.text(`Based on ${cases.length} operating case(s): ${cases.map(c => c.name).join(', ')}.`, 20, yPos + 26);

        yPos += 45;

        // Key Results Table
        yPos = addSectionTitle(doc, 'Key Design Parameters', yPos);

        autoTable(doc, {
            startY: yPos,
            head: [['Parameter', 'Value', 'Basis']],
            body: [
                ['Normal Mass Flow', `${normalCase?.suction.massFlow || 0} kg/h`, 'Normal case'],
                ['Governing Power', `${governingPowerResult?.compression.shaftPower.toFixed(1) || '-'} kW`, `${cases.find(c => c.id === governingCases?.power)?.name || '-'} case`],
                ['Governing Discharge Temp', `${governingTempResult?.compression.dischargeTemperature.toFixed(1) || '-'} ${units === 'SI' ? '°C' : '°F'}`, `${cases.find(c => c.id === governingCases?.temperature)?.name || '-'} case`],
                ['Driver Rated Power', `${driver?.ratedPower.toFixed(1) || '-'} kW`, `With ${driver?.powerMargin || 10}% margin`],
                ['Number of Stages', `${config?.numberOfStages || '-'}`, 'Per sizing'],
            ],
            theme: 'grid',
            styles: { fontSize: 9 },
            headStyles: { fillColor: [...RE_BLUE] },
            columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55 }, 1: { cellWidth: 50 } },
        });

        yPos = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 15;

        // ========================================================================
        // SKETCH PAGE (New)
        // ========================================================================
        if (sketchImage) {
            yPos = checkNewPage(doc, yPos, 120);
            yPos = addSectionTitle(doc, 'SYSTEM SKETCH', yPos, '2');

            // Add image
            // A4 width is 210mm. Margins 14mm. Usable width ~182mm.
            // Image should be centered.
            const imgWidth = 170;
            const imgHeight = 90; // Approx aspect ratio from sketch
            const xPos = (210 - imgWidth) / 2;

            doc.addImage(sketchImage, 'PNG', xPos, yPos, imgWidth, imgHeight);

            yPos += imgHeight + 15;
        }

        // ========================================================================
        // GAS PROPERTIES
        // ========================================================================
        yPos = checkNewPage(doc, yPos, 60);
        yPos = addSectionTitle(doc, 'GAS PROPERTIES', yPos, '3');

        const gasData = cases.map(c => [
            c.name,
            c.gas.molecularWeight.toFixed(2),
            c.gas.specificHeatRatio.toFixed(3),
            c.gas.compressibilityFactor.toFixed(3),
            c.gas.eosMethod,
        ]);

        autoTable(doc, {
            startY: yPos,
            head: [['Case', 'MW (kg/kmol)', 'k (Cp/Cv)', 'Z', 'EOS Method']],
            body: gasData,
            theme: 'grid',
            styles: { fontSize: 9, halign: 'center' },
            headStyles: { fillColor: [...RE_BLUE] },
            columnStyles: { 0: { halign: 'left', fontStyle: 'bold' } },
        });

        yPos = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 15;

        // ========================================================================
        // COMPRESSION RESULTS
        // ========================================================================
        yPos = checkNewPage(doc, yPos, 60);
        yPos = addSectionTitle(doc, 'COMPRESSION RESULTS', yPos, '4');

        const pressureUnit = units === 'SI' ? 'kPa' : 'psia';
        const tempUnit = units === 'SI' ? '°C' : '°F';

        autoTable(doc, {
            startY: yPos,
            head: [['Case', `P₁ (${pressureUnit})`, `P₂ (${pressureUnit})`, 'PR', `T₂ (${tempUnit})`, 'Power (kW)', 'Status']],
            body: results.map(r => {
                const caseName = cases.find(c => c.id === r.caseId)?.name || 'Unknown';
                return [
                    caseName,
                    r.nozzleConditions.suctionPressure.toFixed(1),
                    r.nozzleConditions.dischargePressure.toFixed(1),
                    r.compression.pressureRatio.toFixed(2),
                    r.compression.dischargeTemperature.toFixed(1),
                    r.compression.shaftPower.toFixed(1),
                    r.status,
                ];
            }),
            theme: 'striped',
            styles: { fontSize: 9 },
            headStyles: { fillColor: [...RE_GREEN] },
        });

        yPos = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 15;

        // ========================================================================
        // GOVERNING CASES
        // ========================================================================
        yPos = checkNewPage(doc, yPos, 50);
        yPos = addSectionTitle(doc, 'GOVERNING CASES', yPos, '5');

        autoTable(doc, {
            startY: yPos,
            head: [['Parameter', 'Governing Case', 'Value', 'Remarks']],
            body: [
                [
                    'Shaft Power (Maximum)',
                    cases.find(c => c.id === governingCases?.power)?.name || '-',
                    `${governingPowerResult?.compression.shaftPower.toFixed(1) || '-'} kW`,
                    'Driver sizing'
                ],
                [
                    'Discharge Temp (Maximum)',
                    cases.find(c => c.id === governingCases?.temperature)?.name || '-',
                    `${governingTempResult?.compression.dischargeTemperature.toFixed(1) || '-'} ${tempUnit}`,
                    'Material selection'
                ],
            ],
            theme: 'grid',
            styles: { fontSize: 9 },
            headStyles: { fillColor: [...RE_ORANGE] },
            columnStyles: { 0: { fontStyle: 'bold' } },
        });

        yPos = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 15;

        // ========================================================================
        // NOTES
        // ========================================================================
        yPos = checkNewPage(doc, yPos, 50);
        yPos = addSectionTitle(doc, 'NOTES & ASSUMPTIONS', yPos, '6');

        doc.setFontSize(9);
        doc.setTextColor(0);

        const notes = [
            '1. Calculations based on gas properties provided.',
            '2. Polytropic efficiency assumed: 75%',
            `3. Power margin: ${driver?.powerMargin || 10}%`,
            '4. Final selection to be verified against vendor performance curves.',
        ];

        notes.forEach((note, idx) => {
            doc.text(note, 14, yPos + (idx * 6));
        });

        yPos += notes.length * 6 + 15;

        // ========================================================================
        // APPROVAL
        // ========================================================================
        yPos = checkNewPage(doc, yPos, 50);
        yPos = addSectionTitle(doc, 'DOCUMENT APPROVAL', yPos, '7');

        autoTable(doc, {
            startY: yPos,
            head: [['Role', 'Name', 'Signature', 'Date']],
            body: [
                ['Prepared By', project.metadata.createdBy, '', ''],
                ['Checked By', '', '', ''],
                ['Approved By', '', '', ''],
            ],
            theme: 'grid',
            styles: { fontSize: 9, minCellHeight: 15 },
            headStyles: { fillColor: [...RE_BLUE] },
        });

        // ========================================================================
        // ADD HEADERS AND FOOTERS
        // ========================================================================
        const pageCount = doc.getNumberOfPages();
        for (let i = 2; i <= pageCount; i++) {
            doc.setPage(i);
            addHeader(doc, project, i - 1, pageCount - 1);
            addFooter(doc);
        }

        // Save
        const filename = `CompCalc_${project.metadata.equipmentTag.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(filename);
    } catch (error) {
        console.error('PDF Export Error:', error);
        throw new Error('Gagal mengekspor PDF. Error: ' + (error as Error).message);
    }
}

// Alias for backward compatibility
export const generatePDF = exportToPDF;
