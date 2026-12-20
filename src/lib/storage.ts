import { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, setDoc, addDoc, deleteDoc, updateDoc, query, orderBy, where, increment, arrayUnion, arrayRemove } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { db, auth } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const COMMENT_REACTION_EMOJIS = ['❤️', '👏', '🤔'] as const;
export type CommentReactionEmoji = typeof COMMENT_REACTION_EMOJIS[number];
export const COMMENT_MAX_LENGTH = 1500;

export interface Comment {
  id: string;
  author: string;
  text: string;
  date: string;
}

export interface ArticleComment {
  id: string;
  articleId: string;
  parentId: string | null;
  authorName: string;
  authorEmail: string;
  authorPhotoURL?: string;
  authorRole?: 'reader' | 'writer' | 'admin';
  text: string;
  createdAt: string;
  updatedAt?: string;
  reactions?: Partial<Record<CommentReactionEmoji, string[]>>;
  deleted?: boolean;
  isPinned?: boolean;
}

export interface CommentReport {
  id: string;
  articleId: string;
  articleTitle?: string;
  commentId: string;
  commentText: string;
  commentAuthorName: string;
  commentAuthorEmail?: string;
  reporterEmail: string;
  reporterName: string;
  reason: string;
  createdAt: string;
  status: 'pending' | 'resolved' | 'dismissed';
}

export interface Article {
  id: string;
  title: string;
  author: string;
  authorEmail?: string;
  date: string;
  preview: string;
  content: string;
  published: boolean;
  status?: 'draft' | 'pending' | 'published' | 'rejected';
  rejectionReason?: string;
  comments?: Comment[];
  commentCount?: number;
  views?: number;
  likedBy?: string[];
  tags?: string[];
  readTime?: number;
}

export interface ReaderAccount {
  id: string;
  email: string;
  role?: 'reader' | 'writer';
  displayName?: string;
  photoURL?: string;
}

export interface AppNotification {
  id: string;
  userEmail: string;
  message: string;
  type?: 'approved' | 'rejected' | 'info' | 'comment' | 'reply';
  articleId?: string;
  read: boolean;
  createdAt: string;
}

export interface AccessRequest {
  id: string;
  email: string;
  name: string;
  photoURL?: string;
  date: string;
  status?: 'pending' | 'denied';
}

export interface WriterApplication {
  id: string;
  email: string;
  name: string;
  photoURL?: string;
  reason: string;
  date: string;
  status: 'pending' | 'approved' | 'rejected';
}

export function useAuthUser() {
  const [user, setUser] = useState<User | null>(auth.currentUser);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
    });
    return unsubscribe;
  }, []);

  return user;
}

export function useUserRole() {
  const [role, setRole] = useState<string | null>(localStorage.getItem('userRole'));

  useEffect(() => {
    const handleRoleChange = () => {
      setRole(localStorage.getItem('userRole'));
    };
    window.addEventListener('userRoleChanged', handleRoleChange);
    return () => window.removeEventListener('userRoleChanged', handleRoleChange);
  }, []);

  return role;
}

export function useArticles(enabled: boolean = true) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const userRole = useUserRole();
  const currentUser = useAuthUser();

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    let q;
    const isAdmin = currentUser && currentUser.email?.toLowerCase() === 'anshsxshzb@gmail.com';
    
    if (isAdmin) {
      q = query(collection(db, 'articles'));
    } else {
      // Single-field filter avoids requiring a composite index; sorted client-side below
      q = query(collection(db, 'articles'), where('published', '==', true));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as Article))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setArticles(data);
      setError(null);
      setLoading(false);
    }, (err) => {
      if (err.message.includes('Missing or insufficient permissions')) {
        if (sessionStorage.getItem('isLoggingOut') === 'true' || !auth.currentUser) {
          setLoading(false);
          return;
        }
        try {
          handleFirestoreError(err, OperationType.LIST, 'articles');
        } catch (e) {
          setFatalError(e as Error);
        }
      } else {
        setError(err.message);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, [currentUser?.uid, currentUser?.email, userRole, enabled]);

  if (fatalError) {
    throw fatalError;
  }

  return { articles, loading, error };
}

export function useWriterArticles() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const currentUser = useAuthUser();

  useEffect(() => {
    if (!currentUser?.email) {
      setArticles([]);
      setLoading(false);
      return;
    }

    // Writers fetch their own articles (sorted client-side to avoid composite index requirement)
    const q = query(
      collection(db, 'articles'), 
      where('authorEmail', '==', currentUser.email.toLowerCase())
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as Article))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setArticles(data);
      setLoading(false);
    }, (err) => {
      if (err.message.includes('Missing or insufficient permissions')) {
        if (sessionStorage.getItem('isLoggingOut') === 'true' || !auth.currentUser) {
          setLoading(false);
          return;
        }
      }
      setError(err.message);
      setLoading(false);
    });

    return unsubscribe;
  }, [currentUser?.uid, currentUser?.email]);

  return { articles, loading, error };
}

