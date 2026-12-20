import { Link } from 'react-router-dom';
import { PenTool } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#F8F7F4] dark:bg-[#0E0F11] border-t border-[#E6E2DA] dark:border-[#272A30] mt-auto transition-colors">
      <div className="max-w-6xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2.5">
            <span className="h-7 w-7 rounded-full bg-red-700 dark:bg-red-500/20 flex items-center justify-center">
              <PenTool className="h-3.5 w-3.5 text-white dark:text-red-400" />
            </span>
            <span className="font-serif text-lg font-bold text-[#141413] dark:text-[#F2EFE9] tracking-tight">
              Voices Rising
            </span>
          </div>
          <div className="flex items-center gap-6 text-xs font-medium text-[#63615C] dark:text-[#9C9A93]">
            <Link to="/" className="hover:text-[#141413] dark:hover:text-[#F2EFE9] transition-colors">Home</Link>
            <Link to="/articles" className="hover:text-[#141413] dark:hover:text-[#F2EFE9] transition-colors">Articles</Link>
            <Link to="/about" className="hover:text-[#141413] dark:hover:text-[#F2EFE9] transition-colors">About</Link>
          </div>
        </div>
        <p className="mt-8 pt-6 border-t border-[#E6E2DA] dark:border-[#272A30] text-center text-xs text-[#63615C] dark:text-[#9C9A93]">
          &copy; {new Date().getFullYear()} Voices Rising. Writing for Human Rights Among Teens in India.
        </p>
      </div>
    </footer>
  );
}
