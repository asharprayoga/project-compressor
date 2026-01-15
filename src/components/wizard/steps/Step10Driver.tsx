'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { FormInput, FormSelect, FormCheckbox } from '@/components/ui/FormInputs';
import { Project, DriverSelection, DriverType } from '@/types';

interface Step10Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

export default function Step10Driver({ project, updateProject, goToStep, markStepComplete }: Step10Props) {
    const governingResult = project.results?.find(r => r.caseId === project.governingCases?.power);
    const governingPower = governingResult?.compression.shaftPower || 0;
    const compressorSpeed = project.compressorConfig?.speed || 3000;

    const [driver, setDriver] = useState<DriverSelection>(project.driverSelection || {
        driverType: project.compressorConfig?.driverType || 'Motor',
        governingPower,
        powerMargin: 10,
        ratedPower: governingPower * 1.1,
        speedRequirement: compressorSpeed,
        gearboxRequired: project.compressorConfig?.gearboxRequired || false,
        gearboxRatio: undefined,
        couplingType: 'Disc Coupling per API 671',
    });

    const recalculateRated = () => {
        const rated = driver.governingPower * (1 + driver.powerMargin / 100);
        setDriver({ ...driver, ratedPower: rated });
    };

    const handleSave = () => {
        updateProject({ driverSelection: driver });
        markStepComplete(10);
    };

    const handleNext = () => {
        handleSave();
        goToStep(11);
    };

    // Standard motor sizes (kW)
    const standardMotorSizes = [37, 45, 55, 75, 90, 110, 132, 160, 200, 250, 315, 355, 400, 450, 500, 560, 630, 710, 800, 1000, 1250, 1600, 2000, 2500, 3150, 4000, 5000];
    const nextStandardSize = standardMotorSizes.find(s => s >= driver.ratedPower) || driver.ratedPower;

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 10: Driver & Power Train Selection</h1>
            <p className="text-gray-600 mb-6">Menentukan driver yang sesuai dengan kebutuhan daya dan kecepatan.</p>

            {/* Power Requirement Summary */}
            <div className="card mb-6 bg-gray-50">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Power Requirement Basis</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><p className="text-gray-600">Governing Power</p><p className="font-bold text-re-blue">{governingPower.toFixed(1)} kW</p></div>
                    <div><p className="text-gray-600">Compressor Speed</p><p className="font-bold">{compressorSpeed} RPM</p></div>
                    <div><p className="text-gray-600">Margin</p><p className="font-bold">{driver.powerMargin}%</p></div>
                    <div><p className="text-gray-600">Rated Power</p><p className="font-bold text-re-green">{driver.ratedPower.toFixed(1)} kW</p></div>
                </div>
            </div>

            {/* Driver Selection */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Driver Configuration</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <FormSelect
                        label="Driver Type"
                        value={driver.driverType}
                        onChange={(e) => setDriver({ ...driver, driverType: e.target.value as DriverType })}
                        options={[
                            { value: 'Motor', label: 'Electric Motor (Fixed Speed)' },
                            { value: 'VFD', label: 'Electric Motor (VFD)' },
                            { value: 'SteamTurbine', label: 'Steam Turbine' },
                            { value: 'GasTurbine', label: 'Gas Turbine' },
                            { value: 'Engine', label: 'Gas/Diesel Engine' },
                        ]}
                    />
                    <FormInput
                        label="Power Margin"
                        type="number"
                        value={driver.powerMargin}
                        onChange={(e) => {
                            const margin = parseFloat(e.target.value) || 0;
                            const rated = governingPower * (1 + margin / 100);
                            setDriver({ ...driver, powerMargin: margin, ratedPower: rated });
                        }}
                        unit="%"
                    />
                    <FormInput
                        label="Speed Requirement"
                        type="number"
                        value={driver.speedRequirement}
                        onChange={(e) => setDriver({ ...driver, speedRequirement: parseFloat(e.target.value) || 0 })}
                        unit="RPM"
                    />
                </div>
            </div>

            {/* Gearbox */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Gearbox & Coupling (API 613 / API 671)</h2>
                <div className="space-y-4">
                    <FormCheckbox
                        label="Gearbox Required"
                        checked={driver.gearboxRequired}
                        onChange={(e) => setDriver({ ...driver, gearboxRequired: e.target.checked })}
                    />
                    {driver.gearboxRequired && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormInput
                                label="Gear Ratio"
                                type="number"
                                step="0.1"
                                value={driver.gearboxRatio || ''}
                                onChange={(e) => setDriver({ ...driver, gearboxRatio: parseFloat(e.target.value) || undefined })}
                            />
                        </div>
                    )}
                    <FormInput
                        label="Coupling Type"
                        value={driver.couplingType || ''}
                        onChange={(e) => setDriver({ ...driver, couplingType: e.target.value })}
                        placeholder="e.g., Disc Coupling per API 671"
                    />
                </div>
            </div>

            {/* Motor Sizing Recommendation */}
            {(driver.driverType === 'Motor' || driver.driverType === 'VFD') && (
                <div className="card mb-6 bg-re-blue-light border-re-blue/20">
                    <h2 className="text-lg font-semibold text-re-blue mb-4">🔌 Motor Sizing</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                            <p className="text-gray-600">Calculated Rated</p>
                            <p className="font-bold">{driver.ratedPower.toFixed(1)} kW</p>
                        </div>
                        <div>
                            <p className="text-gray-600">Next Standard Size</p>
                            <p className="font-bold text-re-green">{nextStandardSize} kW</p>
                        </div>
                        <div>
                            <p className="text-gray-600">Motor Speed</p>
                            <p className="font-bold">{driver.gearboxRequired ? '1500/3000 RPM' : `${driver.speedRequirement} RPM`}</p>
                        </div>
                        <div>
                            <p className="text-gray-600">Type</p>
                            <p className="font-bold">{driver.driverType === 'VFD' ? 'Variable Speed' : 'Fixed Speed'}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Driver Summary */}
            <div className="card bg-gray-50">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">📋 Driver Summary</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><p className="text-gray-600">Driver Type</p><p className="font-bold">{driver.driverType}</p></div>
                    <div><p className="text-gray-600">Rated Power</p><p className="font-bold">{driver.ratedPower.toFixed(1)} kW</p></div>
                    <div><p className="text-gray-600">Speed</p><p className="font-bold">{driver.speedRequirement} RPM</p></div>
                    <div><p className="text-gray-600">Gearbox</p><p className="font-bold">{driver.gearboxRequired ? 'Yes' : 'No'}</p></div>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(9)}>← Kembali ke Step 9</Button>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSave}>Simpan</Button>
                    <Button variant="primary" onClick={handleNext}>Lanjut: Results →</Button>
                </div>
            </div>
        </div>
    );
}
