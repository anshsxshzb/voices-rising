import { Link } from 'react-router-dom';
import { useArticles, calculateReadTime } from '../lib/storage';
import { ArrowRight, BookOpen, Eye, Heart, MessageSquare, Sparkles } from 'lucide-react';

export default function Home() {
  const { articles, loading } = useArticles();
  const publishedArticles = articles.filter(a => a.published);
  const leadArticle = publishedArticles[0];
  const secondaryArticles = publishedArticles.slice(1, 5);

  return (
    <div className="bg-[#F8F7F4] dark:bg-[#0E0F11] transition-colors">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E6E2DA] dark:border-[#272A30]">
        <div className="max-w-6xl mx-auto py-20 sm:py-28 px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-50 dark:bg-red-500/10 border border-red-200/70 dark:border-red-500/20 text-red-700 dark:text-red-400 text-xs font-medium tracking-wide mb-8">
            <Sparkles className="w-3.5 h-3.5" />
            Youth Journal &bull; Human Rights &bull; India
          </div>
          <h1 className="text-5xl sm:text-7xl lg:text-8xl font-bold font-serif tracking-tight text-[#141413] dark:text-[#F2EFE9] leading-[1.04]">
            Voices <span className="italic font-medium text-red-700 dark:text-red-400">Rising</span>
          </h1>
          <p className="mt-6 text-base sm:text-lg md:text-xl text-[#63615C] dark:text-[#9C9A93] max-w-2xl mx-auto leading-relaxed">
            Empowering teenagers in India to write, reflect, and advocate for human rights. Your voice matters, your stories inspire change.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
            <Link
              to="/articles"
              className="inline-flex justify-center items-center px-7 py-3.5 rounded-full text-sm font-semibold text-white bg-[#141413] dark:bg-[#F2EFE9] dark:text-[#0E0F11] hover:opacity-90 transition-all shadow-sm"
            >
              Read Articles <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <Link
              to="/about"
              className="inline-flex justify-center items-center px-7 py-3.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-sm font-semibold text-[#141413] dark:text-[#F2EFE9] bg-white dark:bg-[#16181C] hover:border-[#141413] dark:hover:border-[#9C9A93] transition-colors"
            >
              Our Mission
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Stories */}
      <section className="max-w-6xl mx-auto py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-10 pb-4 border-b border-[#E6E2DA] dark:border-[#272A30]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-700 dark:text-red-400 mb-1">Latest Dispatches</p>
            <h2 className="text-3xl font-bold font-serif tracking-tight text-[#141413] dark:text-[#F2EFE9]">Featured Voices</h2>
          </div>
          <Link to="/articles" className="text-xs font-semibold text-[#63615C] dark:text-[#9C9A93] hover:text-red-700 dark:hover:text-red-400 flex items-center gap-1 transition-colors">
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-2">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-8 animate-pulse space-y-4">
                <div className="h-3 w-28 rounded bg-[#E6E2DA] dark:bg-[#272A30]" />
                <div className="h-7 w-3/4 rounded bg-[#E6E2DA] dark:bg-[#272A30]" />
                <div className="h-4 w-full rounded bg-[#E6E2DA] dark:bg-[#272A30]" />
                <div className="h-4 w-2/3 rounded bg-[#E6E2DA] dark:bg-[#272A30]" />
              </div>
            ))}
          </div>
        ) : publishedArticles.length === 0 ? (
          <p className="text-center text-[#63615C] dark:text-[#9C9A93] py-16 font-serif italic">No articles published yet.</p>
        ) : (
          <div className="space-y-8">
            {/* Lead Story */}
            {leadArticle && (
              <Link
                to={`/articles/${leadArticle.id}`}
                className="group block rounded-3xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-8 sm:p-12 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#63615C] dark:text-[#9C9A93] mb-5">
                  <span className="px-2.5 py-0.5 rounded-full bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-400 font-semibold">Latest</span>
                  <span>{new Date(leadArticle.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                  <span>&bull;</span>
                  <span>{leadArticle.readTime || calculateReadTime(leadArticle.content)} min read</span>
                </div>
                <h3 className="text-3xl sm:text-5xl font-bold font-serif tracking-tight text-[#141413] dark:text-[#F2EFE9] group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors leading-[1.12] max-w-4xl">
                  {leadArticle.title}
                </h3>
                <p className="mt-5 text-base sm:text-lg text-[#63615C] dark:text-[#9C9A93] line-clamp-3 leading-relaxed max-w-3xl">
                  {leadArticle.preview}
                </p>
                <div className="mt-8 pt-6 border-t border-[#E6E2DA] dark:border-[#272A30] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="h-9 w-9 rounded-full bg-[#141413] dark:bg-[#F2EFE9] text-white dark:text-[#0E0F11] flex items-center justify-center font-serif font-bold text-sm">
                      {leadArticle.author.charAt(0).toUpperCase()}
                    </span>
                    <span className="text-sm font-semibold text-[#141413] dark:text-[#F2EFE9]">{leadArticle.author}</span>
                  </div>
                  <div className="flex items-center gap-5 text-xs text-[#63615C] dark:text-[#9C9A93]">
                    <span className="flex items-center gap-1.5" title="Views"><Eye className="h-4 w-4" />{leadArticle.views || 0}</span>
                    <span className="flex items-center gap-1.5" title="Likes"><Heart className="h-4 w-4" />{leadArticle.likedBy?.length || 0}</span>
                    <span className="flex items-center gap-1.5" title="Comments"><MessageSquare className="h-4 w-4" />{(leadArticle.commentCount || 0) + (leadArticle.comments?.length || 0)}</span>
                  </div>
                </div>
              </Link>
            )}

            {/* Secondary Grid */}
            {secondaryArticles.length > 0 && (
              <div className="grid gap-6 md:grid-cols-2">
                {secondaryArticles.map((article) => (
                  <Link
                    key={article.id}
                    to={`/articles/${article.id}`}
                    className="group flex flex-col justify-between rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-7 hover:shadow-md hover:-translate-y-0.5 transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs text-[#63615C] dark:text-[#9C9A93] mb-4">
                        <span className="text-red-700 dark:text-red-400 font-medium">
                          {new Date(article.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </span>
                        <span>{article.readTime || calculateReadTime(article.content)} min read</span>
                      </div>
                      <h3 className="text-2xl font-bold font-serif tracking-tight text-[#141413] dark:text-[#F2EFE9] group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors leading-snug">
                        {article.title}
                      </h3>
                      <p className="mt-3 text-sm text-[#63615C] dark:text-[#9C9A93] line-clamp-3 leading-relaxed">
                        {article.preview}
                      </p>
                      {article.tags && article.tags.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {article.tags.slice(0, 3).map(tag => (
                            <span key={tag} className="px-2.5 py-0.5 rounded-full bg-[#F8F7F4] dark:bg-white/5 border border-[#E6E2DA] dark:border-[#272A30] text-[11px] font-medium text-[#63615C] dark:text-[#9C9A93]">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="mt-6 pt-5 border-t border-[#E6E2DA] dark:border-[#272A30] flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#141413] dark:text-[#F2EFE9]">{article.author}</span>
                      <div className="flex items-center gap-3.5 text-xs text-[#63615C] dark:text-[#9C9A93]">
                        <span className="flex items-center gap-1" title="Views"><Eye className="h-3.5 w-3.5" />{article.views || 0}</span>
                        <span className="flex items-center gap-1" title="Likes"><Heart className="h-3.5 w-3.5" />{article.likedBy?.length || 0}</span>
                        <span className="flex items-center gap-1" title="Comments"><MessageSquare className="h-3.5 w-3.5" />{(article.commentCount || 0) + (article.comments?.length || 0)}</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Call to Action */}
      <section className="px-4 sm:px-6 lg:px-8 pb-20">
        <div className="max-w-6xl mx-auto rounded-3xl bg-[#141413] dark:bg-[#16181C] border border-transparent dark:border-[#272A30] px-8 py-14 sm:p-16 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div>
            <h2 className="text-3xl sm:text-4xl font-bold font-serif tracking-tight text-white">
              Ready to share your voice?
            </h2>
            <p className="mt-2 text-base sm:text-lg text-[#B8B4AC] font-serif italic">
              Join our community of young writers advocating for change.
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center justify-center px-7 py-3.5 rounded-full text-sm font-semibold text-[#141413] bg-white hover:bg-[#F8F7F4] transition-colors shrink-0"
          >
            <BookOpen className="w-4 h-4 mr-2.5" />
            Start Reading
          </Link>
        </div>
      </section>
    </div>
  );
}
