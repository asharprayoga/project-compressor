'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { FormSelect, FormInput, FormCheckbox } from '@/components/ui/FormInputs';
import { Project, OperabilityCheck, ControlMethod } from '@/types';

interface Step7Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

export default function Step7Operability({ project, updateProject, goToStep, markStepComplete }: Step7Props) {
    const isCentrifugal = project.selectedStandard === 'API617' || project.selectedStandard === 'API672';
    const isReciprocating = project.selectedStandard === 'API618';

    const [operability, setOperability] = useState<OperabilityCheck>(project.operabilityCheck || {
        surgeMargin: 10,
        surgeMarginStatus: 'OK',
        antisurgeControlMethod: 'Antisurge',
        pulsationRiskFlag: false,
        capacityControlMethod: 'SpeedControl',
        overallStatus: 'OK',
        controlRecommendation: '',
        requiresFurtherStudy: false,
    });

    const normalCase = project.cases.find(c => c.name === 'Normal');
    const minCase = project.cases.find(c => c.name === 'Minimum');
    const turndown = minCase?.turndownRequired || 70;

    const handleSave = () => {
        updateProject({ operabilityCheck: operability });
        markStepComplete(7);
    };

    const handleNext = () => {
        handleSave();
        goToStep(8);
    };

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 7: Operability & Control Philosophy</h1>
            <p className="text-gray-600 mb-6">Memastikan operasi stabil di seluruh range operasi.</p>

            {/* Operating Range Summary */}
            <div className="card mb-6 bg-gray-50">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Operating Range</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><p className="text-gray-600">Normal Flow</p><p className="font-bold">{normalCase?.suction.massFlow || '-'} kg/h</p></div>
                    <div><p className="text-gray-600">Turndown Required</p><p className="font-bold">{turndown}%</p></div>
                    <div><p className="text-gray-600">Min Flow</p><p className="font-bold">{((normalCase?.suction.massFlow || 0) * turndown / 100).toFixed(0)} kg/h</p></div>
                    <div><p className="text-gray-600">Compressor Type</p><p className="font-bold">{project.compressorConfig?.compressorType || '-'}</p></div>
                </div>
            </div>

            {/* Centrifugal Operability */}
            {isCentrifugal && (
                <div className="card mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Centrifugal Compressor Operability</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <FormInput
                            label="Surge Margin"
                            type="number"
                            value={operability.surgeMargin || 10}
                            onChange={(e) => setOperability({ ...operability, surgeMargin: parseFloat(e.target.value) || 0 })}
                            unit="%"
                        />
                        <FormSelect
                            label="Antisurge Control Method"
                            value={operability.antisurgeControlMethod || 'Antisurge'}
                            onChange={(e) => setOperability({ ...operability, antisurgeControlMethod: e.target.value as ControlMethod })}
                            options={[
                                { value: 'Antisurge', label: 'Antisurge Valve (Recycle)' },
                                { value: 'SpeedControl', label: 'Speed Control' },
                                { value: 'InletGuideVanes', label: 'Inlet Guide Vanes (IGV)' },
                                { value: 'Bypass', label: 'Bypass to Suction' },
                            ]}
                        />
                    </div>

                    {/* Surge Margin Evaluation */}
                    <div className={`p-4 rounded-lg ${(operability.surgeMargin || 0) >= 10 ? 'bg-re-green-light' : 'bg-re-yellow-light'}`}>
                        <p className="font-medium mb-2">
                            {(operability.surgeMargin || 0) >= 10
                                ? '✓ Surge margin adequate (≥10%)'
                                : '⚠️ Low surge margin - review required'}
                        </p>
                        <p className="text-sm text-gray-600">
                            API 617 recommends minimum 10% surge margin for stable operation.
                        </p>
                    </div>
                </div>
            )}

            {/* Reciprocating Operability */}
            {isReciprocating && (
                <div className="card mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Reciprocating Compressor Operability</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <FormSelect
                            label="Capacity Control Method"
                            value={operability.capacityControlMethod || 'SteplessUnloader'}
                            onChange={(e) => setOperability({ ...operability, capacityControlMethod: e.target.value as ControlMethod })}
                            options={[
                                { value: 'SpeedControl', label: 'Speed Control' },
                                { value: 'SteplessUnloader', label: 'Stepless Unloader' },
                                { value: 'ClearancePocket', label: 'Clearance Pocket' },
                                { value: 'Bypass', label: 'Bypass / Recycle' },
                            ]}
                        />
                    </div>

                    <div className="space-y-2 mb-4">
                        <FormCheckbox
                            label="Pulsation Risk Flag (requires pulsation study)"
                            checked={operability.pulsationRiskFlag || false}
                            onChange={(e) => setOperability({ ...operability, pulsationRiskFlag: e.target.checked, requiresFurtherStudy: e.target.checked })}
                        />
                    </div>

                    {operability.pulsationRiskFlag && (
                        <div className="p-4 bg-re-yellow-light rounded-lg">
                            <p className="font-medium text-re-yellow">⚠️ Pulsation study required</p>
                            <p className="text-sm text-gray-600 mt-1">
                                Detailed pulsation analysis per API 618 Chapter 7 shall be performed during vendor design phase.
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Control Recommendation */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Control Recommendation</h2>
                <textarea
                    value={operability.controlRecommendation}
                    onChange={(e) => setOperability({ ...operability, controlRecommendation: e.target.value })}
                    className="input-field w-full h-24 resize-none"
                    placeholder="Enter control philosophy notes..."
                />
            </div>

            {/* Overall Status */}
            <div className="card bg-re-blue-light border-re-blue/20">
                <h2 className="text-lg font-semibold text-re-blue mb-4">📊 Operability Status</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                        <p className="text-gray-600 text-sm">Overall Status</p>
                        <span className={`inline-block px-3 py-1 rounded text-sm font-medium ${operability.requiresFurtherStudy ? 'bg-re-yellow-light text-re-yellow' : 'bg-re-green-light text-re-green'
                            }`}>
                            {operability.requiresFurtherStudy ? 'Requires Study' : 'OK'}
                        </span>
                    </div>
                    <div>
                        <p className="text-gray-600 text-sm">Control Method</p>
                        <p className="font-bold">{isCentrifugal ? operability.antisurgeControlMethod : operability.capacityControlMethod}</p>
                    </div>
                    <div>
                        <p className="text-gray-600 text-sm">Further Study</p>
                        <p className="font-bold">{operability.requiresFurtherStudy ? 'Required' : 'Not Required'}</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(6)}>← Kembali ke Step 6</Button>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSave}>Simpan</Button>
                    <Button variant="primary" onClick={handleNext}>Lanjut: Mechanical →</Button>
                </div>
            </div>
        </div>
    );
}
