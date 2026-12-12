import { EpicsSprintsView } from "@features/projects/views/EpicsSprintsView";

export default async function ProjectPlanningPage({ params }: { params: Promise<{ projectId: string }> }) {
    const { projectId } = await params;
    return <EpicsSprintsView projectId={projectId} />;
}
