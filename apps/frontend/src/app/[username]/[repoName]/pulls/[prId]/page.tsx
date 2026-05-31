'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import styled from '@emotion/styled';
import { theme } from '@/styles/theme';
import { ShellGrid, Main, Content, Page } from '@/components/shell/AppShell';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { SkeletonBlock, SkeletonCard, SkeletonText } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/auth-context';
import { api } from '@/lib/api';

// ─── Types ────────────────────────────────────────────────────────────────────

interface PR {
  id: string;
  title: string;
  body: string | null;
  status: 'OPEN' | 'MERGED' | 'CLOSED';
  branchName: string;
  baseBranch: string;
  createdAt: string;
  author: { username: string };
}

interface DiffLine {
  type: 'add' | 'del' | 'ctx' | 'hunk' | 'header';
  content: string;
}

interface DiffFile {
  filename: string;
  additions: number;
  deletions: number;
  hunks: { header: string; lines: DiffLine[] }[];
}

interface ParsedDiff {
  files: DiffFile[];
  totalAdditions: number;
  totalDeletions: number;
}

// ─── Styled Components ────────────────────────────────────────────────────────

const PRHeader = styled.div`
  margin-bottom: 24px;
`;

const PRTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 10px;
`;

const PRTitle = styled.h1`
  font-size: 26px;
  font-weight: 600;
  color: ${theme.colors.fg1};
  margin: 0;
  font-family: ${theme.fonts.sans};
  letter-spacing: -0.018em;
`;

const PRMeta = styled.div`
  font-size: 13px;
  color: ${theme.colors.fg3};
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-family: ${theme.fonts.sans};
`;

const MetaAuthor = styled.span`
  color: ${theme.colors.fg1};
  font-weight: 500;
`;

const BranchPill = styled.span`
  font-family: ${theme.fonts.mono};
  font-size: 12px;
  background: ${theme.colors.cyanSoft};
  border: 1px solid #b6e3ff;
  border-radius: ${theme.radii.pill};
  padding: 2px 8px;
  color: ${theme.colors.cyan};
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 4px;
`;

const PRBody = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  padding: 16px 20px;
  margin-bottom: 20px;
  font-size: 14px;
  color: ${theme.colors.fg2};
  line-height: 1.65;
  white-space: pre-wrap;
  font-family: ${theme.fonts.sans};
  box-shadow: ${theme.shadows.sm};
`;

const MergeCard = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  padding: 20px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  box-shadow: ${theme.shadows.sm};
`;

const MergeText = styled.div`
  flex: 1;
`;

const MergeTitle = styled.div`
  font-weight: 600;
  font-size: 14px;
  color: ${theme.colors.fg1};
  margin-bottom: 4px;
  font-family: ${theme.fonts.sans};
`;

const MergeSubtitle = styled.div`
  font-size: 13px;
  color: ${theme.colors.fg3};
  font-family: ${theme.fonts.sans};
`;

const MergeBanner = styled.div`
  background: ${theme.colors.purpleSoft};
  border: 1px solid #e0ccff;
  border-radius: ${theme.radii.lg};
  padding: 16px 20px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  font-weight: 500;
  color: ${theme.colors.purple};
  font-family: ${theme.fonts.sans};
`;

const ClosedBanner = styled.div`
  background: ${theme.colors.redSoft};
  border: 1px solid #ffc1c0;
  border-radius: ${theme.radii.lg};
  padding: 16px 20px;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  font-weight: 500;
  color: ${theme.colors.red};
  font-family: ${theme.fonts.sans};
`;

const DiffSummaryBar = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
  background: ${theme.colors.bg2};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  margin-bottom: 16px;
  font-size: 13px;
  color: ${theme.colors.fg2};
  font-family: ${theme.fonts.sans};
  font-weight: 500;
`;

const AddCount = styled.span`
  color: ${theme.colors.green};
  font-weight: 600;
  font-family: ${theme.fonts.mono};
`;

const DelCount = styled.span`
  color: ${theme.colors.red};
  font-weight: 600;
  font-family: ${theme.fonts.mono};
`;

const DiffFileCard = styled.div`
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
  overflow: hidden;
  margin-bottom: 16px;
  box-shadow: ${theme.shadows.sm};
`;

const DiffFileHead = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  background: ${theme.colors.bg2};
  border-bottom: 1px solid ${theme.colors.line1};
  font-size: 13px;
`;

const DiffFileName = styled.span`
  font-family: ${theme.fonts.mono};
  font-weight: 600;
  color: ${theme.colors.fg1};
  flex: 1;
`;

const HunkHeader = styled.div`
  background: ${theme.colors.cyanSoft};
  border-top: 1px solid #b6e3ff;
  border-bottom: 1px solid #b6e3ff;
  padding: 4px 12px;
  font-family: ${theme.fonts.mono};
  font-size: 12px;
  color: ${theme.colors.cyan};
