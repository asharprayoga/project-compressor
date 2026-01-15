'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/ui/Header';
import Button from '@/components/ui/Button';
import { FormInput, FormSelect, FormRadioGroup, FormCheckbox } from '@/components/ui/FormInputs';
import { createNewProject, saveProject } from '@/lib/storage';
import { UnitSystem, CompressorStandard, SelectionMode } from '@/types';

export default function NewProjectPage() {
    const router = useRouter();

    // Form state
    const [projectName, setProjectName] = useState('');
    const [equipmentTag, setEquipmentTag] = useState('');
    const [client, setClient] = useState('');
    const [location, setLocation] = useState('');
    const [notes, setNotes] = useState('');
    const [createdBy, setCreatedBy] = useState('');
    const [units, setUnits] = useState<UnitSystem>('SI');

    // Selection mode
    const [selectionMode, setSelectionMode] = useState<SelectionMode>('assisted');
    const [manualStandard, setManualStandard] = useState<CompressorStandard>('API617');

    // Validation
    const [errors, setErrors] = useState<Record<string, string>>({});

    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!projectName.trim()) newErrors.projectName = 'Nama proyek wajib diisi';
        if (!equipmentTag.trim()) newErrors.equipmentTag = 'Equipment tag wajib diisi';
        if (!createdBy.trim()) newErrors.createdBy = 'Dibuat oleh wajib diisi';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!validate()) return;

        const project = createNewProject(
            projectName,
            equipmentTag,
            client,
            location,
            createdBy,
            units,
            selectionMode === 'manual' ? manualStandard : 'API617',
            'ProcessSizing',
            selectionMode,
            notes
        );

        saveProject(project);
        router.push(`/compcalc/project/${project.id}?step=0`);
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />

            <main className="max-w-4xl mx-auto px-6 py-8">
                {/* Breadcrumb */}
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
                    <a href="/compcalc" className="hover:text-re-blue">CompCalc</a>
                    <span>/</span>
                    <span className="text-gray-900">Proyek Baru</span>
                </div>

                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Inisiasi Proyek Kompresor</h1>
                    <p className="text-gray-600">Tentukan metadata proyek dan mode pemilihan standar kompresor</p>
                </div>

                <form onSubmit={handleSubmit}>
                    {/* Section A: Project Metadata */}
                    <div className="card mb-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">A. Metadata Proyek</h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <FormInput
                                label="Nama Proyek *"
                                value={projectName}
                                onChange={(e) => setProjectName(e.target.value)}
                                placeholder="cth: Train-1 Process Compressor"
                                error={errors.projectName}
                            />

                            <FormInput
                                label="Equipment Tag *"
                                value={equipmentTag}
                                onChange={(e) => setEquipmentTag(e.target.value)}
                                placeholder="cth: C-101A/B"
                                error={errors.equipmentTag}
                            />

                            <FormInput
                                label="Klien"
                                value={client}
                                onChange={(e) => setClient(e.target.value)}
                                placeholder="cth: PT XYZ"
                            />

                            <FormInput
                                label="Lokasi / Site"
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                placeholder="cth: Balikpapan"
                            />

                            <FormInput
                                label="Dibuat Oleh *"
                                value={createdBy}
                                onChange={(e) => setCreatedBy(e.target.value)}
                                placeholder="Nama Anda"
                                error={errors.createdBy}
                            />

                            <FormSelect
                                label="Sistem Unit"
                                value={units}
                                onChange={(e) => setUnits(e.target.value as UnitSystem)}
                                options={[
                                    { value: 'SI', label: 'SI (metrik)' },
                                    { value: 'US', label: 'US (imperial)' },
                                ]}
                            />
                        </div>

                        <div className="mt-4">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Catatan</label>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Catatan tambahan..."
                                className="input-field w-full h-20 resize-none"
                            />
                        </div>
                    </div>

                    {/* Section B: Selection Mode */}
                    <div className="card mb-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">B. Metode Pemilihan Standar</h2>
                        <p className="text-sm text-gray-500 mb-4">
                            Pilih bagaimana tipe kompresor dan standar API akan ditentukan.
                        </p>

                        <div className="space-y-4">
                            <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                                <input
                                    type="radio"
                                    name="selectionMode"
                                    value="assisted"
                                    checked={selectionMode === 'assisted'}
                                    onChange={() => setSelectionMode('assisted')}
                                    className="mt-1"
                                />
                                <div>
                                    <div className="font-medium text-gray-900 flex items-center gap-2">
                                        Assisted Selection
                                        <span className="px-2 py-0.5 bg-re-green-light text-re-green text-xs font-medium rounded">
                                            Direkomendasikan
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-600 mt-1">
                                        Sistem akan merekomendasikan tipe kompresor dan standar API berdasarkan flow, pressure ratio, dan karakteristik servis.
                                    </p>
                                </div>
                            </label>

                            <label className="flex items-start gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                                <input
                                    type="radio"
                                    name="selectionMode"
                                    value="manual"
                                    checked={selectionMode === 'manual'}
                                    onChange={() => setSelectionMode('manual')}
                                    className="mt-1"
                                />
                                <div>
                                    <div className="font-medium text-gray-900">Manual Selection</div>
                                    <p className="text-sm text-gray-600 mt-1">
                                        Pilih standar API secara langsung tanpa rekomendasi sistem.
                                    </p>
                                </div>
                            </label>
                        </div>
                    </div>

                    {/* Section C: Manual Standard Selector (Conditional) */}
                    {selectionMode === 'manual' && (
                        <div className="card mb-6 border-re-yellow/30 bg-re-yellow-light/20">
                            <h2 className="text-lg font-semibold text-gray-900 mb-4">C. Pilih Standar API</h2>
                            <p className="text-sm text-gray-500 mb-4">
                                Pilih standar kompresor yang akan digunakan untuk proyek ini.
                            </p>

                            <FormRadioGroup
                                label=""
                                name="manualStandard"
                                value={manualStandard}
                                onChange={(val) => setManualStandard(val as CompressorStandard)}
                                options={[
                                    {
                                        value: 'API617',
                                        label: 'API 617',
                                        description: 'Centrifugal & Axial compressors untuk petroleum, chemical & gas industry'
                                    },
                                    {
                                        value: 'API618',
                                        label: 'API 618',
                                        description: 'Reciprocating compressors untuk petroleum, chemical & gas industry'
                                    },
                                    {
                                        value: 'API619',
                                        label: 'API 619',
                                        description: 'Rotary-type positive displacement compressors'
                                    },
                                    {
                                        value: 'API672',
                                        label: 'API 672',
                                        description: 'Packaged integrally geared centrifugal air compressors'
                                    },
                                ]}
                            />
                        </div>
                    )}

                    {/* Info Box */}
                    {selectionMode === 'assisted' && (
                        <div className="p-4 bg-re-blue-light rounded-lg text-sm text-gray-700 mb-6">
                            <strong>ℹ️ Mode Assisted:</strong> Pada Step 5, sistem akan merekomendasikan tipe kompresor
                            berdasarkan flow, pressure ratio, dan karakteristik servis. Anda dapat menerima atau override rekomendasi tersebut.
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center justify-between">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => router.push('/compcalc')}
                        >
                            Batal
                        </Button>

                        <Button type="submit" variant="primary">
                            Buat Proyek & Lanjutkan
                        </Button>
                    </div>
                </form>
            </main>
        </div>
    );
}
