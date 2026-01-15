'use client';

import { useState, useMemo, useEffect } from 'react';
import Button from '@/components/ui/Button';
import { FormSelect } from '@/components/ui/FormInputs';
import { Project, CompressorStandard, CompressorType, RecommendationResult, ConfidenceLevel } from '@/types';

interface Step5Props {
    project: Project;
    updateProject: (updates: Partial<Project>) => void;
    goToStep: (step: number) => void;
    markStepComplete: (step: number) => void;
}

const COMPRESSOR_STANDARDS: { value: CompressorStandard; label: string; types: CompressorType[] }[] = [
    { value: 'API617', label: 'API 617 - Centrifugal/Axial', types: ['centrifugal', 'axial'] },
    { value: 'API618', label: 'API 618 - Reciprocating', types: ['reciprocating'] },
    { value: 'API619', label: 'API 619 - Rotary PD', types: ['rotary_pd'] },
    { value: 'API672', label: 'API 672 - Packaged Centrifugal', types: ['packaged_centrifugal'] },
];

export default function Step5TypeRecommendation({ project, updateProject, goToStep, markStepComplete }: Step5Props) {
    const [manualStandard, setManualStandard] = useState<CompressorStandard>(
        project.selectedStandard !== 'UNSET' ? project.selectedStandard : 'API617'
    );
    const [recommendation, setRecommendation] = useState<RecommendationResult | null>(
        project.recommendationSnapshot || null
    );
    const [overrideReason, setOverrideReason] = useState('');
    const [showOverride, setShowOverride] = useState(false);

    const isAssisted = project.selectionMode === 'assisted';
    const results = project.results || [];

    // Get governing case values
    const governingPower = useMemo(() => {
        if (project.governingCases?.power) {
            const r = results.find(r => r.caseId === project.governingCases?.power);
            return r?.compression.shaftPower || 0;
        }
        return Math.max(...results.map(r => r.compression.shaftPower));
    }, [results, project.governingCases]);

    const normalCase = project.cases.find(c => c.name === 'Normal') || project.cases[0];
    const normalFlow = normalCase?.suction.massFlow || 0;
    const normalPR = results.find(r => r.caseId === normalCase?.id)?.compression.pressureRatio || 1;

    // Generate recommendation based on flow and PR
    const generateRecommendation = () => {
        let scores = { API617: 0, API618: 0, API619: 0, API672: 0 };
        let reasons: string[] = [];
        let warnings: string[] = [];

        // Flow-based scoring
        if (normalFlow > 50000) {
            scores.API617 += 30;
            reasons.push('High flow rate favors centrifugal compressor');
        } else if (normalFlow > 10000) {
            scores.API617 += 20;
            scores.API618 += 15;
        } else {
            scores.API618 += 25;
            scores.API619 += 20;
            reasons.push('Low flow rate - reciprocating or rotary may be suitable');
        }

        // PR-based scoring
        if (normalPR > 4) {
            scores.API618 += 25;
            reasons.push('High pressure ratio - reciprocating preferred');
            if (normalPR > 10) {
                warnings.push('Very high PR may require multi-stage configuration');
            }
        } else if (normalPR > 2) {
            scores.API617 += 20;
            scores.API618 += 15;
        } else {
            scores.API617 += 25;
            scores.API672 += 15;
            reasons.push('Low pressure ratio suitable for centrifugal');
        }

        // Power-based scoring
        if (governingPower > 5000) {
            scores.API617 += 20;
        } else if (governingPower > 1000) {
            scores.API617 += 10;
            scores.API618 += 10;
        } else {
            scores.API672 += 15;
            scores.API619 += 10;
        }

        // Determine winner
        const maxScore = Math.max(...Object.values(scores));
        const winner = Object.entries(scores).find(([, s]) => s === maxScore)?.[0] as CompressorStandard;
        const secondBest = Object.entries(scores)
            .filter(([k]) => k !== winner)
            .sort((a, b) => b[1] - a[1])[0];

        const confidence: ConfidenceLevel = maxScore > 60 ? 'high' : maxScore > 40 ? 'medium' : 'low';
        if (confidence === 'low') {
            warnings.push('Low confidence - recommend detailed vendor consultation');
        }

        const typeMap: Record<CompressorStandard, CompressorType> = {
            'API617': 'centrifugal',
            'API618': 'reciprocating',
            'API619': 'rotary_pd',
            'API672': 'packaged_centrifugal',
        };

        const rec: RecommendationResult = {
            recommendedStandard: winner,
            recommendedCompressorType: typeMap[winner],
            confidence,
            reasons,
            reasonCodes: [],
            alternatives: secondBest ? [{ standard: secondBest[0] as CompressorStandard, compressorType: typeMap[secondBest[0] as CompressorStandard], score: secondBest[1], note: 'Alternative option' }] : [],
            warnings,
            scores,
            criteriaVersion: '1.0',
            generatedAt: new Date().toISOString(),
        };

        setRecommendation(rec);
    };

    const handleAccept = () => {
        console.log('Terima clicked, recommendation:', recommendation);
        if (!recommendation) {
            console.warn('No recommendation to accept!');
            // Auto-generate if not present
            generateRecommendation();
            return;
        }
        updateProject({
            selectedStandard: recommendation.recommendedStandard,
            selectionSource: 'assisted',
            recommendationState: 'accepted',
            recommendationSnapshot: recommendation,
        });
        markStepComplete(5);
        console.log('Recommendation accepted:', recommendation.recommendedStandard);
    };

    const handleOverride = () => {
        console.log('Override clicked, manualStandard:', manualStandard, 'reason:', overrideReason);
        if (!overrideReason.trim()) {
            alert('Silakan masukkan alasan override terlebih dahulu');
            return;
        }
        updateProject({
            selectedStandard: manualStandard,
            selectionSource: 'override',
            recommendationState: 'overridden',
            overrideReason,
            previousRecommendation: recommendation || undefined,
        });
        setShowOverride(false);
        markStepComplete(5);
        console.log('Override saved:', manualStandard);
    };

    const handleManualSelect = () => {
        updateProject({
            selectedStandard: manualStandard,
            selectionSource: 'manual',
            recommendationState: 'not_generated',
        });
        markStepComplete(5);
    };

    const handleSave = () => {
        markStepComplete(5);
    };

    const handleNext = () => {
        handleSave();
        goToStep(6);
    };

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Step 5: Compressor Type & Standard Recommendation</h1>
            <p className="text-gray-600 mb-6">Menentukan tipe kompresor dan standar API yang sesuai dengan servis.</p>

            {/* Input Summary */}
            <div className="card mb-6 bg-gray-50">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">📊 Decision Basis</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><p className="text-gray-600">Normal Flow</p><p className="font-bold">{normalFlow.toFixed(0)} kg/h</p></div>
                    <div><p className="text-gray-600">Normal PR</p><p className="font-bold">{normalPR.toFixed(2)}</p></div>
                    <div><p className="text-gray-600">Governing Power</p><p className="font-bold">{governingPower.toFixed(1)} kW</p></div>
                    <div><p className="text-gray-600">Selection Mode</p><p className="font-bold">{isAssisted ? 'Assisted' : 'Manual'}</p></div>
                </div>
            </div>

            {/* Assisted Mode */}
            {isAssisted && (
                <div className="card mb-6 border-re-blue/30">
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="text-lg font-semibold text-gray-900">Rekomendasi Otomatis</h2>
                        {!recommendation && (
                            <Button variant="primary" onClick={generateRecommendation}>Generate Rekomendasi</Button>
                        )}
                    </div>

                    {recommendation && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
                                <div>
                                    <p className="text-sm text-gray-600">Tipe</p>
                                    <p className="font-bold text-gray-900 capitalize">{recommendation.recommendedCompressorType.replace(/_/g, ' ')}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-600">Standar</p>
                                    <p className="font-bold text-re-blue">{recommendation.recommendedStandard.replace('API', 'API ')}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-600">Confidence</p>
                                    <p className={`font-bold capitalize ${recommendation.confidence === 'high' ? 'text-re-green' : recommendation.confidence === 'medium' ? 'text-re-yellow' : 'text-re-orange'}`}>
                                        {recommendation.confidence}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-600">Score</p>
                                    <p className="font-bold">{recommendation.scores[recommendation.recommendedStandard]}</p>
                                </div>
                            </div>

                            <div>
                                <p className="text-sm font-medium text-gray-700 mb-2">Alasan:</p>
                                <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                                    {recommendation.reasons.map((r, i) => <li key={i}>{r}</li>)}
                                </ul>
                            </div>

                            {recommendation.warnings.length > 0 && (
                                <div className="p-3 bg-re-yellow-light rounded-lg text-sm text-re-yellow">
                                    <strong>Peringatan:</strong>
                                    <ul className="list-disc list-inside mt-1">
                                        {recommendation.warnings.map((w, i) => <li key={i}>{w}</li>)}
                                    </ul>
                                </div>
                            )}

                            <div className="flex gap-3 pt-4 border-t">
                                <Button variant="primary" onClick={handleAccept}>✓ Terima</Button>
                                <Button variant="outline" onClick={() => setShowOverride(true)}>Override</Button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Manual Mode */}
            {!isAssisted && (
                <div className="card mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Pemilihan Manual</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormSelect
                            label="Standar API"
                            value={manualStandard}
                            onChange={(e) => setManualStandard(e.target.value as CompressorStandard)}
                            options={COMPRESSOR_STANDARDS.map(s => ({ value: s.value, label: s.label }))}
                        />
                    </div>
                    <div className="mt-4">
                        <Button variant="primary" onClick={handleManualSelect}>Konfirmasi Pilihan</Button>
                    </div>
                </div>
            )}

            {/* Override Modal */}
            {showOverride && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
                        <h3 className="text-lg font-semibold mb-4">Override Rekomendasi</h3>
                        <div className="space-y-4">
                            <FormSelect
                                label="Standar API"
                                value={manualStandard}
                                onChange={(e) => setManualStandard(e.target.value as CompressorStandard)}
                                options={COMPRESSOR_STANDARDS.map(s => ({ value: s.value, label: s.label }))}
                            />
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Alasan Override *</label>
                                <textarea
                                    value={overrideReason}
                                    onChange={(e) => setOverrideReason(e.target.value)}
                                    className="input-field w-full h-20 resize-none"
                                    placeholder="Jelaskan alasan override..."
                                />
                            </div>
                            <div className="flex gap-3">
                                <Button variant="primary" onClick={handleOverride} disabled={!overrideReason.trim()}>Konfirmasi</Button>
                                <Button variant="secondary" onClick={() => setShowOverride(false)}>Batal</Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Current Selection */}
            {project.selectedStandard !== 'UNSET' && (
                <div className="p-4 bg-re-green-light rounded-lg text-sm text-re-green mb-6">
                    ✓ Standar terpilih: <strong>{project.selectedStandard.replace('API', 'API ')}</strong>
                    {project.selectionSource === 'override' && project.overrideReason && (
                        <p className="mt-1 text-gray-600">Override reason: {project.overrideReason}</p>
                    )}
                </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between mt-8">
                <Button variant="secondary" onClick={() => goToStep(4)}>← Kembali ke Step 4</Button>
                <div className="flex gap-3">
                    <Button variant="outline" onClick={handleSave}>Simpan</Button>
                    <Button variant="primary" onClick={handleNext}>Lanjut: Sizing & Config →</Button>
                </div>
            </div>
        </div>
    );
}
