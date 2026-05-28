// Enums

export enum RepositoryVisibility {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE',
}

export enum IssueStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  CLOSED = 'CLOSED',
}

export enum PRStatus {
  OPEN = 'OPEN',
  MERGED = 'MERGED',
  CLOSED = 'CLOSED',
}

export enum AgentJobStatus {
  PENDING = 'PENDING',
  PLANNING = 'PLANNING',
  AWAITING_APPROVAL = 'AWAITING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  EXECUTING = 'EXECUTING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum AgentEventType {
  STARTED = 'STARTED',
  READING_CONTEXT = 'READING_CONTEXT',
  PLAN_GENERATED = 'PLAN_GENERATED',
  APPROVAL_REQUESTED = 'APPROVAL_REQUESTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  BRANCH_CREATED = 'BRANCH_CREATED',
  FILE_MODIFIED = 'FILE_MODIFIED',
  TESTS_RUN = 'TESTS_RUN',
  PR_CREATED = 'PR_CREATED',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

// User

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
}

// Auth

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}

// Repository

export interface RepositoryResponse {
  id: string;
  name: string;
  description: string | null;
  visibility: RepositoryVisibility;
  owner: UserProfile;
  createdAt: string;
}

// Issue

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

// ─── Pull Request ─────────────────────────────────────────────────────────────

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

// Agent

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
