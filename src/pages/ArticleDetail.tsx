import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useArticles, Article, useUserRole, incrementViewCount, toggleLike, calculateReadTime } from '../lib/storage';
import { Share2, Code, ArrowLeft, Eye, Heart } from 'lucide-react';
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
      <div className="min-h-screen bg-[#FAF8F5] dark:bg-[#111110] py-16 px-4">
        <div className="max-w-3xl mx-auto animate-pulse space-y-6">
          <div className="h-3 w-32 bg-[#E5E0D6] dark:bg-[#262522]" />
          <div className="h-14 w-5/6 bg-[#E5E0D6] dark:bg-[#262522]" />
          <div className="h-14 w-2/3 bg-[#E5E0D6] dark:bg-[#262522]" />
          <div className="h-px w-full bg-[#D8D3C8] dark:bg-[#262522]" />
          <div className="h-4 w-full bg-[#E5E0D6] dark:bg-[#262522]" />
          <div className="h-4 w-11/12 bg-[#E5E0D6] dark:bg-[#262522]" />
          <div className="h-4 w-4/5 bg-[#E5E0D6] dark:bg-[#262522]" />
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] dark:bg-[#111110] px-4">
        <div className="text-center border border-[#161513] dark:border-[#EAE6DC] p-12 max-w-md w-full">
          <h2 className="text-2xl font-bold font-serif uppercase tracking-wider text-[#161513] dark:text-[#EAE6DC]">Article not found</h2>
          <Link
            to="/articles"
            className="mt-6 inline-block text-xs font-bold uppercase tracking-[0.18em] text-red-800 dark:text-[#E05252] border-b border-red-800 dark:border-[#E05252] pb-1"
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
    setCopyMessage('Link copied to clipboard');
    setTimeout(() => setCopyMessage(''), 3000);
  };

  const handleEmbed = () => {
    const embedCode = `<iframe src="${window.location.href}" width="100%" height="600px" frameborder="0"></iframe>`;
    navigator.clipboard.writeText(embedCode);
    setCopyMessage('Embed code copied to clipboard');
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
    <div className="bg-[#FAF8F5] dark:bg-[#111110] min-h-screen transition-colors">
      {/* Unmistakable Sticky Reading Progress Bar right under the Navbar */}
      <div className="sticky top-16 z-40 bg-[#FAF8F5]/95 dark:bg-[#111110]/95 backdrop-blur-sm border-b border-[#D8D3C8] dark:border-[#262522]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between gap-4 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5C584F] dark:text-[#9A968B]">
          <Link to="/articles" className="inline-flex items-center gap-1.5 hover:text-[#161513] dark:hover:text-[#EAE6DC] shrink-0">
            <ArrowLeft className="w-3 h-3" /> Index
          </Link>
          <span className="truncate font-serif italic normal-case tracking-normal text-xs text-[#161513] dark:text-[#EAE6DC]">
            {article.title}
          </span>
          <span className="text-red-800 dark:text-[#E05252] shrink-0 tabular-nums">
            {Math.round(readProgress)}% read
          </span>
        </div>
        <div className="h-[3px] w-full bg-[#E5E0D6] dark:bg-[#262522]">
          <div
            className="h-full bg-red-800 dark:bg-[#E05252] transition-[width] duration-75"
            style={{ width: `${readProgress}%` }}
          />
        </div>
      </div>

      <div className="max-w-3xl mx-auto py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
        <article>
          <header className="mb-12">
            {article.tags && article.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {article.tags.map(tag => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 border border-red-800 dark:border-[#E05252] text-red-800 dark:text-[#E05252] text-[10px] font-bold uppercase tracking-[0.16em]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <h1 className="text-4xl sm:text-6xl font-black font-serif tracking-tight text-[#161513] dark:text-[#EAE6DC] leading-[1.06] mb-8">
              {article.title}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-b border-[#161513] dark:border-[#EAE6DC] py-4">
              <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5C584F] dark:text-[#9A968B]">
                <span className="text-[#161513] dark:text-[#EAE6DC]">By {article.author}</span>
                <span>&bull;</span>
                <time dateTime={article.date}>
                  {new Date(article.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
                </time>
                <span>&bull;</span>
                <span className="text-red-800 dark:text-[#E05252]">
                  {article.readTime || calculateReadTime(article.content)} min read
                </span>
                <span>&bull;</span>
                <span className="inline-flex items-center gap-1" title="Views">
                  <Eye className="h-3.5 w-3.5" /> {article.views || 0}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleLike}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-[10px] font-bold uppercase tracking-[0.16em] transition-colors ${
                    hasLiked
                      ? 'bg-red-800 dark:bg-[#E05252] text-white border-red-800 dark:border-[#E05252]'
                      : 'border-[#161513] dark:border-[#EAE6DC] text-[#161513] dark:text-[#EAE6DC] hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${hasLiked ? 'fill-current' : ''}`} />
                  {article.likedBy?.length || 0}
                </button>
                <button
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#161513] dark:border-[#EAE6DC] text-[10px] font-bold uppercase tracking-[0.16em] text-[#161513] dark:text-[#EAE6DC] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Share2 className="w-3.5 h-3.5" /> Share
                </button>
                <button
                  onClick={handleEmbed}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#161513] dark:border-[#EAE6DC] text-[10px] font-bold uppercase tracking-[0.16em] text-[#161513] dark:text-[#EAE6DC] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Code className="w-3.5 h-3.5" /> Embed
                </button>
              </div>
            </div>

            {copyMessage && (
              <div className="mt-4 p-3 border border-[#161513] dark:border-[#EAE6DC] text-[10px] font-bold uppercase tracking-[0.16em] text-center text-[#161513] dark:text-[#EAE6DC]">
                {copyMessage}
              </div>
            )}
          </header>

          {/* Essay Body with pronounced drop cap */}
          <div className="article-dropcap prose prose-lg prose-zinc dark:prose-invert max-w-[68ch] mx-auto font-serif text-[#22201D] dark:text-[#E6E2D8] leading-[1.85] prose-headings:font-serif prose-headings:tracking-tight prose-blockquote:border-l-2 prose-blockquote:border-red-800 dark:prose-blockquote:border-[#E05252] prose-blockquote:italic prose-a:text-red-800 dark:prose-a:text-[#E05252] mb-20">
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
