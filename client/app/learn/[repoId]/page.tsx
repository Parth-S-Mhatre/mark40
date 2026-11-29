"use client";

import { use } from "react";

import { LearningProjectView } from "@/components/learning/learning-project-view";

export default function LearningProjectPage({ params }: { params: Promise<{ repoId: string }> }) {
  const { repoId } = use(params);
  return <LearningProjectView repoId={repoId} />;
}
