'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { FormInput, FormCheckbox } from '@/components/ui/FormInputs';
import { Project, MechanicalScreening } from '@/types';

interface Step8Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

export default function Step8Mechanical({ project, updateProject, goToStep, markStepComplete }: Step8Props) {
    const maxPressure = Math.max(...project.cases.map(c => c.discharge.pressureTarget));
    const maxTemp = Math.max(...(project.results?.map(r => r.compression.dischargeTemperature) || [0]));

    const [mechanical, setMechanical] = useState<MechanicalScreening>(project.mechanicalScreening || {
        designPressure: maxPressure * 1.1,
        designTemperature: maxTemp + 30,
        materialSuitability: 'OK',
        sourServiceRequired: false,
        lowTempService: false,
        vibrationMonitoring: true,
        lubeOilSystemRequired: true,
        overallStatus: 'OK',
        engineeringFollowUp: [],
    });

    const units = project.units;
    const minTemp = Math.min(...project.cases.map(c => c.suction.temperature));

    const evaluateStatus = () => {
        const followUp: string[] = [];
        let status: MechanicalScreening['overallStatus'] = 'OK';

        if (mechanical.sourServiceRequired) {
            followUp.push('NACE MR0175/ISO 15156 material selection required');
            status = 'Review';
        }
        if (mechanical.lowTempService) {
            followUp.push('Low temperature material impact testing required');
            status = 'Review';
        }
        if (mechanical.designPressure > 10000 && project.units === 'SI') {
            followUp.push('High pressure application - special design review');
        }
        if (maxTemp > 200) {
            followUp.push('High temperature - material creep assessment may be required');
        }

        setMechanical({ ...mechanical, engineeringFollowUp: followUp, overallStatus: followUp.length > 0 ? 'Review' : 'OK' });
    };

    const handleSave = () => {
        updateProject({ mechanicalScreening: mechanical });
        markStepComplete(8);
    };

    const handleNext = () => {
        handleSave();
        goToStep(9);
    };

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 8: Mechanical & Integrity Screening</h1>
            <p className="text-gray-600 mb-6">Verifikasi batas mekanikal dan integritas desain.</p>

            {/* Operating Envelope */}
            <div className="card mb-6 bg-gray-50">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Operating Envelope</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><p className="text-gray-600">Max Pressure</p><p className="font-bold">{maxPressure.toFixed(1)} {units === 'SI' ? 'kPa' : 'psia'}</p></div>
                    <div><p className="text-gray-600">Max Temp</p><p className="font-bold">{maxTemp.toFixed(1)} {units === 'SI' ? '°C' : '°F'}</p></div>
                    <div><p className="text-gray-600">Min Temp</p><p className="font-bold">{minTemp.toFixed(1)} {units === 'SI' ? '°C' : '°F'}</p></div>
                    <div><p className="text-gray-600">Standard</p><p className="font-bold">{project.selectedStandard?.replace('API', 'API ')}</p></div>
                </div>
            </div>

            {/* Design Conditions */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Design Conditions</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormInput
                        label="Design Pressure"
                        type="number"
                        value={mechanical.designPressure}
                        onChange={(e) => setMechanical({ ...mechanical, designPressure: parseFloat(e.target.value) || 0 })}
                        unit={units === 'SI' ? 'kPa(g)' : 'psig'}
                    />
                    <FormInput
                        label="Design Temperature"
                        type="number"
                        value={mechanical.designTemperature}
                        onChange={(e) => setMechanical({ ...mechanical, designTemperature: parseFloat(e.target.value) || 0 })}
                        unit={units === 'SI' ? '°C' : '°F'}
                    />
                </div>
            </div>

            {/* Material & Service Requirements */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Material & Service Requirements</h2>
                <div className="space-y-3">
                    <FormCheckbox
                        label="Sour Service Required (H₂S present - NACE MR0175)"
                        checked={mechanical.sourServiceRequired}
                        onChange={(e) => setMechanical({ ...mechanical, sourServiceRequired: e.target.checked })}
                    />
                    <FormCheckbox
                        label="Low Temperature Service (< -29°C / -20°F)"
                        checked={mechanical.lowTempService}
                        onChange={(e) => setMechanical({ ...mechanical, lowTempService: e.target.checked })}
                    />
                    <FormCheckbox
                        label="Vibration Monitoring Required (API 670)"
                        checked={mechanical.vibrationMonitoring}
                        onChange={(e) => setMechanical({ ...mechanical, vibrationMonitoring: e.target.checked })}
                    />
                    <FormCheckbox
                        label="Lube Oil System Required (API 614)"
                        checked={mechanical.lubeOilSystemRequired}
                        onChange={(e) => setMechanical({ ...mechanical, lubeOilSystemRequired: e.target.checked })}
                    />
                </div>
            </div>

            {/* Evaluate Button */}
            <div className="mb-6">
                <Button variant="outline" onClick={evaluateStatus}>🔍 Evaluate Mechanical Status</Button>
            </div>

            {/* Engineering Follow-up */}
            {mechanical.engineeringFollowUp.length > 0 && (
                <div className="card mb-6 bg-re-yellow-light border-re-yellow/20">
                    <h2 className="text-lg font-semibold text-re-yellow mb-4">⚠️ Engineering Follow-up Required</h2>
                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                        {mechanical.engineeringFollowUp.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                </div>
            )}

            {/* Overall Status */}
            <div className="card bg-re-blue-light border-re-blue/20">
                <h2 className="text-lg font-semibold text-re-blue mb-4">📊 Mechanical Screening Status</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                        <p className="text-gray-600">Overall Status</p>
                        <span className={`inline-block px-3 py-1 rounded font-medium ${mechanical.overallStatus === 'OK' ? 'bg-re-green-light text-re-green' : 'bg-re-yellow-light text-re-yellow'
                            }`}>{mechanical.overallStatus}</span>
                    </div>
                    <div><p className="text-gray-600">Design P</p><p className="font-bold">{mechanical.designPressure.toFixed(0)} {units === 'SI' ? 'kPa' : 'psi'}</p></div>
                    <div><p className="text-gray-600">Design T</p><p className="font-bold">{mechanical.designTemperature.toFixed(0)} {units === 'SI' ? '°C' : '°F'}</p></div>
                    <div><p className="text-gray-600">Monitoring</p><p className="font-bold">{mechanical.vibrationMonitoring ? 'API 670' : 'Standard'}</p></div>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(7)}>← Kembali ke Step 7</Button>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSave}>Simpan</Button>
                    <Button variant="primary" onClick={handleNext}>Lanjut: Auxiliaries →</Button>
                </div>
            </div>
        </div>
    );
}
