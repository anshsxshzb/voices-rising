import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useArticles, calculateReadTime } from '../lib/storage';
import { Calendar, ArrowRight, Eye, Heart, MessageSquare, Search, ChevronLeft, ChevronRight } from 'lucide-react';

export default function Articles() {
  const { articles, loading, error } = useArticles();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'most_viewed' | 'most_liked'>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const publishedArticles = articles.filter(a => a.published);

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    publishedArticles.forEach(article => {
      article.tags?.forEach(tag => tags.add(tag));
    });
    return Array.from(tags).sort();
  }, [publishedArticles]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedTag, sortBy]);

  const filteredAndSortedArticles = useMemo(() => {
    const result = publishedArticles.filter(article => {
      const matchesSearch =
        article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.preview.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.author.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesTag = selectedTag ? article.tags?.includes(selectedTag) : true;
      return matchesSearch && matchesTag;
    });

    result.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        case 'most_viewed':
          return (b.views || 0) - (a.views || 0);
        case 'most_liked':
          return (b.likedBy?.length || 0) - (a.likedBy?.length || 0);
        case 'newest':
        default:
          return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
    });

    return result;
  }, [publishedArticles, searchQuery, selectedTag, sortBy]);

  const totalPages = Math.ceil(filteredAndSortedArticles.length / ITEMS_PER_PAGE);
  const paginatedArticles = filteredAndSortedArticles.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="bg-[#F8F7F4] dark:bg-[#0E0F11] min-h-screen py-16 sm:py-24 transition-colors">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header — fixed tracking so words breathe cleanly */}
        <div className="text-center mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-700 dark:text-red-400 mb-3">
            The Archive
          </p>
          <h1 className="text-4xl sm:text-6xl font-bold font-serif tracking-tight text-[#141413] dark:text-[#F2EFE9]">
            All Articles
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#63615C] dark:text-[#9C9A93] font-serif italic max-w-2xl mx-auto">
            Explore stories, essays, and reflections on human rights by teenagers across India.
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="mb-12 space-y-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#63615C] dark:text-[#9C9A93] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by title, author, or keyword..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block w-full pl-11 pr-4 py-3 rounded-full border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#141413] dark:text-[#F2EFE9] placeholder-[#63615C] dark:placeholder-[#9C9A93] text-sm focus:outline-none focus:border-red-700 dark:focus:border-red-400 transition-colors"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="sm:w-44 px-4 py-3 rounded-full border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#141413] dark:text-[#F2EFE9] text-xs font-semibold focus:outline-none focus:border-red-700 dark:focus:border-red-400 transition-colors"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="most_viewed">Most Viewed</option>
              <option value="most_liked">Most Liked</option>
            </select>
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => setSelectedTag(null)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  selectedTag === null
                    ? 'bg-[#141413] text-white dark:bg-[#F2EFE9] dark:text-[#0E0F11]'
                    : 'border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9]'
                }`}
              >
                All Topics
              </button>
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(tag)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    selectedTag === tag
                      ? 'bg-red-700 text-white dark:bg-red-500'
                      : 'border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Articles List */}
        <div className="space-y-6">
          {loading ? (
            [1, 2, 3].map(i => (
              <div key={i} className="rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-8 animate-pulse space-y-4">
                <div className="h-3 w-40 rounded bg-[#E6E2DA] dark:bg-[#272A30]" />
                <div className="h-7 w-3/4 rounded bg-[#E6E2DA] dark:bg-[#272A30]" />
                <div className="h-4 w-full rounded bg-[#E6E2DA] dark:bg-[#272A30]" />
              </div>
            ))
          ) : error ? (
            <div className="rounded-2xl border border-red-300 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 p-12 text-center">
              <h3 className="text-lg font-bold text-red-700 dark:text-red-400">Could not load articles</h3>
              <p className="mt-2 text-sm text-[#63615C] dark:text-[#9C9A93]">{error}</p>
            </div>
          ) : filteredAndSortedArticles.length === 0 ? (
            <div className="rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-center py-16 px-6">
              <Search className="h-8 w-8 text-[#63615C] dark:text-[#9C9A93] mx-auto mb-3 opacity-60" />
              <h3 className="text-lg font-semibold text-[#141413] dark:text-[#F2EFE9]">No articles found</h3>
              <p className="mt-1 text-sm text-[#63615C] dark:text-[#9C9A93]">Try adjusting your search or filter criteria.</p>
            </div>
          ) : (
            <>
              {paginatedArticles.map((article) => (
                <article
                  key={article.id}
                  className="group rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] p-7 sm:p-8 hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#63615C] dark:text-[#9C9A93] mb-4">
                    <span className="font-semibold text-[#141413] dark:text-[#F2EFE9]">{article.author}</span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      <time dateTime={article.date}>
                        {new Date(article.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </time>
                    </span>
                    <span>&bull;</span>
                    <span className="text-red-700 dark:text-red-400 font-medium">
                      {article.readTime || calculateReadTime(article.content)} min read
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-bold font-serif tracking-tight text-[#141413] dark:text-[#F2EFE9] mb-3 leading-snug">
                    <Link to={`/articles/${article.id}`} className="group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors">
                      {article.title}
                    </Link>
                  </h2>

                  <p className="text-sm sm:text-base text-[#63615C] dark:text-[#9C9A93] line-clamp-3 leading-relaxed mb-6">
                    {article.preview}
                  </p>

                  <div className="pt-5 border-t border-[#E6E2DA] dark:border-[#272A30] flex flex-wrap items-center justify-between gap-4">
                    <Link
                      to={`/articles/${article.id}`}
                      className="inline-flex items-center text-xs font-semibold text-[#141413] dark:text-[#F2EFE9] group-hover:text-red-700 dark:group-hover:text-red-400 transition-colors"
                    >
                      Read Article <ArrowRight className="ml-1.5 w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>

                    <div className="flex items-center gap-4 text-xs text-[#63615C] dark:text-[#9C9A93]">
                      <span className="flex items-center gap-1" title="Views"><Eye className="h-3.5 w-3.5" />{article.views || 0}</span>
                      <span className="flex items-center gap-1" title="Likes"><Heart className="h-3.5 w-3.5" />{article.likedBy?.length || 0}</span>
                      <span className="flex items-center gap-1" title="Comments"><MessageSquare className="h-3.5 w-3.5" />{(article.commentCount || 0) + (article.comments?.length || 0)}</span>
                    </div>
                  </div>
                </article>
              ))}

              {totalPages > 1 && (
                <div className="mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <button
                    onClick={() => {
                      setCurrentPage(p => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    disabled={currentPage === 1}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-xs font-semibold text-[#141413] dark:text-[#F2EFE9] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#141413] dark:hover:border-[#9C9A93] transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous
                  </button>
                  <div className="flex items-center gap-1.5">
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setCurrentPage(i + 1);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                          currentPage === i + 1
                            ? 'bg-[#141413] text-white dark:bg-[#F2EFE9] dark:text-[#0E0F11]'
                            : 'border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#63615C] dark:text-[#9C9A93]'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      setCurrentPage(p => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-xs font-semibold text-[#141413] dark:text-[#F2EFE9] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#141413] dark:hover:border-[#9C9A93] transition-colors"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
