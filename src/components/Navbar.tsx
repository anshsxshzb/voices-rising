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

  // Listen for personal notifications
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

  // Listen for new global articles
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
    `inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium tracking-wide transition-colors ${
      isActive(path)
        ? 'bg-[#141413] text-white dark:bg-[#F2EFE9] dark:text-[#0E0F11]'
        : 'text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/5'
    }`;

  const notificationDropdown = (widthClass: string) => (
    <div className={`origin-top-right absolute right-0 mt-3 ${widthClass} rounded-2xl border border-[#E6E2DA] dark:border-[#272A30] shadow-xl bg-white dark:bg-[#16181C] overflow-hidden focus:outline-none`}>
      <div className="px-4 py-3 border-b border-[#E6E2DA] dark:border-[#272A30] flex justify-between items-center">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#141413] dark:text-[#F2EFE9]">Notifications</h3>
        {permission === 'default' && (
          <button
            onClick={requestNotificationPermission}
            className="text-[11px] text-red-700 dark:text-red-400 hover:underline font-medium flex items-center gap-1"
          >
            <BellRing className="w-3 h-3" /> Enable
          </button>
        )}
      </div>
      <div className="max-h-72 overflow-y-auto divide-y divide-[#E6E2DA] dark:divide-[#272A30]">
        {notifications.length === 0 ? (
          <p className="px-4 py-6 text-sm text-center text-[#63615C] dark:text-[#9C9A93]">All caught up — no notifications.</p>
        ) : (
          notifications.map(notification => (
            <div
              key={notification.id}
              className={`px-4 py-3 text-sm cursor-pointer transition-colors hover:bg-[#F8F7F4] dark:hover:bg-white/5 ${
                !notification.read ? 'bg-red-50/70 dark:bg-red-500/10' : ''
              }`}
              onClick={() => {
                if (!notification.read) markNotificationRead(notification.id).catch(console.error);
              }}
            >
              <p className="text-[#141413] dark:text-[#F2EFE9] leading-snug">{notification.message}</p>
              <p className="text-xs text-[#63615C] dark:text-[#9C9A93] mt-1">
                {new Date(notification.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <nav className="bg-[#F8F7F4]/85 dark:bg-[#0E0F11]/85 backdrop-blur-md border-b border-[#E6E2DA] dark:border-[#272A30] sticky top-0 z-50 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Brand + Desktop Nav */}
          <div className="flex items-center gap-6">
            <Link to="/" className="flex-shrink-0 flex items-center gap-2.5 group">
              <span className="h-8 w-8 rounded-full bg-red-700 dark:bg-red-500/20 flex items-center justify-center transition-transform group-hover:scale-105">
                <PenTool className="h-4 w-4 text-white dark:text-red-400" />
              </span>
              <span className="font-serif text-xl font-bold text-[#141413] dark:text-[#F2EFE9] tracking-tight">
                Voices Rising
              </span>
            </Link>
            <div className="hidden md:flex items-center gap-1">
              <Link to="/" className={navLinkClass('/')}>Home</Link>
              <Link to="/articles" className={navLinkClass('/articles')}>Articles</Link>
              <Link to="/about" className={navLinkClass('/about')}>About</Link>
            </div>
          </div>

          {/* Mobile Controls */}
          <div className="flex items-center md:hidden gap-1.5">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-full text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {userRole && (
              <div className="relative" ref={mobileNotifRef}>
                <button
                  onClick={() => setShowNotifications(!showNotifications)}
                  aria-label="Notifications"
                  className="relative p-2 rounded-full text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-red-600 ring-2 ring-[#F8F7F4] dark:ring-[#0E0F11]" />
                  )}
                </button>
                {showNotifications && notificationDropdown('w-72')}
              </div>
            )}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-full text-[#141413] dark:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/5"
            >
              <span className="sr-only">Open main menu</span>
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-2.5">
            {userRole && userRole === 'admin' && (
              <Link to="/admin" className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline px-2">
                Admin
              </Link>
            )}
            {userRole && userRole === 'writer' && (
              <Link to="/writer" className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline px-2">
                Writer Studio
              </Link>
            )}
            {userRole && userRole === 'reader' && (
              <Link to="/reader" className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline px-2">
                Apply to Write
              </Link>
            )}

            <button
              onClick={toggleTheme}
              aria-label="Toggle dark mode"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9] hover:bg-white dark:hover:bg-[#16181C] transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {userRole ? (
              <>
                <div className="relative" ref={desktopNotifRef}>
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    aria-label="Notifications"
                    className="relative p-2 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-[#63615C] dark:text-[#9C9A93] hover:text-[#141413] dark:hover:text-[#F2EFE9] hover:bg-white dark:hover:bg-[#16181C] transition-colors"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 block h-2 w-2 rounded-full bg-red-600 ring-2 ring-[#F8F7F4] dark:ring-[#0E0F11]" />
                    )}
                  </button>
                  {showNotifications && notificationDropdown('w-80')}
                </div>

                <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/5 text-[11px] font-medium text-[#63615C] dark:text-[#9C9A93]">
                  <User className="h-3.5 w-3.5" />
                  {userRole === 'admin' ? 'Admin' : userRole === 'writer' ? 'Writer' : userRole === 'reader' ? 'Reader' : 'Pending'}
                </span>

                <a
                  href="/app-release-signed.apk"
                  download
                  className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-xs font-medium text-[#141413] dark:text-[#F2EFE9] hover:bg-white dark:hover:bg-[#16181C] transition-colors"
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  App
                </a>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-medium text-white bg-[#141413] dark:bg-[#F2EFE9] dark:text-[#0E0F11] hover:opacity-90 transition-opacity"
                >
                  <LogOut className="h-3.5 w-3.5 mr-1.5" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <a
                  href="/app-release-signed.apk"
                  download
                  className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-xs font-medium text-[#141413] dark:text-[#F2EFE9] hover:bg-white dark:hover:bg-[#16181C] transition-colors"
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                  Get App
                </a>
                <Link
                  to="/login"
                  className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-semibold text-white bg-red-700 hover:bg-red-800 dark:bg-red-500 dark:hover:bg-red-600 transition-colors"
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-[#F8F7F4] dark:bg-[#0E0F11] border-b border-[#E6E2DA] dark:border-[#272A30] px-4 pb-5 pt-2 space-y-1">
          <Link to="/" onClick={() => setIsMobileMenuOpen(false)} className={`block px-4 py-2.5 rounded-xl text-sm font-medium ${isActive('/') ? 'bg-[#141413] text-white dark:bg-[#F2EFE9] dark:text-[#0E0F11]' : 'text-[#63615C] dark:text-[#9C9A93]'}`}>Home</Link>
          <Link to="/articles" onClick={() => setIsMobileMenuOpen(false)} className={`block px-4 py-2.5 rounded-xl text-sm font-medium ${isActive('/articles') ? 'bg-[#141413] text-white dark:bg-[#F2EFE9] dark:text-[#0E0F11]' : 'text-[#63615C] dark:text-[#9C9A93]'}`}>All Articles</Link>
          <Link to="/about" onClick={() => setIsMobileMenuOpen(false)} className={`block px-4 py-2.5 rounded-xl text-sm font-medium ${isActive('/about') ? 'bg-[#141413] text-white dark:bg-[#F2EFE9] dark:text-[#0E0F11]' : 'text-[#63615C] dark:text-[#9C9A93]'}`}>About</Link>

          <div className="pt-3 mt-3 border-t border-[#E6E2DA] dark:border-[#272A30] space-y-2">
            {userRole ? (
              <>
                <div className="px-4 py-1 flex items-center gap-2 text-xs font-medium text-[#63615C] dark:text-[#9C9A93]">
                  <User className="h-3.5 w-3.5" />
                  Signed in as {userRole === 'admin' ? 'Admin' : userRole === 'writer' ? 'Writer' : userRole === 'reader' ? 'Reader' : 'Pending'}
                </div>
                {userRole === 'admin' && (
                  <Link to="/admin" onClick={() => setIsMobileMenuOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-red-700 dark:text-red-400">Admin Dashboard</Link>
                )}
                {userRole === 'writer' && (
                  <Link to="/writer" onClick={() => setIsMobileMenuOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-red-700 dark:text-red-400">Writer Studio</Link>
                )}
                {userRole === 'reader' && (
                  <Link to="/reader" onClick={() => setIsMobileMenuOpen(false)} className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-red-700 dark:text-red-400">Apply to Write</Link>
                )}
                <a href="/app-release-signed.apk" download className="flex items-center px-4 py-2.5 rounded-xl text-sm font-medium text-[#141413] dark:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/5">
                  <Download className="h-4 w-4 mr-2" /> Download App
                </a>
                <button
                  onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                  className="w-full flex items-center px-4 py-2.5 rounded-xl text-sm font-medium text-[#141413] dark:text-[#F2EFE9] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <LogOut className="h-4 w-4 mr-2" /> Logout
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2 pt-1">
                <a href="/app-release-signed.apk" download className="w-full flex justify-center items-center px-4 py-2.5 rounded-full border border-[#E6E2DA] dark:border-[#272A30] text-sm font-medium text-[#141413] dark:text-[#F2EFE9]">
                  <Download className="h-4 w-4 mr-2" /> Download App
                </a>
                <Link to="/login" onClick={() => setIsMobileMenuOpen(false)} className="w-full flex justify-center items-center px-4 py-2.5 rounded-full text-sm font-semibold text-white bg-red-700 hover:bg-red-800 dark:bg-red-500">
                  Sign in
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
