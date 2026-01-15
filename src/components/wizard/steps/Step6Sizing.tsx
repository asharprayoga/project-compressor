'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { FormInput, FormSelect, FormCheckbox } from '@/components/ui/FormInputs';
import { Project, CompressorConfiguration } from '@/types';

interface Step6Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

export default function Step6Sizing({ project, updateProject, goToStep, markStepComplete }: Step6Props) {
    const isCentrifugal = project.selectedStandard === 'API617' || project.selectedStandard === 'API672';
    const isReciprocating = project.selectedStandard === 'API618';

    const [config, setConfig] = useState<CompressorConfiguration>(project.compressorConfig || {
        compressorType: isCentrifugal ? 'centrifugal' : isReciprocating ? 'reciprocating' : 'rotary_pd',
        apiStandard: project.selectedStandard !== 'UNSET' ? project.selectedStandard : 'API617',
        numberOfStages: 1,
        intercoolerRequired: false,
        driverType: 'Motor',
        speed: 3000,
        gearboxRequired: false,
    });

    const governingResult = project.results?.find(r => r.caseId === project.governingCases?.power);
    const maxPR = Math.max(...(project.results?.map(r => r.compression.pressureRatio) || [1]));

    // Recommend number of stages based on PR
    const recommendedStages = maxPR > 4 ? Math.ceil(Math.log(maxPR) / Math.log(2.5)) : 1;

    const updateConfig = (updates: Partial<CompressorConfiguration>) => {
        setConfig({ ...config, ...updates });
    };

    const handleSave = () => {
        updateProject({ compressorConfig: config });
        markStepComplete(6);
    };

    const handleNext = () => {
        handleSave();
        goToStep(7);
    };

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 6: Preliminary Sizing & Configuration</h1>
            <p className="text-gray-600 mb-6">Menentukan konfigurasi awal kompresor yang layak secara teknis.</p>

            {/* Selected Standard Info */}
            <div className="card mb-6 bg-gray-50">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><p className="text-gray-600">Standard</p><p className="font-bold text-re-blue">{project.selectedStandard?.replace('API', 'API ')}</p></div>
                    <div><p className="text-gray-600">Max PR</p><p className="font-bold">{maxPR.toFixed(2)}</p></div>
                    <div><p className="text-gray-600">Governing Power</p><p className="font-bold">{governingResult?.compression.shaftPower.toFixed(1) || '-'} kW</p></div>
                    <div><p className="text-gray-600">Recommended Stages</p><p className="font-bold text-re-blue">{recommendedStages}</p></div>
                </div>
            </div>

            {/* Centrifugal Configuration */}
            {isCentrifugal && (
                <div className="card mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Centrifugal Compressor Configuration</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormInput
                            label="Number of Stages"
                            type="number"
                            min="1"
                            max="10"
                            value={config.numberOfStages || 1}
                            onChange={(e) => updateConfig({ numberOfStages: parseInt(e.target.value) || 1 })}
                        />
                        <FormInput
                            label="Design Speed"
                            type="number"
                            value={config.speed || 3000}
                            onChange={(e) => updateConfig({ speed: parseFloat(e.target.value) || 0 })}
                            unit="RPM"
                        />
                        <FormSelect
                            label="Driver Type"
                            value={config.driverType}
                            onChange={(e) => updateConfig({ driverType: e.target.value as CompressorConfiguration['driverType'] })}
                            options={[
                                { value: 'Motor', label: 'Electric Motor' },
                                { value: 'SteamTurbine', label: 'Steam Turbine' },
                                { value: 'GasTurbine', label: 'Gas Turbine' },
                                { value: 'VFD', label: 'VFD Motor' },
                            ]}
                        />
                    </div>
                    <div className="mt-4 space-y-2">
                        <FormCheckbox
                            label="Intercooler Required"
                            checked={config.intercoolerRequired || false}
                            onChange={(e) => updateConfig({ intercoolerRequired: e.target.checked })}
                        />
                        <FormCheckbox
                            label="Gearbox Required"
                            checked={config.gearboxRequired || false}
                            onChange={(e) => updateConfig({ gearboxRequired: e.target.checked })}
                        />
                    </div>

                    {(config.numberOfStages || 1) > 1 && (
                        <div className="mt-4 p-3 bg-re-blue-light rounded-lg text-sm">
                            <p className="font-medium text-re-blue mb-2">Stage Distribution (PR per stage):</p>
                            <p>Total PR = {maxPR.toFixed(2)} → ~{Math.pow(maxPR, 1 / (config.numberOfStages || 1)).toFixed(2)} per stage</p>
                        </div>
                    )}
                </div>
            )}

            {/* Reciprocating Configuration */}
            {isReciprocating && (
                <div className="card mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Reciprocating Compressor Configuration</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormInput
                            label="Number of Stages"
                            type="number"
                            min="1"
                            max="6"
                            value={config.numberOfStages || 1}
                            onChange={(e) => updateConfig({ numberOfStages: parseInt(e.target.value) || 1 })}
                        />
                        <FormInput
                            label="Number of Throws"
                            type="number"
                            min="1"
                            max="8"
                            value={config.numberOfThrows || 2}
                            onChange={(e) => updateConfig({ numberOfThrows: parseInt(e.target.value) || 2 })}
                        />
                        <FormInput
                            label="Design Speed"
                            type="number"
                            value={config.speed || 500}
                            onChange={(e) => updateConfig({ speed: parseFloat(e.target.value) || 0 })}
                            unit="RPM"
                        />
                        <FormInput
                            label="Estimated Bore"
                            type="number"
                            value={config.estimatedBore || ''}
                            onChange={(e) => updateConfig({ estimatedBore: parseFloat(e.target.value) || undefined })}
                            unit="mm"
                        />
                        <FormInput
                            label="Estimated Stroke"
                            type="number"
                            value={config.estimatedStroke || ''}
                            onChange={(e) => updateConfig({ estimatedStroke: parseFloat(e.target.value) || undefined })}
                            unit="mm"
                        />
                    </div>
                    <div className="mt-4">
                        <FormCheckbox
                            label="Intercooler Required"
                            checked={config.intercoolerRequired || false}
                            onChange={(e) => updateConfig({ intercoolerRequired: e.target.checked })}
                        />
                    </div>
                </div>
            )}

            {/* Rotary PD Configuration */}
            {!isCentrifugal && !isReciprocating && (
                <div className="card mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Rotary PD Compressor Configuration</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <FormInput
                            label="Number of Stages"
                            type="number"
                            min="1"
                            max="3"
                            value={config.numberOfStages || 1}
                            onChange={(e) => updateConfig({ numberOfStages: parseInt(e.target.value) || 1 })}
                        />
                        <FormInput
                            label="Design Speed"
                            type="number"
                            value={config.speed || 3000}
                            onChange={(e) => updateConfig({ speed: parseFloat(e.target.value) || 0 })}
                            unit="RPM"
                        />
                        <FormSelect
                            label="Driver Type"
                            value={config.driverType}
                            onChange={(e) => updateConfig({ driverType: e.target.value as CompressorConfiguration['driverType'] })}
                            options={[
                                { value: 'Motor', label: 'Electric Motor' },
                                { value: 'VFD', label: 'VFD Motor' },
                            ]}
                        />
                    </div>
                </div>
            )}

            {/* Configuration Summary */}
            <div className="card bg-re-blue-light border-re-blue/20">
                <h2 className="text-lg font-semibold text-re-blue mb-4">📋 Configuration Summary</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><p className="text-gray-600">Type</p><p className="font-bold capitalize">{config.compressorType?.replace(/_/g, ' ')}</p></div>
                    <div><p className="text-gray-600">Stages</p><p className="font-bold">{config.numberOfStages}</p></div>
                    <div><p className="text-gray-600">Speed</p><p className="font-bold">{config.speed} RPM</p></div>
                    <div><p className="text-gray-600">Driver</p><p className="font-bold">{config.driverType}</p></div>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(5)}>← Kembali ke Step 5</Button>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSave}>Simpan</Button>
                    <Button variant="primary" onClick={handleNext}>Lanjut: Operability →</Button>
                </div>
            </div>
        </div>
    );
}
