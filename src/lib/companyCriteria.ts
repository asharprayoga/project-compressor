// ============================================================================
// Company Criteria Configuration
// ============================================================================
// This file contains configurable rules for engineering criteria.
// Defaults are placeholders - should be updated based on company specs.
// IMPORTANT: These are NOT official API standard values.

import { CheckStatus } from '@/types';

// ============================================================================
// Version Info
// ============================================================================
export const CRITERIA_VERSION = '1.0.0-placeholder';

// ============================================================================
// Existing Criteria Interfaces
// ============================================================================

export interface DriverMarginRule {
    type: 'percentage';
    value: number;               // % margin on motor sizing
    isConfigured: boolean;
}

export interface BEPProximityRule {
    minPercent: number;          // minimum % of BEP flow
    maxPercent: number;          // maximum % of BEP flow
    isConfigured: boolean;
    note: string;                // e.g., "Preferred operating region 70-120% BEP"
}

// ============================================================================
// Complete Company Criteria
// ============================================================================

export interface CompanyCriteria {
    driverMargin: DriverMarginRule;
    bepProximity: BEPProximityRule;

    // Additional rules
    minControlValveDP: number;   // kPa - minimum control valve ΔP
    foulingMargin: number;       // % - default fouling allowance

    // Company info for reports
    companyName: string;
    departmentName: string;
}

// ============================================================================
// Default Configuration (Placeholders)
// ============================================================================
// IMPORTANT: All threshold values below are PLACEHOLDERS for MVP.
// They are NOT official API standard values and should be configured
// based on company engineering practices.

export const DEFAULT_COMPANY_CRITERIA: CompanyCriteria = {
    driverMargin: {
        type: 'percentage',
        value: 15,                 // 15% motor margin - PLACEHOLDER
        isConfigured: false,
    },

    bepProximity: {
        minPercent: 70,
        maxPercent: 120,
        isConfigured: false,
        note: 'Preferred operating region 70-120% of BEP flow. Criteria not formally configured.',
    },

    minControlValveDP: 70,       // kPa (~10 psi) - PLACEHOLDER
    foulingMargin: 10,           // 10% - PLACEHOLDER

    companyName: 'Rekayasa Engineering',
    departmentName: 'RE Mechanical',
};

// ============================================================================
// Criteria Evaluation Functions
// ============================================================================

/**
 * Evaluate driver/motor sizing status
 */
export function evaluateDriverSizing(
    brakePower: number,
    motorPower: number,
    criteria: DriverMarginRule
): { status: CheckStatus; reasoning: string } {
    if (!criteria.isConfigured) {
        const requiredMotor = brakePower * (1 + criteria.value / 100);
        return {
            status: 'Review',
            reasoning: `Kriteria sizing motor belum dikonfigurasi secara formal. Menggunakan margin placeholder ${criteria.value}%. Motor yang dibutuhkan ≥ ${requiredMotor.toFixed(1)} kW. Perlu review.`,
        };
    }

    const requiredMotor = brakePower * (1 + criteria.value / 100);

    if (motorPower >= requiredMotor) {
        return {
            status: 'OK',
            reasoning: `Motor (${motorPower.toFixed(1)} kW) ≥ brake power (${brakePower.toFixed(1)} kW) × ${1 + criteria.value / 100} = ${requiredMotor.toFixed(1)} kW. Sizing memadai.`,
        };
    } else {
        return {
            status: 'NOT_OK',
            reasoning: `Motor (${motorPower.toFixed(1)} kW) < yang dibutuhkan ${requiredMotor.toFixed(1)} kW (brake power + ${criteria.value}% margin). Motor terlalu kecil.`,
        };
    }
}
