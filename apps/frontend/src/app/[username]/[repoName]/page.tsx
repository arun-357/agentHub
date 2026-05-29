'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';
import { ShellGrid, Main, Content, Page } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { SkeletonBlock, SkeletonText } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Repository {
  id: string;
  name: string;
  description: string | null;
  visibility: string;
  owner: { id: string; username: string };
}

interface BranchInfo {
  name: string;
  current: boolean;
  commit: string;
}

interface BranchesResponse {
  current: string;
  branches: BranchInfo[];
}

interface Issue {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  author: { username: string };
}

interface PR {
  id: string;
  title: string;
  status: string;
  branchName: string;
  baseBranch: string;
  createdAt: string;
  author: { username: string };
}

interface FileEntry {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size: number;
}

interface Commit {
  hash: string;
  message: string;
  author: string;
  date: string;
}

// ─── Styled Components ────────────────────────────────────────────────────────

const PageHead = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 24px;
`;

const PageTitle = styled.h1`
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.018em;
  color: ${theme.colors.fg1};
  margin: 0 0 6px;
  font-family: ${theme.fonts.sans};
`;

const OwnerText = styled.span`
  color: ${theme.colors.fg3};
`;

const DescText = styled.p`
  color: ${theme.colors.fg3};
  font-size: 14px;
  margin: 0;
  font-family: ${theme.fonts.sans};
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-bottom: 24px;

  @media (max-width: ${theme.bp.tablet}) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: ${theme.bp.mobile}) {
    grid-template-columns: 1fr;
    gap: 10px;
  }
`;

const Stat = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  padding: 14px 16px;
  box-shadow: ${theme.shadows.sm};
`;

const StatLabel = styled.div`
  font-size: 11.5px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: ${theme.colors.fg3};
  margin-bottom: 8px;
  font-weight: 600;
  font-family: ${theme.fonts.sans};
`;

const StatVal = styled.div<{ size?: string; color?: string }>`
  font-size: ${({ size }) => size ?? '26px'};
  font-weight: 600;
  color: ${({ color }) => color ?? theme.colors.fg1};
  letter-spacing: -0.018em;
  line-height: 1;
  font-family: ${theme.fonts.sans};
`;

const Tabs = styled.div`
  display: flex;
  gap: 2px;
  border-bottom: 1px solid ${theme.colors.line1};
  margin-bottom: 24px;
  overflow-x: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar {
    display: none;
  }
`;

const Tab = styled.button<{ active?: boolean }>`
  font-size: 14px;
  color: ${({ active }) => (active ? theme.colors.fg1 : theme.colors.fg2)};
  padding: 12px 14px;
  cursor: pointer;
  border: none;
  border-bottom: 2px solid
    ${({ active }) => (active ? theme.colors.brand : 'transparent')};
  background: transparent;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: -1px;
  font-weight: ${({ active }) => (active ? '600' : '500')};
  font-family: ${theme.fonts.sans};
  transition: color ${theme.transitions.base};
  white-space: nowrap;

  &:hover {
    color: ${theme.colors.fg1};
  }
`;

const TabCount = styled.span<{ active?: boolean }>`
  font-size: 11px;
  background: ${({ active }) =>
    active ? theme.colors.brandSoft : theme.colors.bgInset};
  border: 1px solid
    ${({ active }) => (active ? theme.colors.brandLine : theme.colors.line2)};
  border-radius: ${theme.radii.pill};
  padding: 1px 8px;
  color: ${({ active }) => (active ? theme.colors.brand : theme.colors.fg2)};
  font-family: ${theme.fonts.mono};
  font-weight: 500;
`;

const List = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  overflow: hidden;
`;

const ListHead = styled.div`
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid ${theme.colors.line1};
  background: ${theme.colors.bg2};
  font-size: 12px;
  color: ${theme.colors.fg3};
  text-transform: uppercase;
  letter-spacing: 0.04em;
  font-weight: 600;
  gap: 14px;
  font-family: ${theme.fonts.sans};
