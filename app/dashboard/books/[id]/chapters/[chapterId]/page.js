'use client';
import { useEffect, useRef, useState } from 'react';
import { cleanRichHtml, richTextToEditorHtml, richTextWordCount } from '@/lib/richText';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { friendly } from '@/lib/errors';
import { checkImage, uploadImage } from '@/lib/upload';
import Guard from '@/components/Guard';
import Empty from '@/components/Empty';
import { deleteOfflineDraft, readOfflineDraft, writeOfflineDraft } from '@/lib/offlineDrafts';
import { checkGrammarText } from '@/lib/grammarAssistant';

const MAX_PAGES = 60;
const EMPTY_WORKSPACE = { outline: [], characters: [], timeline: [], ideas: [] };

function Editor() {
  const { id, chapterId } = useParams();
  const { user } = useAuth();
  const router = useRouter();
  const isNew = chapterId === 'new';

  const [book, setBook] = useState(undefined);
  const [isOnline, setIsOnline] = useState(true);
  const [offlineConflict, setOfflineConflict] = useState(false);
  const [chapter, setChapter] = useState(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [items, setItems] = useState([]); // comic pages: { key, url, file? }
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [wordGoal, setWordGoal] = useState(1500);
  const [notes, setNotes] = useState('');
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesBookId, setNotesBookId] = useState(null);
  const [notesSaveState, setNotesSaveState] = useState('');
  const [workspace, setWorkspace] = useState(EMPTY_WORKSPACE);
  const [draftChapters, setDraftChapters] = useState([]);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [workspaceLoaded, setWorkspaceLoaded] = useState(false);
  const [workspaceSaveState, setWorkspaceSaveState] = useState('');
  const [findReplaceOpen, setFindReplaceOpen] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const findCursorRef = useRef(null);
  const findRangeRef = useRef(null);
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState('');
  const [editorReady, setEditorReady] = useState(false);
  const [recoveryCandidate, setRecoveryCandidate] = useState(null);
  const [backupState, setBackupState] = useState('');
  const [revisions, setRevisions] = useState([]);
  const [revisionsOpen, setRevisionsOpen] = useState(false);
  const [revisionPreview, setRevisionPreview] = useState(null);
  const [revisionLoading, setRevisionLoading] = useState(false);
  const [revisionBusy, setRevisionBusy] = useState(false);
  const [grammarIssues, setGrammarIssues] = useState([]);
  const [grammarChecking, setGrammarChecking] = useState(false);
  const [grammarChecked, setGrammarChecked] = useState(false);
  const [grammarApplied, setGrammarApplied] = useState(0);
  const [grammarIgnored, setGrammarIgnored] = useState(0);
  const [grammarPanelOpen, setGrammarPanelOpen] = useState(true);
  const recoveryResolved = useRef(false);
  const editorRef = useRef(null);
  const imageInputRef = useRef(null);
  const imageRangeRef = useRef(null);
  const [imageUploading, setImageUploading] = useState(false);
  const editVersion = useRef(0);
  const offlineStorageKey = user?.id ? 'palixia-offline-draft-' + user.id + '-' + id + '-' + chapterId : null;

  useEffect(() => {
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    updateOnlineStatus();
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    (async () => {
      const { data: b, error: bookError } = await supabase.from('books').select('id,title,author_id,book_type,status').eq('id', id).maybeSingle();
      if (!b || b.author_id !== user.id) {
        const cached = await readOfflineDraft(offlineStorageKey);
        if ((bookError || !navigator.onLine) && cached?.book?.author_id === user.id) {
          setWorkspaceLoaded(false);
          setWorkspaceOpen(false);
          setBook(cached.book);
          setChapter(cached.chapter || null);
          setTitle(cached.title || cached.chapter?.title || '');
          setContent(cached.content ?? cached.chapter?.content ?? '');
          setDirty(Boolean(cached.pending));
          setSaveState(cached.pending ? 'Offline draft restored — waiting to sync' : 'Loaded from this device');
          setBackupState('Local copy available');
          try {
            const localWorkspace = localStorage.getItem('palixia-writing-workspace-' + cached.book.id);
            if (localWorkspace) {
              const parsedLocal = JSON.parse(localWorkspace);
              setWorkspace({ ...EMPTY_WORKSPACE, ...(parsedLocal?.workspace || parsedLocal) });
            }
          } catch {}
          setWorkspaceLoaded(true);
          setEditorReady(true);
          return;
        }
        setBook(null);
        return;
      }
      setBook(b);
      setWorkspaceLoaded(false);
      setWorkspaceOpen(false);
      setWorkspace(EMPTY_WORKSPACE);
      try { setWordGoal(Number(localStorage.getItem('palixia-word-goal') || 1500)); } catch {}
      const { data: savedNotes, error: notesLoadError } = await supabase.from('private_book_notes').select('content,updated_at').eq('book_id', b.id).maybeSingle();
      let localNotes = '';
      let localNotesSavedAt = 0;
      try {
        const rawLocalNotes = localStorage.getItem('palixia-book-notes-' + b.id);
        if (rawLocalNotes) {
          try {
            const parsedLocalNotes = JSON.parse(rawLocalNotes);
            if (parsedLocalNotes && typeof parsedLocalNotes === 'object' && typeof parsedLocalNotes.content === 'string') {
              localNotes = parsedLocalNotes.content;
              localNotesSavedAt = Number(parsedLocalNotes.savedAt || 0);
            } else localNotes = rawLocalNotes;
          } catch { localNotes = rawLocalNotes; }
        }
      } catch {}
      const serverNotesSavedAt = savedNotes?.updated_at ? new Date(savedNotes.updated_at).getTime() : 0;
      if (!notesLoadError && savedNotes && localNotesSavedAt > serverNotesSavedAt) {
        setNotes(localNotes);
      } else if (!notesLoadError && savedNotes) {
        setNotes(savedNotes.content || '');
        try { localStorage.removeItem('palixia-book-notes-' + b.id); } catch {}
      } else {
        setNotes(localNotes);
      }
      setNotesBookId(b.id);
      setWorkspaceLoaded(false);
      try {
        const { data: savedWorkspace, error: workspaceError } = await supabase.from('author_book_workspaces').select('workspace,updated_at').eq('book_id', b.id).maybeSingle();
        const localWorkspace = localStorage.getItem('palixia-writing-workspace-' + b.id);
        const parsedLocal = localWorkspace ? JSON.parse(localWorkspace) : null;
        const localData = parsedLocal?.workspace ? parsedLocal : { workspace: parsedLocal, savedAt: 0 };
        const serverSavedAt = savedWorkspace?.updated_at ? new Date(savedWorkspace.updated_at).getTime() : 0;
        if (!workspaceError && savedWorkspace?.workspace) {
          const preferred = localData?.workspace && Number(localData.savedAt || 0) > serverSavedAt ? localData.workspace : savedWorkspace.workspace;
          setWorkspace({ ...EMPTY_WORKSPACE, ...preferred });
        } else if (localData?.workspace && typeof localData.workspace === 'object') setWorkspace({ ...EMPTY_WORKSPACE, ...localData.workspace });
      } catch {}
      const { data: unfinishedChapters } = await supabase.from('chapters').select('id,chapter_number,title,updated_at').eq('book_id', b.id).eq('status', 'draft').order('chapter_number', { ascending: true });
      setDraftChapters(unfinishedChapters || []);
      setWorkspaceLoaded(true);

      if (isNew) {
        const cached = await readOfflineDraft(offlineStorageKey);
        if (cached) {
          setTitle(cached.title || '');
          setContent(cached.content || '');
          setDirty(Boolean(cached.pending));
        }
        setEditorReady(true);
        return;
      }
      const { data: c, error: chapterLoadError } = await supabase.from('chapters').select('id,book_id,chapter_number,title,content,status,scheduled_at,updated_at').eq('id', chapterId).maybeSingle();
      if (!c || c.book_id !== b.id) {
        const cached = await readOfflineDraft(offlineStorageKey);
        if ((chapterLoadError || !navigator.onLine) && cached?.chapter?.book_id === b.id) {
          setChapter(cached.chapter);
          setTitle(cached.title || cached.chapter.title || '');
          setContent(cached.content ?? cached.chapter.content ?? '');
          setDirty(Boolean(cached.pending));
          setSaveState(cached.pending ? 'Offline draft restored — waiting to sync' : 'Loaded from this device');
          setBackupState('Local copy available');
          setEditorReady(true);
          return;
        }
        setBook(null);
        return;
      }
      const cached = await readOfflineDraft(offlineStorageKey);
      const cachedIsNewer = cached && Number(cached.savedAt || 0) > new Date(c.updated_at || 0).getTime();
      setChapter(c);
      setTitle(c.title);
      setContent(c.content || '');
      setDirty(false);
      setSaveState('');
      if (cachedIsNewer) {
        setRecoveryCandidate({ title: cached.title || c.title, content: cached.content ?? c.content ?? '', savedAt: cached.savedAt });
        recoveryResolved.current = false;
      }
      setScheduledAt(c.scheduled_at ? new Date(new Date(c.scheduled_at).getTime() - new Date(c.scheduled_at).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
      if (b.book_type === 'comic') {
        const { data: pg } = await supabase.from('chapter_pages').select('id,page_number,image_url').eq('chapter_id', c.id).order('page_number');
        setItems((pg || []).map((p) => ({ key: p.id, url: p.image_url })));
      }
      setEditorReady(true);
    })();
  }, [id, chapterId, isNew, user]);

  useEffect(() => () => { items.forEach((i) => { if (i.file) URL.revokeObjectURL(i.url); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!editorRef.current || preview || document.activeElement === editorRef.current) return;
    editorRef.current.innerHTML = richTextToEditorHtml(content);
  }, [content, preview]);

  const recoveryStorageKey = book ? 'palixia-editor-recovery-' + book.id + '-' + chapterId : null;

  // Sync private book notes to the author's account, retaining a local fallback if the network is unavailable.
  useEffect(() => {
    if (!book || notesBookId !== book.id || book.book_type === 'comic' || !user?.id) return undefined;
    setNotesSaveState('Saving notes…');
    const timer = setTimeout(async () => {
      const { error } = await supabase.from('private_book_notes').upsert({
        book_id: book.id,
        author_id: user.id,
        content: notes,
        updated_at: new Date().toISOString()
      }, { onConflict: 'book_id' });
      if (error) {
        try { localStorage.setItem('palixia-book-notes-' + book.id, JSON.stringify({ content: notes, savedAt: Date.now() })); } catch {}
        setNotesSaveState('Notes saved on this device — cloud sync unavailable');
      } else {
        try { localStorage.removeItem('palixia-book-notes-' + book.id); } catch {}
        setNotesSaveState('Notes synced');
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [notes, notesBookId, book, user]);

  // Keep planning tools synced privately to the author's book workspace, with a local fallback.
  useEffect(() => {
    if (!workspaceLoaded || !book || !user?.id || book.author_id !== user.id || book.book_type === 'comic') return undefined;
    const storageKey = 'palixia-writing-workspace-' + book.id;
    const savedAt = Date.now();
    try { localStorage.setItem(storageKey, JSON.stringify({ workspace, savedAt })); } catch {}
    setWorkspaceSaveState(isOnline ? 'Saving planning tools…' : 'Saved on this device');
    if (!isOnline) return undefined;
    const timer = setTimeout(async () => {
      const { error } = await supabase.from('author_book_workspaces').upsert({
        book_id: book.id, author_id: user.id, workspace, updated_at: new Date(savedAt).toISOString()
      }, { onConflict: 'book_id' });
      if (error) setWorkspaceSaveState('Saved on this device — cloud sync unavailable');
      else {
        try { localStorage.removeItem(storageKey); } catch {}
        setWorkspaceSaveState('Planning tools synced');
      }
    }, 850);
    return () => clearTimeout(timer);
  }, [workspace, workspaceLoaded, book, user, isOnline]);

  // Offer a local recovery copy only when it contains changes not present on the server.
  useEffect(() => {
    if (!editorReady || !recoveryStorageKey || !offlineStorageKey) return;
    if (!isOnline || dirty) {
      recoveryResolved.current = true;
      return;
    }
    let active = true;
    recoveryResolved.current = false;
    (async () => {
      const indexedCopy = await readOfflineDraft(offlineStorageKey);
      let browserCopy = null;
      try {
        const raw = localStorage.getItem(recoveryStorageKey);
        browserCopy = raw ? JSON.parse(raw) : null;
      } catch {}
      const saved = [indexedCopy, browserCopy]
        .filter(Boolean)
        .sort((left, right) => Number(right.savedAt || 0) - Number(left.savedAt || 0))[0];
      const serverTime = chapter?.updated_at ? new Date(chapter.updated_at).getTime() : 0;
      const differsFromServer = saved && (
        (saved.title || '') !== (chapter?.title || '') ||
        cleanRichHtml(saved.content || '') !== cleanRichHtml(chapter?.content || '')
      );
      if (!active) return;
      if (saved && differsFromServer && Number(saved.savedAt || 0) > serverTime) {
        setRecoveryCandidate({ title: saved.title || '', content: saved.content || '', savedAt: saved.savedAt });
      } else {
        setRecoveryCandidate(null);
        recoveryResolved.current = true;
      }
    })();
    return () => { active = false; };
  }, [editorReady, recoveryStorageKey, offlineStorageKey, chapter, isOnline, dirty]);

  // Keep the draft in IndexedDB so longer chapters are not limited by localStorage quotas.
  useEffect(() => {
    if (!editorReady || !offlineStorageKey || !book || book.book_type === 'comic') return undefined;
    const timer = setTimeout(async () => {
      const saved = await writeOfflineDraft(offlineStorageKey, {
        book,        chapter,
        title,
        content,
        pending: Boolean(dirty),
        baseUpdatedAt: chapter?.updated_at || null,
        savedAt: Date.now()
      });
      if (saved) setBackupState(isOnline ? 'Recovery copy saved on this device' : 'Saved offline on this device');
      else setBackupState('Could not save a local recovery copy');
      if (recoveryStorageKey) {
        try { localStorage.setItem(recoveryStorageKey, JSON.stringify({ title, content, savedAt: Date.now() })); } catch {}
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [editorReady, offlineStorageKey, recoveryStorageKey, book, chapter, title, content, dirty, isOnline]);

  async function refreshRevisions() {
    if (!chapter?.id) return;
    const { data, error } = await supabase.from('chapter_revisions')
      .select('id,title,content,created_at')
      .eq('chapter_id', chapter.id)
      .order('created_at', { ascending: false })
      .limit(30);
    if (!error) setRevisions(data || []);
  }

  async function createRevisionSnapshot(source, nextTitle, nextContent) {
    if (!source?.id) return;
    const previousTitle = source.title || '';
    const previousContent = cleanRichHtml(source.content || '');
    const updatedTitle = (nextTitle || '').trim();
    const updatedContent = cleanRichHtml(nextContent || '');
    if (previousTitle === updatedTitle && previousContent === updatedContent) return;
    const { error } = await supabase.from('chapter_revisions').insert({
      chapter_id: source.id,
      author_id: user.id,
      title: previousTitle,
      content: previousContent
    });
    if (error) throw error;
    // Keep the 30 most recent versions for each chapter.
    const { data: older } = await supabase.from('chapter_revisions')
      .select('id').eq('chapter_id', source.id)
      .order('created_at', { ascending: false }).range(30, 200);
    if (older?.length) {
      await supabase.from('chapter_revisions').delete().in('id', older.map((item) => item.id));
    }
  }

  useEffect(() => {
    if (!revisionsOpen || !chapter?.id || book?.book_type === 'comic') return undefined;
    let active = true;
    setRevisionLoading(true);
    (async () => {
      const { data, error } = await supabase.from('chapter_revisions')
        .select('id,title,content,created_at')
        .eq('chapter_id', chapter.id)
        .order('created_at', { ascending: false })
        .limit(30);
      if (!active) return;
      if (error) setErr('Could not load version history. Please try again.');
      else setRevisions(data || []);
      setRevisionLoading(false);
    })();
    return () => { active = false; };
  }, [revisionsOpen, chapter?.id, book?.book_type]);

  // Existing drafts are quietly saved after the author pauses typing. Save the previous version first.
  useEffect(() => {
    if (!dirty || book?.book_type === 'comic') return undefined;
    if (!isOnline) {
      setSaveState('Offline — changes saved on this device');
      return undefined;
    }
    if (chapter && chapter.status !== 'draft') {
      setSaveState('Local changes ready — press Save Changes to sync');
      return undefined;
    }
    if (offlineConflict) return undefined;
    setSaveState('Syncing…');
    const timer = setTimeout(async () => {
      const version = editVersion.current;
      try {
        if (!chapter && isNew) {
          const { data: last, error: lastError } = await supabase.from('chapters')
            .select('chapter_number').eq('book_id', book.id)
            .order('chapter_number', { ascending: false }).limit(1);
          if (lastError) throw lastError;
          const number = last?.[0] ? last[0].chapter_number + 1 : 1;
          const { data, error } = await supabase.from('chapters')
            .insert({ book_id: book.id, chapter_number: number, title: title.trim() || 'Untitled chapter', content: cleanRichHtml(content), status: 'draft' })
            .select('id,book_id,chapter_number,title,content,status,scheduled_at,updated_at').single();
          if (error) throw error;
          if (version === editVersion.current) {
            setChapter(data);
            setDraftChapters((current) => [...current.filter((item) => item.id !== data.id), { id: data.id, chapter_number: data.chapter_number, title: data.title, updated_at: data.updated_at }].sort((a, b) => a.chapter_number - b.chapter_number));
            setDirty(false);
            setSaveState('All changes saved');
            router.replace('/dashboard/books/' + book.id + '/chapters/' + data.id);
          }
          return;
        }
        if (!chapter) return;
        const { data: remote, error: remoteError } = await supabase.from('chapters')
          .select('updated_at,status').eq('id', chapter.id).maybeSingle();
        if (remoteError) throw remoteError;
        if (!remote || remote.status !== 'draft' || (chapter.updated_at && remote.updated_at !== chapter.updated_at)) {
          setOfflineConflict(true);
          setSaveState('This chapter changed elsewhere. Your local copy is safe; review before syncing.');
          return;
        }
        await createRevisionSnapshot(chapter, title, content);
        const updatedAt = new Date().toISOString();
        let updateQuery = supabase.from('chapters')
          .update({ title: title.trim(), content: cleanRichHtml(content), updated_at: updatedAt })
          .eq('id', chapter.id).eq('status', 'draft');
        if (chapter.updated_at) updateQuery = updateQuery.eq('updated_at', chapter.updated_at);
        const { data, error } = await updateQuery.select('id').maybeSingle();
        if (error) throw error;
        if (!data) {
          setOfflineConflict(true);
          setSaveState('This chapter changed elsewhere. Your local copy is safe; review before syncing.');
          return;
        }
        if (version === editVersion.current) {
          setDirty(false);
          setSaveState('All changes saved');
          setChapter((current) => current ? { ...current, title: title.trim(), content: cleanRichHtml(content), updated_at: updatedAt } : current);
          if (revisionsOpen) await refreshRevisions();
        }
      } catch {
        setSaveState('Sync paused — your device copy is safe. We will retry when you reconnect.');
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [content, title, dirty, chapter, book, isOnline, offlineConflict, isNew, router]);

  async function restoreRevision(revision) {
    if (!revision || !chapter || revisionBusy) return;
    if (!window.confirm('Restore this version? Your current editor text will first be saved to version history.')) return;
    setRevisionBusy(true);
    setErr('');
    try {
      const { error: snapshotError } = await supabase.from('chapter_revisions').insert({
        chapter_id: chapter.id,
        author_id: user.id,
        title: title || '',
        content: cleanRichHtml(content || '')
      });
      if (snapshotError) throw snapshotError;
      const restoredTitle = revision.title || '';
      const restoredContent = cleanRichHtml(revision.content || '');
      const updatedAt = new Date().toISOString();
      const { error } = await supabase.from('chapters').update({
        title: restoredTitle,
        content: restoredContent,
        updated_at: updatedAt
      }).eq('id', chapter.id);
      if (error) throw error;
      setTitle(restoredTitle);
      setContent(restoredContent);
      setChapter((current) => current ? { ...current, title: restoredTitle, content: restoredContent, updated_at: updatedAt } : current);
      editVersion.current += 1;
      setDirty(false);
      setSaveState('Version restored. Your previous writing is saved in history.');
      setRevisionPreview(null);
      if (recoveryStorageKey) { try { localStorage.removeItem(recoveryStorageKey); } catch {} }
      await refreshRevisions();
    } catch (error) {
      setErr(friendly(error, 'We could not restore that version. Your current chapter has not been replaced.'));
    } finally {
      setRevisionBusy(false);
    }
  }

  function restoreRecovery() {
    if (!recoveryCandidate) return;
    setTitle(recoveryCandidate.title || '');
    setContent(recoveryCandidate.content || '');
    editVersion.current += 1;
    setDirty(true);
    setSaveState(isOnline ? 'Recovered changes — syncing…' : 'Recovered changes — saved offline');
    setRecoveryCandidate(null);
    recoveryResolved.current = true;
  }

  function discardRecovery() {
    try { if (recoveryStorageKey) localStorage.removeItem(recoveryStorageKey); } catch {}
    deleteOfflineDraft(offlineStorageKey);
    setRecoveryCandidate(null);
    recoveryResolved.current = true;
  }

  function updateWorkspaceItem(section, index, field, value) {
    setWorkspace((current) => ({ ...current, [section]: (current[section] || []).map((item, i) => i === index ? { ...item, [field]: value } : item) }));
  }

  function addWorkspaceItem(section) {
    const templates = {
      outline: { title: '', notes: '', status: 'Planned' },
      characters: { name: '', description: '' },
      timeline: { date: '', event: '', details: '' },
      ideas: { title: '', notes: '', status: 'Idea' }
    };
    setWorkspace((current) => ({ ...current, [section]: [...(current[section] || []), templates[section]] }));
  }

  function removeWorkspaceItem(section, index) {
    setWorkspace((current) => ({ ...current, [section]: (current[section] || []).filter((_, i) => i !== index) }));
  }

  function findNextMatch() {
    findRangeRef.current = null;
    if (!editorRef.current || !findText.trim()) return;
    const walker = document.createTreeWalker(editorRef.current, NodeFilter.SHOW_TEXT);
    const nodes = []; let node;
    while ((node = walker.nextNode())) if (node.nodeValue) nodes.push(node);
    if (!nodes.length) return;
    const cursor = findCursorRef.current;
    let startIndex = cursor ? nodes.indexOf(cursor.node) : 0;
    if (startIndex < 0) startIndex = 0;
    for (let pass = 0; pass < 2; pass += 1) {
      const fromIndex = pass === 0 ? startIndex : 0;
      const toIndex = pass === 0 ? nodes.length : startIndex + 1;
      for (let i = fromIndex; i < toIndex; i += 1) {
        const currentNode = nodes[i];
        const from = cursor && currentNode === cursor.node && pass === 0 ? cursor.offset : 0;
        const index = currentNode.nodeValue.toLocaleLowerCase().indexOf(findText.toLocaleLowerCase(), from);
        if (index >= 0) {
          const range = document.createRange(); range.setStart(currentNode, index); range.setEnd(currentNode, index + findText.length);
          const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
          findRangeRef.current = range.cloneRange();
          findCursorRef.current = { node: currentNode, offset: index + findText.length };
          editorRef.current.focus(); return;
        }
      }
      findCursorRef.current = null;
    }
  }

  function replaceCurrentMatch() {
    const range = findRangeRef.current;
    if (!range || range.toString().toLocaleLowerCase() !== findText.toLocaleLowerCase() || !editorRef.current?.contains(range.commonAncestorContainer)) { findNextMatch(); return; }
    range.deleteContents(); range.insertNode(document.createTextNode(replaceText));
    findRangeRef.current = null; findCursorRef.current = null;
    editorRef.current.focus();
    handleEditorInput(); findNextMatch();
  }

  function replaceAllMatches() {
    if (!editorRef.current || !findText) return;
    const walker = document.createTreeWalker(editorRef.current, NodeFilter.SHOW_TEXT);
    const nodes = []; let node;
    while ((node = walker.nextNode())) nodes.push(node);
    let total = 0;
    const target = findText.toLocaleLowerCase();
    nodes.forEach((textNode) => {
      const original = textNode.nodeValue || '';
      const lower = original.toLocaleLowerCase();
      let cursor = 0; let updated = ''; let index = lower.indexOf(target);
      while (index >= 0) {
        updated += original.slice(cursor, index) + replaceText;
        cursor = index + target.length; total += 1;
        index = lower.indexOf(target, cursor);
      }
      if (cursor > 0) textNode.nodeValue = updated + original.slice(cursor);
    });
    findCursorRef.current = null;
    if (total) handleEditorInput();
    setOk(total ? 'Replaced ' + total + ' occurrence' + (total === 1 ? '' : 's') + '.' : 'No matches found in this chapter.');
  }

  function addLink() {
    if (!editorRef.current) return;
    const selection = window.getSelection();
    if (!selection?.rangeCount || !editorRef.current.contains(selection.anchorNode) || !selection.toString()) { setErr('Select some text in your chapter first.'); return; }
    const savedRange = selection.getRangeAt(0).cloneRange();
    const rawUrl = window.prompt('Enter a secure link (https://):');
    if (!rawUrl) return;
    let safeUrl;
    try { const parsed = new URL(rawUrl); if (parsed.protocol !== 'https:') throw new Error(); safeUrl = parsed.href; }
    catch { setErr('Please enter a valid https:// link.'); return; }
    selection.removeAllRanges(); selection.addRange(savedRange);
    document.execCommand('createLink', false, safeUrl); handleEditorInput();
  }

  function handleEditorKeyDown(event) {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === 'f') { event.preventDefault(); setFindReplaceOpen(true); return; }
    if (key === 's') { event.preventDefault(); save(published ? 'published' : scheduled ? 'scheduled' : 'draft'); return; }
    if (key === 'b' || key === 'i' || key === 'u') { event.preventDefault(); format(key === 'b' ? 'bold' : key === 'i' ? 'italic' : 'underline'); return; }
    if (event.shiftKey && (key === '7' || key === '8')) { event.preventDefault(); format(key === '7' ? 'insertOrderedList' : 'insertUnorderedList'); }
  }

  function format(command, value) {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    const next = cleanRichHtml(editorRef.current.innerHTML);
    editVersion.current += 1;
    setContent(next);
    setDirty(true);
    setSaveState('Unsaved changes');
  }

  function insertSceneBreak() {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand('insertHTML', false, '<p class="writer-scene-break">* * *</p><p><br></p>');
    handleEditorInput();
  }

  async function addInlineImage(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const problem = checkImage(file, 12);
    if (problem) { setErr(problem); return; }
    if (!editorRef.current) return;
    setErr('');
    setImageUploading(true);
    try {
      const url = await uploadImage('pages', user.id, file, (book?.id || id) + '/inline');
      const safeUrl = url.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[&<>"']/g, '').slice(0, 160) || 'Chapter illustration';
      const safeAlt = alt.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      editorRef.current.focus();
      const selection = window.getSelection();
      if (selection && imageRangeRef.current) {
        selection.removeAllRanges();
        selection.addRange(imageRangeRef.current);
      }
      document.execCommand('insertHTML', false, '<p><img src="' + safeUrl + '" alt="' + safeAlt + '"></p><p><br></p>');
      imageRangeRef.current = null;
      handleEditorInput();
    } catch (error) {
      setErr(friendly(error, 'We could not upload that image. Please try again.'));
    } finally {
      setImageUploading(false);
    }
  }
  function chooseInlineImage() {
    imageInputRef.current?.click();
  }

  function handleEditorInput() {
    if (!editorRef.current) return;
    editVersion.current += 1;
    setContent(cleanRichHtml(editorRef.current.innerHTML));
    setDirty(true);
    setSaveState('Unsaved changes');
  }

  function collectGrammarIssues() {
    if (!editorRef.current) return [];
    const found = [];
    const walker = document.createTreeWalker(editorRef.current, NodeFilter.SHOW_TEXT);
    let node;
    let nodeIndex = 0;
    while ((node = walker.nextNode())) {
      const value = node.nodeValue || '';
      if (value.trim()) {
        checkGrammarText(value).forEach((issue) => found.push({ ...issue, node, nodeIndex }));
      }
      nodeIndex += 1;
    }
    return found;
  }

  function runGrammarCheck() {
    if (!editorRef.current) return;
    setGrammarChecking(true);
    setGrammarApplied(0);
    setGrammarIgnored(0);
    setGrammarPanelOpen(true);
    setGrammarIssues(collectGrammarIssues());
    setGrammarChecked(true);
    setGrammarChecking(false);
  }

  function applyGrammarSuggestion(issue) {
    if (!issue?.node?.parentNode) return;
    const current = issue.node.nodeValue || '';
    if (current.slice(issue.start, issue.end) !== issue.original) {
      setGrammarIssues(collectGrammarIssues());
      setGrammarChecked(true);
      return;
    }
    const range = document.createRange();
    range.setStart(issue.node, issue.start);
    range.setEnd(issue.node, issue.end);
    range.deleteContents();
    range.insertNode(document.createTextNode(issue.suggestion));
    handleEditorInput();
    // Keep the contentEditable DOM nodes stable so the refreshed suggestions remain actionable.
    editorRef.current?.focus();
    setGrammarApplied((count) => count + 1);
    // Re-scan immediately so remaining suggestions use fresh text-node offsets.
    setGrammarIssues(collectGrammarIssues());
    setGrammarChecked(true);
  }

  function ignoreGrammarSuggestion(issue) {
    setGrammarIssues((current) => current.filter((item) => item !== issue));
    setGrammarIgnored((count) => count + 1);
  }

  function addFiles(e) {
    setErr('');
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (items.length + files.length > MAX_PAGES) { setErr('A chapter can have up to ' + MAX_PAGES + ' pages.'); return; }
    files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    for (const f of files) {
      const problem = checkImage(f, 12);
      if (problem) { setErr(f.name + ': ' + problem); return; }
    }
    setItems((cur) => [...cur, ...files.map((f) => ({ key: 'n' + Date.now() + Math.random().toString(36).slice(2, 6), url: URL.createObjectURL(f), file: f }))]);
  }

  function move(i, d) {
    setItems((cur) => {
      const j = i + d;
      if (j < 0 || j >= cur.length) return cur;
      const next = cur.slice();
      const t = next[i]; next[i] = next[j]; next[j] = t;
      return next;
    });
  }
  function drop(i) { setItems((cur) => cur.filter((_, k) => k !== i)); }

  async function save(status) {
    setErr(''); setOk('');
    const isComic = book.book_type === 'comic';
    if (!isOnline) {
      if (status === 'draft') {
        setDirty(true);
        setSaveState('Offline — changes saved on this device');
        setOk('Your draft is stored on this device. Reconnect to sync it with Palixia.');
      } else {
        setErr('You need an internet connection to publish or schedule a chapter. Your writing is still saved on this device.');
      }
      return;
    }
    const safeContent = isComic ? null : cleanRichHtml(content);
    if (!title.trim()) { setErr('Give the chapter a title.'); return; }
    if (status === 'published' || status === 'scheduled') {
      if (!isComic && !richTextWordCount(safeContent)) { setErr('Write some text before publishing this chapter.'); return; }
      if (isComic && items.length === 0) { setErr('Add at least one page image before publishing.'); return; }
    }
    setBusy(true);
    try {
      let cid = chapter ? chapter.id : null;
      const finalStatus = status || (chapter ? chapter.status : 'draft');
      if (finalStatus === 'scheduled' && (!scheduledAt || !Number.isFinite(new Date(scheduledAt).getTime()) || new Date(scheduledAt).getTime() <= Date.now())) { setErr('Choose a future date and time for publishing.'); setBusy(false); return; }
      const scheduledIso = finalStatus === 'scheduled' ? new Date(scheduledAt).toISOString() : null;
      if (!cid) {
        const { data: last } = await supabase.from('chapters').select('chapter_number').eq('book_id', book.id).order('chapter_number', { ascending: false }).limit(1);
        const number = last && last[0] ? last[0].chapter_number + 1 : 1;
        const { data, error } = await supabase.from('chapters')
          .insert({ book_id: book.id, chapter_number: number, title: title.trim(), content: safeContent, status: finalStatus, scheduled_at: scheduledIso })
          .select('id,book_id,chapter_number,title,content,status,scheduled_at').single();
        if (error) throw error;
        cid = data.id;
        setChapter(data);
      } else {
        if (!isComic) await createRevisionSnapshot(chapter, title, safeContent);
        const updatedAt = new Date().toISOString();
        const { error } = await supabase.from('chapters')
          .update({ title: title.trim(), content: safeContent, status: finalStatus, scheduled_at: scheduledIso, updated_at: updatedAt })
          .eq('id', cid);
        if (error) throw error;
      }
      if (isComic) {
        const urls = [];
        for (const it of items) {
          urls.push(it.file ? await uploadImage('pages', user.id, it.file, book.id + '/' + cid) : it.url);
        }
        const { error: delErr } = await supabase.from('chapter_pages').delete().eq('chapter_id', cid);
        if (delErr) throw delErr;
        if (urls.length > 0) {
          const { error: insErr } = await supabase.from('chapter_pages').insert(
            urls.map((u, n) => ({ chapter_id: cid, page_number: n + 1, image_url: u, alt: 'Page ' + (n + 1) }))
          );
          if (insErr) throw insErr;
        }
        setItems((cur) => cur.map((it, n) => {
          if (it.file) URL.revokeObjectURL(it.url);
          return { key: 'p' + n + '-' + cid, url: urls[n] };
        }));
      }
      setChapter((c) => (c ? { ...c, title: title.trim(), content: safeContent, status: finalStatus, scheduled_at: scheduledIso, updated_at: new Date().toISOString() } : c));
      const { data: refreshedDrafts } = await supabase.from('chapters').select('id,chapter_number,title,updated_at').eq('book_id', book.id).eq('status', 'draft').order('chapter_number', { ascending: true });
      setDraftChapters(refreshedDrafts || []);
      setDirty(false);
      setSaveState('All changes saved');
      if (!isComic && recoveryStorageKey) { try { localStorage.removeItem(recoveryStorageKey); } catch {} }
      setBackupState('');
      setOk(finalStatus === 'published' ? 'Chapter published.' : finalStatus === 'scheduled' ? 'Chapter scheduled for automatic release.' : 'Draft saved.');
      if (isNew) router.replace('/dashboard/books/' + book.id + '/chapters/' + cid);
    } catch (e) {
      setErr(friendly(e, 'We could not save this chapter. Your work is still on this page, so try again.'));
    }
    setBusy(false);
  }

  if (book === undefined) return <p className="muted">Loading...</p>;
  if (book === null) return <Empty title="We could not find that chapter." href="/dashboard" cta="Back to dashboard" />;

  const isComic = book.book_type === 'comic';
  const published = chapter && chapter.status === 'published';
  const scheduled = chapter && chapter.status === 'scheduled';
  const wordCount = richTextWordCount(content);
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className={"stack writer-page" + (focusMode ? " writer-focus-mode" : "")}>
      <Link className="linkbtn" href={'/dashboard/books/' + book.id}>&larr; {book.title}</Link>
      <div className="row between">
        <div><h1 className="h1">{chapter ? 'Chapter ' + chapter.chapter_number : 'New chapter'}</h1><p className="fine">{book.title}</p></div>
        {chapter && <span className={'badge ' + (published ? 'live' : 'draft')}>{published ? 'Published' : scheduled ? 'Scheduled' : 'Draft'}</span>}
      </div>

      <div className="writer-studio">
        {recoveryCandidate && !isComic && <section className="writer-notes" role="alert"><div><b>Unsaved writing found</b><p className="fine">A newer copy of this chapter was saved on this device. Would you like to restore it?</p></div><div className="row"><button type="button" className="btn small" onClick={restoreRecovery}>Restore writing</button><button type="button" className="btn ghost small" onClick={discardRecovery}>Discard</button></div></section>}

        {chapter && !isComic && <section className="writer-notes">
          <div className="row between">
            <div><b>Version history</b><p className="fine">Earlier saved versions of this chapter.</p></div>
            <button type="button" className="btn ghost small" onClick={() => setRevisionsOpen((open) => !open)}>{revisionsOpen ? 'Close history' : 'View history'}</button>
          </div>
          {revisionsOpen && <div className="stack">
            {revisionLoading ? <p className="fine">Loading versions…</p> : revisions.length === 0 ? <p className="fine">No earlier versions yet. Palixia will save one when you make and save a change.</p> : (
              <ol className="mlist">
                {revisions.map((revision) => <li key={revision.id}>
                  <div>
                    <b>{new Date(revision.created_at).toLocaleString()}</b>
                    <p className="fine">{revision.title || 'Untitled chapter'} · {richTextWordCount(revision.content).toLocaleString()} words</p>
                    <div className="acts">
                      <button type="button" className="btn ghost small" onClick={() => setRevisionPreview(revision)}>Preview</button>
                      <button type="button" className="btn small" disabled={revisionBusy} onClick={() => restoreRevision(revision)}>Restore</button>
                    </div>
                  </div>
                </li>)}
              </ol>
            )}
            {revisionPreview && <div className="writer-preview">
              <div className="row between"><b>{revisionPreview.title || 'Untitled chapter'}</b><button type="button" className="linkbtn" onClick={() => setRevisionPreview(null)}>Close preview</button></div>
              <p className="fine">{new Date(revisionPreview.created_at).toLocaleString()}</p>
              <div className="writer-preview-content" dangerouslySetInnerHTML={{ __html: cleanRichHtml(revisionPreview.content) || '<p>This version is empty.</p>' }} />
              <button type="button" className="btn small" disabled={revisionBusy} onClick={() => restoreRevision(revisionPreview)}>Restore this version</button>
            </div>}
          </div>}
        </section>}

        <div className="field writer-title-field">
          <label htmlFor="c-title">Chapter title</label>
          <input id="c-title" className="in" value={title} onChange={(e) => { setTitle(e.target.value); editVersion.current += 1; setDirty(true); setSaveState('Unsaved changes'); }} maxLength={120} />
        </div>

        {isComic ? (
          <div className="field">
            <label htmlFor="c-pages">Page images</label>
            <input id="c-pages" className="in" type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={addFiles} />
            <span className="fine">Files are added in file-name order, so name them 01, 02, 03. Reorder below if needed. JPG, PNG or WebP, up to 12 MB each before automatic compression, up to {MAX_PAGES} pages. Palixia optimizes page images for faster reading. Narrow, tall images read best on phones.</span>
            {items.length === 0 ? (
              <p className="empty">No pages yet. Choose images above.</p>
            ) : (
              <ol className="mlist">
                {items.map((it, i) => (
                  <li key={it.key}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.url} alt={'Page ' + (i + 1) + ' preview'} style={{ width: '3.4rem', height: '4.6rem', objectFit: 'cover', borderRadius: 4, background: 'var(--soft)' }} />
                    <div>
                      <b>Page {i + 1}</b>{it.file ? <span className="fine"> &middot; {it.file.name}</span> : null}
                      <div className="acts">
                        <button type="button" className="btn ghost small" onClick={() => move(i, -1)} disabled={i === 0} aria-label={'Move page ' + (i + 1) + ' up'}>Up</button>
                        <button type="button" className="btn ghost small" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={'Move page ' + (i + 1) + ' down'}>Down</button>
                        <button type="button" className="btn ghost small" onClick={() => drop(i)}>Remove</button>
                      </div>
                    </div>
                  </li>
                ))}              </ol>
            )}
          </div>
        ) : (
          <div className="field writer-writing-field">
            <div className="row between writer-writing-meta">
              <label htmlFor="c-body">Your writing</label>
              <div className="writer-live-stats"><span>{wordCount.toLocaleString()} words</span><span>About {readingMinutes} min read</span></div>
            </div>
            <div className="writer-goal-row"><label htmlFor="writer-goal">Chapter word goal</label><input id="writer-goal" className="in" type="number" min="100" max="20000" step="100" value={wordGoal} onChange={(e) => { const v=Math.max(100,Math.min(20000,Number(e.target.value)||100)); setWordGoal(v); try { localStorage.setItem('palixia-word-goal',String(v)); } catch {} }} /><span>{Math.min(100,Math.round(wordCount / Math.max(1,wordGoal) * 100))}%</span></div>
            <div className="writer-goal-track"><span style={{width: Math.min(100,wordCount / Math.max(1,wordGoal) * 100) + '%'}} /></div>
            <div className="writer-toolbar" role="toolbar" aria-label="Text formatting">
              <button type="button" className="btn ghost small writer-tool" title="Bold" aria-label="Bold" onMouseDown={(e) => e.preventDefault()} onClick={() => format('bold')}><b>B</b></button>
              <button type="button" className="btn ghost small writer-tool" title="Italic" aria-label="Italic" onMouseDown={(e) => e.preventDefault()} onClick={() => format('italic')}><i>I</i></button>
              <button type="button" className="btn ghost small writer-tool" title="Underline" aria-label="Underline" onMouseDown={(e) => e.preventDefault()} onClick={() => format('underline')}><u>U</u></button>
              <button type="button" className="btn ghost small" onClick={() => { setFindReplaceOpen((open) => !open); findCursorRef.current = null; findRangeRef.current = null; }}>{findReplaceOpen ? 'Close find' : 'Find & replace'}</button>
              <button type="button" className="btn ghost small" onClick={runGrammarCheck} disabled={grammarChecking || !content.trim()}>{grammarChecking ? 'Checking…' : 'Check writing'}</button>
              <button type="button" className="btn ghost small" onMouseDown={(e) => { const sel=window.getSelection(); if (sel && sel.rangeCount && editorRef.current?.contains(sel.anchorNode)) imageRangeRef.current=sel.getRangeAt(0).cloneRange(); e.preventDefault(); }} onClick={chooseInlineImage} disabled={imageUploading}>{imageUploading ? 'Uploading image…' : '＋ Image'}</button>
              <input ref={imageInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={addInlineImage} hidden />
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={() => format('strikeThrough')}>Strike</button>
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={addLink}>Link</button>
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={() => format('removeFormat')}>Clear format</button>
              <span className="writer-divider" aria-hidden="true" />
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={() => format('formatBlock', 'p')}>Paragraph</button>
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={() => format('formatBlock', 'h2')}>Heading</button>
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={() => format('formatBlock', 'h3')}>Subheading</button>
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={() => format('insertUnorderedList')}>• List</button>
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={() => format('insertOrderedList')}>1. List</button>
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={() => format('formatBlock', 'blockquote')}>Quote</button>
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={insertSceneBreak}>Scene break</button>
              <span className="writer-divider" aria-hidden="true" />
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={() => format('undo')}>Undo</button>
              <button type="button" className="btn ghost small" onMouseDown={(e) => e.preventDefault()} onClick={() => format('redo')}>Redo</button>
            </div>
            <p className="fine writer-shortcut-hint">Shortcuts: Ctrl/Cmd + B, I or U to format · Ctrl/Cmd + F to find · Ctrl/Cmd + S to save.</p>
            {findReplaceOpen && <section className="writer-notes writer-find-panel"><b>Find and replace in this chapter</b><div className="writer-find-fields"><label>Find<input className="in" value={findText} onChange={(e) => { setFindText(e.target.value); findCursorRef.current = null; findRangeRef.current = null; }} placeholder="Word or phrase" /></label><label>Replace with<input className="in" value={replaceText} onChange={(e) => setReplaceText(e.target.value)} placeholder="Replacement" /></label></div><div className="row"><button type="button" className="btn ghost small" onClick={findNextMatch} disabled={!findText}>Find next</button><button type="button" className="btn ghost small" onClick={replaceCurrentMatch} disabled={!findText}>Replace</button><button type="button" className="btn small" onClick={replaceAllMatches} disabled={!findText}>Replace all</button></div><p className="fine">Searches text within paragraphs. Matches do not cross formatting boundaries.</p></section>}
            {grammarChecked && <section className="writer-notes grammar-panel" aria-live="polite">
              <div className="grammar-panel-head">
                <div className="grammar-panel-summary">
                  <b>Writing Assistant</b>
                  <p className="fine">{grammarIssues.length
                    ? grammarIssues.length + ' remaining'
                    : grammarApplied || grammarIgnored
                      ? 'Check complete — no suggestions remaining'
                      : 'No basic spelling, grammar or punctuation issues found.'}
                    {(grammarApplied > 0 || grammarIgnored > 0) && <span> · {grammarApplied} fixed · {grammarIgnored} ignored</span>}
                  </p>
                </div>
                <div className="row grammar-panel-controls">
                  <button type="button" className="btn ghost small" onClick={() => setGrammarPanelOpen((open) => !open)} aria-expanded={grammarPanelOpen}>{grammarPanelOpen ? 'Collapse' : 'Show'}</button>
                  <button type="button" className="linkbtn" onClick={() => { setGrammarIssues([]); setGrammarChecked(false); }}>Close</button>
                </div>
              </div>
              {grammarPanelOpen && grammarIssues.length > 0 && <ol className="grammar-issues">
                {grammarIssues.map((issue, index) => <li key={issue.rule + '-' + issue.nodeIndex + '-' + issue.start + '-' + index}>
                  <div className="grammar-issue-copy">
                    <span className="badge">{issue.category}</span>
                    {issue.advisory ? (
                      <p>{issue.suggestion}</p>
                    ) : issue.rule === 'duplicate-sentence' ? (
                      <p><span className="grammar-original">{issue.original}</span> <span aria-hidden="true">→</span> <b>Remove duplicate sentence</b></p>
                    ) : (
                      <p><span className="grammar-original">{issue.original}</span> <span aria-hidden="true">→</span> <b>{issue.suggestion}</b></p>
                    )}
                    <p className="fine">{issue.explanation}</p>
                  </div>
                  <div className="row grammar-issue-actions">
                    {!issue.advisory && <button type="button" className="btn small" onClick={() => applyGrammarSuggestion(issue)}>Apply</button>}
                    <button type="button" className="btn ghost small" onClick={() => ignoreGrammarSuggestion(issue)}>Ignore</button>
                  </div>
                </li>)}
              </ol>}
              {grammarPanelOpen && grammarIssues.length > 0 && <p className="fine grammar-panel-foot">Suggestions are checked again after each correction.</p>}
            </section>}
            {preview ? (
              <div className="writer-preview" aria-label="Chapter preview">
                <div className="row between"><b>Preview</b><button type="button" className="linkbtn" onClick={() => setPreview(false)}>Back to editing</button></div>
                <div className="writer-preview-content" dangerouslySetInnerHTML={{ __html: cleanRichHtml(content) || '<p>Your chapter preview will appear here.</p>' }} />
              </div>
            ) : (
              <div
                id="c-body"
                ref={editorRef}
                className="writer-editor"
                contentEditable
                suppressContentEditableWarning
                role="textbox"
                aria-label="Chapter text editor"
                aria-multiline="true"
                data-placeholder="Start writing your chapter here…"
                onInput={handleEditorInput}
                onPaste={() => setTimeout(handleEditorInput, 0)}
                onKeyDown={handleEditorKeyDown}
              />
            )}
            <div className="row between writer-editor-actions">
              <span className="fine">Formatting is shown to readers. Your existing chapter text is preserved.</span>
              <div className="row"><button type="button" className="btn ghost small" onClick={() => setFocusMode((v) => !v)}>{focusMode ? 'Exit focus mode' : 'Focus mode'}</button><button type="button" className="btn ghost small" onClick={() => setPreview(true)} disabled={preview}>Preview chapter</button></div>
            </div>
            <div className="row" role="status" aria-live="polite">
              <span className="fine">{isOnline ? 'Online' : 'Offline'}</span>
              {saveState && <span className="fine">{saveState}</span>}
              {backupState && <span className="fine">{backupState}</span>}
            </div>
            {offlineConflict && <section className="writer-notes" role="alert"><b>Sync needs your attention</b><p className="fine">This chapter was changed on another device after your offline copy was made. Palixia has kept your local writing and paused automatic syncing to avoid overwriting either version.</p></section>}
          </div>
        )}

        {!isComic && <section className="writer-notes writer-planning"><div className="row between"><div><b>Story planning tools</b><p className="fine">Your outline, characters, timeline and story ideas — private to you.</p>{workspaceSaveState && <span className="fine" role="status">{workspaceSaveState}</span>}</div><button type="button" className="btn ghost small" onClick={() => setWorkspaceOpen((v) => !v)}>{workspaceOpen ? 'Close planner' : 'Open planner'}</button></div>{workspaceOpen && <div className="writer-planning-grid">
          <section><div className="row between"><b>Chapter & scene outline</b><button type="button" className="btn ghost small" onClick={() => addWorkspaceItem('outline')}>＋ Add scene</button></div>{workspace.outline.map((item, i) => <div className="writer-plan-item" key={'outline-' + i}><input className="in" aria-label="Scene or chapter title" placeholder="Scene or chapter title" value={item.title || ''} onChange={(e) => updateWorkspaceItem('outline', i, 'title', e.target.value)} /><textarea className="in" aria-label="Scene notes" rows="2" placeholder="What happens in this scene?" value={item.notes || ''} onChange={(e) => updateWorkspaceItem('outline', i, 'notes', e.target.value)} /><div className="row"><select className="in" aria-label="Scene status" value={item.status || 'Planned'} onChange={(e) => updateWorkspaceItem('outline', i, 'status', e.target.value)}><option>Planned</option><option>Drafting</option><option>Done</option></select><button type="button" className="btn ghost small" onClick={() => removeWorkspaceItem('outline', i)}>Remove</button></div></div>)}</section>
          <section><div className="row between"><b>Character tracker</b><button type="button" className="btn ghost small" onClick={() => addWorkspaceItem('characters')}>＋ Add character</button></div>{workspace.characters.map((item, i) => <div className="writer-plan-item" key={'character-' + i}><input className="in" aria-label="Character name" placeholder="Character name" value={item.name || ''} onChange={(e) => updateWorkspaceItem('characters', i, 'name', e.target.value)} /><textarea className="in" aria-label="Character description" rows="3" placeholder="Appearance, personality, relationships…" value={item.description || ''} onChange={(e) => updateWorkspaceItem('characters', i, 'description', e.target.value)} /><button type="button" className="btn ghost small" onClick={() => removeWorkspaceItem('characters', i)}>Remove</button></div>)}</section>
          <section><div className="row between"><b>Story timeline</b><button type="button" className="btn ghost small" onClick={() => addWorkspaceItem('timeline')}>＋ Add event</button></div>{workspace.timeline.map((item, i) => <div className="writer-plan-item" key={'timeline-' + i}><input className="in" aria-label="Timeline date or order" placeholder="When? (date, year, before/after…)" value={item.date || ''} onChange={(e) => updateWorkspaceItem('timeline', i, 'date', e.target.value)} /><input className="in" aria-label="Timeline event" placeholder="Event" value={item.event || ''} onChange={(e) => updateWorkspaceItem('timeline', i, 'event', e.target.value)} /><textarea className="in" aria-label="Timeline details" rows="2" placeholder="Details and continuity notes" value={item.details || ''} onChange={(e) => updateWorkspaceItem('timeline', i, 'details', e.target.value)} /><button type="button" className="btn ghost small" onClick={() => removeWorkspaceItem('timeline', i)}>Remove</button></div>)}</section>
          <section><div className="row between"><b>Unfinished chapters</b><span className="fine">{draftChapters.length} draft{draftChapters.length === 1 ? '' : 's'}</span></div>{draftChapters.length ? <ul className="writer-draft-list">{draftChapters.map((draft) => <li key={draft.id}><Link href={'/dashboard/books/' + book.id + '/chapters/' + draft.id}>{draft.title || 'Untitled chapter'} <span className="fine">· Chapter {draft.chapter_number}</span></Link><span className="fine">{draft.updated_at ? new Date(draft.updated_at).toLocaleDateString() : 'Not saved yet'}</span></li>)}</ul> : <p className="fine">No unfinished chapters right now.</p>}</section>
          <section><div className="row between"><b>Ideas & unfinished drafts</b><button type="button" className="btn ghost small" onClick={() => addWorkspaceItem('ideas')}>＋ Add idea</button></div>{workspace.ideas.map((item, i) => <div className="writer-plan-item" key={'idea-' + i}><input className="in" aria-label="Idea title" placeholder="Idea or draft title" value={item.title || ''} onChange={(e) => updateWorkspaceItem('ideas', i, 'title', e.target.value)} /><textarea className="in" aria-label="Idea notes" rows="3" placeholder="Save a plot idea, unfinished scene or future chapter…" value={item.notes || ''} onChange={(e) => updateWorkspaceItem('ideas', i, 'notes', e.target.value)} /><div className="row"><select className="in" aria-label="Idea status" value={item.status || 'Idea'} onChange={(e) => updateWorkspaceItem('ideas', i, 'status', e.target.value)}><option>Idea</option><option>To write</option><option>In progress</option><option>Used</option></select><button type="button" className="btn ghost small" onClick={() => removeWorkspaceItem('ideas', i)}>Remove</button></div></div>)}</section>
        </div>}</section>}

        {!isComic && <section className="writer-notes"><div className="row between"><div><b>Private book notes</b><p className="fine">Private to you. Your notes sync across devices.</p>{notesSaveState && <span className="fine" role="status">{notesSaveState}</span>}</div><button type="button" className="btn ghost small" onClick={() => setNotesOpen((v) => !v)}>{notesOpen ? 'Close notes' : 'Open notes'}</button></div>{notesOpen && <textarea className="in" rows="5" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Character names, plot threads, future scenes…" />}</section>}

        <div className="field writer-schedule"><label htmlFor="c-scheduled-at">Schedule publishing</label><input id="c-scheduled-at" className="in" type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} /><span className="fine">Uses your device's local time. Leave blank to save a draft or publish immediately.</span></div>
        <p className="msg-err" role="alert">{err}</p>
        {ok && <p className="msg-ok" role="status">{ok}</p>}
        <div className="row">
          <button type="button" className="btn ghost" disabled={busy} onClick={() => save(published ? 'published' : scheduled ? 'scheduled' : 'draft')}>{busy ? 'Saving...' : published ? 'Save changes' : scheduled ? 'Save Schedule Changes' : 'Save Draft'}</button>
          {!published && <button type="button" className="btn" disabled={busy} onClick={() => save('published')}>Publish Chapter</button>}
          {!published && scheduledAt && <button type="button" className="btn ghost" disabled={busy} onClick={() => save('scheduled')}>Schedule Chapter</button>}
          {published && <button type="button" className="btn ghost" disabled={busy} onClick={() => save('draft')}>Unpublish</button>}
          {scheduled && <button type="button" className="btn ghost" disabled={busy} onClick={() => save('draft')}>Cancel schedule</button>}
          {chapter && <Link className="btn ghost" href={'/read/' + chapter.id}>Preview</Link>}
        </div>
      </div>
    </div>
  );
}

export default function ChapterEditorPage() {
  return <Guard roles={['author', 'admin']}><Editor /></Guard>;
}