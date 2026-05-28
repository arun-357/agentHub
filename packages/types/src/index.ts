// Shared response interfaces used by the frontend.
// Enums are intentionally kept here as string unions so the frontend
// does not need to import from the Prisma-generated client.

export type RepositoryVisibility = 'PUBLIC' | 'PRIVATE';

export type IssueStatus = 'OPEN' | 'IN_PROGRESS' | 'CLOSED';

export type PRStatus = 'OPEN' | 'MERGED' | 'CLOSED';

export type AgentJobStatus =
  | 'PENDING'
  | 'PLANNING'
  | 'AWAITING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'EXECUTING'
  | 'COMPLETED'
  | 'FAILED';

export type AgentEventType =
  | 'STARTED'
  | 'READING_CONTEXT'
  | 'PLAN_GENERATED'
  | 'APPROVAL_REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'BRANCH_CREATED'
  | 'FILE_MODIFIED'
  | 'TESTS_RUN'
  | 'PR_CREATED'
  | 'COMPLETED'
  | 'FAILED';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}

export interface RepositoryResponse {
  id: string;
  name: string;
  description: string | null;
  visibility: RepositoryVisibility;
  owner: UserProfile;
  createdAt: string;
}

export interface IssueResponse {
  id: string;
  title: string;
  body: string | null;
  status: IssueStatus;
  repositoryId: string;
  author: UserProfile;
  createdAt: string;
  updatedAt: string;
}

export interface PRResponse {
  id: string;
  title: string;
  body: string | null;
  status: PRStatus;
  branchName: string;
  repositoryId: string;
  author: UserProfile;
  createdAt: string;
  updatedAt: string;
}

export interface AgentPlan {
  steps: string[];
  risks: string[];
  filesInvolved: string[];
  estimatedChanges: string;
}

export interface AgentJobResponse {
  id: string;
  issueId: string;
  status: AgentJobStatus;
  plan: AgentPlan | null;
  createdAt: string;
  updatedAt: string;
}

export interface AgentEventResponse {
  id: string;
  jobId: string;
  type: AgentEventType;
  payload: Record<string, unknown>;
  createdAt: string;
}
