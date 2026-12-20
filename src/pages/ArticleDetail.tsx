import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useArticles, Article, useUserRole, incrementViewCount, toggleLike, calculateReadTime } from '../lib/storage';
import { Calendar, Share2, Code, ArrowLeft, Eye, Heart } from 'lucide-react';
import { auth } from '../lib/firebase';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CommentsSection from '../components/CommentsSection';

export default function ArticleDetail() {
  const { id } = useParams<{ id: string }>();
  const { articles, loading } = useArticles();
  const [article, setArticle] = useState<Article | null>(null);
  const [copyMessage, setCopyMessage] = useState('');
  const [readProgress, setReadProgress] = useState(0);

  const userRole = useUserRole();

  useEffect(() => {
    if (id && articles.length > 0) {
      const found = articles.find(a => a.id === id);
      if (found) setArticle(found);
    }
  }, [id, articles]);

  useEffect(() => {
    if (id && article && !loading) {
      const viewedArticles = JSON.parse(localStorage.getItem('viewedArticles') || '[]');
      if (!viewedArticles.includes(id)) {
        incrementViewCount(id).catch(console.error);
        viewedArticles.push(id);
        localStorage.setItem('viewedArticles', JSON.stringify(viewedArticles));
      }
    }
  }, [id, article?.id, loading]);

  // Reading progress bar listener
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [article?.id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F7F4] dark:bg-[#0E0F11]">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#E6E2DA] dark:border-[#272A30] border-t-red-700 dark:border-t-red-400"></div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F7F4] dark:bg-[#0E0F11] px-4">
        <div className="text-center rounded-3xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-12 max-w-md w-full">
          <h2 className="text-2xl font-bold font-serif text-[#141413] dark:text-[#F2EFE9]">Article not found</h2>
          <Link
            to="/articles"
            className="mt-6 inline-flex items-center px-6 py-2.5 rounded-full text-xs font-semibold text-white bg-[#141413] dark:bg-[#F2EFE9] dark:text-[#0E0F11]"
          >
            Return to all articles
          </Link>
        </div>
      </div>
    );
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: article.title,
          text: `Check out "${article.title}" by ${article.author} on Voices Rising`,
          url: window.location.href,
        });
        return;
      } catch (err) {
        console.error('Error sharing:', err);
      }
    }
    navigator.clipboard.writeText(window.location.href);
    setCopyMessage('Link copied to clipboard!');
    setTimeout(() => setCopyMessage(''), 3000);
  };

  const handleEmbed = () => {
    const embedCode = `<iframe src="${window.location.href}" width="100%" height="600px" frameborder="0"></iframe>`;
    navigator.clipboard.writeText(embedCode);
    setCopyMessage('Embed code copied to clipboard!');
    setTimeout(() => setCopyMessage(''), 3000);
  };

  const handleLike = async () => {
    if (!userRole || userRole === 'pending') {
      alert('You must be an approved reader to like articles.');
      return;
    }
    const userEmail = auth.currentUser?.email?.toLowerCase();
    if (!userEmail || !id) return;

    await toggleLike(id, userEmail, article.likedBy || []);
  };

  const currentUserEmail = auth.currentUser?.email?.toLowerCase();
  const hasLiked = currentUserEmail
    ? (article.likedBy || []).some(email => email.toLowerCase() === currentUserEmail)
    : false;

  return (
    <div className="bg-[#F8F7F4] dark:bg-[#0E0F11] min-h-screen transition-colors">
      {/* Reading progress bar */}
      <div
        className="fixed top-0 left-0 h-[3px] bg-red-700 dark:bg-red-400 z-[60] transition-[width] duration-75"
        style={{ width: `${readProgress}%` }}
      />

      <div className="max-w-3xl mx-auto py-12 sm:py-20 px-4 sm:px-6 lg:px-8">
        <Link
          to="/articles"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9] mb-10 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Articles
        </Link>

        <article>
          <header className="mb-12">
            {article.tags && article.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {article.tags.map(tag => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-400 text-[11px] font-semibold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold font-serif tracking-tight text-[#141413] dark:text-[#F2EFE9] leading-[1.08] mb-8">
              {article.title}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-4 py-5 border-t border-b border-[#E6E2DA] dark:border-[#272A30]">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-full bg-[#141413] dark:bg-[#F2EFE9] text-white dark:text-[#0E0F11] flex items-center justify-center font-serif font-bold text-sm shrink-0">
                  {article.author.charAt(0).toUpperCase()}
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#141413] dark:text-[#F2EFE9]">{article.author}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#63615C] dark:text-[#9C9A93]">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      <time dateTime={article.date}>
                        {new Date(article.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
                      </time>
                    </span>
                    <span>&bull;</span>
                    <span className="text-red-700 dark:text-red-400 font-medium">
                      {article.readTime || calculateReadTime(article.content)} min read
                    </span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1" title="Views">
                      <Eye className="h-3 w-3" /> {article.views || 0}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleLike}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    hasLiked
                      ? 'bg-red-700 dark:bg-red-500 text-white border-red-700 dark:border-red-500'
                      : 'bg-white dark:bg-[#16181C] text-[#141413] dark:text-[#F2EFE9] border-[#E6E2DA] dark:border-[#272A30] hover:border-red-700 dark:hover:border-red-400'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-current' : ''}`} />
                  {article.likedBy?.length || 0}
                </button>
                <button
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#141413] dark:text-[#F2EFE9] hover:border-[#141413] dark:hover:border-[#9C9A93] transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" /> Share
                </button>
                <button
                  onClick={handleEmbed}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#141413] dark:text-[#F2EFE9] hover:border-[#141413] dark:hover:border-[#9C9A93] transition-colors"
                >
                  <Code className="w-3.5 h-3.5" /> Embed
                </button>
              </div>
            </div>

            {copyMessage && (
              <div className="mt-4 px-4 py-2.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#141413] dark:text-[#F2EFE9] text-xs font-medium text-center">
                {copyMessage}
              </div>
            )}
          </header>

          {/* Body with drop cap & optimal reading width */}
          <div className="article-dropcap prose prose-lg prose-zinc dark:prose-invert max-w-[68ch] mx-auto font-serif text-[#23221F] dark:text-[#E8E4DC] leading-[1.8] prose-headings:font-serif prose-headings:tracking-tight prose-blockquote:border-red-700 dark:prose-blockquote:border-red-400 prose-a:text-red-700 dark:prose-a:text-red-400 mb-20">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {article.content}
            </ReactMarkdown>
          </div>
        </article>

        <CommentsSection article={article} />
      </div>
    </div>
  );
}
