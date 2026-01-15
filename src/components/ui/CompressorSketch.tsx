'use client';

import { Project } from '@/types';

interface CompressorSketchProps {
    project: Project;
}

export default function CompressorSketch({ project }: CompressorSketchProps) {
    const config = project.compressorConfig;
    const cases = project.cases;
    const results = project.results || [];
    const units = project.units;

    // Get governing case - fallback to Normal case or first case
    const governingPowerCase = project.governingCases?.power;
    const normalCase = cases.find(c => c.name === 'Normal') || cases[0];
    const displayCase = governingPowerCase
        ? cases.find(c => c.id === governingPowerCase)
        : normalCase;
    const displayResult = results.find(r => r.caseId === (displayCase?.id || ''));

    // Display values - prioritize results, fallback to case input data
    const p1 = displayResult?.nozzleConditions?.suctionPressure?.toFixed(1)
        || displayCase?.suction?.pressure?.toFixed(1) || '-';
    const p2 = displayResult?.nozzleConditions?.dischargePressure?.toFixed(1)
        || displayCase?.discharge?.pressureTarget?.toFixed(1) || '-';
    const t1 = displayCase?.suction?.temperature?.toFixed(1) || '-';
    const t2 = displayResult?.compression?.dischargeTemperature?.toFixed(1) || '-';
    const power = displayResult?.compression?.shaftPower?.toFixed(1) || '-';
    const prCalc = displayCase && displayCase.suction?.pressure && displayCase.discharge?.pressureTarget
        ? (displayCase.discharge.pressureTarget / displayCase.suction.pressure).toFixed(2)
        : '-';
    const pr = displayResult?.compression?.pressureRatio?.toFixed(2) || prCalc;
    const flow = displayCase?.suction?.massFlow?.toFixed(0) || '-';

    const pressureUnit = units === 'SI' ? 'kPa' : 'psia';
    const tempUnit = units === 'SI' ? '°C' : '°F';
    const flowUnit = units === 'SI' ? 'kg/h' : 'lb/h';

    const stages = config?.numberOfStages || 1;
    const compType = config?.compressorType || 'centrifugal';

    return (
        <div className="card mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">📐 P&ID Sketsa Kompresor</h2>

            {/* Professional Engineering Sketch */}
            <div id="compressor-sketch-container" className="bg-white border-2 border-gray-200 rounded-lg p-4 overflow-x-auto">
                <svg viewBox="0 0 700 320" className="w-full max-w-3xl mx-auto" style={{ minWidth: '500px' }}>
                    {/* Grid background for engineering look */}
                    <defs>
                        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f0f0f0" strokeWidth="0.5" />
                        </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#grid)" />

                    {/* === SUCTION SIDE === */}

                    {/* Inlet piping */}
                    <line x1="20" y1="160" x2="100" y2="160" stroke="#3b82f6" strokeWidth="6" />
                    <polygon points="50,155 65,160 50,165" fill="#3b82f6" />

                    {/* Suction Strainer (Y-filter symbol) */}
                    <rect x="100" y="145" width="30" height="30" fill="none" stroke="#64748b" strokeWidth="2" />
                    <line x1="100" y1="175" x2="130" y2="145" stroke="#64748b" strokeWidth="1.5" />
                    <text x="115" y="190" textAnchor="middle" fontSize="8" fill="#64748b">STR</text>

                    {/* Piping to scrubber */}
                    <line x1="130" y1="160" x2="160" y2="160" stroke="#3b82f6" strokeWidth="6" />

                    {/* Suction Scrubber/KO Drum (cylinder) */}
                    <ellipse cx="190" cy="125" rx="25" ry="8" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
                    <rect x="165" y="125" width="50" height="70" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
                    <ellipse cx="190" cy="195" rx="25" ry="8" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
                    <text x="190" y="215" textAnchor="middle" fontSize="9" fontWeight="600" fill="#475569">V-101</text>
                    <text x="190" y="226" textAnchor="middle" fontSize="7" fill="#64748b">Scrubber</text>

                    {/* Piping from scrubber to compressor */}
                    <line x1="215" y1="160" x2="280" y2="160" stroke="#3b82f6" strokeWidth="6" />

                    {/* === COMPRESSOR === */}

                    {/* Compressor casing (oval/ellipse for centrifugal) */}
                    <ellipse cx="360" cy="160" rx="70" ry="55" fill="#dbeafe" stroke="#2563eb" strokeWidth="3" />

                    {/* Internal impeller representation */}
                    <circle cx="360" cy="160" r="30" fill="#93c5fd" stroke="#2563eb" strokeWidth="2" />

                    {/* Impeller blades */}
                    {compType === 'centrifugal' || compType === 'packaged_centrifugal' ? (
                        <>
                            <line x1="360" y1="130" x2="360" y2="190" stroke="#2563eb" strokeWidth="2" />
                            <line x1="330" y1="160" x2="390" y2="160" stroke="#2563eb" strokeWidth="2" />
                            <line x1="339" y1="139" x2="381" y2="181" stroke="#2563eb" strokeWidth="1.5" />
                            <line x1="381" y1="139" x2="339" y2="181" stroke="#2563eb" strokeWidth="1.5" />
                        </>
                    ) : (
                        // Reciprocating piston symbol
                        <rect x="340" y="145" width="40" height="30" rx="2" fill="#bfdbfe" stroke="#2563eb" strokeWidth="2" />
                    )}

                    {/* Compressor tag */}
                    <text x="360" y="230" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e40af">C-101</text>
                    <text x="360" y="243" textAnchor="middle" fontSize="9" fill="#475569">{compType.replace(/_/g, ' ')}</text>

                    {/* === SHAFT & DRIVER === */}

                    {/* Shaft */}
                    <rect x="430" y="152" width="50" height="16" fill="#9ca3af" stroke="#6b7280" strokeWidth="2" />

                    {/* Coupling (zigzag) */}
                    <path d="M 478 152 L 482 156 L 478 160 L 482 164 L 478 168" stroke="#6b7280" strokeWidth="2" fill="none" />

                    {/* Driver Motor */}
                    <rect x="490" y="135" width="70" height="50" rx="4" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
                    <text x="525" y="158" textAnchor="middle" fontSize="10" fontWeight="600" fill="#92400e">MOTOR</text>
                    <text x="525" y="173" textAnchor="middle" fontSize="9" fill="#92400e">{power} kW</text>

                    {/* === DISCHARGE SIDE === */}

                    {/* Discharge piping */}
                    <line x1="360" y1="105" x2="360" y2="65" stroke="#ef4444" strokeWidth="6" />
                    <line x1="360" y1="65" x2="580" y2="65" stroke="#ef4444" strokeWidth="6" />
                    <polygon points="520,60 535,65 520,70" fill="#ef4444" />

                    {/* Aftercooler */}
                    <rect x="580" y="45" width="60" height="40" rx="3" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
                    {/* Cooler tubes */}
                    <line x1="592" y1="50" x2="592" y2="80" stroke="#0284c7" strokeWidth="1" />
                    <line x1="603" y1="50" x2="603" y2="80" stroke="#0284c7" strokeWidth="1" />
                    <line x1="614" y1="50" x2="614" y2="80" stroke="#0284c7" strokeWidth="1" />
                    <line x1="625" y1="50" x2="625" y2="80" stroke="#0284c7" strokeWidth="1" />
                    <text x="610" y="100" textAnchor="middle" fontSize="9" fontWeight="600" fill="#0284c7">E-101</text>
                    <text x="610" y="111" textAnchor="middle" fontSize="7" fill="#64748b">Cooler</text>

                    {/* === DATA LABELS (Callouts) === */}

                    {/* Suction Conditions - Left side, stacked vertically */}
                    <g>
                        <rect x="10" y="50" width="105" height="70" rx="4" fill="white" stroke="#3b82f6" strokeWidth="1.5" />
                        <text x="62" y="67" textAnchor="middle" fontSize="9" fontWeight="600" fill="#3b82f6">SUCTION</text>
                        <line x1="20" y1="73" x2="105" y2="73" stroke="#e2e8f0" strokeWidth="1" />
                        <text x="20" y="87" fontSize="9" fill="#64748b">P₁:</text>
                        <text x="105" y="87" textAnchor="end" fontSize="9" fontWeight="600" fill="#1e40af">{p1} {pressureUnit}</text>
                        <text x="20" y="101" fontSize="9" fill="#64748b">T₁:</text>
                        <text x="105" y="101" textAnchor="end" fontSize="9" fontWeight="600" fill="#1e40af">{t1} {tempUnit}</text>
                        <text x="20" y="115" fontSize="9" fill="#64748b">Flow:</text>
                        <text x="105" y="115" textAnchor="end" fontSize="9" fontWeight="600" fill="#1e40af">{flow} {flowUnit}</text>
                    </g>

                    {/* Discharge Conditions - Top right */}
                    <g>
                        <rect x="430" y="5" width="110" height="50" rx="4" fill="white" stroke="#ef4444" strokeWidth="1.5" />
                        <text x="485" y="22" textAnchor="middle" fontSize="9" fontWeight="600" fill="#ef4444">DISCHARGE</text>
                        <line x1="440" y1="28" x2="530" y2="28" stroke="#fee2e2" strokeWidth="1" />
                        <text x="440" y="42" fontSize="9" fill="#64748b">P₂:</text>
                        <text x="530" y="42" textAnchor="end" fontSize="9" fontWeight="600" fill="#b91c1c">{p2} {pressureUnit}</text>
                        <text x="440" y="54" fontSize="9" fill="#64748b">T₂:</text>
                        <text x="530" y="54" textAnchor="end" fontSize="9" fontWeight="600" fill="#b91c1c">{t2} {tempUnit}</text>
                    </g>

                    {/* Performance Data - Bottom center */}
                    <g>
                        <rect x="280" y="260" width="160" height="45" rx="4" fill="#f0fdf4" stroke="#22c55e" strokeWidth="1.5" />
                        <text x="360" y="278" textAnchor="middle" fontSize="9" fontWeight="600" fill="#16a34a">PERFORMANCE</text>
                        <line x1="290" y1="283" x2="430" y2="283" stroke="#dcfce7" strokeWidth="1" />
                        <text x="295" y="296" fontSize="9" fill="#64748b">PR:</text>
                        <text x="355" y="296" textAnchor="end" fontSize="10" fontWeight="700" fill="#166534">{pr}</text>
                        <text x="365" y="296" fontSize="9" fill="#64748b">Stages:</text>
                        <text x="425" y="296" textAnchor="end" fontSize="10" fontWeight="700" fill="#166534">{stages}</text>
                    </g>

                    {/* === LEGEND === */}
                    <g transform="translate(10, 280)">
                        <rect width="8" height="8" fill="#3b82f6" />
                        <text x="12" y="8" fontSize="8" fill="#64748b">Suction (Blue)</text>
                        <rect x="80" y="0" width="8" height="8" fill="#ef4444" />
                        <text x="92" y="8" fontSize="8" fill="#64748b">Discharge (Red)</text>
                    </g>
                </svg>
            </div>

            <div className="mt-4 text-xs text-gray-500 text-center space-y-1">
                <p>📋 P&ID skematik kompresor sistem dengan kondisi operasi dari kasus penentu (governing case)</p>
                <p className="text-gray-400">Kasus: {displayCase?.name || 'Normal'} | Unit: {units}</p>
            </div>
        </div>
    );
}
