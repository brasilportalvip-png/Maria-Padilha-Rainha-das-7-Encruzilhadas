import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { UserProfile, DiaryEntry } from '../types/spiritual.js';
import type { PerfilNatal } from '../../serverlib/pessoa.js';
import type { Fala } from '../data/caminhos.js';
import { chaveDaConversa, falasDasLeituras } from '../data/falas.js';
import { auth, db } from '../firebase/firebase.js';
import {
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from 'firebase/auth';
import { collection, doc, getDoc, setDoc, query, where, getDocs, deleteDoc } from 'firebase/firestore';

interface AppContextType {
  user: UserProfile | null;
  /** A sessão já foi conferida: antes disso não se manda ninguém para o login. */
  pronto: boolean;
  /** Tudo que a pessoa perguntou e ouviu, na ordem. */
  falas: Fala[];
  falasProntas: boolean;
  /** Exclui do banco e da tela as conversas escolhidas (pergunta e resposta juntas). */
  excluirConversas: (chaves: string[]) => Promise<void>;
  /** `sai` tira a pergunta provisória quando ela volta com o número da conversa guardada. */
  juntarFalas: (novas: Fala[], sai?: string) => void;
  /** A conta do nascimento; indefinida enquanto é feita, nula quando falta a data. */
  natal: PerfilNatal | null | undefined;
  /** Respostas que chegaram nesta visita: os recados falam do assunto da última. */
  visita: { quantas: number; ultima?: string; pergunta?: string };
  contarResposta: (id: string, pergunta: string) => void;
  agradoAberto: boolean;
  abrirAgrado: () => void;
  fecharAgrado: () => void;
  /** O que está escrito no campo da conversa: os recados e os caminhos escrevem aqui. */
  rascunho: string;
  setRascunho: (texto: string) => void;
  diary: DiaryEntry[];
  isAuthenticating: boolean;
  register: (data: {
    fullName: string;
    email: string;
    phone: string;
    birthDate: string;
    birthTime?: string | null;
    password: string;
    timezone?: string;
  }) => Promise<UserProfile>;
  login: (email: string, password: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  getAuthToken: () => Promise<string>;
  apiFetch: (url: string, options?: RequestInit) => Promise<Response>;
  setUserCredits: (credits: number) => void;
  addDiaryEntry: (title: string, content: string, category: DiaryEntry['category']) => Promise<void>;
  deleteDiaryEntry: (id: string) => Promise<void>;
}

/** O recado do Firebase em português claro. */
function erroDeAcesso(e: any): string {
  const codigo = String(e?.code || '');
  if (/invalid-credential|user-not-found|wrong-password/.test(codigo)) return 'E-mail ou senha incorretos.';
  if (/invalid-email/.test(codigo)) return 'Confira o e-mail: ele não parece completo.';
  if (/too-many-requests/.test(codigo)) return 'Muitas tentativas. Espere alguns minutos e tente de novo.';
  if (/network-request-failed/.test(codigo)) return 'Sem conexão com a internet agora. Tente de novo.';
  return codigo.startsWith('auth/') || !e?.message ? 'Não foi possível entrar agora. Tente de novo em instantes.' : e.message;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [pronto, setPronto] = useState(false);
  const [falas, setFalas] = useState<Fala[]>([]);
  const [falasProntas, setFalasProntas] = useState(false);
  const [natal, setNatal] = useState<PerfilNatal | null | undefined>(undefined);
  const [visita, setVisita] = useState<AppContextType['visita']>({ quantas: 0 });
  const [agradoAberto, setAgradoAberto] = useState(false);
  const [rascunho, setRascunho] = useState('');
  const juntarFalas = useCallback((novas: Fala[], sai?: string) => setFalas((antes) => [...antes.filter((f) => f.id !== sai && !novas.some((n) => n.id === f.id)), ...novas]), []);
  const contarResposta = useCallback((ultima: string, pergunta: string) => setVisita((v) => ({ quantas: v.quantas + 1, ultima, pergunta })), []);
  const abrirAgrado = useCallback(() => setAgradoAberto(true), []);
  const fecharAgrado = useCallback(() => setAgradoAberto(false), []);
  const esquecer = () => { setUser(null); setFalas([]); setFalasProntas(false); setNatal(undefined); setVisita({ quantas: 0 }); setRascunho(''); setDiary([]); };

  // A conta do nascimento é feita aqui no aparelho, com a mesma régua do servidor.
  useEffect(() => {
    if (!user) return;
    if (!user.birthDate) { setNatal(null); return; }
    let vale = true;
    import('../../serverlib/pessoa.js').then(({ perfilNatal }) => perfilNatal(user.fullName, user.birthDate, user.birthTime)).catch(() => null).then((n) => { if (vale) setNatal(n); });
    return () => { vale = false; };
  }, [user?.uid, user?.fullName, user?.birthDate, user?.birthTime]);
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Helper to get fresh Firebase ID token strictly from active Firebase Auth session
  const getAuthToken = useCallback(async (): Promise<string> => {
    try {
      if (auth.currentUser) {
        const token = await auth.currentUser.getIdToken(false);
        if (token) return token;
      }
    } catch (e) {
      console.warn('[AppContext] getIdToken failed:', e);
    }
    return '';
  }, []);

  // Authenticated fetch wrapper
  const apiFetch = useCallback(async (url: string, options: RequestInit = {}): Promise<Response> => {
    const token = await getAuthToken();
    const headers = new Headers(options.headers || {});
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(url, { ...options, headers });
  }, [getAuthToken]);

  const excluirConversas = useCallback(async (chaves: string[]) => {
    for (let i = 0; i < chaves.length; i += 100) {
      const parte = chaves.slice(i, i + 100);
      const res = await apiFetch('/api/account?action=delete_conversations', { method: 'POST', body: JSON.stringify({ ids: parte }) });
      const dados: any = await res.json().catch(() => ({}));
      if (!res.ok || !dados.success) throw new Error(dados.error || 'Não foi possível excluir agora. Tente de novo.');
      setFalas((antes) => antes.filter((f) => !parte.includes(chaveDaConversa(f))));
    }
  }, [apiFetch]);

  // Load user data on startup strictly via Firebase Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const snap = await getDoc(userDocRef);
          if (snap.exists()) {
            const profile = snap.data() as UserProfile;
            setUser(profile);
            setPronto(true);
            loadUserData(profile.uid);
            return;
          }
        } catch (err) {
          console.warn('[AppContext] Firestore getDoc failed on auth state change:', err);
        }
      } else {
        esquecer();
      }
      setPronto(true);
    });

    return () => unsubscribe();
  }, []);

  const loadUserData = async (uid: string) => {
    // Purge any legacy unencrypted localStorage data
    try {
      localStorage.removeItem(`mp_history_${uid}`);
      localStorage.removeItem(`mp_diary_${uid}`);
    } catch {}

    // 1. Load History exclusively from authoritative database
    try {
      const guardadas = await getDocs(query(collection(db, 'readings'), where('uid', '==', uid)));
      setFalas(falasDasLeituras(guardadas.docs.map((d) => d.data())));
    } catch {
      setFalas([]);
    }
    setFalasProntas(true);

    // 2. Load Diary exclusively from authoritative database
    try {
      const diarySnap = await getDocs(query(collection(db, 'diary'), where('userId', '==', uid)));
      if (!diarySnap.empty) {
        const list: DiaryEntry[] = diarySnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DiaryEntry, 'id'>),
        }));
        setDiary(list);
      } else {
        setDiary([]);
      }
    } catch {
      setDiary([]);
    }
  };

  const register = async (data: {
    fullName: string;
    email: string;
    phone: string;
    birthDate: string;
    birthTime?: string | null;
    password: string;
    timezone?: string;
  }): Promise<UserProfile> => {
    setIsAuthenticating(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Falha ao realizar cadastro.');
      }

      const newUser: UserProfile = result.user;

      // Automatically sign in with client SDK to establish authentic Firebase session
      try {
        await signInWithEmailAndPassword(auth, data.email.trim(), data.password);
      } catch (authErr) {
        console.warn('[AppContext] Client auto-login after register failed:', authErr);
      }

      setUser(newUser);
      await loadUserData(newUser.uid);
      return newUser;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const login = async (email: string, password: string): Promise<UserProfile> => {
    setIsAuthenticating(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const userDocRef = doc(db, 'users', cred.user.uid);
      const snap = await getDoc(userDocRef);

      if (!snap.exists()) {
        throw new Error('Perfil de usuário não encontrado no Firestore. Contate o suporte.');
      }

      const loggedUser = snap.data() as UserProfile;

      if (loggedUser.isBlocked) {
        await signOut(auth);
        throw new Error('Esta conta foi bloqueada por razões de segurança.');
      }

      setUser(loggedUser);
      await loadUserData(loggedUser.uid);
      return loggedUser;
    } catch (err: any) {
      throw new Error(erroDeAcesso(err));
    } finally {
      setIsAuthenticating(false);
    }
  };

  const logout = async (): Promise<void> => {
    if (user?.uid) {
      try {
        localStorage.removeItem(`mp_history_${user.uid}`);
        localStorage.removeItem(`mp_diary_${user.uid}`);
      } catch {}
    }
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('Sign out warning:', e);
    }
    esquecer();
  };

  const resetPassword = async (email: string): Promise<void> => {
    if (!email) throw new Error('Por favor, informe seu e-mail cadastrado.');
    await sendPasswordResetEmail(auth, email.trim()).catch((e) => { throw new Error(erroDeAcesso(e)); });
  };

  const setUserCredits = (credits: number) => {
    setUser((u) => (u ? { ...u, credits } : u));
  };

  const addDiaryEntry = async (title: string, content: string, category: DiaryEntry['category']) => {
    if (!user) return;
    const entryId = `diary_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newEntry: DiaryEntry = {
      id: entryId,
      userId: user.uid,
      title,
      content,
      category,
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    const nextDiary = [newEntry, ...diary];
    setDiary(nextDiary);

    try {
      await setDoc(doc(db, 'diary', entryId), newEntry);
    } catch (e) {
      console.warn('Could not sync diary to Firestore:', e);
    }
  };

  const deleteDiaryEntry = async (id: string) => {
    if (!user) return;
    const nextDiary = diary.filter((d) => d.id !== id);
    setDiary(nextDiary);

    try {
      await deleteDoc(doc(db, 'diary', id));
    } catch (e) {
      console.warn('Could not delete diary from Firestore:', e);
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        pronto,
        falas,
        falasProntas,
        excluirConversas,
        juntarFalas,
        natal,
        visita,
        contarResposta,
        agradoAberto,
        abrirAgrado,
        fecharAgrado,
        rascunho,
        setRascunho,
        diary,
        isAuthenticating,
        register,
        login,
        logout,
        resetPassword,
        getAuthToken,
        apiFetch,
        setUserCredits,
        addDiaryEntry,
        deleteDiaryEntry,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp deve ser usado dentro de AppProvider');
  }
  return context;
};
