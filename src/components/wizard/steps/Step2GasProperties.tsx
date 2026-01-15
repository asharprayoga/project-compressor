'use client';

import { useState, useMemo } from 'react';
import Button from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormInputs';
import { Project, OperatingCase, GasProperties, GasComposition } from '@/types';

interface Step2Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

const COMMON_GASES: GasComposition[] = [
    { componentName: 'Methane (CH₄)', moleFraction: 0 },
    { componentName: 'Ethane (C₂H₆)', moleFraction: 0 },
    { componentName: 'Propane (C₃H₈)', moleFraction: 0 },
    { componentName: 'n-Butane (C₄H₁₀)', moleFraction: 0 },
    { componentName: 'CO₂', moleFraction: 0 },
    { componentName: 'N₂', moleFraction: 0 },
    { componentName: 'H₂S', moleFraction: 0 },
    { componentName: 'H₂O', moleFraction: 0 },
];

export default function Step2GasProperties({ project, updateProject, goToStep, markStepComplete }: Step2Props) {
    const [cases, setCases] = useState<OperatingCase[]>(project.cases);
    const [activeCase, setActiveCase] = useState<string>(project.cases[1]?.id || project.cases[0]?.id || '');
    const [showComposition, setShowComposition] = useState(false);
    const [composition, setComposition] = useState<GasComposition[]>(COMMON_GASES);

    const units = project.units;

    const activeCaseData = cases.find(c => c.id === activeCase);

    const updateGas = (caseId: string, updates: Partial<GasProperties>) => {
        const updatedCases = cases.map(c =>
            c.id === caseId ? { ...c, gas: { ...c.gas, ...updates } } : c
        );
        setCases(updatedCases);
    };

    // Calculate gas properties from composition (simplified)
    const calculatedProps = useMemo(() => {
        const totalMoleFraction = composition.reduce((sum, c) => sum + c.moleFraction, 0);
        if (totalMoleFraction < 0.99) return null;

        // Simplified MW calculation
        const mwTable: Record<string, number> = {
            'Methane (CH₄)': 16.04,
            'Ethane (C₂H₆)': 30.07,
            'Propane (C₃H₈)': 44.1,
            'n-Butane (C₄H₁₀)': 58.12,
            'CO₂': 44.01,
            'N₂': 28.01,
            'H₂S': 34.08,
            'H₂O': 18.02,
        };

        const kTable: Record<string, number> = {
            'Methane (CH₄)': 1.31,
            'Ethane (C₂H₆)': 1.19,
            'Propane (C₃H₈)': 1.13,
            'n-Butane (C₄H₁₀)': 1.09,
            'CO₂': 1.30,
            'N₂': 1.40,
            'H₂S': 1.32,
            'H₂O': 1.33,
        };

        let mw = 0;
        let k = 0;
        composition.forEach(c => {
            mw += c.moleFraction * (mwTable[c.componentName] || 28);
            k += c.moleFraction * (kTable[c.componentName] || 1.4);
        });

        return { mw, k, z: 0.95 }; // Z simplified
    }, [composition]);

    const applyCalculatedProps = () => {
        if (!calculatedProps || !activeCaseData) return;
        updateGas(activeCase, {
            molecularWeight: calculatedProps.mw,
            specificHeatRatio: calculatedProps.k,
            compressibilityFactor: calculatedProps.z,
            composition: composition.filter(c => c.moleFraction > 0),
            eosMethod: 'PengRobinson',
        });
    };

    const handleSave = () => {
        updateProject({ cases });
        markStepComplete(2);
    };

    const handleNext = () => {
        handleSave();
        goToStep(3);
    };

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 2: Properti Gas & Model Termodinamika</h1>
            <p className="text-gray-600 mb-6">Menentukan properti gas sebagai basis perhitungan kompresi.</p>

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
                    {/* EOS Method */}
                    <div className="card">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Model Termodinamika</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormSelect
                                label="Persamaan Keadaan"
                                value={activeCaseData.gas.eosMethod}
                                onChange={(e) => updateGas(activeCase, { eosMethod: e.target.value as GasProperties['eosMethod'] })}
                                options={[
                                    { value: 'UserDefined', label: 'Input Langsung' },
                                    { value: 'PengRobinson', label: 'Peng-Robinson (PR)' },
                                    { value: 'SRK', label: 'Soave-Redlich-Kwong (SRK)' },
                                ]}
                            />
                        </div>
                    </div>

                    {/* Direct Input Properties */}
                    <div className="card">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-semibold text-gray-900">Properti Gas</h2>
                            <Button variant="outline" onClick={() => setShowComposition(!showComposition)}>
                                {showComposition ? 'Sembunyikan Komposisi' : 'Input Komposisi'}
                            </Button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <FormInput
                                label="Berat Molekul (MW)"
                                type="number"
                                step="0.01"
                                value={activeCaseData.gas.molecularWeight}
                                onChange={(e) => updateGas(activeCase, { molecularWeight: parseFloat(e.target.value) || 0 })}
                                unit="kg/kmol"
                            />

                            <FormInput
                                label="Rasio Kalor Spesifik (k)"
                                type="number"
                                step="0.01"
                                value={activeCaseData.gas.specificHeatRatio}
                                onChange={(e) => updateGas(activeCase, { specificHeatRatio: parseFloat(e.target.value) || 0 })}
                            />

                            <FormInput
                                label="Kompresibilitas (Z)"
                                type="number"
                                step="0.001"
                                value={activeCaseData.gas.compressibilityFactor}
                                onChange={(e) => updateGas(activeCase, { compressibilityFactor: parseFloat(e.target.value) || 0 })}
                            />

                            <FormInput
                                label="Densitas di Suction"
                                type="number"
                                step="0.1"
                                value={activeCaseData.gas.density || ''}
                                onChange={(e) => updateGas(activeCase, { density: parseFloat(e.target.value) || undefined })}
                                unit={units === 'SI' ? 'kg/m³' : 'lb/ft³'}
                            />
                        </div>
                    </div>

                    {/* Composition Input (Expandable) */}
                    {showComposition && (
                        <div className="card border-re-blue/30">
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">Komposisi Gas</h2>
                            <p className="text-sm text-gray-600 mb-4">
                                Masukkan fraksi mol (total harus = 1.0)
                            </p>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {composition.map((comp, idx) => (
                                    <FormInput
                                        key={comp.componentName}
                                        label={comp.componentName}
                                        type="number"
                                        step="0.001"
                                        value={comp.moleFraction}
                                        onChange={(e) => {
                                            const updated = [...composition];
                                            updated[idx] = { ...comp, moleFraction: parseFloat(e.target.value) || 0 };
                                            setComposition(updated);
                                        }}
                                    />
                                ))}
                            </div>

                            <div className="mt-4 flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <span className="text-sm">
                                    <strong>Total:</strong> {composition.reduce((sum, c) => sum + c.moleFraction, 0).toFixed(4)}
                                    {composition.reduce((sum, c) => sum + c.moleFraction, 0) !== 1 && (
                                        <span className="text-re-orange ml-2">(should be 1.0)</span>
                                    )}
                                </span>

                                {calculatedProps && (
                                    <Button variant="primary" onClick={applyCalculatedProps}>
                                        Terapkan Properti Terhitung
                                    </Button>
                                )}
                            </div>

                            {calculatedProps && (
                                <div className="mt-4 p-3 bg-re-blue-light rounded-lg text-sm">
                                    <p><strong>MW Terhitung:</strong> {calculatedProps.mw.toFixed(2)} kg/kmol</p>
                                    <p><strong>k Terhitung:</strong> {calculatedProps.k.toFixed(3)}</p>
                                    <p><strong>Z Estimasi:</strong> {calculatedProps.z.toFixed(3)}</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Properties Summary */}
                    <div className="card bg-gray-50">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">📋 Ringkasan Properti Gas</h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                                <p className="text-gray-600">MW</p>
                                <p className="font-bold text-gray-900">{activeCaseData.gas.molecularWeight.toFixed(2)} kg/kmol</p>
                            </div>
                            <div>
                                <p className="text-gray-600">k (Cp/Cv)</p>
                                <p className="font-bold text-gray-900">{activeCaseData.gas.specificHeatRatio.toFixed(3)}</p>
                            </div>
                            <div>
                                <p className="text-gray-600">Z</p>
                                <p className="font-bold text-gray-900">{activeCaseData.gas.compressibilityFactor.toFixed(3)}</p>
                            </div>
                            <div>
                                <p className="text-gray-600">Metode EOS</p>
                                <p className="font-bold text-gray-900">{activeCaseData.gas.eosMethod}</p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(1)}>
                    ← Kembali ke Step 1
                </Button>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSave}>Simpan</Button>
                    <Button variant="primary" onClick={handleNext}>Lanjut: System ΔP →</Button>
                </div>
            </div>
        </div>
    );
}
