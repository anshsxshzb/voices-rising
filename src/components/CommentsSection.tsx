import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquare,
  CornerDownRight,
  Edit2,
  Trash2,
  Flag,
  Pin,
  X,
  Check,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  Article,
  ArticleComment,
  COMMENT_MAX_LENGTH,
  COMMENT_REACTION_EMOJIS,
  CommentReactionEmoji,
  addArticleComment,
  addNotification,
  deleteArticleComment,
  editArticleComment,
  submitCommentReport,
  toggleCommentReaction,
  togglePinComment,
  useArticleComments,
  useAuthUser,
  useUserRole,
} from '../lib/storage';

type SortOption = 'newest' | 'oldest' | 'most_liked';

function getReactionTotal(comment: ArticleComment): number {
  if (!comment.reactions) return 0;
  return COMMENT_REACTION_EMOJIS.reduce(
    (sum, emoji) => sum + (comment.reactions?.[emoji]?.length || 0),
    0
  );
}

interface CommentsSectionProps {
  article: Article;
}

export default function CommentsSection({ article }: CommentsSectionProps) {
  const { comments, loading, error: loadError } = useArticleComments(article.id);
  const currentUser = useAuthUser();
  const userRole = useUserRole();

  const currentUserEmail = currentUser?.email?.toLowerCase() || '';
  const username =
    localStorage.getItem('username') ||
    currentUser?.displayName ||
    currentUserEmail ||
    'Reader';
  const canInteract =
    userRole === 'admin' || userRole === 'reader' || userRole === 'writer';
  const isAdmin = userRole === 'admin';
  const isArticleAuthor =
    Boolean(currentUserEmail) &&
    Boolean(article.authorEmail) &&
    article.authorEmail!.toLowerCase() === currentUserEmail;
  const canPin = isAdmin || isArticleAuthor;

  const [sortBy, setSortBy] = useState<SortOption>('newest');

  // New top-level comment state
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Reply state
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState('');

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Report state
  const [reportingComment, setReportingComment] = useState<ArticleComment | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportFeedback, setReportFeedback] = useState('');

  // Organize top-level comments and replies (1 level deep)
  const { topLevelComments, repliesByParent, totalCount } = useMemo(() => {
    const repliesMap = new Map<string, ArticleComment[]>();
    const topLevel: ArticleComment[] = [];

    for (const c of comments) {
      if (c.parentId) {
        const list = repliesMap.get(c.parentId) || [];
        list.push(c);
        repliesMap.set(c.parentId, list);
      } else {
        topLevel.push(c);
      }
    }

    topLevel.sort((a, b) => {
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
        return a.isPinned ? -1 : 1;
      }
      switch (sortBy) {
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'most_liked': {
          const diff = getReactionTotal(b) - getReactionTotal(a);
          if (diff !== 0) return diff;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    const activeCount = comments.filter(c => !c.deleted).length;
    const legacyCount = article.comments?.length || 0;

    return {
      topLevelComments: topLevel,
      repliesByParent: repliesMap,
      totalCount: activeCount + legacyCount,
    };
  }, [comments, sortBy, article.comments]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const trimmed = commentText.trim();
    if (!trimmed) {
      setSubmitError('Please write a comment before posting.');
      return;
    }
    if (trimmed.length > COMMENT_MAX_LENGTH) {
      setSubmitError(`Comments must be ${COMMENT_MAX_LENGTH} characters or fewer.`);
      return;
    }
    if (!currentUserEmail) {
      setSubmitError('You must be signed in to post a comment.');
      return;
    }

    setIsSubmitting(true);
    try {
      await addArticleComment(article.id, {
        parentId: null,
        authorName: username,
        authorEmail: currentUserEmail,
        authorPhotoURL: auth.currentUser?.photoURL || undefined,
        authorRole: (userRole === 'admin' || userRole === 'writer') ? userRole : 'reader',
        text: trimmed,
      });

      // Notify article author if someone else commented
      const targetEmail = article.authorEmail?.toLowerCase();
      if (targetEmail && targetEmail !== currentUserEmail) {
        addNotification({
          userEmail: targetEmail,
          message: `${username} commented on your article "${article.title}".`,
          type: 'comment',
          articleId: article.id,
          read: false,
          createdAt: new Date().toISOString(),
        }).catch(console.error);
      }

      setCommentText('');
    } catch (err) {
      console.error('Failed to add comment:', err);
      setSubmitError('Could not post your comment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddReply = async (parentComment: ArticleComment) => {
    setReplyError('');
    const trimmed = replyText.trim();
    if (!trimmed) {
      setReplyError('Please write a reply.');
      return;
    }
    if (trimmed.length > COMMENT_MAX_LENGTH) {
      setReplyError(`Replies must be ${COMMENT_MAX_LENGTH} characters or fewer.`);
      return;
    }
    if (!currentUserEmail) {
      setReplyError('You must be signed in to reply.');
      return;
    }

    setIsSubmittingReply(true);
    try {
      const rootParentId = parentComment.parentId || parentComment.id;
      await addArticleComment(article.id, {
        parentId: rootParentId,
        authorName: username,
        authorEmail: currentUserEmail,
        authorPhotoURL: auth.currentUser?.photoURL || undefined,
        authorRole: (userRole === 'admin' || userRole === 'writer') ? userRole : 'reader',
        text: trimmed,
      });

      // Notify parent comment author if replying to someone else
      const parentEmail = parentComment.authorEmail?.toLowerCase();
      if (parentEmail && parentEmail !== currentUserEmail) {
        addNotification({
          userEmail: parentEmail,
          message: `${username} replied to your comment on "${article.title}".`,
          type: 'reply',
          articleId: article.id,
          read: false,
          createdAt: new Date().toISOString(),
        }).catch(console.error);
      }

      setReplyingToId(null);
      setReplyText('');
    } catch (err) {
      console.error('Failed to post reply:', err);
      setReplyError('Could not post your reply. Please try again.');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleStartEdit = (comment: ArticleComment) => {
    setEditingId(comment.id);
    setEditText(comment.text);
    setEditError('');
  };

  const handleSaveEdit = async (commentId: string) => {
    setEditError('');
    const trimmed = editText.trim();
    if (!trimmed) {
      setEditError('Comment cannot be empty.');
      return;
    }
    if (trimmed.length > COMMENT_MAX_LENGTH) {
      setEditError(`Must be ${COMMENT_MAX_LENGTH} characters or fewer.`);
      return;
    }

    setIsSavingEdit(true);
    try {
      await editArticleComment(article.id, commentId, trimmed);
      setEditingId(null);
      setEditText('');
    } catch (err) {
      console.error('Failed to edit comment:', err);
      setEditError('Could not save changes. Please try again.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDelete = async (comment: ArticleComment) => {
    const hasReplies = (repliesByParent.get(comment.id)?.length || 0) > 0;
    const message = hasReplies
      ? 'Delete this comment? Replies will remain visible.'
      : 'Permanently delete this comment?';
    if (!window.confirm(message)) return;

    try {
      await deleteArticleComment(article.id, comment.id, hasReplies);
    } catch (err) {
      console.error('Failed to delete comment:', err);
      alert('Could not delete comment. Please try again.');
    }
  };

  const handleReaction = async (comment: ArticleComment, emoji: CommentReactionEmoji) => {
    if (!canInteract || !currentUserEmail) {
      alert('You must be an approved member to react to comments.');
      return;
    }
    try {
      await toggleCommentReaction(
        article.id,
        comment.id,
        emoji,
        currentUserEmail,
        comment.reactions?.[emoji] || []
      );
    } catch (err) {
      console.error('Failed to react to comment:', err);
    }
  };

  const handleTogglePin = async (comment: ArticleComment) => {
    try {
      await togglePinComment(article.id, comment.id, !comment.isPinned);
    } catch (err) {
      console.error('Failed to pin comment:', err);
      alert('Could not update pinned status.');
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingComment || !currentUserEmail) return;
    const trimmed = reportReason.trim();
    if (!trimmed) return;

    setIsSubmittingReport(true);
    try {
      await submitCommentReport({
        articleId: article.id,
        articleTitle: article.title,
        commentId: reportingComment.id,
        commentText: reportingComment.text,
        commentAuthorName: reportingComment.authorName,
        commentAuthorEmail: reportingComment.authorEmail,
        reporterEmail: currentUserEmail,
        reporterName: username,
        reason: trimmed.slice(0, 500),
      });
      setReportingComment(null);
      setReportReason('');
      setReportFeedback('Comment reported to moderators. Thank you.');
      setTimeout(() => setReportFeedback(''), 4000);
    } catch (err) {
      console.error('Failed to report comment:', err);
      alert('Could not submit report. Please try again.');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const renderRoleBadges = (comment: ArticleComment) => {
    const isCommentByArticleAuthor =
      Boolean(article.authorEmail) &&
      comment.authorEmail?.toLowerCase() === article.authorEmail!.toLowerCase();

    return (
      <>
        {isCommentByArticleAuthor && (
          <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest border border-red-800 bg-red-800 text-white">
            Author
          </span>
        )}
        {comment.authorRole === 'admin' && (
          <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest border border-zinc-900 bg-zinc-900 text-white">
            Editor
          </span>
        )}
        {!isCommentByArticleAuthor && comment.authorRole === 'writer' && (
          <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest border border-zinc-400 text-zinc-700">
            Writer
          </span>
        )}
      </>
    );
  };

  const renderCommentCard = (comment: ArticleComment, isReply: boolean = false) => {
    const isOwner =
      Boolean(currentUserEmail) &&
      comment.authorEmail?.toLowerCase() === currentUserEmail;
    const canModify = !comment.deleted && (isOwner || isAdmin);
    const isEditingThis = editingId === comment.id;
    const replies = !isReply ? (repliesByParent.get(comment.id) || []) : [];

    return (
      <div
        key={comment.id}
        className={`${
          isReply
            ? 'ml-5 sm:ml-9 border-l-2 border-[#E6E2DA] dark:border-[#272A30] pl-4 py-3'
            : 'p-5 sm:p-6 rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C]'
        } ${
          comment.isPinned && !isReply
            ? 'ring-1 ring-red-700/30 dark:ring-red-400/30 border-red-300 dark:border-red-500/40'
            : ''
        }`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            {comment.authorPhotoURL && !comment.deleted ? (
              <img
                src={comment.authorPhotoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="h-7 w-7 rounded-full object-cover border border-[#E6E2DA] dark:border-[#272A30]"
              />
            ) : null}
            <span className="text-xs font-semibold text-[#141413] dark:text-[#F2EFE9]">
              {comment.deleted ? '[deleted]' : comment.authorName}
            </span>
            {!comment.deleted && renderRoleBadges(comment)}
            {comment.isPinned && !isReply && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-400">
                <Pin className="w-2.5 h-2.5" /> Pinned
              </span>
            )}
          </div>
          <span className="text-[11px] text-[#63615C] dark:text-[#9C9A93]">
            {new Date(comment.createdAt).toLocaleDateString('en-IN', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
            {comment.updatedAt && !comment.deleted && (
              <span className="ml-1.5 italic">(edited)</span>
            )}
          </span>
        </div>

        {/* Body / Edit Form */}
        {comment.deleted ? (
          <p className="text-[#63615C] dark:text-[#9C9A93] italic text-sm">This comment was deleted.</p>
        ) : isEditingThis ? (
          <div className="space-y-3">
            <textarea
              rows={3}
              maxLength={COMMENT_MAX_LENGTH}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="block w-full rounded-xl border border-[#E6E2DA] dark:border-[#272A30] focus:border-red-700 dark:focus:border-red-400 focus:ring-0 sm:text-sm p-3 bg-[#F8F7F4] dark:bg-[#0E0F11] text-[#141413] dark:text-[#F2EFE9]"
            />
            {editError && (
              <p className="text-xs text-red-700 dark:text-red-400 font-medium">{editError}</p>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#63615C] dark:text-[#9C9A93]">
                {editText.length}/{COMMENT_MAX_LENGTH}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setEditingId(null); setEditText(''); setEditError(''); }}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-xs font-medium text-[#141413] dark:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <X className="w-3 h-3" /> Cancel
                </button>
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={() => handleSaveEdit(comment.id)}
                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white bg-[#141413] dark:bg-[#F2EFE9] dark:text-[#0E0F11] hover:opacity-90 disabled:opacity-50"
                >
                  <Check className="w-3 h-3" /> {isSavingEdit ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-[#23221F] dark:text-[#E8E4DC] text-sm sm:text-base whitespace-pre-wrap leading-relaxed">
            {comment.text}
          </p>
        )}

        {/* Actions: Reactions, Reply, Pin, Edit, Delete, Report */}
        {!comment.deleted && !isEditingThis && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {COMMENT_REACTION_EMOJIS.map((emoji) => {
                const users = comment.reactions?.[emoji] || [];
                const reacted = currentUserEmail
                  ? users.some(e => e.toLowerCase() === currentUserEmail)
                  : false;
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleReaction(comment, emoji)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs transition-colors ${
                      reacted
                        ? 'border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-400 font-semibold'
                        : 'border-[#E6E2DA] dark:border-[#272A30] text-[#63615C] dark:text-[#9C9A93] hover:border-[#141413] dark:hover:border-[#9C9A93]'
                    }`}
                    title={`React with ${emoji}`}
                  >
                    <span>{emoji}</span>
                    {users.length > 0 && <span className="text-[11px] font-semibold">{users.length}</span>}
                  </button>
                );
              })}

              {canInteract && (
                <button
                  type="button"
                  onClick={() => {
                    const nextId = replyingToId === comment.id ? null : comment.id;
                    setReplyingToId(nextId);
                    setReplyText(nextId && isReply ? `@${comment.authorName} ` : '');
                    setReplyError('');
                  }}
                  className="inline-flex items-center gap-1 ml-1.5 text-xs font-medium text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9]"
                >
                  <CornerDownRight className="w-3.5 h-3.5" /> Reply
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!isReply && canPin && (
                <button
                  type="button"
                  onClick={() => handleTogglePin(comment)}
                  className={`inline-flex items-center gap-1 text-xs font-medium ${
                    comment.isPinned ? 'text-red-700 dark:text-red-400' : 'text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9]'
                  }`}
                  title={comment.isPinned ? 'Unpin comment' : 'Pin comment'}
                >
                  <Pin className="w-3 h-3" /> {comment.isPinned ? 'Unpin' : 'Pin'}
                </button>
              )}
              {isOwner && (
                <button
                  type="button"
                  onClick={() => handleStartEdit(comment)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9]"
                  title="Edit comment"
                >
                  <Edit2 className="w-3 h-3" /> Edit
                </button>
              )}
              {canModify && (
                <button
                  type="button"
                  onClick={() => handleDelete(comment)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-red-700 dark:text-red-400 hover:underline"
                  title="Delete comment"
                >
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              )}
              {canInteract && !isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setReportingComment(comment);
                    setReportReason('');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#63615C]/70 dark:text-[#9C9A93]/70 hover:text-red-700 dark:hover:text-red-400"
                  title="Report comment"
                >
                  <Flag className="w-3 h-3" /> Report
                </button>
              )}
            </div>
          </div>
        )}

        {/* Reply form */}
        {replyingToId === comment.id && (
          <div className="mt-4 pt-4 border-t border-[#E6E2DA] dark:border-[#272A30] space-y-2.5">
            <textarea
              rows={2}
              maxLength={COMMENT_MAX_LENGTH}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${comment.authorName}...`}
              className="block w-full rounded-xl border border-[#E6E2DA] dark:border-[#272A30] focus:border-red-700 dark:focus:border-red-400 focus:ring-0 sm:text-sm p-3 bg-[#F8F7F4] dark:bg-[#0E0F11] text-[#141413] dark:text-[#F2EFE9]"
            />
            {replyError && (
              <p className="text-xs font-medium text-red-700 dark:text-red-400">{replyError}</p>
            )}
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#63615C] dark:text-[#9C9A93]">
                {replyText.length}/{COMMENT_MAX_LENGTH}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setReplyingToId(null); setReplyText(''); setReplyError(''); }}
                  className="px-3.5 py-1.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-xs font-medium text-[#141413] dark:text-[#F2EFE9]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmittingReply}
                  onClick={() => handleAddReply(comment)}
                  className="px-4 py-1.5 rounded-full text-xs font-semibold text-white bg-[#141413] dark:bg-[#F2EFE9] dark:text-[#0E0F11] disabled:opacity-50"
                >
                  {isSubmittingReply ? 'Posting...' : 'Post Reply'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Nested replies */}
        {replies.length > 0 && (
          <div className="mt-4 space-y-2.5">
            {replies.map(reply => renderCommentCard(reply, true))}
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="border-t border-[#E6E2DA] dark:border-[#272A30] pt-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="w-5 h-5 text-red-700 dark:text-red-400" />
          <h2 className="text-2xl font-bold font-serif text-[#141413] dark:text-[#F2EFE9]">
            Comments <span className="text-base font-sans font-normal text-[#63615C] dark:text-[#9C9A93]">({totalCount})</span>
          </h2>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          aria-label="Sort comments"
          className="px-3.5 py-2 rounded-full border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-xs font-semibold text-[#141413] dark:text-[#F2EFE9] focus:outline-none focus:border-red-700 dark:focus:border-red-400"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="most_liked">Most Reacted</option>
        </select>
      </div>

      {reportFeedback && (
        <div className="mb-6 p-3.5 rounded-xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#141413] dark:text-[#F2EFE9] text-xs font-medium text-center">
          {reportFeedback}
        </div>
      )}

      {canInteract ? (
        <form onSubmit={handleAddComment} className="mb-10">
          <label htmlFor="comment" className="sr-only">Add a comment</label>
          <textarea
            id="comment"
            rows={4}
            maxLength={COMMENT_MAX_LENGTH}
            className="block w-full rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#141413] dark:text-[#F2EFE9] placeholder-[#63615C] dark:placeholder-[#9C9A93] focus:outline-none focus:border-red-700 dark:focus:border-red-400 sm:text-sm p-4 resize-none transition-colors"
            placeholder="Share your thoughts thoughtfully..."
            value={commentText}
            onChange={(e) => {
              setCommentText(e.target.value);
              if (submitError) setSubmitError('');
            }}
            disabled={isSubmitting}
          />
          {submitError && (
            <p className="mt-2 text-xs font-medium text-red-700 dark:text-red-400">
              {submitError}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between gap-4">
            <span className={`text-xs ${commentText.length >= COMMENT_MAX_LENGTH ? 'text-red-700 dark:text-red-400 font-semibold' : 'text-[#63615C] dark:text-[#9C9A93]'}`}>
              {commentText.length}/{COMMENT_MAX_LENGTH}
            </span>
            <button
              type="submit"
              disabled={isSubmitting || !commentText.trim()}
              className="inline-flex items-center px-6 py-2.5 rounded-full text-xs font-semibold text-white bg-[#141413] dark:bg-[#F2EFE9] dark:text-[#0E0F11] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            >
              {isSubmitting ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      ) : userRole === 'pending' ? (
        <div className="rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-8 text-center mb-10">
          <p className="text-sm text-[#63615C] dark:text-[#9C9A93]">
            Your account is pending approval. You'll be able to comment once an admin approves your request.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-8 text-center mb-10">
          <p className="text-sm text-[#63615C] dark:text-[#9C9A93] mb-5">
            Sign in to join the conversation and react to comments.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center px-6 py-2.5 rounded-full text-xs font-semibold text-white bg-red-700 hover:bg-red-800 dark:bg-red-500 transition-colors"
          >
            Sign in
          </Link>
        </div>
      )}

      {loadError && (
        <div className="mb-6 p-4 rounded-xl border border-red-300 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-xs font-medium">
          Failed to load comments. Please refresh the page.
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <p className="text-[#63615C] dark:text-[#9C9A93] italic text-center py-8 text-sm">Loading comments...</p>
        ) : topLevelComments.length === 0 && (!article.comments || article.comments.length === 0) ? (
          <p className="text-[#63615C] dark:text-[#9C9A93] italic text-center py-8 text-sm">
            No comments yet. Be the first to share your thoughts!
          </p>
        ) : (
          <>
            {topLevelComments.map(comment => renderCommentCard(comment))}

            {article.comments && article.comments.length > 0 && (
              <div className="space-y-3 pt-6 border-t border-dashed border-[#E6E2DA] dark:border-[#272A30]">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#63615C] dark:text-[#9C9A93]">
                  Earlier comments
                </p>
                {article.comments.map((legacy) => (
                  <div key={legacy.id} className="p-5 rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#141413] dark:text-[#F2EFE9]">{legacy.author}</span>
                      <span className="text-[11px] text-[#63615C] dark:text-[#9C9A93]">
                        {new Date(legacy.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <p className="text-[#23221F] dark:text-[#E8E4DC] text-sm whitespace-pre-wrap leading-relaxed">{legacy.text}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Report Modal */}
      {reportingComment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#16181C] p-7 rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-bold font-serif text-[#141413] dark:text-[#F2EFE9] mb-2">
              Report Comment
            </h3>
            <p className="text-xs text-[#63615C] dark:text-[#9C9A93] italic mb-4 line-clamp-2">
              "{reportingComment.text}" — {reportingComment.authorName}
            </p>
            <form onSubmit={handleSubmitReport} className="space-y-4">
              <textarea
                rows={3}
                maxLength={500}
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Briefly describe why this comment should be reviewed..."
                className="w-full rounded-xl border border-[#E6E2DA] dark:border-[#272A30] bg-[#F8F7F4] dark:bg-[#0E0F11] text-[#141413] dark:text-[#F2EFE9] focus:outline-none focus:border-red-700 dark:focus:border-red-400 p-3 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => { setReportingComment(null); setReportReason(''); }}
                  className="px-4 py-2 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-xs font-semibold text-[#141413] dark:text-[#F2EFE9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport || !reportReason.trim()}
                  className="px-5 py-2 rounded-full text-xs font-semibold text-white bg-red-700 hover:bg-red-800 dark:bg-red-500 disabled:opacity-50"
                >
                  {isSubmittingReport ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
