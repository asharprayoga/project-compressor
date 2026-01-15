'use client';

import { useState, useMemo, useEffect } from 'react';
import Button from '@/components/ui/Button';
import { Project, OperatingCase, CaseResults, CompressionResult, GoverningCases } from '@/types';

interface Step4Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

// Compression calculation functions
const calculatePolytropicHead = (
    T1: number,       // K
    Z: number,
    MW: number,
    k: number,
    PR: number,
    etaP: number = 0.75  // assumed polytropic efficiency
): number => {
    const R = 8.314;  // kJ/kmol·K
    const n = k / (k - 1) * etaP / (etaP + (k - 1) / k * (1 - etaP));  // Simplified
    const nRatio = (n - 1) / n;
    const head = (Z * R * T1 / MW) * (1 / nRatio) * (Math.pow(PR, nRatio) - 1);
    return head;  // kJ/kg
};

const calculateDischargeTemp = (
    T1: number,       // K
    k: number,
    PR: number,
    etaP: number = 0.75
): number => {
    const exponent = (k - 1) / (k * etaP);
    return T1 * Math.pow(PR, exponent);  // K
};

const calculateShaftPower = (
    massFlow: number,  // kg/h
    head: number,      // kJ/kg
    etaP: number = 0.75
): number => {
    return (massFlow / 3600) * head / etaP;  // kW
};

