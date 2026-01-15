'use client';

import { useMemo, useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import CompressorSketch from '@/components/ui/CompressorSketch';
import { Project, CheckStatus } from '@/types';
import { exportToPDF } from '@/lib/exportPdf';
import { exportToExcel } from '@/lib/exportExcel';
import html2canvas from 'html2canvas';

interface Step11Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

export default function Step11Results({ project, updateProject, goToStep, markStepComplete }: Step11Props) {
    const units = project.units;
    const cases = project.cases;
    const results = project.results || [];
    const config = project.compressorConfig;
    const mechanical = project.mechanicalScreening;
    const operability = project.operabilityCheck;
    const driver = project.driverSelection;
    const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null);

    const getCaseName = (caseId: string) => cases.find(c => c.id === caseId)?.name || 'Unknown';

    const governingPowerCase = project.governingCases?.power;
    const governingTempCase = project.governingCases?.temperature;

    // Auto-populate configuration and driver data if missing
    useEffect(() => {
        const governingResult = results.find(r => r.caseId === governingPowerCase);
        const maxPower = governingResult?.compression.shaftPower ||
            Math.max(...results.map(r => r.compression.shaftPower), 0);

        // Auto-populate compressor config if missing
        if (!config || !config.numberOfStages) {
            const estimatedPR = results[0]?.compression.pressureRatio || 3;
            const numStages = estimatedPR > 4 ? 2 : 1;
            const compType = project.selectedStandard === 'API618' ? 'reciprocating' :
                project.selectedStandard === 'API619' ? 'rotary_pd' : 'centrifugal';
            updateProject({
                compressorConfig: {
                    compressorType: compType,
                    apiStandard: (project.selectedStandard as 'API617' | 'API618' | 'API619' | 'API672') || 'API617',
                    driverType: 'Motor',
                    numberOfStages: numStages,
                    speed: 3600,
                    intercoolerRequired: numStages > 1,
                },
            });
        }

        // Auto-populate driver selection if missing
        if (!driver || !driver.ratedPower) {
            const margin = 1.1; // 10% margin
            updateProject({
                driverSelection: {
                    driverType: 'Motor',
                    governingPower: maxPower,
                    powerMargin: 10,
                    ratedPower: maxPower * margin,
                    speedRequirement: 3600,
                    gearboxRequired: false,
                    couplingType: 'Flexible',
                },
            });
        }
    }, [results, governingPowerCase, config, driver, project.selectedStandard, updateProject]);

    // Overall status
    const overallStatus = useMemo((): CheckStatus => {
        if (results.some(r => r.status === 'NOT_OK')) return 'NOT_OK';
        if (mechanical?.overallStatus === 'Review') return 'Review';
        if (operability?.requiresFurtherStudy) return 'Review';
        return 'OK';
    }, [results, mechanical, operability]);

    const handleExportPDF = async () => {
        setExporting('pdf');

        try {
            // Capture sketch
            let sketchImage: string | undefined = undefined;
            const sketchElement = document.getElementById('compressor-sketch-container');

            if (sketchElement) {
                console.log('Capturing sketch...');
                try {
                    const canvas = await html2canvas(sketchElement, {
                        scale: 2, // Better quality
                        backgroundColor: '#ffffff',
                        logging: false
                    });
                    sketchImage = canvas.toDataURL('image/png');
                    console.log('Sketch captured successfully');
                } catch (err) {
                    console.error('Failed to capture sketch:', err);
                }
            }

            console.log('Exporting PDF...');
            await exportToPDF(project, sketchImage);
            console.log('PDF export successful');
        } catch (error) {
            console.error('PDF export failed:', error);
            alert('PDF export failed: ' + (error as Error).message);
        } finally {
            setExporting(null);
        }
    };

    const handleExportExcel = async () => {
        setExporting('excel');
        try {
            await exportToExcel(project);
            console.log('Excel export successful');
        } catch (error) {
            console.error('Excel export failed:', error);
            alert('Excel export failed: ' + (error as Error).message);
        } finally {
            setExporting(null);
        }
    };

    const handleSave = () => {
        markStepComplete(11);
    };

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 11: Hasil & Laporan</h1>
            <p className="text-gray-600 mb-6">Ringkasan hasil perhitungan dan dokumentasi akhir.</p>

            {/* Executive Summary */}
            <div className={`card mb-6 ${overallStatus === 'OK' ? 'bg-re-green-light border-re-green/20' :
                overallStatus === 'Review' ? 'bg-re-yellow-light border-re-yellow/20' :
                    'bg-red-50 border-red-200'
                }`}>
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold">📋 Ringkasan Eksekutif</h2>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${overallStatus === 'OK' ? 'bg-re-green text-white' :
                        overallStatus === 'Review' ? 'bg-re-yellow text-white' :
                            'bg-red-500 text-white'
                        }`}>{overallStatus}</span>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><p className="text-gray-600">Proyek</p><p className="font-bold">{project.metadata.projectName}</p></div>
                    <div><p className="text-gray-600">Tag</p><p className="font-bold">{project.metadata.equipmentTag}</p></div>
                    <div><p className="text-gray-600">Standar</p><p className="font-bold text-re-blue">{project.selectedStandard?.replace('API', 'API ')}</p></div>
                    <div><p className="text-gray-600">Tipe</p><p className="font-bold capitalize">{config?.compressorType?.replace(/_/g, ' ')}</p></div>
                </div>
            </div>

            {/* Performance Results Table */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Hasil Performa</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-300">
                                <th className="text-left py-2 px-3 font-medium text-gray-700">Kasus</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">Alir (kg/h)</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">P₁ ({units === 'SI' ? 'kPa' : 'psia'})</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">P₂ ({units === 'SI' ? 'kPa' : 'psia'})</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">PR</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">T₂ ({units === 'SI' ? '°C' : '°F'})</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">Daya (kW)</th>
                                <th className="text-center py-2 px-3 font-medium text-gray-700">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {cases.map((c) => {
                                const r = results.find(res => res.caseId === c.id);
                                const isPowerGoverning = c.id === governingPowerCase;
                                const isTempGoverning = c.id === governingTempCase;
                                return (
                                    <tr key={c.id} className="border-b border-gray-100">
                                        <td className="py-2 px-3 font-medium">{c.name}</td>
                                        <td className="py-2 px-3 text-right">{c.suction.massFlow?.toFixed(0) || '-'}</td>
                                        <td className="py-2 px-3 text-right">{r?.nozzleConditions.suctionPressure.toFixed(1) || '-'}</td>
                                        <td className="py-2 px-3 text-right">{r?.nozzleConditions.dischargePressure.toFixed(1) || '-'}</td>
                                        <td className="py-2 px-3 text-right">{r?.compression.pressureRatio.toFixed(2) || '-'}</td>
                                        <td className={`py-2 px-3 text-right ${isTempGoverning ? 'text-re-orange font-bold' : ''}`}>
                                            {r?.compression.dischargeTemperature.toFixed(1) || '-'}
                                            {isTempGoverning && ' ★'}
                                        </td>
                                        <td className={`py-2 px-3 text-right ${isPowerGoverning ? 'text-re-blue font-bold' : ''}`}>
                                            {r?.compression.shaftPower.toFixed(1) || '-'}
                                            {isPowerGoverning && ' ★'}
                                        </td>
                                        <td className="py-2 px-3 text-center">
                                            <span className={`px-2 py-1 rounded text-xs font-medium ${r?.status === 'OK' ? 'bg-re-green-light text-re-green' :
                                                r?.status === 'Review' ? 'bg-re-yellow-light text-re-yellow' :
                                                    'bg-red-100 text-red-600'
                                                }`}>{r?.status || '-'}</span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <p className="text-xs text-gray-500 mt-2">★ = Kasus penentu</p>
            </div>

            {/* Configuration Summary */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Ringkasan Konfigurasi</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><p className="text-gray-600">Jumlah Stage</p><p className="font-bold">{config?.numberOfStages || '-'}</p></div>
                    <div><p className="text-gray-600">Kecepatan</p><p className="font-bold">{config?.speed || '-'} RPM</p></div>
                    <div><p className="text-gray-600">Penggerak</p><p className="font-bold">{driver?.driverType || '-'}</p></div>
                    <div><p className="text-gray-600">Daya Penggerak</p><p className="font-bold">{driver?.ratedPower.toFixed(1) || '-'} kW</p></div>
                </div>
            </div>

            {/* Compliance Checklist */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Checklist Kepatuhan API</h2>
                <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <span>Performa dihitung sesuai {project.selectedStandard?.replace('API', 'API ')}</span>
                        <span className="text-re-green">✓</span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <span>Skrining mekanik (monitoring API 670)</span>
                        <span className={mechanical?.vibrationMonitoring ? 'text-re-green' : 'text-gray-400'}>
                            {mechanical?.vibrationMonitoring ? '✓' : '–'}
                        </span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <span>Sistem lube oil (API 614)</span>
                        <span className={mechanical?.lubeOilSystemRequired ? 'text-re-green' : 'text-gray-400'}>
                            {mechanical?.lubeOilSystemRequired ? '✓' : '–'}
                        </span>
                    </div>
                    <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                        <span>Coupling (API 671)</span>
                        <span className={driver?.couplingType ? 'text-re-green' : 'text-gray-400'}>
                            {driver?.couplingType ? '✓' : '–'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Assumptions & Notes */}
            <div className="card mb-6 bg-gray-50">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">📝 Basis & Asumsi Kalkulasi</h2>
                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                    <li>Efisiensi politropik diasumsikan: 75%</li>
                    <li>Properti gas: {cases[0]?.gas.eosMethod || 'User Defined'}</li>
                    <li>Margin daya: {driver?.powerMargin || 10}%</li>
                    <li>Sistem satuan: {units === 'SI' ? 'SI (metrik)' : 'US (imperial)'}</li>
                </ul>
            </div>

            {/* Compressor Sketch */}
            <CompressorSketch project={project} />

            {/* Export Buttons */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Ekspor & Dokumentasi</h2>
                <div className="flex flex-wrap gap-3">
                    <Button variant="primary" onClick={handleExportPDF}>
                        📄 Ekspor Laporan PDF
                    </Button>
                    <Button variant="secondary" onClick={handleExportExcel}>
                        📊 Ekspor Datasheet Excel
                    </Button>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(10)}>← Kembali ke Step 10</Button>
                <Button variant="outline" onClick={handleSave}>✓ Selesai & Simpan</Button>
            </div>
        </div>
    );
}
