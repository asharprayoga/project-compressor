'use client';

import Header from '@/components/ui/Header';
import Button from '@/components/ui/Button';

export default function DocsPage() {
    const sections = [
        {
            title: 'Pengenalan',
            items: [
                { name: 'Tentang CompCalc', desc: 'Kalkulator desain dan verifikasi kompresor berbasis web' },
                { name: 'Alur Kerja Wizard', desc: 'Panduan step-by-step untuk desain kompresor' },
                { name: 'Standar yang Didukung', desc: 'API 617, API 672, API 618, API 619' },
            ]
        },
        {
            title: 'Kalkulasi Teknis',
            items: [
                { name: 'Polytropic Head', desc: 'Rumus dan metodologi head politropik' },
                { name: 'Discharge Temperature', desc: 'Perhitungan temperatur discharge' },
                { name: 'Shaft Power', desc: 'Daya poros, efisiensi politropik/isentropik' },
                { name: 'Pressure Ratio', desc: 'Rasio tekanan dan staging' },
                { name: 'Governing Case', desc: 'Logika pemilihan kasus kritis (power/temp)' },
            ]
        },
        {
            title: 'Properti Gas',
            items: [
                { name: 'Equation of State', desc: 'Peng-Robinson, SRK, User Defined' },
                { name: 'Compressibility Factor', desc: 'Faktor Z dan koreksi gas real' },
                { name: 'Gas Composition', desc: 'Kalkulasi MW dari komposisi mol' },
                { name: 'Specific Heat Ratio', desc: 'k = Cp/Cv untuk berbagai gas' },
            ]
        },
        {
            title: 'API Standards - Kompresor',
            items: [
                { name: 'API 617', desc: 'Axial & Centrifugal Compressors' },
                { name: 'API 672', desc: 'Packaged, Integrally Geared Centrifugal Air Compressors' },
                { name: 'API 618', desc: 'Reciprocating Compressors' },
                { name: 'API 619', desc: 'Rotary-Type Positive Displacement Compressors' },
                { name: 'API 614', desc: 'Lubrication, Shaft-Sealing & Oil Systems' },
                { name: 'API 670', desc: 'Machinery Protection Systems' },
            ]
        },
        {
            title: 'Referensi',
            items: [
                { name: 'Kriteria Perusahaan', desc: 'Power margin, temperature limits, dll' },
                { name: 'Unit Conversion', desc: 'SI vs Imperial conversion factors' },
                { name: 'Gas Properties', desc: 'Database properti gas standar' },
            ]
        },
    ];

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />

            <main className="max-w-4xl mx-auto px-6 py-12">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Dokumentasi Teknis</h1>
                <p className="text-gray-600 mb-8">Referensi teknis dan panduan penggunaan CompCalc</p>

                <div className="space-y-8">
                    {sections.map((section) => (
                        <div key={section.title} className="card">
                            <h2 className="text-lg font-semibold text-re-blue mb-4">{section.title}</h2>

                            <div className="space-y-3">
                                {section.items.map((item) => (
                                    <div
                                        key={item.name}
                                        className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                                    >
                                        <h3 className="font-medium text-gray-900">{item.name}</h3>
                                        <p className="text-sm text-gray-600">{item.desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Placeholder notice */}
                <div className="mt-8 p-4 bg-re-yellow-light rounded-lg text-sm text-re-yellow border border-re-yellow/20">
                    <strong>⚠️ Catatan:</strong> Dokumentasi lengkap sedang dalam pengembangan.
                    Konten akan ditambahkan secara bertahap seiring dengan pengembangan fitur.
                </div>

                <div className="mt-8">
                    <Button href="/compcalc" variant="secondary">
                        ← Kembali ke Beranda
                    </Button>
                </div>
            </main>
        </div>
    );
}
