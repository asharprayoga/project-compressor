'use client';

import { useState, useMemo } from 'react';
import Header from '@/components/ui/Header';
import Button from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormInputs';

const GAS_PRESETS = [
    { label: 'Air', mw: 28.97, k: 1.40, z: 1.0 },
    { label: 'Methane (C1)', mw: 16.04, k: 1.30, z: 0.99 },
    { label: 'Natural Gas (Typ)', mw: 19.5, k: 1.27, z: 0.95 },
    { label: 'Propane (C3)', mw: 44.1, k: 1.13, z: 0.90 },
    { label: 'Nitrogen (N2)', mw: 28.01, k: 1.40, z: 1.0 },
    { label: 'CO2', mw: 44.01, k: 1.28, z: 0.99 },
];

export default function QuickCalculatorPage() {
    // Inputs
    const [units, setUnits] = useState<'SI' | 'Imperial'>('SI');
    const [mw, setMw] = useState(28.97);
    const [k, setK] = useState(1.4);
    const [z, setZ] = useState(1.0);

    const [p1, setP1] = useState(101.3); // kPa or psia
    const [t1, setT1] = useState(25);     // C or F
    const [p2, setP2] = useState(300);    // kPa or psia
    const [flow, setFlow] = useState(1000); // kg/h or lb/h
    const [efficiency, setEfficiency] = useState(75); // %

    // Calculations
    const results = useMemo(() => {
        // Convert inputs to calculation basis (SI derived)
        const p1_abs = p1; // Assume input is absolute for quick calc simplicity? Or labeled absolute
        const p2_abs = p2;

        // Temperature to Kelvin/Rankine then to Kelvin for calc
        let t1_k = t1;
        if (units === 'SI') {
            t1_k = t1 + 273.15;
        } else {
            t1_k = (t1 + 459.67) * 5 / 9; // Rankine to Kelvin
        }

        // Pressure Ratio
        const pr = p2_abs / p1_abs;

        if (pr <= 1 || p1 <= 0) return null;

        // Polytropic Exponent (m)
        // (n-1)/n = (k-1)/k * (1/eta_p)  <-- Schulz method approx
        const k_term = (k - 1) / k;
        const eta_dec = efficiency / 100;
        const n_exp = k_term / eta_dec; // (n-1)/n

        // Discharge Temperature
        const t2_k = t1_k * Math.pow(pr, n_exp);

        let t2_out = 0;
        if (units === 'SI') {
            t2_out = t2_k - 273.15;
        } else {
            t2_out = (t2_k * 9 / 5) - 459.67;
        }

        // Head (Polytropic) kJ/kg
        // Hp = (Z R T1 / MW) * (n/(n-1)) * (PR^((n-1)/n) - 1)
        const R = 8.314; // kJ/(kmol.K)
        const n_val = 1 / (1 - n_exp); // derived n
        // Simplified term: (n/(n-1)) is same as 1/n_exp
        const head_term = (z * R * t1_k / mw) * (1 / n_exp) * (Math.pow(pr, n_exp) - 1); // kJ/kg

        // Head in m/ft? 
        // 1 kJ/kg = 1000 N.m / kg = 1000 m²/s²
        // Head (meters) = (kJ/kg * 1000) / g
        const g = 9.81;
        const head_m = (head_term * 1000) / g;

        let head_out = head_m;
        if (units === 'Imperial') {
            head_out = head_m * 3.28084; // meters to ft
        }

        // Gas Power
        // P = m_dot * Hp / eta_p / 3600 (to convert h to s)
        // m_dot in kg/h
        let m_dot_kg_h = flow;
        if (units === 'Imperial') {
            m_dot_kg_h = flow * 0.453592; // lb to kg
        }

        const m_dot_kg_s = m_dot_kg_h / 3600;
        const power_kw = (m_dot_kg_s * head_term * 1000) / (eta_dec * 1000) * eta_dec; // Wait, P = m * Head / eff? 
        // Actually Power = MassFlow * HeadEnergy / Efficiency
        // Gas Power = m_dot * Hp / eta_p  ?? No, Hp is already accounting for efficiency path?
        // Standard formula: Gas Power = m * Hp / eta_p 
        // Wait, Reference: GPSA. Isentropic Head / Isentropic Eff = Polytropic Head / Polytropic Eff = Actual Work.
        // So Actual Power = m * Hp / eta_p.

        const gas_power_kw = (m_dot_kg_s * head_term) / eta_dec;

        return {
            pr,
            t2: t2_out,
            head: head_out,
            power: gas_power_kw,
            n_exp,
        };
    }, [p1, p2, t1, units, flow, mw, k, z, efficiency]);

    const handlePreset = (preset: typeof GAS_PRESETS[0]) => {
        setMw(preset.mw);
        setK(preset.k);
        setZ(preset.z);
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />

            <main className="max-w-4xl mx-auto px-6 py-12">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">Kalkulator Cepat Kompresor</h1>
                        <p className="text-gray-600">Estimasi cepat Power & Discharge Temp (Polytropic Method)</p>
                    </div>
                    <div className="w-48">
                        <FormSelect
                            label="Satuan"
                            value={units}
                            onChange={(e) => setUnits(e.target.value as 'SI' | 'Imperial')}
                            options={[
                                { value: 'SI', label: 'SI (kPa, °C, kg/h)' },
                                { value: 'Imperial', label: 'Imperial (psia, °F, lb/h)' },
                            ]}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* INPUTS */}
                    <div className="space-y-6">
                        {/* Gas Properties */}
                        <div className="card">
                            <h2 className="text-lg font-semibold mb-4">1. Properti Gas</h2>
                            <div className="flex flex-wrap gap-2 mb-4">
                                {GAS_PRESETS.map((g) => (
                                    <button
                                        key={g.label}
                                        onClick={() => handlePreset(g)}
                                        className="px-3 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded-full border border-gray-300"
                                    >
                                        {g.label}
                                    </button>
                                ))}
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                                <FormInput
                                    label="MW"
                                    type="number"
                                    value={mw}
                                    onChange={(e) => setMw(parseFloat(e.target.value))}
                                />
                                <FormInput
                                    label="k (Cp/Cv)"
                                    type="number"
                                    value={k}
                                    onChange={(e) => setK(parseFloat(e.target.value))}
                                />
                                <FormInput
                                    label="Z (Comp.)"
                                    type="number"
                                    value={z}
                                    onChange={(e) => setZ(parseFloat(e.target.value))}
                                />
                            </div>
                        </div>

                        {/* Conditions */}
                        <div className="card">
                            <h2 className="text-lg font-semibold mb-4">2. Kondisi Operasi</h2>
                            <div className="grid grid-cols-2 gap-4">
                                <FormInput
                                    label={`P1 (${units === 'SI' ? 'kPa.a' : 'psia'})`}
                                    type="number"
                                    value={p1}
                                    onChange={(e) => setP1(parseFloat(e.target.value))}
                                />
                                <FormInput
                                    label={`T1 (${units === 'SI' ? '°C' : '°F'})`}
                                    type="number"
                                    value={t1}
                                    onChange={(e) => setT1(parseFloat(e.target.value))}
                                />
                                <FormInput
                                    label={`P2 (${units === 'SI' ? 'kPa.a' : 'psia'})`}
                                    type="number"
                                    value={p2}
                                    onChange={(e) => setP2(parseFloat(e.target.value))}
                                />
                                <FormInput
                                    label={`Flow (${units === 'SI' ? 'kg/h' : 'lb/h'})`}
                                    type="number"
                                    value={flow}
                                    onChange={(e) => setFlow(parseFloat(e.target.value))}
                                />
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Efisiensi Politropik (%)
                                    </label>
                                    <input
                                        type="range"
                                        min="50" max="90"
                                        value={efficiency}
                                        onChange={(e) => setEfficiency(parseFloat(e.target.value))}
                                        className="w-full"
                                    />
                                    <div className="text-right text-sm text-gray-600">{efficiency}%</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RESULTS */}
                    <div className="space-y-6">
                        <div className="card bg-slate-900 text-white border-none h-full flex flex-col justify-center">
                            <h2 className="text-xl font-semibold mb-6 text-gray-300 border-b border-gray-700 pb-2">Hasil Estimasi</h2>

                            {!results ? (
                                <div className="text-center text-gray-500 py-10">
                                    P2 harus lebih besar dari P1
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    <div>
                                        <p className="text-sm text-gray-400">Gas Power</p>
                                        <p className="text-4xl font-bold text-re-green">
                                            {results.power.toFixed(1)} <span className="text-lg text-gray-400">kW</span>
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-6">
                                        <div>
                                            <p className="text-sm text-gray-400">Discharge Temp (T2)</p>
                                            <p className={`text-2xl font-bold ${results.t2 > 150 ? 'text-red-400' : 'text-white'}`}>
                                                {results.t2.toFixed(1)} <span className="text-sm text-gray-400">{units === 'SI' ? '°C' : '°F'}</span>
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-sm text-gray-400">Pressure Ratio</p>
                                            <p className="text-2xl font-bold text-white">
                                                {results.pr.toFixed(2)}
                                            </p>
                                        </div>
                                    </div>

                                    <div>
                                        <p className="text-sm text-gray-400">Polytropic Head</p>
                                        <p className="text-xl font-medium text-white">
                                            {results.head.toFixed(1)} <span className="text-sm text-gray-400">{units === 'SI' ? 'm' : 'ft'}</span>
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="mt-8">
                    <Button href="/compcalc" variant="secondary">
                        ← Kembali ke Dashboard
                    </Button>
                </div>

                <div className="mt-8 p-4 bg-yellow-50 text-yellow-800 rounded-lg text-sm">
                    <strong>Note:</strong> Kalkulasi menggunakan metode Politropik simplified (Schulz method approximation).
                    Estimasi Z rata-rata dianggap konstan dari input. Untuk perhitungan akurat multi-stage, gunakan fitur project wizard.
                </div>
            </main>
        </div>
    );
}