export function useReaders() {
  const [readers, setReaders] = useState<ReaderAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const currentUser = useAuthUser();

  useEffect(() => {
    if (!currentUser || currentUser.email?.toLowerCase() !== 'anshsxshzb@gmail.com') {
      setReaders([]);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(collection(db, 'readers'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ReaderAccount));
      setReaders(data);
      setLoading(false);
    }, (err) => {
      if (err.message.includes('Missing or insufficient permissions')) {
        if (sessionStorage.getItem('isLoggingOut') === 'true' || !auth.currentUser) {
          setLoading(false);
          return;
        }
        try {
          handleFirestoreError(err, OperationType.LIST, 'readers');
        } catch (e) {
          setFatalError(e as Error);
        }
      }
      setLoading(false);
    });

    return unsubscribe;
  }, [currentUser?.uid, currentUser?.email]);

  if (fatalError) {
    throw fatalError;
  }

  return { readers, loading };
}

export function useAccessRequests() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const currentUser = useAuthUser();

  useEffect(() => {
    if (!currentUser || currentUser.email?.toLowerCase() !== 'anshsxshzb@gmail.com') {
      setRequests([]);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(collection(db, 'access_requests'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AccessRequest));
      setRequests(data.filter(r => r.status !== 'denied'));
      setLoading(false);
    }, (err) => {
      if (err.message.includes('Missing or insufficient permissions')) {
        if (sessionStorage.getItem('isLoggingOut') === 'true' || !auth.currentUser) {
          setLoading(false);
          return;
        }
        try {
          handleFirestoreError(err, OperationType.LIST, 'access_requests');
        } catch (e) {
          setFatalError(e as Error);
        }
      }
      setLoading(false);
    });

    return unsubscribe;
  }, [currentUser?.uid, currentUser?.email]);

  if (fatalError) {
    throw fatalError;
  }

  return { requests, loading };
}

export function useWriterApplications() {
  const [applications, setApplications] = useState<WriterApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const currentUser = useAuthUser();

  useEffect(() => {
    if (!currentUser || currentUser.email?.toLowerCase() !== 'anshsxshzb@gmail.com') {
      setApplications([]);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(collection(db, 'writer_applications'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WriterApplication));
      setApplications(data);
      setLoading(false);
    }, (err) => {
      if (err.message.includes('Missing or insufficient permissions')) {
        if (sessionStorage.getItem('isLoggingOut') === 'true' || !auth.currentUser) {
          setLoading(false);
          return;
        }
        try {
          handleFirestoreError(err, OperationType.LIST, 'writer_applications');
        } catch (e) {
          setFatalError(e as Error);
        }
      }
      setLoading(false);
    });

    return unsubscribe;
  }, [currentUser?.uid, currentUser?.email]);

  if (fatalError) {
    throw fatalError;
  }

  return { applications, loading };
}

export function useMyWriterApplication() {
  const [application, setApplication] = useState<WriterApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const currentUser = useAuthUser();

  useEffect(() => {
    if (!currentUser?.email) {
      setApplication(null);
      setLoading(false);
      return;
    }

    const email = currentUser.email.toLowerCase();
    const unsubscribe = onSnapshot(doc(db, 'writer_applications', email), (docSnap) => {
      if (docSnap.exists()) {
        setApplication({ id: docSnap.id, ...docSnap.data() } as WriterApplication);
      } else {
        setApplication(null);
      }
      setLoading(false);
    }, (err) => {
      if (err.message.includes('Missing or insufficient permissions')) {
        if (sessionStorage.getItem('isLoggingOut') === 'true' || !auth.currentUser) {
          setLoading(false);
          return;
        }
        try {
          handleFirestoreError(err, OperationType.GET, `writer_applications/${email}`);
        } catch (e) {
          setFatalError(e as Error);
        }
      }
      setLoading(false);
    });

    return unsubscribe;
  }, [currentUser?.uid, currentUser?.email]);

  if (fatalError) {
    throw fatalError;
  }

  return { application, loading };
}

// Helper functions for mutations
export const calculateReadTime = (content?: string): number => {
  if (!content) return 1;
  const wordsPerMinute = 200;
  const words = content.trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / wordsPerMinute));
};

export const addArticle = async (article: Omit<Article, 'id'>) => {
  try {
    const status = article.status || (article.published ? 'published' : 'draft');
    await addDoc(collection(db, 'articles'), { ...article, status, comments: [], views: 0, likedBy: [] });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.CREATE, 'articles');
    }
    throw err;
  }
};