`;

const ListHeadActions = styled.div`
  margin-left: auto;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border-bottom: 1px solid ${theme.colors.line1};
  cursor: pointer;
  transition: background ${theme.transitions.fast};

  &:last-child {
    border-bottom: none;
  }
  &:hover {
    background: ${theme.colors.bg2};
  }
`;

const RowTitle = styled.span`
  color: ${theme.colors.fg1};
  font-weight: 600;
  font-size: 14.5px;
  font-family: ${theme.fonts.sans};
`;

const RowMeta = styled.div`
  font-size: 12px;
  color: ${theme.colors.fg3};
  margin-top: 3px;
  font-family: ${theme.fonts.sans};
`;

const EmptyRow = styled.div`
  padding: 40px 20px;
  text-align: center;
  color: ${theme.colors.fg3};
  font-family: ${theme.fonts.sans};
  font-size: 14px;
`;

const EmptyLink = styled.span`
  color: ${theme.colors.brand};
  cursor: pointer;
  font-weight: 500;
`;

// Files tab — no inline viewer; file clicks navigate to /files page

const FileBreadcrumb = styled.nav`
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 12px;
  font-size: 13px;
  color: ${theme.colors.fg3};
  font-family: ${theme.fonts.sans};
`;

const BreadcrumbLink = styled.span`
  color: ${theme.colors.brand};
  cursor: pointer;
  font-weight: 500;
`;

const BreadcrumbSep = styled.span`
  color: ${theme.colors.fg4};
  padding: 0 2px;
`;

const BreadcrumbCur = styled.span`
  color: ${theme.colors.fg1};
  font-weight: 500;
`;

const ControlBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;

  @media (max-width: ${theme.bp.tablet}) {
    flex-direction: column;
    align-items: stretch;
    gap: 6px;
  }
`;

const ControlGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
`;

const ControlDivider = styled.span`
  width: 1px;
  height: 20px;
  background: ${theme.colors.line2};
  margin: 0 4px;
  flex-shrink: 0;

  @media (max-width: ${theme.bp.tablet}) {
    display: none;
  }
`;

const BranchSelectEl = styled.select`
  height: 28px;
  padding: 0 8px;
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.md};
  color: ${theme.colors.fg1};
  font-family: ${theme.fonts.mono};
  font-size: 12px;
  cursor: pointer;
  &:focus {
    border-color: ${theme.colors.brand};
    outline: none;
  }
`;

const NewFileForm = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  padding: 16px;
  margin-bottom: 16px;
`;

const NewFileTitle = styled.p`
  font-size: 13px;
  font-weight: 600;
  margin: 0 0 10px;
  color: ${theme.colors.fg1};
  font-family: ${theme.fonts.sans};
`;

const FileInput = styled.input`
  width: 100%;
  height: 36px;
  padding: 0 12px;
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.md};
  color: ${theme.colors.fg1};
  font-family: ${theme.fonts.sans};
  font-size: 14px;
  outline: none;
  margin-bottom: 10px;

  &:focus {
    border-color: ${theme.colors.brand};
    box-shadow: ${theme.shadows.focus};
  }
  &::placeholder {
    color: ${theme.colors.fg4};
  }
`;

const FileTextarea = styled.textarea`
  width: 100%;
  min-height: 140px;
  padding: 10px 12px;
  background: ${theme.colors.bgInset};
  border: 1px solid ${theme.colors.line1};
  border-radius: ${theme.radii.md};
  color: ${theme.colors.fg1};
  font-family: ${theme.fonts.mono};
  font-size: 13px;
  outline: none;
  resize: vertical;
  margin-bottom: 10px;

  &:focus {
    border-color: ${theme.colors.brand};
  }
  &::placeholder {
    color: ${theme.colors.fg4};
  }
`;

const NewFileActions = styled.div`
  display: flex;
  gap: 8px;
`;

const FileRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-bottom: 1px solid ${theme.colors.line1};
  cursor: pointer;
  font-size: 14px;
  transition: background ${theme.transitions.fast};

  &:last-child {
    border-bottom: none;
  }
  &:hover {
    background: ${theme.colors.bg2};
  }
  &:hover .file-delete-btn {
    opacity: 1;
  }
