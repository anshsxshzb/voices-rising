import { Link } from 'react-router-dom';
import { PenTool } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#FAF8F5] dark:bg-[#111110] border-t-2 border-[#161513] dark:border-[#32312D] mt-auto transition-colors">
      <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pb-6 border-b border-[#D8D3C8] dark:border-[#262522]">
          <div className="flex items-center gap-2">
            <PenTool className="h-4 w-4 text-red-800 dark:text-[#E05252]" />
            <span className="font-serif text-xl font-black text-[#161513] dark:text-[#EAE6DC] uppercase tracking-tight">
              Voices Rising
            </span>
          </div>
          <div className="flex items-center gap-6 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5C584F] dark:text-[#9A968B]">
            <Link to="/" className="hover:text-[#161513] dark:hover:text-[#EAE6DC]">Home</Link>
            <Link to="/articles" className="hover:text-[#161513] dark:hover:text-[#EAE6DC]">Articles</Link>
            <Link to="/about" className="hover:text-[#161513] dark:hover:text-[#EAE6DC]">About</Link>
          </div>
        </div>
        <p className="pt-6 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-[#5C584F] dark:text-[#9A968B]">
          &copy; {new Date().getFullYear()} Voices Rising &bull; Writing for Human Rights Among Teens in India
        </p>
      </div>
    </footer>
  );
}
