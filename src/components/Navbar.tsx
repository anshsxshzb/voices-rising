import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, PenTool, User, Bell, Menu, X, BellRing, Download, Sun, Moon } from 'lucide-react';
import { auth } from '../lib/firebase';
import { useUserRole, useNotifications, markNotificationRead, useArticles } from '../lib/storage';
import { useState, useEffect, useRef } from 'react';

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const userRole = useUserRole();
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const notifications = useNotifications();
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  const { articles } = useArticles(permission === 'granted');
  const unreadCount = notifications.filter(n => !n.read).length;
  const mobileNotifRef = useRef<HTMLDivElement | null>(null);
  const desktopNotifRef = useRef<HTMLDivElement | null>(null);

  const lastSeenNotificationId = useRef<string | null>(null);
  const lastSeenArticleId = useRef<string | null>(null);

  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    if (!showNotifications) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inMobile = mobileNotifRef.current?.contains(target);
      const inDesktop = desktopNotifRef.current?.contains(target);
      if (!inMobile && !inDesktop) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showNotifications]);

  useEffect(() => {
    if (notifications.length === 0) return;
    const latestNotification = notifications[0];
    if (lastSeenNotificationId.current === null) {
      lastSeenNotificationId.current = latestNotification.id;
      return;
    }
    if (latestNotification.id !== lastSeenNotificationId.current && !latestNotification.read) {
      lastSeenNotificationId.current = latestNotification.id;
      if (permission === 'granted') {
        const title = latestNotification.type === 'approved' ? 'Good News!' :
                      latestNotification.type === 'rejected' ? 'Update on your article' :
                      'New Notification';
        const notification = new Notification(title, {
          body: latestNotification.message,
          icon: '/icon-192.png',
          badge: '/icon-192.png'
        });
        notification.onclick = () => {
          window.focus();
          notification.close();
        };
      }
    }
  }, [notifications, permission]);

  useEffect(() => {
    const publishedArticles = articles.filter(a => a.published);
    if (publishedArticles.length === 0) return;
    const latestArticle = publishedArticles[0];
    if (lastSeenArticleId.current === null) {
      lastSeenArticleId.current = latestArticle.id;
      return;
    }
    if (latestArticle.id !== lastSeenArticleId.current) {
      lastSeenArticleId.current = latestArticle.id;
      if (permission === 'granted' && latestArticle.authorEmail !== auth.currentUser?.email) {
        const notification = new Notification('New Article Published!', {
          body: `"${latestArticle.title}" by ${latestArticle.author}`,
          icon: '/icon-192.png',
          badge: '/icon-192.png'
        });
        notification.onclick = () => {
          window.focus();
          navigate(`/articles/${latestArticle.id}`);
          notification.close();
        };
      }
    }
  }, [articles, permission, navigate]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    document.documentElement.classList.toggle('dark', nextDark);
    localStorage.setItem('theme', nextDark ? 'dark' : 'light');
  };

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support desktop notifications.');
      return;
    }
    const newPermission = await Notification.requestPermission();
    setPermission(newPermission);
  };

  const handleLogout = async () => {
    sessionStorage.setItem('isLoggingOut', 'true');
    localStorage.removeItem('userRole');
    localStorage.removeItem('username');
    window.dispatchEvent(new Event('userRoleChanged'));
    await auth.signOut();
    navigate('/');
    setTimeout(() => {
      sessionStorage.removeItem('isLoggingOut');
    }, 1000);
  };

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const navLinkClass = (path: string) =>
    `inline-flex items-center h-16 px-1 border-b-2 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors ${
      isActive(path)
        ? 'border-red-800 dark:border-[#E05252] text-[#161513] dark:text-[#EAE6DC]'
        : 'border-transparent text-[#5C584F] dark:text-[#9A968B] hover:border-[#161513] dark:hover:border-[#EAE6DC] hover:text-[#161513] dark:hover:text-[#EAE6DC]'
    }`;

  const notificationDropdown = (widthClass: string) => (
    <div className={`origin-top-right absolute right-0 mt-2 ${widthClass} border border-[#161513] dark:border-[#EAE6DC] bg-[#FAF8F5] dark:bg-[#171715] shadow-lg focus:outline-none z-50`}>
      <div className="px-4 py-2.5 border-b border-[#D8D3C8] dark:border-[#32312D] flex justify-between items-center">
        <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#161513] dark:text-[#EAE6DC]">Notifications</h3>
        {permission === 'default' && (
          <button
            onClick={requestNotificationPermission}
            className="text-[10px] text-red-800 dark:text-[#E05252] hover:underline font-bold uppercase tracking-widest flex items-center gap-1"
          >
            <BellRing className="w-3 h-3" /> Enable
          </button>
        )}
      </div>
      <div className="max-h-72 overflow-y-auto divide-y divide-[#D8D3C8] dark:divide-[#262522]">
        {notifications.length === 0 ? (
          <p className="px-4 py-5 text-sm font-serif italic text-[#5C584F] dark:text-[#9A968B]">No notifications.</p>
        ) : (
          notifications.map(notification => (
            <div
              key={notification.id}
              className={`px-4 py-3 text-sm cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/5 ${
                !notification.read ? 'bg-red-50/80 dark:bg-red-500/10' : ''
              }`}
              onClick={() => {
                if (!notification.read) markNotificationRead(notification.id).catch(console.error);
              }}
            >
              <p className="text-[#161513] dark:text-[#EAE6DC] leading-snug">{notification.message}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#5C584F] dark:text-[#9A968B] mt-1">
                {new Date(notification.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <nav className="bg-[#FAF8F5] dark:bg-[#111110] border-b border-[#161513] dark:border-[#32312D] sticky top-0 z-50 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Brand + Nav Links */}
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 flex items-center gap-2.5">
              <PenTool className="h-4 w-4 text-red-800 dark:text-[#E05252]" />
              <span className="font-serif text-2xl font-black text-[#161513] dark:text-[#EAE6DC] tracking-tight uppercase">
                Voices Rising
              </span>
            </Link>
            <div className="hidden md:ml-10 md:flex md:space-x-7">
              <Link to="/" className={navLinkClass('/')}>Home</Link>
              <Link to="/articles" className={navLinkClass('/articles')}>Articles</Link>
              <Link to="/about" className={navLinkClass('/about')}>About</Link>
            </div>
          </div>

          {/* Mobile controls */}
          <div className="flex items-center md:hidden gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle evening edition"
              className="p-2 text-[#5C584F] dark:text-[#9A968B] hover:text-[#161513] dark:hover:text-[#EAE6DC]"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {userRole && (
              <div className="relative" ref={mobileNotifRef}>
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  aria-label="Notifications"
                  className="relative p-2 text-[#5C584F] dark:text-[#9A968B] hover:text-[#161513] dark:hover:text-[#EAE6DC]"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-red-700" />
                  )}
                </button>
                {showNotifications && notificationDropdown('w-72')}
              </div>
            )}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-[#161513] dark:text-[#EAE6DC]"
            >
              <span className="sr-only">Open main menu</span>
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Desktop actions */}
          <div className="hidden md:flex items-center gap-4">
            {userRole === 'admin' && (
              <Link to="/admin" className={navLinkClass('/admin').replace('border-transparent text-[#5C584F]', 'border-transparent text-red-800')}>
                Admin
              </Link>
            )}
            {userRole === 'writer' && (
              <Link to="/writer" className={navLinkClass('/writer').replace('border-transparent text-[#5C584F]', 'border-transparent text-red-800')}>
                Writer Studio
              </Link>
            )}
            {userRole === 'reader' && (
              <Link to="/reader" className={navLinkClass('/reader').replace('border-transparent text-[#5C584F]', 'border-transparent text-red-800')}>
                Apply to Write
              </Link>
            )}

            <button
              onClick={toggleTheme}
              aria-label="Toggle evening edition"
              title={isDark ? 'Day edition (light)' : 'Evening edition (dark)'}
              className="p-2 border border-[#D8D3C8] dark:border-[#32312D] text-[#5C584F] dark:text-[#9A968B] hover:border-[#161513] dark:hover:border-[#EAE6DC] hover:text-[#161513] dark:hover:text-[#EAE6DC] transition-colors"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            {userRole ? (
              <>
                <div className="relative" ref={desktopNotifRef}>
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    aria-label="Notifications"
                    className="relative p-2 border border-[#D8D3C8] dark:border-[#32312D] text-[#5C584F] dark:text-[#9A968B] hover:border-[#161513] dark:hover:border-[#EAE6DC] transition-colors"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 block h-1.5 w-1.5 rounded-full bg-red-700" />
                    )}
                  </button>
                  {showNotifications && notificationDropdown('w-80')}
                </div>

                <span className="hidden lg:inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5C584F] dark:text-[#9A968B]">
                  <User className="h-3.5 w-3.5" />
                  {userRole === 'admin' ? 'Admin' : userRole === 'writer' ? 'Writer' : userRole === 'reader' ? 'Reader' : 'Pending'}
                </span>

                <a
                  href="/app-release-signed.apk"
                  download
                  className="inline-flex items-center px-3.5 py-2 border border-[#161513] dark:border-[#EAE6DC] text-[10px] font-bold uppercase tracking-[0.16em] text-[#161513] dark:text-[#EAE6DC] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" /> App
                </a>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center px-4 py-2 border border-[#161513] dark:border-[#EAE6DC] bg-[#161513] dark:bg-[#EAE6DC] text-white dark:text-[#111110] text-[10px] font-bold uppercase tracking-[0.16em] hover:opacity-90 transition-opacity"
                >
                  <LogOut className="h-3.5 w-3.5 mr-1.5" /> Logout
                </button>
              </>
            ) : (
              <>
                <a
                  href="/app-release-signed.apk"
                  download
                  className="inline-flex items-center px-3.5 py-2 border border-[#161513] dark:border-[#EAE6DC] text-[10px] font-bold uppercase tracking-[0.16em] text-[#161513] dark:text-[#EAE6DC] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" /> Get App
                </a>
                <Link
                  to="/login"
                  className="inline-flex items-center px-5 py-2 border border-red-800 dark:border-[#E05252] bg-red-800 dark:bg-[#E05252] text-white text-[10px] font-bold uppercase tracking-[0.16em] hover:bg-red-900 dark:hover:bg-red-600 transition-colors"
                >
                  Login
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-[#FAF8F5] dark:bg-[#111110] border-t border-[#D8D3C8] dark:border-[#262522] px-4 py-4 space-y-1">
          {[
            { to: '/', label: 'Home' },
            { to: '/articles', label: 'All Articles' },
            { to: '/about', label: 'About' },
          ].map(link => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block pl-3 py-2.5 border-l-2 text-xs font-bold uppercase tracking-[0.16em] ${
                isActive(link.to)
                  ? 'border-red-800 dark:border-[#E05252] text-[#161513] dark:text-[#EAE6DC]'
                  : 'border-transparent text-[#5C584F] dark:text-[#9A968B]'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-3 mt-3 border-t border-[#D8D3C8] dark:border-[#262522] space-y-2">
            {userRole ? (
              <>
                <div className="pl-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#5C584F] dark:text-[#9A968B]">
                  Role: {userRole}
                </div>
                {userRole === 'admin' && (
                  <Link to="/admin" onClick={() => setIsMobileMenuOpen(false)} className="block pl-3 py-2 text-xs font-bold uppercase tracking-[0.16em] text-red-800 dark:text-[#E05252]">Admin Dashboard</Link>
                )}
                {userRole === 'writer' && (
                  <Link to="/writer" onClick={() => setIsMobileMenuOpen(false)} className="block pl-3 py-2 text-xs font-bold uppercase tracking-[0.16em] text-red-800 dark:text-[#E05252]">Writer Studio</Link>
                )}
                {userRole === 'reader' && (
                  <Link to="/reader" onClick={() => setIsMobileMenuOpen(false)} className="block pl-3 py-2 text-xs font-bold uppercase tracking-[0.16em] text-red-800 dark:text-[#E05252]">Apply to Write</Link>
                )}
                <a href="/app-release-signed.apk" download className="flex items-center pl-3 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#161513] dark:text-[#EAE6DC]">
                  <Download className="h-3.5 w-3.5 mr-2" /> Download App
                </a>
                <button
                  onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                  className="w-full text-left flex items-center pl-3 py-2 text-xs font-bold uppercase tracking-[0.16em] text-[#161513] dark:text-[#EAE6DC]"
                >
                  <LogOut className="h-3.5 w-3.5 mr-2" /> Logout
                </button>
              </>
            ) : (
              <div className="space-y-2 pt-1">
                <a href="/app-release-signed.apk" download className="w-full flex justify-center items-center py-2.5 border border-[#161513] dark:border-[#EAE6DC] text-xs font-bold uppercase tracking-[0.16em] text-[#161513] dark:text-[#EAE6DC]">
                  <Download className="h-3.5 w-3.5 mr-2" /> Download App
                </a>
                <Link to="/login" onClick={() => setIsMobileMenuOpen(false)} className="w-full flex justify-center items-center py-2.5 bg-red-800 dark:bg-[#E05252] text-white text-xs font-bold uppercase tracking-[0.16em]">
                  Login
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