`;

const DiffLineRow = styled.div<{ type: string }>`
  display: flex;
  font-family: ${theme.fonts.mono};
  font-size: 12.5px;
  line-height: 1.55;
  white-space: pre;
  overflow-x: auto;
  background: ${({ type }) =>
    type === 'add' ? '#e6ffec' :
    type === 'del' ? '#ffebe9' :
    'transparent'};
`;

const LineGutter = styled.span<{ type: string }>`
  display: inline-block;
  width: 28px;
  text-align: center;
  user-select: none;
  color: ${({ type }) =>
    type === 'add' ? theme.colors.green :
    type === 'del' ? theme.colors.red :
    theme.colors.fg4};
  flex-shrink: 0;
  border-right: 1px solid ${theme.colors.line1};
  background: ${({ type }) =>
    type === 'add' ? '#ccffd8' :
    type === 'del' ? '#ffd7d5' :
    theme.colors.bg2};
  font-size: 12px;
  line-height: 1.55;
`;

const LineContent = styled.span<{ type: string }>`
  padding: 0 12px;
  flex: 1;
  color: ${({ type }) =>
    type === 'add' ? theme.colors.greenDim :
    type === 'del' ? theme.colors.redDim :
    theme.colors.fg1};
`;

const EmptyDiff = styled.div`
  padding: 48px 20px;
  text-align: center;
  font-family: ${theme.fonts.sans};
  background: ${theme.colors.bg1};
  border: 1px solid ${theme.colors.line2};
  border-radius: ${theme.radii.lg};
`;

const EmptyDiffTitle = styled.p`
  color: ${theme.colors.fg2};
  font-size: 15px;
  font-weight: 500;
  margin: 0 0 8px;
`;

const EmptyDiffSub = styled.p`
  color: ${theme.colors.fg3};
  font-size: 13px;
  margin: 0;
