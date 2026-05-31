'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';
import { ShellGrid, Main } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { SkeletonBlock } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface FileEntry {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size: number;
}

interface TreeNode extends FileEntry {
  expanded?: boolean;
  children?: TreeNode[];
  loaded?: boolean;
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

// ─── Styled Components ────────────────────────────────────────────────────────

const FileBrowserShell = styled.div`
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  min-width: 0;
`;

const FileBrowserGrid = styled.div`
  display: grid;
  grid-template-columns: 240px 1fr;
  flex: 1;
  overflow: hidden;

  @media (max-width: ${theme.bp.tablet}) {
    grid-template-columns: 1fr;
  }
`;

const TreePanel = styled.div`
  border-right: 1px solid ${theme.colors.line1};
  background: ${theme.colors.bg1};
  display: flex;
  flex-direction: column;
  overflow: hidden;

  @media (max-width: ${theme.bp.tablet}) {
    display: none;
  }
`;

const TreeBranchBar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid ${theme.colors.line1};
  flex-shrink: 0;
`;

const BranchSelectEl = styled.select`
  height: 26px;
  padding: 0 6px;
  flex: 1;
  min-width: 0;
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.md};
  color: ${theme.colors.fg1};
  font-family: ${theme.fonts.mono};
  font-size: 12px;
  cursor: pointer;
  &:focus { border-color: ${theme.colors.brand}; outline: none; }
`;

const TreeScroll = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
`;