export const updateArticle = async (id: string, updatedData: Partial<Article>) => {
  try {
    const { id: _id, ...dataWithoutId } = updatedData;
    await updateDoc(doc(db, 'articles', id), dataWithoutId);
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${id}`);
    }
    throw err;
  }
};

export const deleteArticle = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'articles', id));
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.DELETE, `articles/${id}`);
    }
    throw err;
  }
};

export const addComment = async (articleId: string, comment: Omit<Comment, 'id' | 'date'>, currentComments: Comment[] = []) => {
  try {
    const newComment = {
      ...comment,
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(),
      date: new Date().toISOString()
    };
    await updateDoc(doc(db, 'articles', articleId), {
      comments: [...currentComments, newComment]
    });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${articleId}`);
    }
    throw err;
  }
};

export const incrementViewCount = async (articleId: string) => {
  try {
    await updateDoc(doc(db, 'articles', articleId), {
      views: increment(1)
    });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${articleId}`);
    }
    throw err;
  }
};

export const toggleLike = async (articleId: string, userEmail: string, currentLikedBy: string[] = []) => {
  try {
    const normalizedEmail = userEmail.toLowerCase();
    const hasLiked = currentLikedBy.some(email => email.toLowerCase() === normalizedEmail);
      
    await updateDoc(doc(db, 'articles', articleId), {
      likedBy: hasLiked ? arrayRemove(normalizedEmail) : arrayUnion(normalizedEmail)
    });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${articleId}`);
    }
    throw err;
  }
};

export const addReader = async (reader: Omit<ReaderAccount, 'id'>) => {
  try {
    await setDoc(doc(db, 'readers', reader.email), { ...reader, role: reader.role || 'reader' });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.CREATE, `readers/${reader.email}`);
    }
    throw err;
  }
};

export const updateReaderRole = async (email: string, role: 'reader' | 'writer') => {
  try {
    await updateDoc(doc(db, 'readers', email), { role });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `readers/${email}`);
    }
    throw err;
  }
};

export const deleteReader = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'readers', id));
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.DELETE, `readers/${id}`);
    }
    throw err;
  }
};

export const addAccessRequest = async (request: Omit<AccessRequest, 'id'>) => {
  try {
    await setDoc(doc(db, 'access_requests', request.email), request);
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.CREATE, `access_requests/${request.email}`);
    }
    throw err;
  }
};

export const deleteAccessRequest = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'access_requests', id));
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.DELETE, `access_requests/${id}`);
    }
    throw err;
  }
};

export const submitWriterApplication = async (application: Omit<WriterApplication, 'id'>) => {
  try {
    await setDoc(doc(db, 'writer_applications', application.email), application);
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.CREATE, `writer_applications/${application.email}`);
    }
    throw err;
  }
};

export const updateWriterApplicationStatus = async (email: string, status: 'approved' | 'rejected') => {
  try {
    await updateDoc(doc(db, 'writer_applications', email), { status });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `writer_applications/${email}`);
    }
    throw err;
  }
};

export const denyAccessRequest = async (email: string) => {
  try {
    await updateDoc(doc(db, 'access_requests', email), { status: 'denied' });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `access_requests/${email}`);
    }
    throw err;
  }
};

export const addNotification = async (notification: Omit<AppNotification, 'id'>) => {
  try {
    await addDoc(collection(db, 'notifications'), notification);
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.CREATE, 'notifications');
    }
    throw err;
  }
};

export const markNotificationRead = async (id: string) => {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
    }
    throw err;
  }
};

export function useArticleComments(articleId: string | undefined) {
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!articleId) {
      setComments([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'articles', articleId, 'comments'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data(),
      } as ArticleComment));
      setComments(data);
      setLoading(false);
      setError(null);
    }, (err) => {
      if (err.message?.includes('Missing or insufficient permissions')) {
        if (sessionStorage.getItem('isLoggingOut') === 'true') {
          setLoading(false);
          return;
        }
      }
      console.error('Error fetching comments:', err);
      setError(err.message);
      setLoading(false);
    });

    return unsubscribe;
  }, [articleId]);

  return { comments, loading, error };
}

export function useCommentReports() {
  const [reports, setReports] = useState<CommentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const currentUser = useAuthUser();

  useEffect(() => {
    if (!currentUser || currentUser.email?.toLowerCase() !== 'anshsxshzb@gmail.com') {
      setReports([]);
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'comment_reports'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as CommentReport));
      setReports(data);
      setLoading(false);
    }, (err) => {
      if (err.message?.includes('Missing or insufficient permissions')) {
        if (sessionStorage.getItem('isLoggingOut') === 'true' || !auth.currentUser) {
          setLoading(false);
          return;
        }
      }
      console.error('Error fetching comment reports:', err);
      setLoading(false);
    });

    return unsubscribe;
  }, [currentUser?.uid, currentUser?.email]);

  return { reports, loading };
}

