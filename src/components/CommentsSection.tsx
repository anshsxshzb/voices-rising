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
        className={`${isReply ? 'ml-6 sm:ml-10 border-l-2 border-zinc-300 pl-4 py-3' : 'p-6 border border-zinc-200 bg-transparent'} ${comment.isPinned && !isReply ? 'border-zinc-900 bg-zinc-50' : ''}`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            {comment.authorPhotoURL && !comment.deleted ? (
              <img
                src={comment.authorPhotoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="h-6 w-6 object-cover grayscale border border-zinc-900"
              />
            ) : null}
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-900">
              {comment.deleted ? '[deleted]' : comment.authorName}
            </span>
            {!comment.deleted && renderRoleBadges(comment)}
            {comment.isPinned && !isReply && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest border border-zinc-900 bg-zinc-100 text-zinc-900">
                <Pin className="w-2.5 h-2.5" /> Pinned
              </span>
            )}
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
            {new Date(comment.createdAt).toLocaleDateString('en-IN', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
            {comment.updatedAt && !comment.deleted && (
              <span className="ml-2 italic normal-case">(edited)</span>
            )}
          </span>
        </div>

        {/* Body / Edit Form */}
        {comment.deleted ? (
          <p className="text-zinc-400 italic font-serif text-sm">This comment was deleted.</p>
        ) : isEditingThis ? (
          <div className="space-y-3">
            <textarea
              rows={3}
              maxLength={COMMENT_MAX_LENGTH}
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="block w-full border border-zinc-900 focus:border-red-800 focus:ring-0 sm:text-sm p-3 bg-white font-serif italic"
            />
            {editError && (
              <p className="text-xs text-red-800 font-bold uppercase tracking-widest">{editError}</p>
            )}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                {editText.length}/{COMMENT_MAX_LENGTH}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setEditingId(null); setEditText(''); setEditError(''); }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-zinc-900 text-[10px] font-bold uppercase tracking-widest text-zinc-900 hover:bg-zinc-100"
                >
                  <X className="w-3 h-3" /> Cancel
                </button>
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={() => handleSaveEdit(comment.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-zinc-900 text-[10px] font-bold uppercase tracking-widest text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50"
                >
                  <Check className="w-3 h-3" /> {isSavingEdit ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-zinc-800 text-base whitespace-pre-wrap font-serif leading-relaxed">
            {comment.text}
          </p>
        )}

        {/* Actions: Reactions, Reply, Pin, Edit, Delete, Report */}
        {!comment.deleted && !isEditingThis && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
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
                    className={`inline-flex items-center gap-1 px-2 py-1 border text-xs transition-colors ${
                      reacted
                        ? 'border-red-800 bg-red-50 text-red-900 font-bold'
                        : 'border-zinc-300 text-zinc-700 hover:border-zinc-900'
                    }`}
                    title={`React with ${emoji}`}
                  >
                    <span>{emoji}</span>
                    {users.length > 0 && <span className="text-[10px] font-bold">{users.length}</span>}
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
                  className="inline-flex items-center gap-1 ml-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500 hover:text-zinc-900"
                >
                  <CornerDownRight className="w-3 h-3" /> Reply
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!isReply && canPin && (
                <button
                  type="button"
                  onClick={() => handleTogglePin(comment)}
                  className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest ${
                    comment.isPinned ? 'text-red-800 hover:text-red-900' : 'text-zinc-500 hover:text-zinc-900'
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
                  className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-zinc-500 hover:text-zinc-900"
                  title="Edit comment"
                >
                  <Edit2 className="w-3 h-3" /> Edit
                </button>
              )}
              {canModify && (
                <button
                  type="button"
                  onClick={() => handleDelete(comment)}
                  className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-red-800 hover:text-red-900"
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
                  className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-red-800"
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
          <div className="mt-4 pt-4 border-t border-zinc-200 space-y-2">
            <textarea
              rows={2}
              maxLength={COMMENT_MAX_LENGTH}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Reply to ${comment.authorName}...`}
              className="block w-full border border-zinc-900 focus:border-red-800 focus:ring-0 sm:text-sm p-3 bg-white font-serif italic"
            />
            {replyError && (
              <p className="text-[10px] font-bold uppercase tracking-widest text-red-800">{replyError}</p>
            )}
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
                {replyText.length}/{COMMENT_MAX_LENGTH}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setReplyingToId(null); setReplyText(''); setReplyError(''); }}
                  className="px-3 py-1.5 border border-zinc-900 text-[10px] font-bold uppercase tracking-widest text-zinc-900 hover:bg-zinc-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSubmittingReply}
                  onClick={() => handleAddReply(comment)}
                  className="px-3 py-1.5 border border-zinc-900 text-[10px] font-bold uppercase tracking-widest text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50"
                >
                  {isSubmittingReply ? 'Posting...' : 'Post Reply'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Nested replies (1 level deep) */}
        {replies.length > 0 && (
          <div className="mt-4 space-y-3">
            {replies.map(reply => renderCommentCard(reply, true))}
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="border-t border-zinc-900 pt-16">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-5 h-5 text-zinc-900" />
          <h2 className="text-2xl font-black text-zinc-900 font-serif uppercase tracking-widest">
            Comments <span className="text-base text-zinc-500">({totalCount})</span>
          </h2>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          aria-label="Sort comments"
          className="border-0 border-b-2 border-zinc-900 bg-transparent py-1.5 pr-8 text-[10px] font-bold uppercase tracking-widest text-zinc-900 focus:ring-0 focus:border-red-800"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="most_liked">Most Reacted</option>
        </select>
      </div>

      {reportFeedback && (
        <div className="mb-8 p-4 border border-zinc-900 bg-zinc-50 text-zinc-900 text-[10px] font-bold uppercase tracking-widest text-center">
          {reportFeedback}
        </div>
      )}

      {canInteract ? (
        <form onSubmit={handleAddComment} className="mb-14">
          <label htmlFor="comment" className="sr-only">Add a comment</label>
          <textarea
            id="comment"
            rows={4}
            maxLength={COMMENT_MAX_LENGTH}
            className="block w-full border-zinc-900 focus:border-red-800 focus:ring-0 sm:text-sm p-4 border resize-none bg-transparent font-serif italic"
            placeholder="Share your thoughts..."
            value={commentText}
            onChange={(e) => {
              setCommentText(e.target.value);
              if (submitError) setSubmitError('');
            }}
            disabled={isSubmitting}
          />
          {submitError && (
            <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-red-800">
              {submitError}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between gap-4">
            <span className={`text-[10px] font-bold uppercase tracking-widest ${commentText.length >= COMMENT_MAX_LENGTH ? 'text-red-800' : 'text-zinc-500'}`}>
              {commentText.length}/{COMMENT_MAX_LENGTH}
            </span>
            <button
              type="submit"
              disabled={isSubmitting || !commentText.trim()}
              className="inline-flex items-center px-6 py-3 border border-zinc-900 text-xs font-bold uppercase tracking-widest rounded-none text-white bg-zinc-900 hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zinc-900 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      ) : userRole === 'pending' ? (
        <div className="bg-transparent border border-zinc-900 p-8 text-center mb-14">
          <p className="text-zinc-600 font-serif italic">
            Your account is pending approval. You will be able to comment once an admin approves your request.
          </p>
        </div>
      ) : (
        <div className="bg-transparent border border-zinc-900 p-8 text-center mb-14">
          <p className="text-zinc-600 mb-6 font-serif italic">
            You must be logged in to leave a comment or react to the discussion.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center px-6 py-3 border border-zinc-900 text-xs font-bold uppercase tracking-widest rounded-none text-white bg-red-800 hover:bg-red-900"
          >
            Log in
          </Link>
        </div>
      )}

      {loadError && (
        <div className="mb-8 p-4 border border-red-800 bg-red-50 text-red-800 text-xs font-bold uppercase tracking-widest">
          Failed to load comments. Please refresh the page.
        </div>
      )}

      <div className="space-y-6">
        {loading ? (
          <p className="text-zinc-500 font-serif italic text-center py-8">Loading comments...</p>
        ) : topLevelComments.length === 0 && (!article.comments || article.comments.length === 0) ? (
          <p className="text-zinc-500 font-serif italic text-center py-8">
            No comments yet. Be the first to share your thoughts!
          </p>
        ) : (
          <>
            {topLevelComments.map(comment => renderCommentCard(comment))}

            {/* Read-only fallback for legacy embedded comments prior to migration */}
            {article.comments && article.comments.length > 0 && (
              <div className="space-y-4 pt-6 border-t border-dashed border-zinc-300">
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                  Earlier comments
                </p>
                {article.comments.map((legacy) => (
                  <div key={legacy.id} className="bg-transparent p-6 border border-zinc-200">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-900">
                        {legacy.author}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                        {new Date(legacy.date).toLocaleDateString('en-IN', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <p className="text-zinc-800 text-base whitespace-pre-wrap font-serif leading-relaxed">
                      {legacy.text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Report Modal */}
      {reportingComment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#FAFAFA] p-8 border border-zinc-900 max-w-md w-full">
            <h3 className="text-2xl font-black mb-3 font-serif uppercase tracking-widest">
              Report Comment
            </h3>
            <p className="text-xs text-zinc-600 font-serif italic mb-4 line-clamp-2">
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
                className="w-full border border-zinc-900 focus:border-red-800 focus:ring-0 p-3 bg-transparent font-serif italic"
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => { setReportingComment(null); setReportReason(''); }}
                  className="px-5 py-2.5 border border-zinc-900 text-xs font-bold uppercase tracking-widest text-zinc-900 hover:bg-zinc-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingReport || !reportReason.trim()}
                  className="px-5 py-2.5 border border-zinc-900 text-xs font-bold uppercase tracking-widest text-white bg-red-800 hover:bg-red-900 disabled:opacity-50"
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
