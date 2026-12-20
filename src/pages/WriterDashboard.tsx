import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWriterArticles, addArticle, updateArticle, deleteArticle, Article, calculateReadTime } from '../lib/storage';
import { Edit2, Trash2, Plus, Check, X, Send } from 'lucide-react';
import { auth } from '../lib/firebase';
import SimpleMdeEditor from "react-simplemde-editor";
import "easymde/dist/easymde.min.css";

export default function WriterDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'all' | 'published' | 'pending' | 'draft' | 'rejected'>('all');
  
  const { articles, loading: articlesLoading } = useWriterArticles();
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Article>>({});
  const [tagsInput, setTagsInput] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    const role = localStorage.getItem('userRole');
    if (role !== 'writer') {
      navigate('/login');
    }
  }, [navigate]);

  const handleEdit = (article: Article) => {
    setIsEditing(article.id);
    setEditForm(article);
    setTagsInput(article.tags?.join(', ') || '');
  };

  const handleSave = async () => {
    if (isEditing) {
      // Writers can't change status to published directly when editing
      const { id: _id, ...updateData } = editForm;
      
      updateData.tags = tagsInput.split(',').map(t => t.trim()).filter(t => t.length > 0);
      if (updateData.content) {
        updateData.readTime = calculateReadTime(updateData.content);
      }

      if (updateData.status === 'published') {
        // If it was already published, they can edit content but it stays published
      } else if (updateData.status === 'pending') {
         // keep it pending
      } else {
         updateData.status = 'draft';
         updateData.rejectionReason = '';
      }
      await updateArticle(isEditing, updateData);
      setIsEditing(null);
      setTagsInput('');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this article?')) {
      await deleteArticle(id);
    }
  };

  const handleAdd = async () => {
    if (editForm.title && editForm.content) {
      const username = localStorage.getItem('username') || 'Writer';
      const email = auth.currentUser?.email?.toLowerCase() || '';
      
      const tags = tagsInput.split(',').map(t => t.trim()).filter(t => t.length > 0);
      const readTime = calculateReadTime(editForm.content);

      await addArticle({
        title: editForm.title || '',
        content: editForm.content || '',
        author: username,
        authorEmail: email,
        date: new Date().toISOString().split('T')[0],
        preview: editForm.preview || editForm.content?.substring(0, 150) + '...',
        published: false,
        status: 'draft',
        tags,
        readTime,
      });
      setIsAdding(false);
      setEditForm({});
      setTagsInput('');
    } else {
      alert('Please fill in title and content.');
    }
  };

  const handleSubmitForApproval = async (article: Article) => {
    if (window.confirm('Submit this article for admin approval?')) {
      await updateArticle(article.id, { status: 'pending', published: false });
    }
  };

  const filteredArticles = articles.filter(a => {
    if (activeTab === 'all') return true;
    const status = a.status || (a.published ? 'published' : 'draft');
    return status === activeTab;
  });

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#0E0F11] py-14 sm:py-20 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 pb-6 border-b border-[#E6E2DA] dark:border-[#272A30] gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-700 dark:text-red-400 mb-1">Contributor</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#141413] dark:text-[#F2EFE9] font-serif tracking-tight">Writer Studio</h1>
          </div>
          <button
            onClick={() => { setIsAdding(true); setEditForm({ status: 'draft' }); setTagsInput(''); }}
            className="inline-flex items-center px-5 py-2.5 rounded-full text-xs font-semibold text-white bg-[#141413] dark:bg-[#F2EFE9] dark:text-[#0E0F11] hover:opacity-90 transition-opacity"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            New Draft
          </button>
        </div>

        <div className="flex space-x-2 overflow-x-auto pb-4 mb-6">
          {(['all', 'published', 'pending', 'draft', 'rejected'] as const).map(filter => (
            <button
              key={filter}
              onClick={() => setActiveTab(filter)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                activeTab === filter
                  ? 'bg-red-700 dark:bg-red-500 text-white'
                  : 'border border-[#E6E2DA] dark:border-[#272A30] bg-white dark:bg-[#16181C] text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9]'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {(isAdding || isEditing) && (
          <div className="bg-white dark:bg-[#16181C] rounded-3xl border border-[#E6E2DA] dark:border-[#272A30] p-7 sm:p-9 mb-10 shadow-sm">
            <h2 className="text-2xl font-bold text-[#141413] dark:text-[#F2EFE9] mb-6 font-serif">
              {isAdding ? 'Create New Draft' : 'Edit Article'}
            </h2>
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#63615C] dark:text-[#9C9A93] mb-2">Title</label>
                <input
                  type="text"
                  value={editForm.title || ''}
                  onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                  className="block w-full rounded-xl border border-[#E6E2DA] dark:border-[#272A30] bg-[#F8F7F4] dark:bg-[#0E0F11] text-[#141413] dark:text-[#F2EFE9] focus:outline-none focus:border-red-700 dark:focus:border-red-400 sm:text-sm p-3"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#63615C] dark:text-[#9C9A93] mb-2">Preview</label>
                <textarea
                  value={editForm.preview || ''}
                  onChange={e => setEditForm({ ...editForm, preview: e.target.value })}
                  rows={2}
                  className="block w-full rounded-xl border border-[#E6E2DA] dark:border-[#272A30] bg-[#F8F7F4] dark:bg-[#0E0F11] text-[#141413] dark:text-[#F2EFE9] focus:outline-none focus:border-red-700 dark:focus:border-red-400 sm:text-sm p-3"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#63615C] dark:text-[#9C9A93] mb-2">Tags (comma separated)</label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={e => setTagsInput(e.target.value)}
                  placeholder="e.g. human rights, education, youth"
                  className="block w-full rounded-xl border border-[#E6E2DA] dark:border-[#272A30] bg-[#F8F7F4] dark:bg-[#0E0F11] text-[#141413] dark:text-[#F2EFE9] focus:outline-none focus:border-red-700 dark:focus:border-red-400 sm:text-sm p-3"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#63615C] dark:text-[#9C9A93] mb-2">Content (Markdown Supported)</label>
                <div className="prose-zinc max-w-none">
                  <SimpleMdeEditor
                    value={editForm.content || ''}
                    onChange={value => setEditForm({ ...editForm, content: value })}
                    options={{
                      spellChecker: false,
                      hideIcons: ["side-by-side", "fullscreen"],
                    }}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => { setIsAdding(false); setIsEditing(null); setEditForm({}); setTagsInput(''); }}
                  className="inline-flex items-center px-5 py-2.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-xs font-semibold text-[#141413] dark:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <X className="h-3.5 w-3.5 mr-1.5" /> Cancel
                </button>
                <button
                  onClick={isAdding ? handleAdd : handleSave}
                  className="inline-flex items-center px-5 py-2.5 rounded-full text-xs font-semibold text-white bg-[#141413] dark:bg-[#F2EFE9] dark:text-[#0E0F11] hover:opacity-90"
                >
                  <Check className="h-3.5 w-3.5 mr-1.5" /> {isAdding ? 'Save Draft' : (editForm.status === 'published' || editForm.status === 'pending' ? 'Save Changes' : 'Save Draft')}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-[#16181C] rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] overflow-x-auto shadow-sm">
          <table className="min-w-full divide-y divide-[#E6E2DA] dark:divide-[#272A30]">
            <thead className="bg-[#F8F7F4] dark:bg-[#0E0F11]">
              <tr>
                <th scope="col" className="px-6 py-3.5 text-left text-[11px] font-semibold text-[#63615C] dark:text-[#9C9A93] uppercase tracking-wider">Title</th>
                <th scope="col" className="px-6 py-3.5 text-left text-[11px] font-semibold text-[#63615C] dark:text-[#9C9A93] uppercase tracking-wider">Date</th>
                <th scope="col" className="px-6 py-3.5 text-left text-[11px] font-semibold text-[#63615C] dark:text-[#9C9A93] uppercase tracking-wider">Status</th>
                <th scope="col" className="relative px-6 py-3.5"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E2DA] dark:divide-[#272A30]">
              {articlesLoading ? (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-sm text-[#63615C] dark:text-[#9C9A93] italic">Loading...</td></tr>
              ) : filteredArticles.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-10 text-center text-sm text-[#63615C] dark:text-[#9C9A93] italic">No articles found.</td></tr>
              ) : filteredArticles.map((article) => {
                const status = article.status || (article.published ? 'published' : 'draft');
                return (
                <tr key={article.id} className="hover:bg-[#F8F7F4] dark:hover:bg-white/5 transition-colors">
                  <td className="px-6 py-5 text-sm font-medium text-[#141413] dark:text-[#F2EFE9]">
                    <div className="flex flex-col">
                      <span className="font-serif text-lg font-semibold">{article.title}</span>
                      {article.tags && article.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {article.tags.map(tag => (
                            <span key={tag} className="px-2 py-0.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-[10px] font-medium text-[#63615C] dark:text-[#9C9A93]">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      {status === 'rejected' && article.rejectionReason && (
                        <p className="text-xs text-red-700 dark:text-red-400 mt-2 max-w-xs italic">Reason: {article.rejectionReason}</p>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap text-xs text-[#63615C] dark:text-[#9C9A93]">
                    {article.date}
                    {article.readTime && <div className="mt-1 opacity-75">{article.readTime} min read</div>}
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap text-sm">
                    <span className={`px-2.5 py-1 rounded-full inline-flex text-[11px] font-semibold capitalize
                      ${status === 'published' ? 'bg-[#141413] dark:bg-[#F2EFE9] text-white dark:text-[#0E0F11]' :
                        status === 'pending' ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300' :
                        status === 'rejected' ? 'bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-400' :
                        'bg-[#F8F7F4] dark:bg-white/5 text-[#63615C] dark:text-[#9C9A93]'}`}>
                      {status}
                    </span>
                  </td>
                  <td className="px-6 py-5 whitespace-nowrap text-right text-sm font-medium">
                    <div className="flex justify-end gap-2">
                      {(status === 'draft' || status === 'rejected') && (
                        <button onClick={() => handleSubmitForApproval(article)} className="p-2 rounded-full text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/5" title="Submit for Approval">
                          <Send className="h-4 w-4" />
                        </button>
                      )}
                      <button onClick={() => handleEdit(article)} className="p-2 rounded-full text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/5" title="Edit">
                        <Edit2 className="h-4 w-4" />
                      </button>
                      {(status === 'draft' || status === 'rejected') && (
                        <button onClick={() => handleDelete(article.id)} className="p-2 rounded-full text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )})}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