export const addArticleComment = async (
  articleId: string,
  payload: {
    parentId: string | null;
    authorName: string;
    authorEmail: string;
    authorPhotoURL?: string;
    authorRole?: 'reader' | 'writer' | 'admin';
    text: string;
  }
): Promise<string> => {
  try {
    const docData: Record<string, any> = {
      articleId,
      parentId: payload.parentId,
      authorName: payload.authorName,
      authorEmail: payload.authorEmail.toLowerCase(),
      authorRole: payload.authorRole || 'reader',
      text: payload.text.trim(),
      createdAt: new Date().toISOString(),
      reactions: {},
      deleted: false,
      isPinned: false,
    };
    if (payload.authorPhotoURL) {
      docData.authorPhotoURL = payload.authorPhotoURL;
    }
    const ref = await addDoc(collection(db, 'articles', articleId, 'comments'), docData);
    updateDoc(doc(db, 'articles', articleId), { commentCount: increment(1) }).catch(console.error);
    return ref.id;
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.CREATE, `articles/${articleId}/comments`);
    }
    throw err;
  }
};

export const editArticleComment = async (articleId: string, commentId: string, text: string) => {
  try {
    await updateDoc(doc(db, 'articles', articleId, 'comments', commentId), {
      text: text.trim(),
      updatedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${articleId}/comments/${commentId}`);
    }
    throw err;
  }
};

export const deleteArticleComment = async (
  articleId: string,
  commentId: string,
  hasReplies: boolean
) => {
  try {
    if (hasReplies) {
      await updateDoc(doc(db, 'articles', articleId, 'comments', commentId), {
        deleted: true,
        text: '',
        updatedAt: new Date().toISOString(),
      });
    } else {
      await deleteDoc(doc(db, 'articles', articleId, 'comments', commentId));
      updateDoc(doc(db, 'articles', articleId), { commentCount: increment(-1) }).catch(console.error);
    }
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.DELETE, `articles/${articleId}/comments/${commentId}`);
    }
    throw err;
  }
};

export const toggleCommentReaction = async (
  articleId: string,
  commentId: string,
  emoji: CommentReactionEmoji,
  userEmail: string,
  currentUsers: string[] = []
) => {
  try {
    const normalizedEmail = userEmail.toLowerCase();
    const hasReacted = currentUsers.some(e => e.toLowerCase() === normalizedEmail);
    await updateDoc(doc(db, 'articles', articleId, 'comments', commentId), {
      [`reactions.${emoji}`]: hasReacted ? arrayRemove(normalizedEmail) : arrayUnion(normalizedEmail),
    });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${articleId}/comments/${commentId}`);
    }
    throw err;
  }
};

export const togglePinComment = async (
  articleId: string,
  commentId: string,
  isPinned: boolean
) => {
  try {
    await updateDoc(doc(db, 'articles', articleId, 'comments', commentId), {
      isPinned,
    });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${articleId}/comments/${commentId}`);
    }
    throw err;
  }
};

export const submitCommentReport = async (report: Omit<CommentReport, 'id' | 'createdAt' | 'status'>) => {
  try {
    await addDoc(collection(db, 'comment_reports'), {
      ...report,
      reporterEmail: report.reporterEmail.toLowerCase(),
      createdAt: new Date().toISOString(),
      status: 'pending',
    });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.CREATE, 'comment_reports');
    }
    throw err;
  }
};

export const updateCommentReportStatus = async (reportId: string, status: 'resolved' | 'dismissed') => {
  try {
    await updateDoc(doc(db, 'comment_reports', reportId), { status });
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.UPDATE, `comment_reports/${reportId}`);
    }
    throw err;
  }
};

export const deleteCommentReport = async (reportId: string) => {
  try {
    await deleteDoc(doc(db, 'comment_reports', reportId));
  } catch (err: any) {
    if (err.message?.includes('Missing or insufficient permissions')) {
      handleFirestoreError(err, OperationType.DELETE, `comment_reports/${reportId}`);
    }
    throw err;
  }
};

export function useNotifications() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const currentUser = useAuthUser();
  
  useEffect(() => {
    if (!currentUser?.email) {
      setNotifications([]);
      return;
    }

    const q = query(
      collection(db, 'notifications'), 
      where('userEmail', '==', currentUser.email.toLowerCase())
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() } as AppNotification))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setNotifications(data);
    }, (err) => {
      if (err.message.includes('Missing or insufficient permissions')) {
        if (sessionStorage.getItem('isLoggingOut') === 'true' || !auth.currentUser) {
          return;
        }
      }
      console.error("Error fetching notifications", err);
    });

    return unsubscribe;
  }, [currentUser?.uid, currentUser?.email]);

  return notifications;
}
