// ============================================================================
// Local Storage Utilities for CompCalc Projects
// ============================================================================

import { Project, OperatingCase, UnitSystem, CompressorStandard, SelectionMode, GasProperties, SuctionConditions, DischargeConditions } from '@/types';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY = 'compcalc_projects';

// ============================================================================
// Project CRUD Operations
// ============================================================================

export function listProjects(): Project[] {
    if (typeof window === 'undefined') return [];

    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    try {
        return JSON.parse(stored) as Project[];
    } catch {
        return [];
    }
}

export function getProject(id: string): Project | null {
    const projects = listProjects();
    return projects.find(p => p.id === id) || null;
}

export function saveProject(project: Project): void {
    const projects = listProjects();
    const existingIndex = projects.findIndex(p => p.id === project.id);

    const updatedProject: Project = {
        ...project,
        metadata: {
            ...project.metadata,
            modifiedDate: new Date().toISOString(),
        },
    };

    if (existingIndex >= 0) {
        projects[existingIndex] = updatedProject;
    } else {
        projects.push(updatedProject);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export function deleteProject(id: string): void {
    const projects = listProjects();
    const filtered = projects.filter(p => p.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

export function duplicateProject(id: string): Project | null {
    const original = getProject(id);
    if (!original) return null;

    const duplicate: Project = {
        ...original,
        id: uuidv4(),
        metadata: {
            ...original.metadata,
            projectName: `${original.metadata.projectName} (Copy)`,
            createdDate: new Date().toISOString(),
            modifiedDate: new Date().toISOString(),
            revision: '0',
        },
        recommendationState: 'not_generated',
        recommendationSnapshot: undefined,
        overrideReason: undefined,
        previousRecommendation: undefined,
    };

    saveProject(duplicate);
    return duplicate;
}

// ============================================================================
// Default Operating Cases for Compressor
// ============================================================================

function createDefaultGas(): GasProperties {
    return {
        molecularWeight: 28.97,
        specificHeatRatio: 1.4,
        compressibilityFactor: 0.99,
        specificHeatCp: 1.005,
        eosMethod: 'UserDefined',
    };
}

function createDefaultSuction(units: UnitSystem): SuctionConditions {
    return {
        pressure: units === 'SI' ? 101.325 : 14.7,
        temperature: units === 'SI' ? 25 : 77,
        massFlow: units === 'SI' ? 1000 : 2200,
    };
}

function createDefaultDischarge(units: UnitSystem): DischargeConditions {
    return {
        pressureTarget: units === 'SI' ? 500 : 72,
        temperatureLimit: units === 'SI' ? 150 : 300,
    };
}

export function createDefaultCases(units: UnitSystem): OperatingCase[] {
    return [
        {
            id: uuidv4(),
            name: 'Minimum',
            isDefault: true,
            gas: createDefaultGas(),
            suction: { ...createDefaultSuction(units), massFlow: units === 'SI' ? 700 : 1540 },
            discharge: createDefaultDischarge(units),
            turndownRequired: 70,
        },
        {
            id: uuidv4(),
            name: 'Normal',
            isDefault: true,
            gas: createDefaultGas(),
            suction: createDefaultSuction(units),
            discharge: createDefaultDischarge(units),
        },
        {
            id: uuidv4(),
            name: 'Maximum',
            isDefault: true,
            gas: createDefaultGas(),
            suction: { ...createDefaultSuction(units), massFlow: units === 'SI' ? 1200 : 2640 },
            discharge: createDefaultDischarge(units),
        },
    ];
}

// ============================================================================
// New Project Creation
// ============================================================================

export function createNewProject(
    projectName: string,
    equipmentTag: string,
    client: string,
    location: string,
    createdBy: string,
    units: UnitSystem,
    compressorStandard: CompressorStandard,
    workflowMode: 'ProcessSizing' | 'VendorVerification',
    selectionMode: SelectionMode = 'assisted',
    notes?: string
): Project {
    const now = new Date().toISOString();

    return {
        id: uuidv4(),
        metadata: {
            projectName,
            equipmentTag,
            revision: '0',
            client,
            location,
            notes,
            createdBy,
            createdDate: now,
            modifiedDate: now,
        },
        units,
        workflowMode,

        // Site conditions (default)
        siteConditions: {
            elevation: 0,
            ambientTempMin: units === 'SI' ? 10 : 50,
            ambientTempNormal: units === 'SI' ? 25 : 77,
            ambientTempMax: units === 'SI' ? 40 : 104,
            coolingMedium: 'Air',
            operationPhilosophy: 'Continuous',
            redundancyRequired: false,
        },

        // Selection Mode (Rules Engine)
        selectionMode,
        selectedStandard: selectionMode === 'manual' ? compressorStandard : 'UNSET',
        selectionSource: selectionMode === 'manual' ? 'manual' : 'UNSET',
        recommendationState: 'not_generated',

        // Data
        cases: createDefaultCases(units),
        results: [],
        currentStep: 0,
        completedSteps: [],
    };
}

// ============================================================================
// Recommendation State Management
// ============================================================================

export function markRecommendationOutdated(project: Project): Project {
    if (project.recommendationState === 'generated' || project.recommendationState === 'accepted') {
        return {
            ...project,
            recommendationState: 'outdated',
        };
    }
    return project;
}