const TreeItemRow = styled.div<{ depth?: number; selected?: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px 5px ${({ depth }) => 12 + (depth || 0) * 14}px;
  cursor: pointer;
  font-size: 13px;
  font-family: ${theme.fonts.mono};
  color: ${theme.colors.fg1};
  background: ${({ selected }) => selected ? theme.colors.brandSoft : 'transparent'};
  border-left: 2px solid ${({ selected }) => selected ? theme.colors.brand : 'transparent'};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  &:hover {
    background: ${({ selected }) => selected ? theme.colors.brandSoft : theme.colors.bg2};
  }
`;

const TreeIcon = styled.span<{ isDir?: boolean }>`
  color: ${({ isDir }) => isDir ? theme.colors.amber : theme.colors.fg3};
  display: inline-flex;
  flex-shrink: 0;
`;

const TreeLabel = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
`;

const ContentPanel = styled.div`
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: ${theme.colors.bgInset};
`;

const ContentHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 20px;
  background: ${theme.colors.bg2};
  border-bottom: 1px solid ${theme.colors.line1};
  flex-shrink: 0;
`;

const ContentPath = styled.span`
  font-size: 13px;
  font-family: ${theme.fonts.mono};
  color: ${theme.colors.fg2};
  font-weight: 500;
`;

const ContentCode = styled.pre`
  margin: 0;
  padding: 20px;
  font-family: ${theme.fonts.mono};
  font-size: 13px;
  line-height: 1.65;
  color: ${theme.colors.fg1};
  white-space: pre-wrap;
  word-break: break-word;
  overflow-y: auto;
  flex: 1;
`;

const ShikiWrap = styled.div`
  flex: 1;
  overflow: auto;

  pre {
    margin: 0;
    padding: 20px;
    font-family: ${theme.fonts.mono} !important;
    font-size: 13px;
    line-height: 1.65;
    background: transparent !important;
    overflow: visible;
  }
`;

function detectLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() ?? '';
  const map: Record<string, string> = {
    ts: 'typescript', tsx: 'tsx', js: 'javascript', jsx: 'jsx',
    json: 'json', md: 'markdown', css: 'css', html: 'html',
    py: 'python', sh: 'bash', yaml: 'yaml', yml: 'yaml',
    prisma: 'prisma', sql: 'sql', txt: 'text',
  };
  return map[ext] ?? 'text';
}

const EmptyContent = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: ${theme.fonts.sans};
  font-size: 14px;
  color: ${theme.colors.fg3};
  flex-direction: column;
  gap: 10px;
`;

// ─── Tree node update helpers ─────────────────────────────────────────────────

function updateNode(
  nodes: TreeNode[],
  targetPath: string,
  updater: (n: TreeNode) => TreeNode,
): TreeNode[] {
  return nodes.map(n => {
    if (n.path === targetPath) return updater(n);
    if (n.children) return { ...n, children: updateNode(n.children, targetPath, updater) };
    return n;
  });
}

// ─── TreeNodeComponent ────────────────────────────────────────────────────────

function TreeNodeComponent({
  node,
  depth,
  selectedPath,
  onFileClick,
  onDirToggle,
}: {
  node: TreeNode;
  depth: number;
  selectedPath: string;
  onFileClick: (node: TreeNode) => void;
  onDirToggle: (node: TreeNode) => void;
}) {
  const isDir = node.type === 'dir';
  return (
    <>
      <TreeItemRow
        depth={depth}
        selected={selectedPath === node.path}
        onClick={() => isDir ? onDirToggle(node) : onFileClick(node)}
      >
        {isDir ? (
          <TreeIcon isDir>
            <Icon name={node.expanded ? 'chevron-down' : 'chevron-right'} size={12} />
          </TreeIcon>
        ) : (
          <TreeIcon>
            <Icon name="code" size={12} />
          </TreeIcon>
        )}
        <TreeLabel>{node.name}{isDir ? '/' : ''}</TreeLabel>
      </TreeItemRow>
      {isDir && node.expanded && node.children && node.children.map(child => (
        <TreeNodeComponent
          key={child.path}
          node={child}
          depth={depth + 1}
          selectedPath={selectedPath}
          onFileClick={onFileClick}
          onDirToggle={onDirToggle}
        />
      ))}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FilesPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();

  const username = params.username as string;
  const repoName = params.repoName as string;

  const [branch, setBranch] = useState(searchParams.get('branch') || 'main');
  const [selectedPath, setSelectedPath] = useState(searchParams.get('path') || '');
  const [fileContent, setFileContent] = useState<string | null>(null);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [contentLoading, setContentLoading] = useState(false);
  const [treeNodes, setTreeNodes] = useState<TreeNode[]>([]);
  const [branches, setBranches] = useState<BranchInfo[]>([]);
  const [treeLoading, setTreeLoading] = useState(true);

  const loadTree = useCallback(async (dirPath: string, br: string): Promise<TreeNode[]> => {
    const p = new URLSearchParams({ branch: br });
    if (dirPath) p.set('path', dirPath);
    const entries = await api.get<FileEntry[]>(`/repositories/${repoName}/files?${p.toString()}`);
    return entries.map(e => ({ ...e, expanded: false, children: undefined, loaded: false }));
  }, [repoName]);

  const loadFileContent = useCallback(async (filePath: string, br: string) => {
    setContentLoading(true);
    try {
      const p = new URLSearchParams({ path: filePath, branch: br });
      const res = await api.get<{ path: string; content: string }>(
        `/repositories/${repoName}/files/content?${p.toString()}`
      );
      setFileContent(res.content);
    } catch {
      setFileContent('(binary or unreadable file)');
    } finally {
      setContentLoading(false);
    }
  }, [repoName]);

  useEffect(() => {
    if (!loading && !user) { router.push('/login'); return; }
    if (!user) return;

    api.get<BranchesResponse>(`/repositories/${repoName}/branches`)
      .then(res => setBranches(res.branches))
      .catch(() => {});

    loadTree('', branch)
      .then(async nodes => {
        setTreeNodes(nodes);
        setTreeLoading(false);
        if (selectedPath) await loadFileContent(selectedPath, branch);
      })
      .catch(() => setTreeLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading]);

  useEffect(() => {
    if (!fileContent || !selectedPath) { setHighlighted(null); return; }
    const lang = detectLanguage(selectedPath);
    import('shiki')
      .then(({ codeToHtml }) => codeToHtml(fileContent, { lang, theme: 'github-light' }))
      .then(setHighlighted)
      .catch(() => setHighlighted(null));
  }, [fileContent, selectedPath]);

  async function handleDirToggle(node: TreeNode) {
    if (node.expanded) {
      setTreeNodes(prev => updateNode(prev, node.path, n => ({ ...n, expanded: false })));
      return;
    }
    if (!node.loaded) {
      const children = await loadTree(node.path, branch);
      setTreeNodes(prev => updateNode(prev, node.path, n => ({ ...n, expanded: true, loaded: true, children })));
    } else {
      setTreeNodes(prev => updateNode(prev, node.path, n => ({ ...n, expanded: true })));
    }
  }

  function handleFileClick(node: TreeNode) {
    setSelectedPath(node.path);
    const p = new URLSearchParams({ path: node.path, branch });
    router.replace(`/${username}/${repoName}/files?${p.toString()}`);
    loadFileContent(node.path, branch);
  }

  async function switchBranch(br: string) {
    setBranch(br);
    setSelectedPath('');
    setFileContent(null);
    router.replace(`/${username}/${repoName}/files?branch=${encodeURIComponent(br)}`);
    setTreeLoading(true);
    const nodes = await loadTree('', br).catch(() => []);
    setTreeNodes(nodes);
    setTreeLoading(false);
  }

  const fileName = selectedPath ? selectedPath.split('/').pop() : '';

  if (loading) {
    return (
      <ShellGrid>
        <Sidebar />
        <FileBrowserShell>
          <Topbar segments={[{ label: username, href: '/dashboard' }, { label: repoName, href: `/${username}/${repoName}` }, { label: 'files', current: true }]} />
          <div style={{ padding: 24 }}><SkeletonBlock h="400px" /></div>
        </FileBrowserShell>
      </ShellGrid>
    );
  }

  return (
    <ShellGrid>
      <Sidebar />
      <FileBrowserShell>
        <Topbar
          segments={[
            { label: username, href: '/dashboard' },
            { label: repoName, href: `/${username}/${repoName}` },
            { label: 'files', href: `/${username}/${repoName}/files?branch=${branch}`, current: !fileName },
            ...(fileName ? [{ label: fileName, current: true }] : []),
          ]}
        />

        <FileBrowserGrid>
          {/* ─── Left: file tree ─── */}
          <TreePanel>
            <TreeBranchBar>
              <Icon name="branch" size={12} />
              <BranchSelectEl value={branch} onChange={e => switchBranch(e.target.value)}>
                {branches.length === 0 ? (
                  <option value={branch}>{branch}</option>
                ) : branches.map(b => (
                  <option key={b.name} value={b.name}>{b.name}</option>
                ))}
              </BranchSelectEl>
            </TreeBranchBar>
            <TreeScroll>
              {treeLoading ? (
                <div style={{ padding: '12px 16px' }}>
                  <SkeletonBlock h="13px" w="60%" style={{ marginBottom: 8 }} />
                  <SkeletonBlock h="13px" w="80%" style={{ marginBottom: 8 }} />
                  <SkeletonBlock h="13px" w="45%" />
                </div>
              ) : treeNodes.length === 0 ? (
                <div style={{ padding: '16px', fontSize: 12, color: theme.colors.fg4, fontFamily: theme.fonts.sans }}>
                  No files in this branch yet.
                </div>
              ) : treeNodes.map(node => (
                <TreeNodeComponent
                  key={node.path}
                  node={node}
                  depth={0}
                  selectedPath={selectedPath}
                  onFileClick={handleFileClick}
                  onDirToggle={handleDirToggle}
                />
              ))}
            </TreeScroll>
          </TreePanel>

          {/* ─── Right: file content ─── */}
          <ContentPanel>
            {selectedPath ? (
              <>
                <ContentHeader>
                  <ContentPath>{selectedPath}</ContentPath>
                  <Button variant="ghost" size="sm" onClick={() => router.push(`/${username}/${repoName}`)}>
                    ← Back to repo
                  </Button>
                </ContentHeader>
                {contentLoading ? (
                  <div style={{ padding: 20 }}>
                    <SkeletonBlock h="13px" style={{ marginBottom: 8 }} />
                    <SkeletonBlock h="13px" w="80%" style={{ marginBottom: 8 }} />
                    <SkeletonBlock h="13px" w="65%" />
                  </div>
                ) : highlighted ? (
                  <ShikiWrap dangerouslySetInnerHTML={{ __html: highlighted }} />
                ) : (
                  <ContentCode>{fileContent}</ContentCode>
                )}
              </>
            ) : (
              <EmptyContent>
                <Icon name="code" size={32} />
                <span>Select a file from the tree to view its contents</span>
                <Button variant="ghost" size="sm" onClick={() => router.push(`/${username}/${repoName}`)}>
                  ← Back to repo
                </Button>
              </EmptyContent>
            )}
          </ContentPanel>
        </FileBrowserGrid>
      </FileBrowserShell>
    </ShellGrid>
  );
}
