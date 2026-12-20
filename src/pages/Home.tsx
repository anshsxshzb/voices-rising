import { Link } from 'react-router-dom';
import { useArticles, useUserRole, calculateReadTime } from '../lib/storage';
import { ArrowRight, Eye, Heart, MessageSquare } from 'lucide-react';

export default function Home() {
  const { articles, loading } = useArticles();
  const userRole = useUserRole();
  const publishedArticles = articles.filter(a => a.published);
  const leadArticle = publishedArticles[0];
  const sidebarArticles = publishedArticles.slice(1, 4);
  const archiveGrid = publishedArticles.slice(4, 7);

  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="bg-[#FAF8F5] dark:bg-[#111110] transition-colors">
      {/* Broadsheet Masthead */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#5C584F] dark:text-[#9A968B] border-t border-b border-[#161513] dark:border-[#32312D] py-2 mb-8">
          <span>Vol. I &bull; Youth Press</span>
          <span className="hidden sm:inline">{todayLabel}</span>
          <span>Human Rights &bull; India</span>
        </div>

        <div className="text-center pb-8 border-b-2 border-[#161513] dark:border-[#EAE6DC]">
          <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black font-serif uppercase tracking-tight text-[#161513] dark:text-[#EAE6DC] leading-none">
            Voices Rising
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#5C584F] dark:text-[#9A968B] font-serif italic max-w-2xl mx-auto">
            Essays, dissent, and reflections on human rights, education, and freedom by teenagers across India.
          </p>
        </div>
      </header>

      {/* Main Magazine Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
        {loading ? (
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-0">
            <div className="lg:col-span-8 lg:pr-10 lg:border-r border-[#D8D3C8] dark:border-[#262522] animate-pulse space-y-5">
              <div className="h-3 w-36 bg-[#E5E0D6] dark:bg-[#262522]" />
              <div className="h-12 w-5/6 bg-[#E5E0D6] dark:bg-[#262522]" />
              <div className="h-12 w-2/3 bg-[#E5E0D6] dark:bg-[#262522]" />
              <div className="h-4 w-full bg-[#E5E0D6] dark:bg-[#262522]" />
              <div className="h-4 w-4/5 bg-[#E5E0D6] dark:bg-[#262522]" />
            </div>
            <div className="lg:col-span-4 lg:pl-10 space-y-6 animate-pulse">
              {[1, 2, 3].map(i => (
                <div key={i} className="pb-6 border-b border-[#D8D3C8] dark:border-[#262522] space-y-2.5">
                  <div className="h-2.5 w-24 bg-[#E5E0D6] dark:bg-[#262522]" />
                  <div className="h-6 w-full bg-[#E5E0D6] dark:bg-[#262522]" />
                  <div className="h-3 w-3/4 bg-[#E5E0D6] dark:bg-[#262522]" />
                </div>
              ))}
            </div>
          </div>
        ) : publishedArticles.length === 0 ? (
          <p className="text-center text-[#5C584F] dark:text-[#9A968B] py-16 font-serif italic">No articles published yet.</p>
        ) : (
          <>
            {/* Top Fold: Lead Story (2/3) + Sidebar Dispatches (1/3) */}
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-0 pb-12 border-b border-[#161513] dark:border-[#32312D]">
              {/* Lead Essay */}
              {leadArticle && (
                <article className="lg:col-span-8 lg:pr-10 lg:border-r border-[#D8D3C8] dark:border-[#262522] flex flex-col justify-between group">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-red-800 dark:text-[#E05252] mb-4">
                      <span>Lead Essay</span>
                      <span className="text-[#5C584F] dark:text-[#9A968B]">&bull;</span>
                      <span className="text-[#5C584F] dark:text-[#9A968B]">
                        {new Date(leadArticle.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
                      </span>
                      <span className="text-[#5C584F] dark:text-[#9A968B]">&bull;</span>
                      <span className="text-[#5C584F] dark:text-[#9A968B]">
                        {leadArticle.readTime || calculateReadTime(leadArticle.content)} min read
                      </span>
                    </div>

                    <Link to={`/articles/${leadArticle.id}`} className="block">
                      <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black font-serif tracking-tight text-[#161513] dark:text-[#EAE6DC] leading-[1.06] group-hover:text-red-800 dark:group-hover:text-[#E05252] transition-colors">
                        {leadArticle.title}
                      </h2>
                      <div className="mt-6 font-serif text-lg sm:text-xl text-[#3E3C36] dark:text-[#C8C3B8] leading-relaxed article-dropcap">
                        <p>{leadArticle.preview}</p>
                      </div>
                    </Link>
                  </div>

                  <div className="mt-8 pt-5 border-t border-[#D8D3C8] dark:border-[#262522] flex flex-wrap items-center justify-between gap-4">
                    <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#161513] dark:text-[#EAE6DC]">
                      By {leadArticle.author}
                    </span>
                    <div className="flex items-center gap-5 text-xs text-[#5C584F] dark:text-[#9A968B]">
                      <span className="flex items-center gap-1.5" title="Views"><Eye className="h-3.5 w-3.5" />{leadArticle.views || 0}</span>
                      <span className="flex items-center gap-1.5" title="Likes"><Heart className="h-3.5 w-3.5" />{leadArticle.likedBy?.length || 0}</span>
                      <span className="flex items-center gap-1.5" title="Comments"><MessageSquare className="h-3.5 w-3.5" />{(leadArticle.commentCount || 0) + (leadArticle.comments?.length || 0)}</span>
                      <Link
                        to={`/articles/${leadArticle.id}`}
                        className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#161513] dark:text-[#EAE6DC] group-hover:text-red-800 dark:group-hover:text-[#E05252]"
                      >
                        Read <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </article>
              )}

              {/* Right Column: Latest Dispatches */}
              <aside className="lg:col-span-4 lg:pl-10 flex flex-col">
                <div className="flex items-center justify-between pb-3 mb-6 border-b border-[#161513] dark:border-[#EAE6DC]">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#161513] dark:text-[#EAE6DC]">
                    Recent Dispatches
                  </h3>
                  <Link to="/articles" className="text-[10px] font-bold uppercase tracking-[0.16em] text-red-800 dark:text-[#E05252] hover:underline">
                    All &rarr;
                  </Link>
                </div>

                <div className="divide-y divide-[#D8D3C8] dark:divide-[#262522] flex-1">
                  {sidebarArticles.map((article, idx) => (
                    <article key={article.id} className="py-5 first:pt-0 group">
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5C584F] dark:text-[#9A968B] mb-2">
                        <span className="text-red-800 dark:text-[#E05252]">0{idx + 2}</span>
                        <span>&bull;</span>
                        <span>{new Date(article.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      </div>
                      <Link to={`/articles/${article.id}`} className="block">
                        <h4 className="text-xl font-bold font-serif leading-snug text-[#161513] dark:text-[#EAE6DC] group-hover:text-red-800 dark:group-hover:text-[#E05252] transition-colors">
                          {article.title}
                        </h4>
                        <p className="mt-2 text-sm text-[#5C584F] dark:text-[#9A968B] line-clamp-2 font-serif leading-relaxed">
                          {article.preview}
                        </p>
                      </Link>
                      <div className="mt-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C584F] dark:text-[#9A968B]">
                        <span>{article.author}</span>
                        <span>{article.readTime || calculateReadTime(article.content)} min</span>
                      </div>
                    </article>
                  ))}
                </div>
              </aside>
            </div>

            {/* Second Fold: 3-Column Editorial Index */}
            {archiveGrid.length > 0 && (
              <div className="pt-12">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#161513] dark:text-[#EAE6DC]">
                    From the Archive
                  </h3>
                  <Link
                    to="/articles"
                    className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#161513] dark:text-[#EAE6DC] hover:text-red-800 dark:hover:text-[#E05252]"
                  >
                    Browse Full Archive <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid md:grid-cols-3 gap-8 md:gap-0 md:divide-x divide-[#D8D3C8] dark:divide-[#262522]">
                  {archiveGrid.map((article, idx) => (
                    <article
                      key={article.id}
                      className={`group flex flex-col justify-between ${idx === 0 ? 'md:pr-8' : idx === 1 ? 'md:px-8' : 'md:pl-8'}`}
                    >
                      <div>
                        <span className="font-serif text-3xl font-bold text-[#D8D3C8] dark:text-[#32312D] block mb-3">
                          0{idx + 5}
                        </span>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-red-800 dark:text-[#E05252] mb-2">
                          {new Date(article.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </p>
                        <Link to={`/articles/${article.id}`} className="block">
                          <h4 className="text-2xl font-bold font-serif leading-snug text-[#161513] dark:text-[#EAE6DC] group-hover:text-red-800 dark:group-hover:text-[#E05252] transition-colors">
                            {article.title}
                          </h4>
                          <p className="mt-3 text-sm text-[#5C584F] dark:text-[#9A968B] line-clamp-3 font-serif leading-relaxed">
                            {article.preview}
                          </p>
                        </Link>
                      </div>
                      <div className="mt-6 pt-4 border-t border-[#D8D3C8] dark:border-[#262522] flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.14em] text-[#5C584F] dark:text-[#9A968B]">
                        <span className="text-[#161513] dark:text-[#EAE6DC]">{article.author}</span>
                        <span className="flex items-center gap-3">
                          <span className="flex items-center gap-1"><Eye className="h-3 w-3" />{article.views || 0}</span>
                          <span className="flex items-center gap-1"><Heart className="h-3 w-3" />{article.likedBy?.length || 0}</span>
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Editorial Callout Band */}
      <section className="border-t-2 border-[#161513] dark:border-[#32312D] bg-[#161513] dark:bg-[#171715] text-white">
        <div className="max-w-7xl mx-auto py-14 px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E05252] mb-2">
              {userRole === 'admin'
                ? 'Editorial Desk'
                : userRole === 'writer'
                ? 'Contributor Desk'
                : userRole === 'pending'
                ? 'Account Status'
                : 'Call for Submissions'}
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold font-serif tracking-tight">
              {userRole === 'admin'
                ? 'Manage the publication.'
                : userRole === 'writer'
                ? 'Ready to write your next essay?'
                : userRole === 'pending'
                ? 'Your request is under review.'
                : 'Have something worth questioning?'}
            </h2>
            <p className="mt-2 font-serif italic text-[#B8B3A7]">
              {userRole === 'admin'
                ? 'Review pending essays, readers, writer applications, and flagged comments.'
                : userRole === 'writer'
                ? 'Open the Writer Studio to draft, revise, and submit essays for review.'
                : userRole === 'reader'
                ? 'Apply to become a writer and share your essays with our readership.'
                : userRole === 'pending'
                ? 'Browse published essays while our editors review your access request.'
                : 'Sign in as a reader, join the discussion, or apply to publish your essay.'}
            </p>
          </div>
          <Link
            to={
              userRole === 'admin'
                ? '/admin'
                : userRole === 'writer'
                ? '/writer'
                : userRole === 'reader'
                ? '/reader'
                : userRole === 'pending'
                ? '/articles'
                : '/login'
            }
            className="inline-flex items-center justify-center px-8 py-3.5 border border-white text-xs font-bold uppercase tracking-[0.18em] text-[#161513] bg-white hover:bg-[#FAF8F5] transition-colors shrink-0"
          >
            {userRole === 'admin'
              ? 'Open Admin Dashboard'
              : userRole === 'writer'
              ? 'Open Writer Studio'
              : userRole === 'reader'
              ? 'Apply to Write'
              : userRole === 'pending'
              ? 'Browse Articles'
              : 'Join Voices Rising'}
          </Link>
        </div>
      </section>
    </div>
  );
}
