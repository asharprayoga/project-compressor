// ============================================================================
// CompCalc - Core Type Definitions
// Compressor Design & Verification Calculator
// ============================================================================

// Unit system
export type UnitSystem = 'SI' | 'US';

// Compressor standards
export type CompressorStandard = 'API617' | 'API618' | 'API619' | 'API672';

// Compressor types
export type CompressorType = 'centrifugal' | 'axial' | 'reciprocating' | 'rotary_pd' | 'packaged_centrifugal';

// Selection modes
export type SelectionMode = 'assisted' | 'manual';
export type SelectionSource = 'assisted' | 'manual' | 'override';

// Confidence levels
export type ConfidenceLevel = 'high' | 'medium' | 'low';

// Workflow modes
export type WorkflowMode = 'ProcessSizing' | 'VendorVerification';

// Check status
export type CheckStatus = 'OK' | 'Review' | 'NOT_OK';

// Recommendation state
export type RecommendationState = 'not_generated' | 'generated' | 'accepted' | 'overridden' | 'outdated';

// Driver types
export type DriverType = 'Motor' | 'SteamTurbine' | 'GasTurbine' | 'Engine' | 'VFD';

// Cooling medium
export type CoolingMedium = 'Air' | 'Water';

// Operation philosophy
export type OperationPhilosophy = 'Continuous' | 'Intermittent';

// Control method
export type ControlMethod = 'Antisurge' | 'SpeedControl' | 'InletGuideVanes' | 'Bypass' | 'SteplessUnloader' | 'ClearancePocket';

// ============================================================================
// Rules Engine Types
// ============================================================================

export interface Alternative {
    standard: CompressorStandard;
    compressorType: CompressorType;
    score: number;
    note: string;
}

export interface RecommendationResult {
    recommendedStandard: CompressorStandard;
    recommendedCompressorType: CompressorType;
    confidence: ConfidenceLevel;
    reasons: string[];
    reasonCodes: string[];
    alternatives: Alternative[];
    warnings: string[];
    scores: {
        API617: number;
        API618: number;
        API619: number;
        API672: number;
    };
    criteriaVersion: string;
    generatedAt: string;
}

// ============================================================================
// Gas Properties
// ============================================================================

export interface GasComposition {
    componentName: string;
    moleFraction: number; // 0-1
}

export interface GasProperties {
    // Option 1: Full composition
    composition?: GasComposition[];

    // Option 2: Direct input (fast estimation)
    molecularWeight: number;      // MW in kg/kmol
    specificHeatRatio: number;    // k = Cp/Cv
    compressibilityFactor: number; // Z
    specificHeatCp?: number;      // kJ/kg·K
    density?: number;             // kg/m³ at suction

    // Equation of State used
    eosMethod: 'PengRobinson' | 'SRK' | 'UserDefined';
}

// ============================================================================
// Operating Case
// ============================================================================

export interface SuctionConditions {
    pressure: number;        // kPa(g) or psi(g)
    temperature: number;     // °C or °F
    massFlow?: number;       // kg/h or lb/h
    standardFlow?: number;   // Nm³/h or SCFM
    actualFlow?: number;     // Am³/h or ACFM
}

export interface DischargeConditions {
    pressureTarget: number;      // kPa(g) or psi(g)
    temperatureLimit?: number;   // °C or °F (max allowed)
}

export interface PressureLosses {
    // Suction side
    suctionPipeLength?: number;
    suctionPipeDiameter?: number;
    suctionFittingsCount?: number;
    suctionDeltaP: number;        // kPa or psi

    // Discharge side
    dischargePipeLength?: number;
    dischargePipeDiameter?: number;
    dischargeFittingsCount?: number;
    dischargeDeltaP: number;      // kPa or psi

    // Equipment losses
    filterDeltaP?: number;
    scrubberDeltaP?: number;
    coolerDeltaP?: number;
}

export interface OperatingCase {
    id: string;
    name: string;                 // 'Minimum' | 'Normal' | 'Maximum' | custom
    isDefault: boolean;

    // Gas properties for this case
    gas: GasProperties;

    // Conditions
    suction: SuctionConditions;
    discharge: DischargeConditions;

    // System losses
    pressureLosses?: PressureLosses;

    // Control
    turndownRequired?: number;    // % of normal flow
}

// ============================================================================
// Calculation Results
// ============================================================================

export interface CalculationResult {
    value: number;
    unit: string;
    basis: string;
    assumptions: string[];
    status: CheckStatus;
    reasoning: string;
}

export interface CompressionResult {
    pressureRatio: number;
    polytropicHead?: number;      // kJ/kg (centrifugal)
    adiabaticWork?: number;       // kJ/kg (reciprocating)
    dischargeTemperature: number; // °C or °F
    shaftPower: number;           // kW or HP
    polytropicEfficiency?: number; // % (centrifugal)
    volumetricEfficiency?: number; // % (reciprocating)
}

export interface CaseResults {
    caseId: string;
    compression: CompressionResult;
    nozzleConditions: {
        suctionPressure: number;
        suctionTemperature: number;
        dischargePressure: number;
        dischargeTemperature: number;
    };
    status: CheckStatus;
    warnings: string[];
}

export interface GoverningCases {
    power: string;          // case ID with governing power
    temperature: string;    // case ID with governing discharge temp
    pressureRatio: string;  // case ID with governing PR
}

// ============================================================================
// Compressor Configuration
// ============================================================================

export interface CompressorConfiguration {
    compressorType: CompressorType;
    apiStandard: CompressorStandard;

    // Centrifugal specific
    numberOfStages?: number;
    stageDistribution?: number[];  // PR per stage
    intercoolerRequired?: boolean;

    // Reciprocating specific
    numberOfThrows?: number;
    estimatedBore?: number;
    estimatedStroke?: number;

