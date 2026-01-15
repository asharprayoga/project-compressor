// ============================================================================
// Excel Export Utility for CompCalc Engineering Reports
// Compressor Design & Verification Calculator
// ============================================================================

import * as XLSX from 'xlsx';
import { Project } from '@/types';

/**
 * Export compressor calculation data to Excel
 */
export async function exportToExcel(project: Project): Promise<void> {
    try {
        const units = project.units;
        const wb = XLSX.utils.book_new();

        const pressureUnit = units === 'SI' ? 'kPa' : 'psia';
        const tempUnit = units === 'SI' ? '°C' : '°F';
        const flowUnit = 'kg/h';

        const results = project.results || [];
        const cases = project.cases;
        const config = project.compressorConfig;
        const driver = project.driverSelection;
        const governingCases = project.governingCases;

        const governingPowerResult = results.find(r => r.caseId === governingCases?.power);
        const governingTempResult = results.find(r => r.caseId === governingCases?.temperature);

        // ========== Sheet 1: Summary ==========
        const summaryData = [
            ['COMPRESSOR CALCULATION REPORT'],
            ['Rekayasa Engineering — RE Mechanical'],
            [],
            ['DOCUMENT INFORMATION'],
            ['Project Name', project.metadata.projectName],
            ['Equipment Tag', project.metadata.equipmentTag],
            ['Client', project.metadata.client || '-'],
            ['Location', project.metadata.location || '-'],
            ['Compressor Standard', (project.selectedStandard as string)?.replace('API', 'API ') || 'TBD'],
            ['Compressor Type', config?.compressorType?.replace(/_/g, ' ') || 'TBD'],
            ['Unit System', units],
            ['Prepared By', project.metadata.createdBy],
            ['Date Created', new Date(project.metadata.createdDate).toLocaleDateString('id-ID')],
            [],
            ['KEY DESIGN PARAMETERS'],
            ['Parameter', 'Value', 'Unit', 'Basis'],
            ['Normal Mass Flow', cases.find(c => c.name === 'Normal')?.suction.massFlow || 0, flowUnit, 'Normal case'],
            ['Governing Power', governingPowerResult?.compression.shaftPower.toFixed(1) || '-', 'kW', `${cases.find(c => c.id === governingCases?.power)?.name || '-'} case`],
            ['Max Discharge Temp', governingTempResult?.compression.dischargeTemperature.toFixed(1) || '-', tempUnit, `${cases.find(c => c.id === governingCases?.temperature)?.name || '-'} case`],
            ['Driver Rated Power', driver?.ratedPower.toFixed(1) || '-', 'kW', `With ${driver?.powerMargin || 10}% margin`],
            ['Number of Stages', config?.numberOfStages || '-', '-', 'Per sizing'],
        ];

        const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
        wsSummary['!cols'] = [{ wch: 22 }, { wch: 30 }, { wch: 10 }, { wch: 20 }];
        XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

        // ========== Sheet 2: Gas Properties ==========
        const gasHeader = [
            'Case', 'MW (kg/kmol)', 'k (Cp/Cv)', 'Z', 'Cp (kJ/kg·K)', 'EOS Method'
        ];

        const gasData = cases.map(c => [
            c.name,
            c.gas.molecularWeight,
            c.gas.specificHeatRatio,
            c.gas.compressibilityFactor,
            c.gas.specificHeatCp || '-',
            c.gas.eosMethod,
        ]);

        const wsGas = XLSX.utils.aoa_to_sheet([gasHeader, ...gasData]);
        wsGas['!cols'] = gasHeader.map(() => ({ wch: 14 }));
        XLSX.utils.book_append_sheet(wb, wsGas, 'Gas Properties');

        // ========== Sheet 3: Operating Conditions ==========
        const conditionsHeader = [
            'Case', `Flow (${flowUnit})`, `P_suction (${pressureUnit})`, `T_suction (${tempUnit})`,
            `P_discharge (${pressureUnit})`, `T_limit (${tempUnit})`, 'Turndown (%)'
        ];

        const conditionsData = cases.map(c => [
            c.name,
            c.suction.massFlow,
            c.suction.pressure,
            c.suction.temperature,
            c.discharge.pressureTarget,
            c.discharge.temperatureLimit || '-',
            c.turndownRequired || '-',
        ]);

        const wsConditions = XLSX.utils.aoa_to_sheet([conditionsHeader, ...conditionsData]);
        wsConditions['!cols'] = conditionsHeader.map(() => ({ wch: 16 }));
        XLSX.utils.book_append_sheet(wb, wsConditions, 'Operating Conditions');

        // ========== Sheet 4: Compression Results ==========
        const resultsHeader = [
            'Case', `P₁ (${pressureUnit})`, `T₁ (${tempUnit})`, `P₂ (${pressureUnit})`, `T₂ (${tempUnit})`,
            'PR', 'Poly Head (kJ/kg)', 'Power (kW)', 'Efficiency (%)', 'Status'
        ];

        const resultsData = results.map(r => {
            const caseName = cases.find(c => c.id === r.caseId)?.name || 'Unknown';
            return [
                caseName,
                r.nozzleConditions.suctionPressure.toFixed(1),
                r.nozzleConditions.suctionTemperature.toFixed(1),
                r.nozzleConditions.dischargePressure.toFixed(1),
                r.compression.dischargeTemperature.toFixed(1),
                r.compression.pressureRatio.toFixed(2),
                r.compression.polytropicHead?.toFixed(1) || '-',
                r.compression.shaftPower.toFixed(1),
                r.compression.polytropicEfficiency || 75,
                r.status,
            ];
        });

        const wsResults = XLSX.utils.aoa_to_sheet([resultsHeader, ...resultsData]);
        wsResults['!cols'] = resultsHeader.map(() => ({ wch: 14 }));
        XLSX.utils.book_append_sheet(wb, wsResults, 'Compression Results');

        // ========== Sheet 5: Equipment Summary ==========
        const equipmentData = [
            ['EQUIPMENT SUMMARY'],
            [],
            ['COMPRESSOR'],
            ['Type', config?.compressorType?.replace(/_/g, ' ') || 'TBD'],
            ['API Standard', (project.selectedStandard as string)?.replace('API', 'API ') || 'TBD'],
            ['Number of Stages', config?.numberOfStages || '-'],
            ['Design Speed', `${config?.speed || '-'} RPM`],
            ['Intercooler Required', config?.intercoolerRequired ? 'Yes' : 'No'],
            [],
            ['DRIVER'],
            ['Type', driver?.driverType || 'TBD'],
            ['Governing Power', `${governingPowerResult?.compression.shaftPower.toFixed(1) || '-'} kW`],
            ['Power Margin', `${driver?.powerMargin || 10}%`],
            ['Rated Power', `${driver?.ratedPower.toFixed(1) || '-'} kW`],
            ['Gearbox Required', driver?.gearboxRequired ? 'Yes' : 'No'],
            ['Coupling Type', driver?.couplingType || 'TBD'],
            [],
            ['NOTES'],
            ['1. Calculations based on gas properties provided.'],
            ['2. Polytropic efficiency assumed: 75%'],
            ['3. Final selection to be verified against vendor curves.'],
        ];

        const wsEquipment = XLSX.utils.aoa_to_sheet(equipmentData);
        wsEquipment['!cols'] = [{ wch: 25 }, { wch: 30 }];
        XLSX.utils.book_append_sheet(wb, wsEquipment, 'Equipment Summary');

        // ========== Save ==========
        const filename = `CompCalc_${project.metadata.equipmentTag.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(wb, filename);
    } catch (error) {
        console.error('Excel Export Error:', error);
        throw new Error('Gagal mengekspor Excel. Error: ' + (error as Error).message);
    }
}

// Alias for backward compatibility
export const generateExcel = exportToExcel;
