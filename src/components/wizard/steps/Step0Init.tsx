'use client';

import { useState } from 'react';
import Button from '@/components/ui/Button';
import { FormInput, FormSelect, FormCheckbox } from '@/components/ui/FormInputs';
import { Project, SiteConditions, CoolingMedium, OperationPhilosophy } from '@/types';

interface Step0Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

export default function Step0Init({ project, updateProject, goToStep, markStepComplete }: Step0Props) {
    const [metadata, setMetadata] = useState(project.metadata);
    const [units, setUnits] = useState(project.units);
    const [siteConditions, setSiteConditions] = useState<SiteConditions>(project.siteConditions || {
        elevation: 0,
        ambientTempMin: 10,
        ambientTempNormal: 25,
        ambientTempMax: 40,
        coolingMedium: 'Air',
        operationPhilosophy: 'Continuous',
        redundancyRequired: false,
    });

    const handleSave = () => {
        updateProject({
            metadata: { ...metadata, modifiedDate: new Date().toISOString() },
            units,
            siteConditions,
        });
        markStepComplete(0);
    };

    const handleNext = () => {
        handleSave();
        goToStep(1);
    };

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 0: Inisiasi Proyek</h1>
            <p className="text-gray-600 mb-6">Menetapkan basis desain dan konfigurasi awal proyek kompresor.</p>

            {/* Project Metadata */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Informasi Proyek</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <FormInput
                        label="Nama Proyek"
                        value={metadata.projectName}
                        onChange={(e) => setMetadata({ ...metadata, projectName: e.target.value })}
                        placeholder="cth: Train-1 Compressor"
                        hint="Nama proyek atau peralatan"
                    />

                    <FormInput
                        label="Tag Peralatan"
                        value={metadata.equipmentTag}
                        onChange={(e) => setMetadata({ ...metadata, equipmentTag: e.target.value })}
                        placeholder="cth: C-101A"
                        hint="Nomor tag equipment"
                    />

                    <FormInput
                        label="Revisi"
                        value={metadata.revision}
                        onChange={(e) => setMetadata({ ...metadata, revision: e.target.value })}
                        placeholder="cth: 0"
                    />

                    <FormInput
                        label="Klien"
                        value={metadata.client || ''}
                        onChange={(e) => setMetadata({ ...metadata, client: e.target.value })}
                        placeholder="opsional"
                    />

                    <FormInput
                        label="Lokasi / Site"
                        value={metadata.location || ''}
                        onChange={(e) => setMetadata({ ...metadata, location: e.target.value })}
                        placeholder="cth: Balikpapan"
                    />

                    <FormSelect
                        label="Sistem Satuan"
                        value={units}
                        onChange={(e) => setUnits(e.target.value as 'SI' | 'US')}
                        options={[
                            { value: 'SI', label: 'SI (metrik)' },
                            { value: 'US', label: 'US (imperial)' },
                        ]}
                    />
                </div>

                <div className="mt-4">
                    <FormInput
                        label="Catatan"
                        value={metadata.notes || ''}
                        onChange={(e) => setMetadata({ ...metadata, notes: e.target.value })}
                        placeholder="Catatan tambahan..."
                    />
                </div>
            </div>

            {/* Site Conditions */}
            <div className="card mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Kondisi Site</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <FormInput
                        label="Elevasi"
                        type="number"
                        value={siteConditions.elevation}
                        onChange={(e) => setSiteConditions({ ...siteConditions, elevation: parseFloat(e.target.value) || 0 })}
                        unit={units === 'SI' ? 'm' : 'ft'}
                        hint="Ketinggian dari permukaan laut"
                    />

                    <FormInput
                        label="Suhu Ambient (Min)"
                        type="number"
                        value={siteConditions.ambientTempMin}
                        onChange={(e) => setSiteConditions({ ...siteConditions, ambientTempMin: parseFloat(e.target.value) || 0 })}
                        unit={units === 'SI' ? '°C' : '°F'}
                    />

                    <FormInput
                        label="Suhu Ambient (Normal)"
                        type="number"
                        value={siteConditions.ambientTempNormal}
                        onChange={(e) => setSiteConditions({ ...siteConditions, ambientTempNormal: parseFloat(e.target.value) || 0 })}
                        unit={units === 'SI' ? '°C' : '°F'}
                    />

                    <FormInput
                        label="Suhu Ambient (Maks)"
                        type="number"
                        value={siteConditions.ambientTempMax}
                        onChange={(e) => setSiteConditions({ ...siteConditions, ambientTempMax: parseFloat(e.target.value) || 0 })}
                        unit={units === 'SI' ? '°C' : '°F'}
                    />

                    <FormSelect
                        label="Media Pendingin"
                        value={siteConditions.coolingMedium}
                        onChange={(e) => setSiteConditions({ ...siteConditions, coolingMedium: e.target.value as CoolingMedium })}
                        options={[
                            { value: 'Air', label: 'Pendingin Udara' },
                            { value: 'Water', label: 'Pendingin Air' },
                        ]}
                    />

                    <FormSelect
                        label="Filosofi Operasi"
                        value={siteConditions.operationPhilosophy}
                        onChange={(e) => setSiteConditions({ ...siteConditions, operationPhilosophy: e.target.value as OperationPhilosophy })}
                        options={[
                            { value: 'Continuous', label: 'Kontinyu (24/7)' },
                            { value: 'Intermittent', label: 'Intermiten' },
                        ]}
                    />
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100">
                    <FormCheckbox
                        label="Redundansi Diperlukan (kompresor cadangan)"
                        checked={siteConditions.redundancyRequired}
                        onChange={(e) => setSiteConditions({ ...siteConditions, redundancyRequired: e.target.checked })}
                    />
                </div>
            </div>

            {/* Project Basis Summary */}
            <div className="card mb-6 bg-re-blue-light border-re-blue/20">
                <h2 className="text-lg font-semibold text-re-blue mb-4">📋 Ringkasan Basis Proyek</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                        <p className="text-gray-600">Sistem Satuan</p>
                        <p className="font-medium text-gray-900">{units === 'SI' ? 'SI (metrik)' : 'US (imperial)'}</p>
                    </div>
                    <div>
                        <p className="text-gray-600">Elevasi</p>
                        <p className="font-medium text-gray-900">{siteConditions.elevation} {units === 'SI' ? 'm' : 'ft'}</p>
                    </div>
                    <div>
                        <p className="text-gray-600">Rentang Suhu Ambient</p>
                        <p className="font-medium text-gray-900">
                            {siteConditions.ambientTempMin} ~ {siteConditions.ambientTempMax} {units === 'SI' ? '°C' : '°F'}
                        </p>
                    </div>
                    <div>
                        <p className="text-gray-600">Pendingin</p>
                        <p className="font-medium text-gray-900">{siteConditions.coolingMedium === 'Air' ? 'Udara' : 'Air'}</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-end gap-3">
                <Button variant="outline" onClick={handleSave}>
                    Simpan
                </Button>
                <Button variant="primary" onClick={handleNext}>
                    Lanjut: Definisi Servis →
                </Button>
            </div>
        </div>
    );
}
