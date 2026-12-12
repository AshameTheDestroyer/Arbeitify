import { ProjectBoardView } from "@features/tasks/views/ProjectBoardView";

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
    const { projectId } = await params;
    return <ProjectBoardView projectId={projectId} />;
}
