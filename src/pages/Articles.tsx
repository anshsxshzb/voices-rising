import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useArticles, calculateReadTime } from '../lib/storage';
import { ArrowRight, Eye, Heart, MessageSquare, Search, ChevronLeft, ChevronRight } from 'lucide-react';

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
    <div className="bg-[#FAF8F5] dark:bg-[#111110] min-h-screen py-14 sm:py-20 transition-colors">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <header className="text-center pb-10 mb-12 border-b-2 border-[#161513] dark:border-[#EAE6DC]">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-red-800 dark:text-[#E05252] mb-3">
            Complete Index &bull; {publishedArticles.length} Essays
          </p>
          <h1 className="text-5xl sm:text-6xl font-black font-serif uppercase tracking-tight text-[#161513] dark:text-[#EAE6DC]">
            All Articles
          </h1>
          <p className="mt-4 text-lg text-[#5C584F] dark:text-[#9A968B] font-serif italic max-w-2xl mx-auto">
            Explore stories, essays, and reflections on human rights by teenagers across India.
          </p>
        </header>

        {/* Search & Sort Controls */}
        <div className="mb-12 space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 max-w-3xl mx-auto">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#5C584F] dark:text-[#9A968B] absolute left-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by title, author, or preview..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block w-full pl-7 pr-3 py-2.5 border-0 border-b border-[#161513] dark:border-[#EAE6DC] bg-transparent text-[#161513] dark:text-[#EAE6DC] placeholder-[#5C584F] dark:placeholder-[#9A968B] focus:outline-none focus:border-red-800 dark:focus:border-[#E05252] font-serif italic text-base"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="sm:w-44 py-2.5 px-2 border-0 border-b border-[#161513] dark:border-[#EAE6DC] bg-transparent text-[#161513] dark:text-[#EAE6DC] text-[10px] font-bold uppercase tracking-[0.16em] focus:outline-none focus:border-red-800 dark:focus:border-[#E05252]"
            >
              <option value="newest" className="bg-[#FAF8F5] dark:bg-[#171715]">Newest First</option>
              <option value="oldest" className="bg-[#FAF8F5] dark:bg-[#171715]">Oldest First</option>
              <option value="most_viewed" className="bg-[#FAF8F5] dark:bg-[#171715]">Most Viewed</option>
              <option value="most_liked" className="bg-[#FAF8F5] dark:bg-[#171715]">Most Liked</option>
            </select>
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => setSelectedTag(null)}
                className={`px-3 py-1 border text-[10px] font-bold uppercase tracking-[0.16em] transition-colors ${
                  selectedTag === null
                    ? 'border-[#161513] dark:border-[#EAE6DC] bg-[#161513] dark:bg-[#EAE6DC] text-white dark:text-[#111110]'
                    : 'border-[#D8D3C8] dark:border-[#32312D] text-[#5C584F] dark:text-[#9A968B] hover:border-[#161513] dark:hover:border-[#EAE6DC]'
                }`}
              >
                All
              </button>
              {allTags.map(tag => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(tag)}
                  className={`px-3 py-1 border text-[10px] font-bold uppercase tracking-[0.16em] transition-colors ${
                    selectedTag === tag
                      ? 'border-red-800 dark:border-[#E05252] bg-red-800 dark:bg-[#E05252] text-white'
                      : 'border-[#D8D3C8] dark:border-[#32312D] text-[#5C584F] dark:text-[#9A968B] hover:border-[#161513] dark:hover:border-[#EAE6DC]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Articles Index */}
        {loading ? (
          <div className="divide-y divide-[#D8D3C8] dark:divide-[#262522] border-t border-b border-[#161513] dark:border-[#32312D]">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="py-10 animate-pulse space-y-3">
                <div className="h-2.5 w-44 bg-[#E5E0D6] dark:bg-[#262522]" />
                <div className="h-8 w-3/4 bg-[#E5E0D6] dark:bg-[#262522]" />
                <div className="h-4 w-full bg-[#E5E0D6] dark:bg-[#262522]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-14 border-t border-b border-red-800 dark:border-[#E05252]">
            <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-red-800 dark:text-[#E05252]">Could not load articles</h3>
            <p className="mt-2 text-[#5C584F] dark:text-[#9A968B] font-serif italic">{error}</p>
          </div>
        ) : filteredAndSortedArticles.length === 0 ? (
          <div className="text-center py-16 border-t border-b border-[#D8D3C8] dark:border-[#262522]">
            <Search className="h-7 w-7 text-[#5C584F] dark:text-[#9A968B] mx-auto mb-3 opacity-60" />
            <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-[#161513] dark:text-[#EAE6DC]">No articles found</h3>
            <p className="mt-2 text-[#5C584F] dark:text-[#9A968B] font-serif italic">Try adjusting your search or filter criteria.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#D8D3C8] dark:divide-[#262522] border-t border-b border-[#161513] dark:border-[#32312D]">
            {paginatedArticles.map((article, idx) => (
              <article key={article.id} className="group py-10 grid md:grid-cols-12 gap-4 md:gap-8 items-start">
                <div className="md:col-span-3 space-y-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5C584F] dark:text-[#9A968B]">
                  <div className="font-serif text-2xl font-bold text-[#D8D3C8] dark:text-[#32312D] leading-none mb-2">
                    {String((currentPage - 1) * ITEMS_PER_PAGE + idx + 1).padStart(2, '0')}
                  </div>
                  <div className="text-[#161513] dark:text-[#EAE6DC]">{article.author}</div>
                  <div>
                    <time dateTime={article.date}>
                      {new Date(article.date).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </time>
                  </div>
                  <div className="text-red-800 dark:text-[#E05252]">
                    {article.readTime || calculateReadTime(article.content)} min read
                  </div>
                </div>

                <div className="md:col-span-9">
                  <Link to={`/articles/${article.id}`} className="block">
                    <h2 className="text-3xl sm:text-4xl font-bold font-serif tracking-tight text-[#161513] dark:text-[#EAE6DC] group-hover:text-red-800 dark:group-hover:text-[#E05252] transition-colors leading-tight">
                      {article.title}
                    </h2>
                    <p className="mt-3 text-base font-serif text-[#3E3C36] dark:text-[#C8C3B8] line-clamp-3 leading-relaxed">
                      {article.preview}
                    </p>
                  </Link>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                    <Link
                      to={`/articles/${article.id}`}
                      className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#161513] dark:text-[#EAE6DC] group-hover:text-red-800 dark:group-hover:text-[#E05252]"
                    >
                      Read Essay <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    <div className="flex items-center gap-4 text-xs text-[#5C584F] dark:text-[#9A968B]">
                      <span className="flex items-center gap-1" title="Views"><Eye className="h-3.5 w-3.5" />{article.views || 0}</span>
                      <span className="flex items-center gap-1" title="Likes"><Heart className="h-3.5 w-3.5" />{article.likedBy?.length || 0}</span>
                      <span className="flex items-center gap-1" title="Comments"><MessageSquare className="h-3.5 w-3.5" />{(article.commentCount || 0) + (article.comments?.length || 0)}</span>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-between gap-4">
            <button
              onClick={() => {
                setCurrentPage(p => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              disabled={currentPage === 1}
              className="inline-flex items-center gap-2 px-4 py-2 border border-[#161513] dark:border-[#EAE6DC] text-[10px] font-bold uppercase tracking-[0.16em] text-[#161513] dark:text-[#EAE6DC] disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setCurrentPage(i + 1);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`w-8 h-8 border text-[10px] font-bold ${
                    currentPage === i + 1
                      ? 'border-red-800 bg-red-800 text-white'
                      : 'border-[#161513] dark:border-[#EAE6DC] text-[#161513] dark:text-[#EAE6DC]'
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
              className="inline-flex items-center gap-2 px-4 py-2 border border-[#161513] dark:border-[#EAE6DC] text-[10px] font-bold uppercase tracking-[0.16em] text-[#161513] dark:text-[#EAE6DC] disabled:opacity-40"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
