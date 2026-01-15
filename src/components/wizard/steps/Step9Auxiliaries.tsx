'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { FormInput, FormCheckbox } from '@/components/ui/FormInputs';
import { Project, AuxiliaryRequirements } from '@/types';

interface Step9Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

export default function Step9Auxiliaries({ project, updateProject, goToStep, markStepComplete }: Step9Props) {
    const config = project.compressorConfig;
    const governingResult = project.results?.find(r => r.caseId === project.governingCases?.power);
    const governingPower = governingResult?.compression.shaftPower || 0;

    // Estimate cooling duty (rough: 30% of shaft power goes to heat rejection)
    const estimatedCoolingDuty = governingPower * 0.3;

    const [auxiliaries, setAuxiliaries] = useState<AuxiliaryRequirements>(project.auxiliaries || {
        intercoolerDuty: config?.intercoolerRequired ? estimatedCoolingDuty : undefined,
        aftercoolerDuty: estimatedCoolingDuty,
        scrubberRequired: true,
        knockoutDrumRequired: true,
        sealGasRequired: project.selectedStandard === 'API617',
        lubeOilFlowRate: 50,
        coolingWaterFlow: estimatedCoolingDuty * 0.05,
        reliefValveBasis: 'Blocked outlet / fire case per API 521',
    });

    const units = project.units;

    const handleSave = () => {
        updateProject({ auxiliaries });
        markStepComplete(9);
    };

    const handleNext = () => {
        handleSave();
        goToStep(10);
    };

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 9: Auxiliaries & Utilities</h1>
            <p className="text-gray-600 mb-6">Estimasi kebutuhan peralatan pendukung dan utilities.</p>

            {/* Equipment Requirements */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Supporting Equipment</h2>
                <div className="space-y-3">
                    <FormCheckbox
                        label="Suction Scrubber / KO Drum Required"
                        checked={auxiliaries.scrubberRequired}
                        onChange={(e) => setAuxiliaries({ ...auxiliaries, scrubberRequired: e.target.checked })}
                    />
                    <FormCheckbox
                        label="Discharge KO Drum Required"
                        checked={auxiliaries.knockoutDrumRequired}
                        onChange={(e) => setAuxiliaries({ ...auxiliaries, knockoutDrumRequired: e.target.checked })}
                    />
                    <FormCheckbox
                        label="Seal Gas System Required"
                        checked={auxiliaries.sealGasRequired}
                        onChange={(e) => setAuxiliaries({ ...auxiliaries, sealGasRequired: e.target.checked })}
                    />
                </div>
            </div>

            {/* Cooling Requirements */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Cooling Requirements</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {config?.intercoolerRequired && (
                        <FormInput
                            label="Intercooler Duty"
                            type="number"
                            value={auxiliaries.intercoolerDuty || 0}
                            onChange={(e) => setAuxiliaries({ ...auxiliaries, intercoolerDuty: parseFloat(e.target.value) || 0 })}
                            unit="kW"
                        />
                    )}
                    <FormInput
                        label="Aftercooler Duty"
                        type="number"
                        value={auxiliaries.aftercoolerDuty || 0}
                        onChange={(e) => setAuxiliaries({ ...auxiliaries, aftercoolerDuty: parseFloat(e.target.value) || 0 })}
                        unit="kW"
                    />
                    <FormInput
                        label="Cooling Water Flow"
                        type="number"
                        value={auxiliaries.coolingWaterFlow || 0}
                        onChange={(e) => setAuxiliaries({ ...auxiliaries, coolingWaterFlow: parseFloat(e.target.value) || 0 })}
                        unit={units === 'SI' ? 'm³/h' : 'GPM'}
                    />
                </div>
            </div>

            {/* Lube Oil System */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Lube Oil System (API 614)</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormInput
                        label="Lube Oil Flow Rate"
                        type="number"
                        value={auxiliaries.lubeOilFlowRate || 0}
                        onChange={(e) => setAuxiliaries({ ...auxiliaries, lubeOilFlowRate: parseFloat(e.target.value) || 0 })}
                        unit="L/min"
                    />
                </div>
            </div>

            {/* Relief & Safeguarding */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Relief & Safeguarding</h2>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Relief Valve Basis</label>
                    <textarea
                        value={auxiliaries.reliefValveBasis}
                        onChange={(e) => setAuxiliaries({ ...auxiliaries, reliefValveBasis: e.target.value })}
                        className="input-field w-full h-20 resize-none"
                        placeholder="e.g., Blocked outlet / fire case per API 521"
                    />
                </div>
            </div>

            {/* Utility Summary */}
            <div className="card bg-re-blue-light border-re-blue/20">
                <h2 className="text-lg font-semibold text-re-blue mb-4">📊 Utility Summary</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b">
                                <th className="text-left py-2 px-3">Utility</th>
                                <th className="text-right py-2 px-3">Value</th>
                                <th className="text-left py-2 px-3">Basis</th>
                            </tr>
                        </thead>
                        <tbody>
                            {config?.intercoolerRequired && (
                                <tr className="border-b border-gray-200">
                                    <td className="py-2 px-3">Intercooler Duty</td>
                                    <td className="py-2 px-3 text-right font-medium">{(auxiliaries.intercoolerDuty || 0).toFixed(1)} kW</td>
                                    <td className="py-2 px-3 text-gray-600">Estimated</td>
                                </tr>
                            )}
                            <tr className="border-b border-gray-200">
                                <td className="py-2 px-3">Aftercooler Duty</td>
                                <td className="py-2 px-3 text-right font-medium">{(auxiliaries.aftercoolerDuty || 0).toFixed(1)} kW</td>
                                <td className="py-2 px-3 text-gray-600">Estimated</td>
                            </tr>
                            <tr className="border-b border-gray-200">
                                <td className="py-2 px-3">Cooling Water</td>
                                <td className="py-2 px-3 text-right font-medium">{(auxiliaries.coolingWaterFlow || 0).toFixed(1)} {units === 'SI' ? 'm³/h' : 'GPM'}</td>
                                <td className="py-2 px-3 text-gray-600">Estimated</td>
                            </tr>
                            <tr className="border-b border-gray-200">
                                <td className="py-2 px-3">Lube Oil</td>
                                <td className="py-2 px-3 text-right font-medium">{(auxiliaries.lubeOilFlowRate || 0).toFixed(1)} L/min</td>
                                <td className="py-2 px-3 text-gray-600">API 614</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(8)}>← Kembali ke Step 8</Button>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSave}>Simpan</Button>
                    <Button variant="primary" onClick={handleNext}>Lanjut: Driver →</Button>
                </div>
            </div>
        </div>
    );
}
