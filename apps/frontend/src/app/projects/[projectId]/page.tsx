import { Suspense } from "react";
import { ProjectBoardView } from "@features/tasks/views/ProjectBoardView";

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
    const { projectId } = await params;
    return (
        <Suspense fallback={null}>
            <ProjectBoardView projectId={projectId} />
        </Suspense>
    );
}
