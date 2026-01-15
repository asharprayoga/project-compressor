'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { FormInput, FormSelect, FormCheckbox } from '@/components/ui/FormInputs';
import { Project, OperatingCase, GasProperties, SuctionConditions, DischargeConditions } from '@/types';
import { v4 as uuidv4 } from 'uuid';

interface Step1Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

const createDefaultGas = (): GasProperties => ({
    molecularWeight: 28.97,
    specificHeatRatio: 1.4,
    compressibilityFactor: 0.99,
    specificHeatCp: 1.005,
    eosMethod: 'UserDefined',
});

const createDefaultSuction = (): SuctionConditions => ({
    pressure: 101.325,
    temperature: 25,
    massFlow: 1000,
});

const createDefaultDischarge = (): DischargeConditions => ({
    pressureTarget: 500,
    temperatureLimit: 150,
});

const createDefaultCase = (name: string, isDefault: boolean): OperatingCase => ({
    id: uuidv4(),
    name,
    isDefault,
    gas: createDefaultGas(),
    suction: createDefaultSuction(),
    discharge: createDefaultDischarge(),
    turndownRequired: name === 'Minimum' ? 70 : undefined,
});

export default function Step1Service({ project, updateProject, goToStep, markStepComplete }: Step1Props) {
    const defaultCases = project.cases.length > 0 ? project.cases : [
        createDefaultCase('Minimum', true),
        createDefaultCase('Normal', true),
        createDefaultCase('Maximum', true),
    ];

    const [cases, setCases] = useState<OperatingCase[]>(defaultCases);
    const [activeCase, setActiveCase] = useState<string>(defaultCases[1]?.id || defaultCases[0]?.id || '');

    const units = project.units;

    const updateCase = (caseId: string, updates: Partial<OperatingCase>) => {
        const updatedCases = cases.map(c =>
            c.id === caseId ? { ...c, ...updates } : c
        );
        setCases(updatedCases);
    };

    const updateGas = (caseId: string, updates: Partial<GasProperties>) => {
        const targetCase = cases.find(c => c.id === caseId);
        if (!targetCase) return;
        updateCase(caseId, { gas: { ...targetCase.gas, ...updates } });
    };

    const updateSuction = (caseId: string, updates: Partial<SuctionConditions>) => {
        const targetCase = cases.find(c => c.id === caseId);
        if (!targetCase) return;
        updateCase(caseId, { suction: { ...targetCase.suction, ...updates } });
    };

    const updateDischarge = (caseId: string, updates: Partial<DischargeConditions>) => {
        const targetCase = cases.find(c => c.id === caseId);
        if (!targetCase) return;
        updateCase(caseId, { discharge: { ...targetCase.discharge, ...updates } });
    };

    const addCase = () => {
        const baseCase = cases[1] || cases[0];
        const newCase: OperatingCase = {
            ...baseCase,
            id: uuidv4(),
            name: `Custom ${cases.length - 2}`,
            isDefault: false,
            gas: { ...baseCase.gas },
            suction: { ...baseCase.suction },
            discharge: { ...baseCase.discharge },
        };
        setCases([...cases, newCase]);
        setActiveCase(newCase.id);
    };

    const removeCase = (caseId: string) => {
        const targetCase = cases.find(c => c.id === caseId);
        if (targetCase?.isDefault) return;

        const updatedCases = cases.filter(c => c.id !== caseId);
        setCases(updatedCases);
        if (activeCase === caseId) {
            setActiveCase(updatedCases[0]?.id || '');
        }
    };

    const handleSave = () => {
        updateProject({ cases });
        markStepComplete(1);
    };

    const handleNext = () => {
        handleSave();
        goToStep(2);
    };

    const activeCaseData = cases.find(c => c.id === activeCase);

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 1: Definisi Servis & Kasus Operasi</h1>
            <p className="text-gray-600 mb-4">Mendefinisikan kebutuhan proses, komposisi gas, dan kasus operasi.</p>

            {/* Helper Notes */}
            <div className="p-4 bg-re-blue-light rounded-lg text-sm text-gray-700 mb-6 border border-re-blue/20">
                <p className="font-medium text-re-blue mb-2">📝 Panduan Input Data Servis:</p>
                <ul className="list-disc list-inside space-y-1 text-gray-600">
                    <li><strong>MW:</strong> Air = 28.97, Natural Gas ≈ 16-20, CO₂ = 44</li>
                    <li><strong>k (Cp/Cv):</strong> Air = 1.4, Natural Gas ≈ 1.25-1.3, CO₂ = 1.3</li>
                    <li><strong>Z:</strong> Compressibility factor, ideal gas = 1.0, typical range 0.85-1.0</li>
                    <li><strong>Flow:</strong> Mass flow (kg/h) atau standard flow (Nm³/h)</li>
                </ul>
            </div>

            {/* Case Tabs */}
            <div className="flex items-center gap-2 mb-6 flex-wrap">
                {cases.map((c) => (
                    <button
                        key={c.id}
                        onClick={() => setActiveCase(c.id)}
                        className={`
                            px-4 py-2 rounded-lg text-sm font-medium transition-colors
                            ${activeCase === c.id
                                ? 'bg-re-blue text-white'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}
                        `}
                    >
                        {c.name}
                        {!c.isDefault && (
                            <span
                                onClick={(e) => { e.stopPropagation(); removeCase(c.id); }}
                                className="ml-2 text-xs opacity-70 hover:opacity-100"
                            >
                                ✕
                            </span>
                        )}
                    </button>
                ))}
                <button
                    onClick={addCase}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200"
                >
                    + Tambah Kasus
                </button>
            </div>

            {activeCaseData && (
                <div className="space-y-6">
                    {/* Gas Properties */}
                    <div className="card">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Properti Gas</h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <FormInput
                                label="Berat Molekul (MW)"
                                type="number"
                                step="0.01"
                                value={activeCaseData.gas.molecularWeight}
                                onChange={(e) => updateGas(activeCase, { molecularWeight: parseFloat(e.target.value) || 0 })}
                                unit="kg/kmol"
                                hint="Air=28.97, NG≈16-20, CO₂=44"
                            />

                            <FormInput
                                label="Rasio Kalor Spesifik (k = Cp/Cv)"
                                type="number"
                                step="0.01"
                                value={activeCaseData.gas.specificHeatRatio}
                                onChange={(e) => updateGas(activeCase, { specificHeatRatio: parseFloat(e.target.value) || 0 })}
                                hint="Air=1.4, NG≈1.25-1.3"
                            />

                            <FormInput
                                label="Faktor Kompresibilitas (Z)"
                                type="number"
                                step="0.001"
                                value={activeCaseData.gas.compressibilityFactor}
                                onChange={(e) => updateGas(activeCase, { compressibilityFactor: parseFloat(e.target.value) || 0 })}
                                hint="Ideal=1.0, tipikal 0.85-1.0"
                            />

                            <FormInput
                                label="Kalor Spesifik Cp"
                                type="number"
                                step="0.001"
                                value={activeCaseData.gas.specificHeatCp || 0}
                                onChange={(e) => updateGas(activeCase, { specificHeatCp: parseFloat(e.target.value) || 0 })}
                                unit="kJ/kg·K"
                            />

                            <FormSelect
                                label="Metode EOS"
                                value={activeCaseData.gas.eosMethod}
                                onChange={(e) => updateGas(activeCase, { eosMethod: e.target.value as GasProperties['eosMethod'] })}
                                options={[
                                    { value: 'UserDefined', label: 'Input Langsung' },
                                    { value: 'PengRobinson', label: 'Peng-Robinson (PR)' },
                                    { value: 'SRK', label: 'Soave-Redlich-Kwong (SRK)' },
                                ]}
                            />
                        </div>

                        {activeCaseData.gas.eosMethod !== 'UserDefined' && (
                            <div className="mt-4 p-3 bg-re-yellow-light rounded-lg text-sm text-re-yellow border border-re-yellow/20">
                                ⚠️ EOS method {activeCaseData.gas.eosMethod} dipilih. Untuk kalkulasi akurat, input komposisi gas pada Step 2.
                            </div>
                        )}
                    </div>

                    {/* Suction Conditions */}
                    <div className="card">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Kondisi Suction</h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <FormInput
                                label="Tekanan Suction"
                                type="number"
                                value={activeCaseData.suction.pressure}
                                onChange={(e) => updateSuction(activeCase, { pressure: parseFloat(e.target.value) || 0 })}
                                unit={units === 'SI' ? 'kPa(a)' : 'psia'}
                                hint="Tekanan absolut di inlet"
                            />

                            <FormInput
                                label="Temperatur Suction"
                                type="number"
                                value={activeCaseData.suction.temperature}
                                onChange={(e) => updateSuction(activeCase, { temperature: parseFloat(e.target.value) || 0 })}
                                unit={units === 'SI' ? '°C' : '°F'}
                            />

                            <FormInput
                                label="Laju Alir Massa"
                                type="number"
                                value={activeCaseData.suction.massFlow || 0}
                                onChange={(e) => updateSuction(activeCase, { massFlow: parseFloat(e.target.value) || 0 })}
                                unit={units === 'SI' ? 'kg/h' : 'lb/h'}
                            />

                            <FormInput
                                label="Laju Alir Standar (opsional)"
                                type="number"
                                value={activeCaseData.suction.standardFlow || ''}
                                onChange={(e) => updateSuction(activeCase, { standardFlow: parseFloat(e.target.value) || undefined })}
                                unit={units === 'SI' ? 'Nm³/h' : 'SCFM'}
                            />
                        </div>
                    </div>

                    {/* Discharge Conditions */}
                    <div className="card">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Kondisi Discharge</h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <FormInput
                                label="Target Tekanan Discharge"
                                type="number"
                                value={activeCaseData.discharge.pressureTarget}
                                onChange={(e) => updateDischarge(activeCase, { pressureTarget: parseFloat(e.target.value) || 0 })}
                                unit={units === 'SI' ? 'kPa(a)' : 'psia'}
                            />

                            <FormInput
                                label="Batas Temp Discharge (opsional)"
                                type="number"
                                value={activeCaseData.discharge.temperatureLimit || ''}
                                onChange={(e) => updateDischarge(activeCase, { temperatureLimit: parseFloat(e.target.value) || undefined })}
                                unit={units === 'SI' ? '°C' : '°F'}
                            />

                            <FormInput
                                label="Turndown Diperlukan"
                                type="number"
                                value={activeCaseData.turndownRequired || ''}
                                onChange={(e) => updateCase(activeCase, { turndownRequired: parseFloat(e.target.value) || undefined })}
                                unit="% dari normal"
                            />
                        </div>

                        {/* Pressure Ratio Display */}
                        {activeCaseData.suction.pressure > 0 && (
                            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                                <p className="text-sm text-gray-600">
                                    <strong>Rasio Tekanan:</strong>{' '}
                                    <span className="text-re-blue font-bold">
                                        {(activeCaseData.discharge.pressureTarget / activeCaseData.suction.pressure).toFixed(2)}
                                    </span>
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Case Summary Table */}
            <div className="card mt-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Ringkasan Kasus Operasi</h2>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-gray-200">
                                <th className="text-left py-2 px-3 font-medium text-gray-700">Kasus</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">P₁ ({units === 'SI' ? 'kPa' : 'psia'})</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">T₁ ({units === 'SI' ? '°C' : '°F'})</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">P₂ ({units === 'SI' ? 'kPa' : 'psia'})</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">PR</th>
                                <th className="text-right py-2 px-3 font-medium text-gray-700">Flow ({units === 'SI' ? 'kg/h' : 'lb/h'})</th>
                            </tr>
                        </thead>
                        <tbody>
                            {cases.map((c) => (
                                <tr key={c.id} className="border-b border-gray-100">
                                    <td className="py-2 px-3">{c.name}</td>
                                    <td className="py-2 px-3 text-right">{c.suction.pressure.toFixed(1)}</td>
                                    <td className="py-2 px-3 text-right">{c.suction.temperature.toFixed(1)}</td>
                                    <td className="py-2 px-3 text-right">{c.discharge.pressureTarget.toFixed(1)}</td>
                                    <td className="py-2 px-3 text-right font-medium text-re-blue">
                                        {c.suction.pressure > 0 ? (c.discharge.pressureTarget / c.suction.pressure).toFixed(2) : '-'}
                                    </td>
                                    <td className="py-2 px-3 text-right">{c.suction.massFlow || '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(0)}>
                    ← Kembali ke Step 0
                </Button>

                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSave}>
                        Simpan
                    </Button>
                    <Button variant="primary" onClick={handleNext}>
                        Lanjut: Properti Gas →
                    </Button>
                </div>
            </div>
        </div>
    );
}