export default function Step4CompressionPerf({ project, updateProject, goToStep, markStepComplete }: Step4Props) {
    const [results, setResults] = useState<CaseResults[]>(project.results || []);
    const [governingCases, setGoverningCases] = useState<GoverningCases | undefined>(project.governingCases);

    const units = project.units;
    const cases = project.cases;

    // Calculate compression for all cases
    const calculatedResults = useMemo(() => {
        return cases.map(c => {
            const losses = c.pressureLosses || { suctionDeltaP: 0, dischargeDeltaP: 0, filterDeltaP: 0, scrubberDeltaP: 0, coolerDeltaP: 0 };
            const totalSuctionLoss = (losses.suctionDeltaP || 0) + (losses.filterDeltaP || 0) + (losses.scrubberDeltaP || 0);
            const totalDischargeLoss = (losses.dischargeDeltaP || 0) + (losses.coolerDeltaP || 0);

            // Ensure pressures are valid (use absolute pressure, avoid zero/negative)
            const suctionP = c.suction.pressure || 101.325; // Default to 1 atm if not set
            const dischargeP = c.discharge.pressureTarget || 101.325;

            const P1 = Math.max(suctionP - totalSuctionLoss, 1); // Minimum 1 kPa to avoid divide-by-zero
            const P2 = Math.max(dischargeP + totalDischargeLoss, P1 + 1); // Ensure P2 > P1
            const T1_K = units === 'SI'
                ? (c.suction.temperature || 25) + 273.15
                : ((c.suction.temperature || 77) - 32) * 5 / 9 + 273.15;
            const PR = P2 / P1;

            // Validate gas properties, use defaults if missing
            const Z = c.gas.compressibilityFactor || 1;
            const MW = c.gas.molecularWeight || 28.97; // Air default
            const k = c.gas.specificHeatRatio || 1.4; // Air default

            const head = calculatePolytropicHead(T1_K, Z, MW, k, PR);
            const T2_K = calculateDischargeTemp(T1_K, k, PR);
            const T2 = units === 'SI' ? T2_K - 273.15 : (T2_K - 273.15) * 9 / 5 + 32;
            const massFlow = c.suction.massFlow || 0;
            const power = isFinite(head) ? calculateShaftPower(massFlow, head) : 0;

            const compression: CompressionResult = {
                pressureRatio: isFinite(PR) ? PR : 1,
                polytropicHead: isFinite(head) ? head : 0,
                dischargeTemperature: isFinite(T2) ? T2 : c.suction.temperature || 25,
                shaftPower: isFinite(power) ? power : 0,
                polytropicEfficiency: 75,
            };

            return {
                caseId: c.id,
                compression,
                nozzleConditions: {
                    suctionPressure: P1,
                    suctionTemperature: c.suction.temperature || 25,
                    dischargePressure: P2,
                    dischargeTemperature: isFinite(T2) ? T2 : c.suction.temperature || 25,
                },
                status: T2 > (c.discharge.temperatureLimit || 999) ? 'Review' : 'OK',
                warnings: T2 > (c.discharge.temperatureLimit || 999) ? ['Discharge temp exceeds limit'] : [],
            } as CaseResults;
        });
    }, [cases, units]);

    // Determine governing cases
    const governing = useMemo(() => {
        let maxPower = { id: '', value: 0 };
        let maxTemp = { id: '', value: 0 };
        let maxPR = { id: '', value: 0 };

        calculatedResults.forEach((r, idx) => {
            if (r.compression.shaftPower > maxPower.value) {
                maxPower = { id: r.caseId, value: r.compression.shaftPower };
            }
            if (r.compression.dischargeTemperature > maxTemp.value) {
                maxTemp = { id: r.caseId, value: r.compression.dischargeTemperature };
            }
            if (r.compression.pressureRatio > maxPR.value) {
                maxPR = { id: r.caseId, value: r.compression.pressureRatio };
            }
        });

        return {
            power: maxPower.id,
            temperature: maxTemp.id,
            pressureRatio: maxPR.id,
        };
    }, [calculatedResults]);

    const getCaseName = (caseId: string) => cases.find(c => c.id === caseId)?.name || 'Unknown';

    // Auto-save results on mount and when calculations change
    useEffect(() => {
        if (calculatedResults.length > 0 && (!project.results || project.results.length === 0)) {
            updateProject({ results: calculatedResults, governingCases: governing });
        }
    }, [calculatedResults, governing, project.results, updateProject]);

    const handleCalculate = () => {
        setResults(calculatedResults);
        setGoverningCases(governing);
        // Also save to project immediately
        updateProject({ results: calculatedResults, governingCases: governing });
    };

    const handleSave = () => {
        updateProject({ results: calculatedResults, governingCases: governing });
        markStepComplete(4);
    };

    const handleNext = () => {
        handleSave();
        goToStep(5);
    };

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 4: Perhitungan Performa Kompresi</h1>
            <p className="text-gray-600 mb-6">Menghitung performa termodinamika kompresor untuk semua kasus operasi.</p>

            {/* Calculation Button */}
            <div className="mb-6">
                <Button variant="primary" onClick={handleCalculate}>
                    🔄 Hitung Semua Kasus
                </Button>
            </div>

            {/* Results Table */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Hasil Kompresi</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-200">
                                <th className="text-left py-2 px-3 font-medium text-gray-700">Kasus</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">PR</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">Head (kJ/kg)</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">T₂ ({units === 'SI' ? '°C' : '°F'})</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">Daya (kW)</th>
                                <th className="text-center py-2 px-3 font-medium text-gray-700">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {calculatedResults.map((r) => {
                                const caseName = getCaseName(r.caseId);
                                const isGoverningPower = r.caseId === governing.power;
                                const isGoverningTemp = r.caseId === governing.temperature;
                                return (
                                    <tr key={r.caseId} className="border-b border-gray-100">
                                        <td className="py-2 px-3 font-medium">{caseName}</td>
                                        <td className="py-2 px-3 text-right">{r.compression.pressureRatio.toFixed(2)}</td>
                                        <td className="py-2 px-3 text-right">{r.compression.polytropicHead?.toFixed(1)}</td>
                                        <td className={`py-2 px-3 text-right ${isGoverningTemp ? 'text-re-orange font-bold' : ''}`}>
                                            {r.compression.dischargeTemperature.toFixed(1)}
                                            {isGoverningTemp && <span className="ml-1 text-xs">★</span>}
                                        </td>
                                        <td className={`py-2 px-3 text-right ${isGoverningPower ? 'text-re-blue font-bold' : ''}`}>
                                            {r.compression.shaftPower.toFixed(1)}
                                            {isGoverningPower && <span className="ml-1 text-xs">★</span>}
                                        </td>
                                        <td className="py-2 px-3 text-center">
                                            <span className={`px-2 py-1 rounded text-xs font-medium
                                                ${r.status === 'OK' ? 'bg-re-green-light text-re-green' : 'bg-re-yellow-light text-re-yellow'}`}>
                                                {r.status}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <p className="text-xs text-gray-500 mt-2">★ = Governing case</p>
            </div>

            {/* Governing Cases Summary */}
            <div className="card bg-re-blue-light border-re-blue/20 mb-6">
                <h2 className="text-lg font-semibold text-re-blue mb-4">📊 Kasus Penentu</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                        <p className="text-gray-600">Daya Penentu</p>
                        <p className="font-bold text-gray-900">{getCaseName(governing.power)}</p>
                        <p className="text-re-blue font-medium">
                            {calculatedResults.find(r => r.caseId === governing.power)?.compression.shaftPower.toFixed(1)} kW
                        </p>
                    </div>
                    <div>
                        <p className="text-gray-600">Temperatur Penentu</p>
                        <p className="font-bold text-gray-900">{getCaseName(governing.temperature)}</p>
                        <p className="text-re-orange font-medium">
                            {calculatedResults.find(r => r.caseId === governing.temperature)?.compression.dischargeTemperature.toFixed(1)} {units === 'SI' ? '°C' : '°F'}
                        </p>
                    </div>
                    <div>
                        <p className="text-gray-600">Rasio Tekanan Maks</p>
                        <p className="font-bold text-gray-900">{getCaseName(governing.pressureRatio)}</p>
                        <p className="text-gray-700 font-medium">
                            {calculatedResults.find(r => r.caseId === governing.pressureRatio)?.compression.pressureRatio.toFixed(2)}
                        </p>
                    </div>
                </div>
            </div>

            {/* Warnings */}
            {calculatedResults.some(r => r.warnings.length > 0) && (
                <div className="p-4 bg-re-yellow-light rounded-lg text-sm text-re-yellow border border-re-yellow/20 mb-6">
                    <p className="font-medium mb-2">⚠️ Peringatan:</p>
                    <ul className="list-disc list-inside">
                        {calculatedResults.filter(r => r.warnings.length > 0).map(r => (
                            <li key={r.caseId}>{getCaseName(r.caseId)}: {r.warnings.join(', ')}</li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Assumptions Note */}
            <div className="p-4 bg-gray-50 rounded-lg text-sm text-gray-600 mb-6">
                <p className="font-medium text-gray-700 mb-2">📝 Asumsi Kalkulasi:</p>
                <ul className="list-disc list-inside space-y-1">
                    <li>Efisiensi politropik diasumsikan: 75%</li>
                    <li>Perilaku gas ideal dengan koreksi Z</li>
                    <li>Kalkulasi satu stage (multi-stage dikonfigurasi di Step 6)</li>
                </ul>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(3)}>← Kembali ke Step 3</Button>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSave}>Simpan</Button>
                    <Button variant="primary" onClick={handleNext}>Lanjut: Rekomendasi Tipe →</Button>
                </div>
            </div>
        </div>
    );
}
