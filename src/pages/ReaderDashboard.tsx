import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole, submitWriterApplication, useMyWriterApplication } from '../lib/storage';
import { auth } from '../lib/firebase';
import { PenTool, CheckCircle, Clock, XCircle } from 'lucide-react';

export default function ReaderDashboard() {
  const navigate = useNavigate();
  const userRole = useUserRole();
  const { application: userApplication, loading } = useMyWriterApplication();
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (userRole !== 'reader') {
      navigate('/');
    }
  }, [userRole, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please provide a reason.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await submitWriterApplication({
        email: auth.currentUser!.email!.toLowerCase(),
        name: auth.currentUser!.displayName || 'Anonymous',
        photoURL: auth.currentUser!.photoURL || undefined,
        reason: reason.trim(),
        date: new Date().toISOString(),
        status: 'pending'
      });
    } catch (err: any) {
      console.error(err);
      setError('Failed to submit application. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (userRole !== 'reader') return null;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#0E0F11] py-12 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#E6E2DA] dark:border-[#272A30] border-t-red-700 dark:border-t-red-400"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] dark:bg-[#0E0F11] py-16 transition-colors">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white dark:bg-[#16181C] rounded-3xl border border-[#E6E2DA] dark:border-[#272A30] p-8 sm:p-10 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <span className="h-10 w-10 rounded-full bg-red-50 dark:bg-red-500/15 flex items-center justify-center">
              <PenTool className="h-5 w-5 text-red-700 dark:text-red-400" />
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#141413] dark:text-[#F2EFE9] font-serif">
              Apply to be a Writer
            </h1>
          </div>

          <p className="text-sm sm:text-base text-[#63615C] dark:text-[#9C9A93] mb-8 leading-relaxed">
            Share your voice with our community. As a writer, you can draft and submit articles, essays, and stories about human rights.
          </p>

          {userApplication ? (
            <div className={`rounded-2xl border p-7 ${
              userApplication.status === 'pending'
                ? 'bg-[#F8F7F4] dark:bg-[#0E0F11] border-[#E6E2DA] dark:border-[#272A30]'
                : userApplication.status === 'approved'
                ? 'bg-[#141413] border-[#141413] text-white'
                : 'bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30 text-red-800 dark:text-red-400'
            }`}>
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  {userApplication.status === 'pending' && <Clock className="h-6 w-6 text-red-700 dark:text-red-400" />}
                  {userApplication.status === 'approved' && <CheckCircle className="h-6 w-6 text-white" />}
                  {userApplication.status === 'rejected' && <XCircle className="h-6 w-6 text-red-700 dark:text-red-400" />}
                </div>
                <div>
                  <h3 className={`text-base font-bold ${
                    userApplication.status === 'pending'
                      ? 'text-[#141413] dark:text-[#F2EFE9]'
                      : userApplication.status === 'approved'
                      ? 'text-white'
                      : 'text-red-700 dark:text-red-400'
                  }`}>
                    Application {userApplication.status.charAt(0).toUpperCase() + userApplication.status.slice(1)}
                  </h3>
                  <div className={`mt-2 text-sm leading-relaxed ${
                    userApplication.status === 'pending'
                      ? 'text-[#63615C] dark:text-[#9C9A93]'
                      : userApplication.status === 'approved'
                      ? 'text-zinc-300'
                      : 'text-red-700/90 dark:text-red-300'
                  }`}>
                    {userApplication.status === 'pending' && <p>Your application is currently being reviewed by our team. We'll notify you once a decision is made.</p>}
                    {userApplication.status === 'approved' && <p>Congratulations! Your application has been approved. You can now access the Writer Studio.</p>}
                    {userApplication.status === 'rejected' && <p>Unfortunately, your application was not approved at this time. You can try applying again later.</p>}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-400 px-4 py-3 text-xs font-medium">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="reason" className="block text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-[#F2EFE9] mb-2">
                  Why do you want to write for Voices Rising?
                </label>
                <textarea
                  id="reason"
                  name="reason"
                  rows={6}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="block w-full rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] bg-[#F8F7F4] dark:bg-[#0E0F11] text-[#141413] dark:text-[#F2EFE9] placeholder-[#63615C] dark:placeholder-[#9C9A93] focus:outline-none focus:border-red-700 dark:focus:border-red-400 sm:text-sm p-4"
                  placeholder="Tell us about your background, what topics you're passionate about, and why you'd be a good fit..."
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex justify-center py-3.5 px-6 rounded-full text-sm font-semibold text-white bg-[#141413] dark:bg-[#F2EFE9] dark:text-[#0E0F11] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
