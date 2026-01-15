'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormInputs';
import { Project, OperatingCase, PressureLosses } from '@/types';

interface Step3Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

const createDefaultPressureLosses = (): PressureLosses => ({
    suctionDeltaP: 5,
    dischargeDeltaP: 10,
    filterDeltaP: 2,
    scrubberDeltaP: 3,
    coolerDeltaP: 15,
});

export default function Step3PressureLoss({ project, updateProject, goToStep, markStepComplete }: Step3Props) {
    const [cases, setCases] = useState<OperatingCase[]>(project.cases.map(c => ({
        ...c,
        pressureLosses: c.pressureLosses || createDefaultPressureLosses(),
    })));
    const [activeCase, setActiveCase] = useState<string>(project.cases[1]?.id || project.cases[0]?.id || '');

    const units = project.units;
    const activeCaseData = cases.find(c => c.id === activeCase);

    const updatePressureLosses = (caseId: string, updates: Partial<PressureLosses>) => {
        setCases(cases.map(c =>
            c.id === caseId ? { ...c, pressureLosses: { ...c.pressureLosses!, ...updates } } : c
        ));
    };

    // Calculate nozzle conditions
    const calculateNozzleConditions = (c: OperatingCase) => {
        const losses = c.pressureLosses || createDefaultPressureLosses();
        const totalSuctionLoss = losses.suctionDeltaP + (losses.filterDeltaP || 0) + (losses.scrubberDeltaP || 0);
        const totalDischargeLoss = losses.dischargeDeltaP + (losses.coolerDeltaP || 0);

        return {
            suctionNozzleP: c.suction.pressure - totalSuctionLoss,
            dischargeNozzleP: c.discharge.pressureTarget + totalDischargeLoss,
            totalSuctionLoss,
            totalDischargeLoss,
        };
    };

    const handleSave = () => {
        updateProject({ cases });
        markStepComplete(3);
    };

    const handleNext = () => {
        handleSave();
        goToStep(4);
    };

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 3: Rugi Tekanan Sistem</h1>
            <p className="text-gray-600 mb-6">Menghitung kondisi aktual di nozzle kompresor setelah pressure drop sistem.</p>

            {/* Case Tabs */}
            <div className="flex items-center gap-2 mb-6 flex-wrap">
                {cases.map((c) => (
                    <button
                        key={c.id}
                        onClick={() => setActiveCase(c.id)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
                            ${activeCase === c.id ? 'bg-re-blue text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                    >
                        {c.name}
                    </button>
                ))}
            </div>

            {activeCaseData && (
                <div className="space-y-6">
                    {/* Suction Side Losses */}
                    <div className="card">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Rugi Tekanan Sisi Suction</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormInput
                                label="ΔP Perpipaan"
                                type="number"
                                value={activeCaseData.pressureLosses?.suctionDeltaP || 0}
                                onChange={(e) => updatePressureLosses(activeCase, { suctionDeltaP: parseFloat(e.target.value) || 0 })}
                                unit={units === 'SI' ? 'kPa' : 'psi'}
                                hint="Pressure drop di pipa suction"
                            />
                            <FormInput
                                label="ΔP Filter/Strainer"
                                type="number"
                                value={activeCaseData.pressureLosses?.filterDeltaP || 0}
                                onChange={(e) => updatePressureLosses(activeCase, { filterDeltaP: parseFloat(e.target.value) || 0 })}
                                unit={units === 'SI' ? 'kPa' : 'psi'}
                            />
                            <FormInput
                                label="ΔP Scrubber/KO Drum"
                                type="number"
                                value={activeCaseData.pressureLosses?.scrubberDeltaP || 0}
                                onChange={(e) => updatePressureLosses(activeCase, { scrubberDeltaP: parseFloat(e.target.value) || 0 })}
                                unit={units === 'SI' ? 'kPa' : 'psi'}
                            />
                        </div>
                    </div>

                    {/* Discharge Side Losses */}
                    <div className="card">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Rugi Tekanan Sisi Discharge</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormInput
                                label="ΔP Perpipaan"
                                type="number"
                                value={activeCaseData.pressureLosses?.dischargeDeltaP || 0}
                                onChange={(e) => updatePressureLosses(activeCase, { dischargeDeltaP: parseFloat(e.target.value) || 0 })}
                                unit={units === 'SI' ? 'kPa' : 'psi'}
                            />
                            <FormInput
                                label="ΔP Aftercooler"
                                type="number"
                                value={activeCaseData.pressureLosses?.coolerDeltaP || 0}
                                onChange={(e) => updatePressureLosses(activeCase, { coolerDeltaP: parseFloat(e.target.value) || 0 })}
                                unit={units === 'SI' ? 'kPa' : 'psi'}
                            />
                        </div>
                    </div>

                    {/* Nozzle Conditions Result */}
                    <div className="card bg-re-blue-light border-re-blue/20">
                        <h2 className="text-lg font-semibold text-re-blue mb-4">📊 Kondisi Nozzle Terhitung</h2>
                        {(() => {
                            const nozzle = calculateNozzleConditions(activeCaseData);
                            const effectivePR = nozzle.dischargeNozzleP / nozzle.suctionNozzleP;
                            return (
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                    <div>
                                        <p className="text-gray-600">P₁ di Nozzle</p>
                                        <p className="font-bold text-gray-900">
                                            {nozzle.suctionNozzleP.toFixed(1)} {units === 'SI' ? 'kPa(a)' : 'psia'}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            (ΔP = {nozzle.totalSuctionLoss.toFixed(1)})
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-gray-600">P₂ di Nozzle</p>
                                        <p className="font-bold text-gray-900">
                                            {nozzle.dischargeNozzleP.toFixed(1)} {units === 'SI' ? 'kPa(a)' : 'psia'}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            (ΔP = {nozzle.totalDischargeLoss.toFixed(1)})
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-gray-600">PR Efektif</p>
                                        <p className="font-bold text-re-blue text-lg">{effectivePR.toFixed(2)}</p>
                                    </div>
                                    <div>
                                        <p className="text-gray-600">T₁ di Nozzle</p>
                                        <p className="font-bold text-gray-900">
                                            {activeCaseData.suction.temperature} {units === 'SI' ? '°C' : '°F'}
                                        </p>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            )}

            {/* Summary Table */}
            <div className="card mt-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Ringkasan Semua Kasus</h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-200">
                                <th className="text-left py-2 px-3 font-medium text-gray-700">Kasus</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">P₁ Source</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">P₁ Nozzle</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">P₂ Target</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">P₂ Nozzle</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">Eff. PR</th>
                            </tr>
                        </thead>
                        <tbody>
                            {cases.map((c) => {
                                const nozzle = calculateNozzleConditions(c);
                                const pr = nozzle.dischargeNozzleP / nozzle.suctionNozzleP;
                                return (
                                    <tr key={c.id} className="border-b border-gray-100">
                                        <td className="py-2 px-3">{c.name}</td>
                                        <td className="py-2 px-3 text-right">{c.suction.pressure.toFixed(1)}</td>
                                        <td className="py-2 px-3 text-right text-re-blue font-medium">{nozzle.suctionNozzleP.toFixed(1)}</td>
                                        <td className="py-2 px-3 text-right">{c.discharge.pressureTarget.toFixed(1)}</td>
                                        <td className="py-2 px-3 text-right text-re-blue font-medium">{nozzle.dischargeNozzleP.toFixed(1)}</td>
                                        <td className="py-2 px-3 text-right font-bold text-re-blue">{pr.toFixed(2)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Warning for high ΔP */}
            {activeCaseData && (() => {
                const nozzle = calculateNozzleConditions(activeCaseData);
                const suctionLossPct = (nozzle.totalSuctionLoss / activeCaseData.suction.pressure) * 100;
                return suctionLossPct > 10 ? (
                    <div className="mt-4 p-3 bg-re-yellow-light rounded-lg text-sm text-re-yellow border border-re-yellow/20">
                        ⚠️ Suction side pressure loss is {suctionLossPct.toFixed(1)}% of suction pressure. Consider reviewing piping design.
                    </div>
                ) : null;
            })()}

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(2)}>← Kembali ke Step 2</Button>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSave}>Simpan</Button>
                    <Button variant="primary" onClick={handleNext}>Lanjut: Compression Performance →</Button>
                </div>
            </div>
        </div>
    );
}