    // Common
    driverType: DriverType;
    speed?: number;               // RPM
    gearboxRequired?: boolean;
}

// ============================================================================
// Operability & Control
// ============================================================================

export interface OperabilityCheck {
    // Centrifugal
    surgeMargin?: number;         // %
    surgeMarginStatus?: CheckStatus;
    antisurgeControlMethod?: ControlMethod;

    // Reciprocating
    pulsationRiskFlag?: boolean;
    capacityControlMethod?: ControlMethod;

    overallStatus: CheckStatus;
    controlRecommendation: string;
    requiresFurtherStudy: boolean;
}

// ============================================================================
// Mechanical Screening
// ============================================================================

export interface MechanicalScreening {
    designPressure: number;
    designTemperature: number;
    materialSuitability: CheckStatus;
    sourServiceRequired: boolean;    // NACE MR0175
    lowTempService: boolean;
    vibrationMonitoring: boolean;    // API 670
    lubeOilSystemRequired: boolean;  // API 614

    overallStatus: CheckStatus;
    engineeringFollowUp: string[];
}

// ============================================================================
// Auxiliaries & Utilities
// ============================================================================

export interface AuxiliaryRequirements {
    intercoolerDuty?: number;        // kW
    aftercoolerDuty?: number;        // kW
    scrubberRequired: boolean;
    knockoutDrumRequired: boolean;
    sealGasRequired: boolean;
    lubeOilFlowRate?: number;        // L/min
    coolingWaterFlow?: number;       // m³/h
    reliefValveBasis: string;
}

// ============================================================================
// Driver & Power Train
// ============================================================================

export interface DriverSelection {
    driverType: DriverType;
    governingPower: number;          // kW
    powerMargin: number;             // %
    ratedPower: number;              // kW (with margin)
    speedRequirement: number;        // RPM
    gearboxRequired: boolean;
    gearboxRatio?: number;
    couplingType?: string;           // API 671
}

// ============================================================================
// Project
// ============================================================================

export interface ProjectMetadata {
    projectName: string;
    equipmentTag: string;
    revision: string;
    client?: string;
    location?: string;
    notes?: string;
    createdBy: string;
    createdDate: string;
    modifiedDate: string;
}

export interface SiteConditions {
    elevation: number;               // m or ft
    ambientTempMin: number;          // °C or °F
    ambientTempNormal: number;
    ambientTempMax: number;
    coolingMedium: CoolingMedium;
    operationPhilosophy: OperationPhilosophy;
    redundancyRequired: boolean;
}

export interface Project {
    id: string;
    metadata: ProjectMetadata;
    units: UnitSystem;
    workflowMode: WorkflowMode;

    // Site conditions
    siteConditions?: SiteConditions;

    // Selection Mode (Rules Engine)
    selectionMode: SelectionMode;
    selectedStandard: CompressorStandard | 'UNSET';
    selectionSource: SelectionSource | 'UNSET';

    // Recommendation
    recommendationState: RecommendationState;
    recommendationSnapshot?: RecommendationResult;
    overrideReason?: string;
    previousRecommendation?: RecommendationResult;

    // Data
    cases: OperatingCase[];
    compressorConfig?: CompressorConfiguration;

    // Results
    results: CaseResults[];
    governingCases?: GoverningCases;
    operabilityCheck?: OperabilityCheck;
    mechanicalScreening?: MechanicalScreening;
    auxiliaries?: AuxiliaryRequirements;
    driverSelection?: DriverSelection;

    // Wizard state
    currentStep: number;
    completedSteps: number[];
}

// ============================================================================
// Wizard Step Definition
// ============================================================================

export interface WizardStep {
    id: number;
    name: string;
    shortName: string;
    description: string;
    status: 'Available' | 'In progress' | 'Planned';
    isRequired: boolean;
}

export const WIZARD_STEPS: WizardStep[] = [
    { id: 0, name: 'Project Initiation', shortName: 'Inisiasi', description: 'Basis desain & konfigurasi awal', status: 'Available', isRequired: true },
    { id: 1, name: 'Service Definition & Operating Cases', shortName: 'Servis', description: 'Gas & kasus operasi', status: 'Available', isRequired: true },
    { id: 2, name: 'Gas Properties & Thermodynamic Model', shortName: 'Gas Props', description: 'MW, k, Z, EOS', status: 'Available', isRequired: true },
    { id: 3, name: 'System Pressure Losses', shortName: 'ΔP System', description: 'Kondisi nozzle aktual', status: 'Available', isRequired: true },
    { id: 4, name: 'Compression Performance', shortName: 'Performance', description: 'Head, T₂, Power', status: 'Available', isRequired: true },
    { id: 5, name: 'Compressor Type & Standard', shortName: 'Type/Std', description: 'Rekomendasi tipe & API', status: 'Available', isRequired: true },
    { id: 6, name: 'Preliminary Sizing & Configuration', shortName: 'Sizing', description: 'Stage, intercooler', status: 'Available', isRequired: false },
    { id: 7, name: 'Operability & Control', shortName: 'Control', description: 'Surge, antisurge', status: 'Available', isRequired: false },
    { id: 8, name: 'Mechanical & Integrity', shortName: 'Mechanical', description: 'API 670, material', status: 'Available', isRequired: false },
    { id: 9, name: 'Auxiliaries & Utilities', shortName: 'Utilities', description: 'Cooler, seal gas', status: 'Available', isRequired: false },
    { id: 10, name: 'Driver & Power Train', shortName: 'Driver', description: 'Motor/turbine sizing', status: 'Available', isRequired: true },
    { id: 11, name: 'Results & Report', shortName: 'Hasil', description: 'Ekspor PDF/Excel', status: 'Available', isRequired: true },
];