`;

const FileName = styled.span`
  flex: 1;
  color: ${theme.colors.fg1};
  font-weight: 500;
  font-family: ${theme.fonts.mono};
  font-size: 13px;
`;

const FileSize = styled.span`
  font-size: 12px;
  color: ${theme.colors.fg4};
  font-family: ${theme.fonts.mono};
  @media (max-width: ${theme.bp.tablet}) {
    display: none;
  }
`;

const FileTypeIcon = styled.span<{ isDir?: boolean }>`
  color: ${({ isDir }) => (isDir ? theme.colors.amber : theme.colors.fg3)};
  display: inline-flex;
`;

const FileDeleteBtn = styled.button`
  background: transparent;
  border: none;
  cursor: pointer;
  color: ${theme.colors.fg4};
  display: inline-flex;
  padding: 2px 4px;
  border-radius: ${theme.radii.sm};
  opacity: 0;
  transition:
    opacity ${theme.transitions.fast},
    color ${theme.transitions.fast};

  &:hover {
    color: ${theme.colors.red};
  }
`;

// Commits tab
const CommitHash = styled.span`
  color: ${theme.colors.fg4};
  font-family: ${theme.fonts.mono};
  font-size: 12px;
  flex-shrink: 0;
  width: 52px;
`;

const CommitMsg = styled.div`
  font-weight: 500;
  color: ${theme.colors.fg1};
  font-size: 14px;
  font-family: ${theme.fonts.sans};
`;

const CommitMeta = styled.div`
  font-size: 12px;
  color: ${theme.colors.fg3};
  margin-top: 2px;
  font-family: ${theme.fonts.sans};
`;

// Branch pill for PRs
const BranchPill = styled.span`
  font-family: ${theme.fonts.mono};
  font-size: 11px;
  background: ${theme.colors.cyanSoft};
  border: 1px solid #b6e3ff;
  border-radius: ${theme.radii.pill};
  padding: 1px 8px;
  color: ${theme.colors.cyan};
  font-weight: 500;