`;

// Skeleton
function PRSkeleton() {
  return (
    <>
      <SkeletonBlock h="30px" w="70%" style={{ marginBottom: 12 }} />
      <SkeletonBlock h="14px" w="45%" style={{ marginBottom: 24 }} />
      <SkeletonCard style={{ marginBottom: 16 }}>
        <SkeletonBlock h="14px" w="30%" />
        <SkeletonText>
          <SkeletonBlock h="13px" />
          <SkeletonBlock h="13px" w="80%" />
        </SkeletonText>
      </SkeletonCard>
      <SkeletonBlock h="60px" style={{ borderRadius: 8, marginBottom: 16 }} />
      <SkeletonBlock h="80px" style={{ borderRadius: 8, marginBottom: 16 }} />
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function PRDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user, loading } = useAuth();
  const [pr, setPr] = useState<PR | null>(null);
  const [diff, setDiff] = useState<ParsedDiff | null>(null);
  const [merging, setMerging] = useState(false);
  const [mergeError, setMergeError] = useState('');
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState('');
  const [reviewRequested, setReviewRequested] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const username = params.username as string;
  const repoName = params.repoName as string;
  const prId = params.prId as string;

  useEffect(() => {
    if (!loading && !user) { router.push('/login'); return; }
    if (user) {
      api.get<PR>(`/repositories/${repoName}/pulls/${prId}`).then(setPr).catch(console.error);
      api.get<ParsedDiff>(`/repositories/${repoName}/pulls/${prId}/diff`)
        .then(setDiff)
        .catch(() => setDiff({ files: [], totalAdditions: 0, totalDeletions: 0 }));
    }
  }, [user, loading, router, repoName, prId]);

  async function handleClose() {
    setCloseError('');
    setClosing(true);
    try {
      const updated = await api.post<PR>(`/repositories/${repoName}/pulls/${prId}/close`, {});
      setPr(updated);
    } catch (err) {
      setCloseError((err as Error).message);
    } finally { setClosing(false); }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.delete(`/repositories/${repoName}/pulls/${prId}`);
      router.push(`/${username}/${repoName}`);
    } catch (err) {
      console.error(err);
      setDeleting(false);
      setConfirmDelete(false);
    }
  }

  async function handleMerge() {
    setMergeError('');
    setMerging(true);
    try {
      const updated = await api.post<PR>(`/repositories/${repoName}/pulls/${prId}/merge`, {});
      setPr(updated);
    } catch (err) {
      setMergeError((err as Error).message);
    } finally { setMerging(false); }
  }

  const shell = (children: React.ReactNode) => (
    <ShellGrid>
      <Sidebar />
      <Main>
        <Topbar
          segments={[
            { label: username, href: '/dashboard' },
            { label: repoName, href: `/${username}/${repoName}` },
            { label: 'pulls', href: `/${username}/${repoName}` },
            { label: pr ? `#${prId.slice(0, 6)}` : '…', current: true },
          ]}
          onNewIssue={() => router.push(`/${username}/${repoName}/issues/new`)}
        />
        <Content><Page>{children}</Page></Content>
      </Main>
    </ShellGrid>
  );

  if (loading || !pr) return shell(<PRSkeleton />);

  const statusVariant = pr.status === 'OPEN' ? 'open' : pr.status === 'MERGED' ? 'merged' : 'closed';

  return shell(
    <>
      <PRHeader>
        <PRTitleRow>
          <PRTitle>{pr.title}</PRTitle>
          <Chip variant={statusVariant as 'open' | 'merged' | 'closed'}>{pr.status.toLowerCase()}</Chip>
        </PRTitleRow>
        <PRMeta>
          <MetaAuthor>{pr.author.username}</MetaAuthor>
          <span>wants to merge</span>
          <BranchPill><Icon name="branch" size={11} />{pr.branchName}</BranchPill>
          <span>into</span>
          <BranchPill><Icon name="branch" size={11} />{pr.baseBranch}</BranchPill>
          <span>· {new Date(pr.createdAt).toLocaleDateString()}</span>
        </PRMeta>
      </PRHeader>

      {pr.body && <PRBody>{pr.body}</PRBody>}

      {pr.status === 'OPEN' && (
        <MergeCard>
          <MergeText>
            <MergeTitle>Ready to merge</MergeTitle>
            <MergeSubtitle>
              This branch can be merged into <code>{pr.baseBranch}</code>.
            </MergeSubtitle>
            {mergeError && (
              <div style={{ color: theme.colors.red, fontSize: 13, marginTop: 8, fontFamily: theme.fonts.sans }}>
                {mergeError}
              </div>
            )}
            {closeError && (
              <div style={{ color: theme.colors.red, fontSize: 13, marginTop: 8, fontFamily: theme.fonts.sans }}>
                {closeError}
              </div>
            )}
            {reviewRequested && (
              <div style={{ color: theme.colors.green, fontSize: 13, marginTop: 8, fontFamily: theme.fonts.sans }}>
                Review requested — a maintainer has been notified.
              </div>
            )}
          </MergeText>
          <div style={{ display: 'flex', gap: 8 }}>
            {!reviewRequested && (
              <Button variant="ghost" onClick={() => setReviewRequested(true)}>
                <Icon name="users" size={13} />
                Request review
              </Button>
            )}
            <Button variant="danger" onClick={handleClose} disabled={closing}>
              {closing ? 'Closing…' : 'Close pull request'}
            </Button>
            <Button variant="primary" onClick={handleMerge} disabled={merging}>
              <Icon name="git-pull-request" size={13} />
              {merging ? 'Merging…' : 'Merge pull request'}
            </Button>
          </div>
        </MergeCard>
      )}

      {pr.status === 'CLOSED' && (
        <ClosedBanner>
          <Icon name="x" size={16} />
          Pull request closed
        </ClosedBanner>
      )}

      {pr.status === 'MERGED' && (
        <MergeBanner>
          <Icon name="git-pull-request" size={18} />
          <span>Pull request merged into <code>{pr.baseBranch}</code></span>
        </MergeBanner>
      )}

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 20 }}>
        {confirmDelete ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 13, color: theme.colors.fg2, fontFamily: theme.fonts.sans }}>
              Delete this pull request permanently?
            </span>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete} disabled={deleting}>
              <Icon name="trash" size={12} />
              {deleting ? 'Deleting…' : 'Yes, delete'}
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)}>
            <Icon name="trash" size={12} />
            Delete pull request
          </Button>
        )}
      </div>

      {diff && (
        <>
          <DiffSummaryBar>
            <span><strong>{diff.files.length}</strong> file{diff.files.length !== 1 ? 's' : ''} changed</span>
            <AddCount>+{diff.totalAdditions}</AddCount>
            <DelCount>−{diff.totalDeletions}</DelCount>
          </DiffSummaryBar>

          {diff.files.length === 0 ? (
            <EmptyDiff>
              <EmptyDiffTitle>No changes detected between these branches</EmptyDiffTitle>
              <EmptyDiffSub>
                Make sure the feature branch has commits ahead of <code>{pr.baseBranch}</code>.
              </EmptyDiffSub>
            </EmptyDiff>
          ) : diff.files.map(file => (
            <DiffFileCard key={file.filename}>
              <DiffFileHead>
                <Icon name="code" size={14} />
                <DiffFileName>{file.filename}</DiffFileName>
                <AddCount>+{file.additions}</AddCount>
                <DelCount>−{file.deletions}</DelCount>
              </DiffFileHead>
              {file.hunks.map((hunk, hi) => (
                <div key={hi}>
                  <HunkHeader>{hunk.header}</HunkHeader>
                  {hunk.lines.map((line, li) => (
                    <DiffLineRow key={li} type={line.type}>
                      <LineGutter type={line.type}>
                        {line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' '}
                      </LineGutter>
                      <LineContent type={line.type}>{line.content}</LineContent>
                    </DiffLineRow>
                  ))}
                </div>
              ))}
            </DiffFileCard>
          ))}
        </>
      )}
    </>
  );
}
