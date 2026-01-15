'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import Header from '@/components/ui/Header';
import WizardStepper from '@/components/wizard/WizardStepper';
import { getProject, saveProject } from '@/lib/storage';
import { Project } from '@/types';

// Compressor Step Components
import Step0Init from '@/components/wizard/steps/Step0Init';
import Step1Service from '@/components/wizard/steps/Step1Service';
import Step2GasProperties from '@/components/wizard/steps/Step2GasProperties';
import Step3PressureLoss from '@/components/wizard/steps/Step3PressureLoss';
import Step4CompressionPerf from '@/components/wizard/steps/Step4CompressionPerf';
import Step5TypeRecommendation from '@/components/wizard/steps/Step5TypeRecommendation';
import Step6Sizing from '@/components/wizard/steps/Step6Sizing';
import Step7Operability from '@/components/wizard/steps/Step7Operability';
import Step8Mechanical from '@/components/wizard/steps/Step8Mechanical';
import Step9Auxiliaries from '@/components/wizard/steps/Step9Auxiliaries';
import Step10Driver from '@/components/wizard/steps/Step10Driver';
import Step11Results from '@/components/wizard/steps/Step11Results';

export default function ProjectWizardPage() {
    const params = useParams();
    const searchParams = useSearchParams();
    const router = useRouter();

    const projectId = params.id as string;
    const stepParam = searchParams.get('step');
    const currentStep = stepParam ? parseInt(stepParam, 10) : 0;

    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadedProject = getProject(projectId);
        if (loadedProject) {
            setProject(loadedProject);
        } else {
            router.push('/compcalc');
        }
        setLoading(false);
    }, [projectId, router]);

    const updateProject = (updates: Partial<Project>) => {
        setProject(currentProject => {
            if (!currentProject) return currentProject;

            const updatedProject = { ...currentProject, ...updates };
            saveProject(updatedProject);
            console.log('Project updated:', Object.keys(updates), 'selectedStandard:', updatedProject.selectedStandard);
            return updatedProject;
        });
    };

    const goToStep = (step: number) => {
        router.push(`/compcalc/project/${projectId}?step=${step}`);
    };

    const markStepComplete = (step: number) => {
        if (!project) return;

        const completedSteps = project.completedSteps.includes(step)
            ? project.completedSteps
            : [...project.completedSteps, step];

        updateProject({ completedSteps, currentStep: step });
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-gray-500">Memuat proyek...</div>
            </div>
        );
    }

    if (!project) {
        return null;
    }

    const renderStep = () => {
        const commonProps = {
            project,
            updateProject,
            goToStep,
            markStepComplete,
        };

        switch (currentStep) {
            case 0:
                return <Step0Init {...commonProps} />;
            case 1:
                return <Step1Service {...commonProps} />;
            case 2:
                return <Step2GasProperties {...commonProps} />;
            case 3:
                return <Step3PressureLoss {...commonProps} />;
            case 4:
                return <Step4CompressionPerf {...commonProps} />;
            case 5:
                return <Step5TypeRecommendation {...commonProps} />;
            case 6:
                return <Step6Sizing {...commonProps} />;
            case 7:
                return <Step7Operability {...commonProps} />;
            case 8:
                return <Step8Mechanical {...commonProps} />;
            case 9:
                return <Step9Auxiliaries {...commonProps} />;
            case 10:
                return <Step10Driver {...commonProps} />;
            case 11:
                return <Step11Results {...commonProps} />;
            default:
                return <Step0Init {...commonProps} />;
        }
    };

    // Get display standard
    const displayStandard = project.selectedStandard !== 'UNSET'
        ? (project.selectedStandard as string).replace('API', 'API ')
        : 'API 617';

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <Header />

            <div className="flex-1 flex">
                {/* Sidebar Stepper */}
                <WizardStepper
                    projectId={projectId}
                    currentStep={currentStep}
                    completedSteps={project.completedSteps}
                />

                {/* Main Content */}
                <main className="flex-1 overflow-y-auto">
                    <div className="max-w-4xl mx-auto px-6 py-8">
                        {/* Project Info Bar */}
                        <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="font-semibold text-gray-900">{project.metadata.projectName}</h2>
                                <p className="text-sm text-gray-500">
                                    {project.metadata.equipmentTag} • {displayStandard} • {project.units}
                                    {project.selectionSource === 'override' && (
                                        <span className="ml-2 text-re-orange">(Override)</span>
                                    )}
                                </p>
                            </div>
                            <div className="text-right">
                                <div className="text-sm text-gray-500">
                                    Terakhir diubah: {new Date(project.metadata.modifiedDate).toLocaleDateString('id-ID')}
                                </div>
                                {project.recommendationState && project.recommendationState !== 'not_generated' && (
                                    <div className={`text-xs mt-1 ${project.recommendationState === 'accepted' ? 'text-re-green' :
                                        project.recommendationState === 'overridden' ? 'text-re-orange' :
                                            'text-gray-500'
                                        }`}>
                                        {project.recommendationState === 'accepted' ? '✓ Rekomendasi diterima' :
                                            project.recommendationState === 'overridden' ? '⚡ Override' :
                                                project.recommendationState === 'outdated' ? '⚠ Rekomendasi outdated' : ''}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Step Content */}
                        {renderStep()}
                    </div>
                </main>
            </div>
        </div>
    );
}