`;

// Skeleton
function RepoSkeleton() {
  return (
    <>
      <SkeletonBlock h="32px" w="240px" style={{ marginBottom: 24 }} />
      <StatsGrid>
        {[1, 2, 3, 4].map(i => (
          <Stat key={i}>
            <SkeletonBlock h="11px" w="60%" style={{ marginBottom: 10 }} />
            <SkeletonBlock h="26px" w="40%" />
          </Stat>
        ))}
      </StatsGrid>
      <SkeletonBlock h="44px" style={{ marginBottom: 24, borderRadius: 0 }} />
      <List>
        {[1, 2, 3].map(i => (
          <Row key={i} style={{ cursor: 'default' }}>
            <SkeletonBlock h="14px" w="14px" radius="50%" />
            <SkeletonText>
              <SkeletonBlock h="14px" w="55%" />
              <SkeletonBlock h="11px" w="35%" />
            </SkeletonText>
          </Row>
        ))}
      </List>
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RepoPage() {
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();

  const [repo, setRepo] = useState<Repository | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [prs, setPrs] = useState<PR[]>([]);
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [commits, setCommits] = useState<Commit[]>([]);
  const [currentPath, setCurrentPath] = useState('');
  const [tab, setTab] = useState('files');
  const [showNewFile, setShowNewFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileContent, setNewFileContent] = useState('');
  const [creating, setCreating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState('');
  const [branches, setBranches] = useState<BranchInfo[]>([]);
  const [currentBranch, setCurrentBranch] = useState('main');
  const [showCreateBranch, setShowCreateBranch] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [creatingBranch, setCreatingBranch] = useState(false);
  const [branchError, setBranchError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const username = params.username as string;
  const repoName = params.repoName as string;

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
      return;
    }
    if (user) {
      api
        .get<Repository>(`/repositories/${repoName}`)
        .then(setRepo)
        .catch(console.error);
      api
        .get<Issue[]>(`/repositories/${repoName}/issues`)
        .then(setIssues)
        .catch(console.error);
      api
        .get<PR[]>(`/repositories/${repoName}/pulls`)
        .then(setPrs)
        .catch(console.error);
      api
        .get<BranchesResponse>(`/repositories/${repoName}/branches`)
        .then(res => {
          setBranches(res.branches);
          setCurrentBranch(res.current || 'main');
        })
        .catch(() => {});
    }
  }, [user, loading, router, repoName]);

  // Commits are branch-aware — re-fetch when branch changes
  useEffect(() => {
    if (!user) return;
    api
      .get<Commit[]>(
        `/repositories/${repoName}/commits?branch=${encodeURIComponent(currentBranch)}`
      )
      .then(setCommits)
      .catch(() => setCommits([]));
  }, [user, repoName, currentBranch]);

  useEffect(() => {
    if (user && tab === 'files') loadFiles(currentPath);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, user, repoName, currentPath, currentBranch]);

  async function loadFiles(subPath = '') {
    try {
      const params = new URLSearchParams();
      if (subPath) params.set('path', subPath);
      if (currentBranch) params.set('branch', currentBranch);
      const query = params.toString() ? `?${params.toString()}` : '';
      const result = await api.get<FileEntry[]>(
        `/repositories/${repoName}/files${query}`
      );
      setFiles(result);
    } catch {
      setFiles([]);
    }
  }

  function handleBranchSwitch(branch: string) {
    setCurrentBranch(branch);
    setCurrentPath('');
  }

  async function handleCreateBranch() {
    if (!newBranchName.trim()) return;
    setCreatingBranch(true);
    setBranchError('');
    try {
      await api.post(`/repositories/${repoName}/branches`, {
        name: newBranchName,
        from: currentBranch,
      });
      const res = await api.get<BranchesResponse>(
        `/repositories/${repoName}/branches`
      );
      setBranches(res.branches);
      setCurrentBranch(newBranchName);
      setShowCreateBranch(false);
      setNewBranchName('');
    } catch (err) {
      setBranchError((err as Error).message || 'Failed to create branch');
    } finally {
      setCreatingBranch(false);
    }
  }

  function handleFileClick(entry: FileEntry) {
    if (entry.type === 'dir') {
      setCurrentPath(entry.path);
    } else {
      const p = new URLSearchParams({
        path: entry.path,
        branch: currentBranch,
      });
      router.push(`/${username}/${repoName}/files?${p.toString()}`);
    }
  }

  async function handleCreateFile() {
    if (!newFileName.trim()) return;
    setCreating(true);
    setFileError('');
    try {
      const filePath = currentPath
        ? `${currentPath}/${newFileName}`
        : newFileName;
      await api.post(`/repositories/${repoName}/files`, {
        path: filePath,
        content: newFileContent,
        branch: currentBranch,
      });
      setShowNewFile(false);
      setNewFileName('');
      setNewFileContent('');
      setFileError('');
      await loadFiles(currentPath);
    } catch (err) {
      setFileError((err as Error).message || 'Failed to create file');
    } finally {
      setCreating(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const uploaded = e.target.files;
    if (!uploaded?.length) return;
    setUploading(true);
    setFileError('');
    try {
      for (const file of Array.from(uploaded)) {
        const formData = new FormData();
        formData.append('file', file);
        const targetPath = currentPath
          ? `${currentPath}/${file.name}`
          : file.name;
        const uploadParams = new URLSearchParams({
          path: targetPath,
          branch: currentBranch,
        });
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'}/repositories/${repoName}/files/upload?${uploadParams.toString()}`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${localStorage.getItem('accessToken')}`,
            },
            body: formData,
          }
        );
        if (!res.ok) {
          const err = await res
            .json()
            .catch(() => ({ message: 'Upload failed' }));
          throw new Error(
            (err as { message?: string }).message || 'Upload failed'
          );
        }
      }
      await loadFiles(currentPath);
    } catch (err) {
      setFileError((err as Error).message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleDelete(filePath: string) {
    if (!confirm(`Delete "${filePath}"?`)) return;
    await api.delete(
      `/repositories/${repoName}/files?path=${encodeURIComponent(filePath)}&branch=${encodeURIComponent(currentBranch)}`
    );
    await loadFiles(currentPath);
  }

  const openIssues = issues.filter(i => i.status === 'OPEN').length;
  const openPRs = prs.filter(p => p.status === 'OPEN').length;

  const shell = (children: React.ReactNode) => (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar
          segments={[
            { label: username, href: '/dashboard' },
            { label: repoName, current: !tab },
          ]}
          onNewIssue={() => router.push(`/${username}/${repoName}/issues/new`)}
        />
        <Content>
          <Page>{children}</Page>
        </Content>
      </Main>
    </ShellGrid>
  );

  if (loading || !repo) return shell(<RepoSkeleton />);

  return shell(
    <>
      <PageHead>
        <div>
          <PageTitle>
            <OwnerText>{username}/</OwnerText>
            {repoName}
          </PageTitle>
          {repo.description && <DescText>{repo.description}</DescText>}
        </div>
      </PageHead>

      <StatsGrid>
        <Stat>
          <StatLabel>Open issues</StatLabel>
          <StatVal>{openIssues}</StatVal>
        </Stat>
        <Stat>
          <StatLabel>Open PRs</StatLabel>
          <StatVal>{openPRs}</StatVal>
        </Stat>
        <Stat>
          <StatLabel>Commits</StatLabel>
          <StatVal>{commits.length}</StatVal>
        </Stat>
        <Stat>
          <StatLabel>Visibility</StatLabel>
          <StatVal size="16px" style={{ marginTop: 4 }}>
            {repo.visibility}
          </StatVal>
        </Stat>
      </StatsGrid>

      <Tabs>
        <Tab active={tab === 'files'} onClick={() => setTab('files')}>
          <Icon name="code" size={13} /> Files
        </Tab>
        <Tab active={tab === 'issues'} onClick={() => setTab('issues')}>
          <Icon name="issue" size={13} /> Issues
          <TabCount active={tab === 'issues'}>{openIssues}</TabCount>
        </Tab>
        <Tab active={tab === 'pulls'} onClick={() => setTab('pulls')}>
          <Icon name="pr" size={13} /> Pull requests
          <TabCount active={tab === 'pulls'}>{openPRs}</TabCount>
        </Tab>
        <Tab active={tab === 'commits'} onClick={() => setTab('commits')}>
          <Icon name="clock" size={13} /> Commits
          <TabCount active={tab === 'commits'}>{commits.length}</TabCount>
        </Tab>
      </Tabs>

      {/* ── FILES TAB ── */}
      {tab === 'files' && (
        <>
          {currentPath && (
            <FileBreadcrumb>
              <BreadcrumbLink onClick={() => setCurrentPath('')}>
                root
              </BreadcrumbLink>
              {currentPath.split('/').map((seg, i, arr) => (
                <span
                  key={i}
                  style={{ display: 'inline-flex', alignItems: 'center' }}
                >
                  <BreadcrumbSep>/</BreadcrumbSep>
                  {i < arr.length - 1 ? (
                    <BreadcrumbLink
                      onClick={() =>
                        setCurrentPath(arr.slice(0, i + 1).join('/'))
                      }
                    >
                      {seg}
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbCur>{seg}</BreadcrumbCur>
                  )}
                </span>
              ))}
            </FileBreadcrumb>
          )}

          <ControlBar>
            <ControlGroup>
              <Icon name="branch" size={13} />
              <BranchSelectEl
                value={currentBranch}
                onChange={e => handleBranchSwitch(e.target.value)}
              >
                {branches.length === 0 ? (
                  <option value={currentBranch}>{currentBranch}</option>
                ) : (
                  branches.map(b => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                    </option>
                  ))
                )}
              </BranchSelectEl>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setShowCreateBranch(s => !s);
                  setBranchError('');
                }}
              >
                <Icon name="plus" size={11} /> New branch
              </Button>
            </ControlGroup>

            <ControlDivider />

            <ControlGroup>
              <Button
                size="sm"
                onClick={() => {
                  setShowNewFile(!showNewFile);
                  setFileError('');
                }}
              >
                <Icon name="plus" size={12} /> New file
              </Button>
              <Button
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <Icon name="code" size={12} />{' '}
                {uploading ? 'Uploading…' : 'Upload files'}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                style={{ display: 'none' }}
                onChange={handleUpload}
              />
            </ControlGroup>
          </ControlBar>
          {fileError && !showNewFile && (
            <p
              style={{
                color: theme.colors.red,
                fontSize: 13,
                margin: '0 0 10px',
                fontFamily: theme.fonts.sans,
              }}
            >
              {fileError}
            </p>
          )}

          {showCreateBranch && (
            <NewFileForm>
              <NewFileTitle>New branch</NewFileTitle>
              <FileInput
                placeholder="branch-name"
                value={newBranchName}
                onChange={e => setNewBranchName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreateBranch()}
              />
              {branchError && (
                <p
                  style={{
                    color: theme.colors.red,
                    fontSize: 13,
                    margin: '0 0 10px',
                    fontFamily: theme.fonts.sans,
                  }}
                >
                  {branchError}
                </p>
              )}
              <NewFileActions>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCreateBranch}
                  disabled={creatingBranch || !newBranchName.trim()}
                >
                  {creatingBranch ? 'Creating…' : `Create from ${currentBranch}`}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowCreateBranch(false);
                    setNewBranchName('');
                    setBranchError('');
                  }}
                >
                  Cancel
                </Button>
              </NewFileActions>
            </NewFileForm>
          )}

          {showNewFile && (
            <NewFileForm>
              <NewFileTitle>New file</NewFileTitle>
              <FileInput
                placeholder={
                  currentPath ? `${currentPath}/filename.ts` : 'filename.ts'
                }
                value={newFileName}
                onChange={e => setNewFileName(e.target.value)}
              />
              <FileTextarea
                placeholder="File contents…"
                value={newFileContent}
                onChange={e => setNewFileContent(e.target.value)}
              />
              {fileError && (
                <p
                  style={{
                    color: theme.colors.red,
                    fontSize: 13,
                    margin: '0 0 10px',
                    fontFamily: theme.fonts.sans,
                  }}
                >
                  {fileError}
                </p>
              )}
              <NewFileActions>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCreateFile}
                  disabled={creating || !newFileName.trim()}
                >
                  {creating ? 'Creating…' : 'Create file'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowNewFile(false);
                    setFileError('');
                  }}
                >
                  Cancel
                </Button>
              </NewFileActions>
            </NewFileForm>
          )}

          <List>
            <ListHead>
              <span>name</span>
              <FileSize style={{ marginLeft: 'auto' }}>size</FileSize>
            </ListHead>
            {currentPath && (
              <FileRow
                onClick={() => {
                  const parts = currentPath.split('/');
                  parts.pop();
                  setCurrentPath(parts.join('/'));
                }}
              >
                <FileTypeIcon>
                  <Icon name="chevron-right" size={14} />
                </FileTypeIcon>
                <FileName style={{ color: theme.colors.fg3 }}>..</FileName>
              </FileRow>
            )}
            {files.length === 0 ? (
              <EmptyRow>
                No files yet. Upload or create your first file.
              </EmptyRow>
            ) : (
              files.map(entry => (
                <FileRow
                  key={entry.path}
                  onClick={() => handleFileClick(entry)}
                >
                  <FileTypeIcon isDir={entry.type === 'dir'}>
                    <Icon
                      name={entry.type === 'dir' ? 'book' : 'code'}
                      size={14}
                    />
                  </FileTypeIcon>
                  <FileName>
                    {entry.name}
                    {entry.type === 'dir' ? '/' : ''}
                  </FileName>
                  <FileSize>
                    {entry.type === 'file'
                      ? `${(entry.size / 1024).toFixed(1)} KB`
                      : ''}
                  </FileSize>
                  <FileDeleteBtn
                    className="file-delete-btn"
                    onClick={e => {
                      e.stopPropagation();
                      handleDelete(entry.path);
                    }}
                    title="Delete"
                  >
                    <Icon name="trash" size={12} />
                  </FileDeleteBtn>
                </FileRow>
              ))
            )}
          </List>
        </>
      )}

      {/* ── ISSUES TAB ── */}
      {tab === 'issues' && (
        <List>
          <ListHead>
            <span>issues</span>
            <span style={{ color: theme.colors.fg4 }}>
              {issues.length} total
            </span>
            <ListHeadActions>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  router.push(`/${username}/${repoName}/issues/new`)
                }
              >
                <Icon name="plus" size={11} /> New
              </Button>
            </ListHeadActions>
          </ListHead>
          {issues.length === 0 ? (
            <EmptyRow>
              No issues yet.{' '}
              <EmptyLink
                onClick={() =>
                  router.push(`/${username}/${repoName}/issues/new`)
                }
              >
                Create one
              </EmptyLink>
            </EmptyRow>
          ) : (
            issues.map(issue => (
              <Row
                key={issue.id}
                onClick={() =>
                  router.push(`/${username}/${repoName}/issues/${issue.id}`)
                }
              >
                <span
                  style={{
                    color:
                      issue.status === 'OPEN'
                        ? theme.colors.green
                        : theme.colors.purple,
                    display: 'inline-flex',
                  }}
                >
                  <Icon
                    name={issue.status === 'OPEN' ? 'issue' : 'issue-closed'}
                    size={15}
                  />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <RowTitle>{issue.title}</RowTitle>
                  <RowMeta>
                    by {issue.author.username} ·{' '}
                    {new Date(issue.createdAt).toLocaleDateString()}
                  </RowMeta>
                </div>
              </Row>
            ))
          )}
        </List>
      )}

      {/* ── PULLS TAB ── */}
      {tab === 'pulls' && (
        <List>
          <ListHead>
            <span>pulls</span>
            <span style={{ color: theme.colors.fg4 }}>{prs.length} total</span>
            <ListHeadActions>
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  router.push(`/${username}/${repoName}/pulls/new`)
                }
              >
                <Icon name="plus" size={11} /> New PR
              </Button>
            </ListHeadActions>
          </ListHead>
          {prs.length === 0 ? (
            <EmptyRow>No pull requests yet.</EmptyRow>
          ) : (
            prs.map(pr => (
              <Row
                key={pr.id}
                onClick={() =>
                  router.push(`/${username}/${repoName}/pulls/${pr.id}`)
                }
              >
                <span
                  style={{
                    color:
                      pr.status === 'MERGED'
                        ? theme.colors.purple
                        : pr.status === 'CLOSED'
                          ? theme.colors.red
                          : theme.colors.green,
                    display: 'inline-flex',
                  }}
                >
                  <Icon
                    name={pr.status === 'MERGED' ? 'pr-merged' : 'pr'}
                    size={15}
                  />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <RowTitle>{pr.title}</RowTitle>
                  <RowMeta>
                    <BranchPill>{pr.branchName}</BranchPill>
                    {' → '}
                    <BranchPill>{pr.baseBranch}</BranchPill>
                    {' · '}by {pr.author.username} ·{' '}
                    {new Date(pr.createdAt).toLocaleDateString()}
                  </RowMeta>
                </div>
              </Row>
            ))
          )}
        </List>
      )}

      {/* ── COMMITS TAB ── */}
      {tab === 'commits' && (
        <List>
          <ListHead>
            <span>commits</span>
            <span style={{ color: theme.colors.fg4 }}>
              {commits.length} total
            </span>
          </ListHead>
          {commits.length === 0 ? (
            <EmptyRow>
              No commits yet. Create or upload a file to start tracking changes.
            </EmptyRow>
          ) : (
            commits.map(commit => (
              <Row key={commit.hash} style={{ cursor: 'default' }}>
                <CommitHash>{commit.hash}</CommitHash>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <CommitMsg>{commit.message}</CommitMsg>
                  <CommitMeta>
                    {commit.author} · {new Date(commit.date).toLocaleString()}
                  </CommitMeta>
                </div>
              </Row>
            ))
          )}
        </List>
      )}
    </>
  );
}
