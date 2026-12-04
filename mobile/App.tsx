import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, Image, KeyboardAvoidingView, Linking,
  Platform, Pressable, RefreshControl, ScrollView, StatusBar, StyleSheet,
  Text, TextInput, View
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as LinkingExpo from 'expo-linking';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, SITE_URL, supabase } from './src/supabase';

type Tab = 'Home' | 'Discover' | 'Community' | 'Library' | 'Profile';
type Book = {
  id: string; title: string; description?: string; cover_url?: string;
  author_name?: string; author_username?: string; author_id?: string;
  genre_name?: string; reads?: number; story_status?: string;
  book_type?: string; tags?: string[]; status?: string;
};
type Chapter = { id: string; title: string; chapter_number: number; status: string; content?: string };
type Profile = { id: string; name?: string; username?: string; avatar_url?: string; bio?: string; role?: string; status?: string };

const PURPLE = '#6841C2';
const INK = '#211B2B';
const MUTED = '#777181';
const BG = '#F7F6FA';
const BORDER = '#ECE9F2';
const BOOK_FIELDS = 'id,title,description,cover_url,book_type,tags,reads,featured,created_at,genre_id,genre_name,genre_slug,author_name,author_username,author_avatar,author_id,story_status';

function AppShell() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tab, setTab] = useState<Tab>('Home');
  const [screen, setScreen] = useState<'tabs'|'login'|'signup'|'book'|'reader'|'studio'|'sparks'|'groups'|'notifications'>('tabs');
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [dark, setDark] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const colors = dark
    ? { bg: '#15121B', card: '#211C2A', ink: '#F8F5FC', muted: '#B9B2C5', border: '#393143', soft: '#2B2338' }
    : { bg: BG, card: '#FFFFFF', ink: INK, muted: MUTED, border: BORDER, soft: '#F0EBFA' };

  const loadProfile = useCallback(async (u: User | null) => {
    if (!u) { setProfile(null); return; }
    const { data } = await supabase.from('profiles').select('id,name,username,avatar_url,bio,role,status').eq('id', u.id).maybeSingle();
    setProfile(data as Profile | null);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) { setAuthLoading(false); return; }
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      setUser(data.session?.user || null);
      await loadProfile(data.session?.user || null);
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setUser(next?.user || null);
      setTimeout(() => loadProfile(next?.user || null), 0);
    });
    return () => listener.subscription.unsubscribe();
  }, [loadProfile]);

  const openBook = (book: Book) => { setSelectedBook(book); setScreen('book'); };
  const openReader = (chapter: Chapter) => { setSelectedChapter(chapter); setScreen('reader'); };
  const refresh = () => setRefreshKey(v => v + 1);

  const signOut = async () => {
    await supabase.auth.signOut();
    setScreen('tabs');
    setTab('Home');
  };

  const pageTitle = screen === 'book' ? 'Book details' : screen === 'reader' ? 'Reading' :
    screen === 'studio' ? 'Author studio' : screen === 'sparks' ? 'Sparks wallet' :
    screen === 'groups' ? 'Reading groups' : screen === 'notifications' ? 'Notifications' :
    screen === 'login' ? 'Welcome back' : screen === 'signup' ? 'Join Palixia' : '';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bg }]} edges={['top','left','right']}>
      <ExpoStatusBar style={dark ? 'light' : 'dark'} />
      {screen === 'tabs' ? (
        <View style={styles.appHeader}>
          <View>
            <Text style={[styles.brand, { color: colors.ink }]}>palixia<Text style={{color:PURPLE}}>.</Text></Text>
            <Text style={[styles.tagline, { color: colors.muted }]}>READ · PUBLISH · CONNECT</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable onPress={() => setScreen('notifications')} style={[styles.iconButton,{backgroundColor:colors.card,borderColor:colors.border}]}>
              <Ionicons name="notifications-outline" size={21} color={colors.ink}/>
            </Pressable>
            <Pressable onPress={() => setDark(v=>!v)} style={[styles.iconButton,{backgroundColor:colors.card,borderColor:colors.border}]}>
              <Ionicons name={dark?'sunny-outline':'moon-outline'} size={20} color={colors.ink}/>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.subHeader}>
          <Pressable onPress={() => setScreen('tabs')} style={styles.backButton}><Ionicons name="chevron-back" size={23} color={colors.ink}/></Pressable>
          <Text style={[styles.subTitle,{color:colors.ink}]}>{pageTitle}</Text>
          <View style={{width:40}}/>
        </View>
      )}

      {authLoading ? <View style={styles.center}><ActivityIndicator color={PURPLE}/></View> :
       !isSupabaseConfigured ? <SetupScreen colors={colors}/> :
       screen === 'login' || screen === 'signup' ? <AuthScreen mode={screen} colors={colors} onDone={async()=>{await loadProfile((await supabase.auth.getUser()).data.user);setScreen('tabs');}} onSwitch={setScreen}/> :
       screen === 'book' && selectedBook ? <BookScreen book={selectedBook} colors={colors} user={user} onRead={openReader} onBack={()=>setScreen('tabs')}/> :
       screen === 'reader' && selectedBook && selectedChapter ? <ReaderScreen book={selectedBook} chapter={selectedChapter} colors={colors} user={user} onBack={()=>setScreen('book')}/> :
       screen === 'studio' ? <StudioScreen colors={colors} user={user} profile={profile} onLogin={()=>setScreen('login')}/> :
       screen === 'sparks' ? <SparksScreen colors={colors} user={user} onLogin={()=>setScreen('login')}/> :
       screen === 'groups' ? <GroupsScreen colors={colors} user={user} onLogin={()=>setScreen('login')}/> :
       screen === 'notifications' ? <NotificationsScreen colors={colors} user={user} onLogin={()=>setScreen('login')}/> :
       <View style={{flex:1}}>
         {tab === 'Home' && <HomeScreen colors={colors} user={user} refreshKey={refreshKey} onOpenBook={openBook} onExplore={()=>setTab('Discover')} onRefresh={refresh}/>}
         {tab === 'Discover' && <DiscoverScreen colors={colors} refreshKey={refreshKey} onOpenBook={openBook}/>}
         {tab === 'Community' && <CommunityScreen colors={colors} user={user} onLogin={()=>setScreen('login')} refreshKey={refreshKey}/>}
         {tab === 'Library' && <LibraryScreen colors={colors} user={user} onLogin={()=>setScreen('login')} onOpenBook={openBook} refreshKey={refreshKey}/>}
         {tab === 'Profile' && <ProfileScreen colors={colors} user={user} profile={profile} onLogin={()=>setScreen('login')} onSignOut={signOut} onStudio={()=>setScreen('studio')} onSparks={()=>setScreen('sparks')} onGroups={()=>setScreen('groups')} onTheme={()=>setDark(v=>!v)}/>}
       </View>
      }

      {screen === 'tabs' && (
        <View style={[styles.tabBar,{backgroundColor:colors.card,borderTopColor:colors.border}]}>
          {([
            ['Home','home-outline','home'],['Discover','search-outline','search'],['Community','people-outline','people'],
            ['Library','bookmark-outline','bookmark'],['Profile','person-outline','person']
          ] as const).map(([name,outline,solid]) => (
            <Pressable key={name} onPress={()=>setTab(name)} style={styles.tabItem}>
              <Ionicons name={(tab===name?solid:outline) as any} size={21} color={tab===name?PURPLE:colors.muted}/>
              <Text style={[styles.tabLabel,{color:tab===name?PURPLE:colors.muted,fontWeight:tab===name?'700':'500'}]}>{name}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

function SetupScreen({colors}:any) {
  return <View style={styles.centerPad}><Text style={[styles.h1,{color:colors.ink}]}>Connect Palixia</Text><Text style={[styles.body,{color:colors.muted,textAlign:'center'}]}>Add the existing Palixia Supabase project URL and anon public key to mobile/.env. Never add a service-role key here.</Text></View>;
}

function AuthScreen({mode,colors,onDone,onSwitch}:any) {
  const [email,setEmail]=useState(''); const [password,setPassword]=useState('');
  const [name,setName]=useState(''); const [username,setUsername]=useState('');
  const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  const isSignup=mode==='signup';
  const submit=async()=>{
    setError('');
    if(!email.trim()||!password){setError('Enter your email and password.');return;}
    if(isSignup){
      if(password.length<8){setError('Use at least 8 characters for your password.');return;}
      if(!/^[a-zA-Z0-9_]{3,24}$/.test(username)){setError('Username must be 3–24 letters, numbers or underscores.');return;}
    }
    setBusy(true);
    const result=isSignup
      ? await supabase.auth.signUp({email:email.trim(),password,options:{data:{name:name.trim()||username,username,account:'reader'}}})
      : await supabase.auth.signInWithPassword({email:email.trim(),password});
    setBusy(false);
    if(result.error){setError(result.error.message);return;}
    if(isSignup&&!result.data.session){Alert.alert('Check your email','Open the confirmation link we sent, then return to Palixia and log in.');onSwitch('login');return;}
    onDone();
  };
  const google=async()=>{
    try{
      const redirectTo=LinkingExpo.createURL('auth/callback');
      const {data,error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo,skipBrowserRedirect:true}});
      if(error||!data.url)throw error||new Error('Google sign-in could not start.');
      const result=await WebBrowser.openAuthSessionAsync(data.url,redirectTo);
      if(result.type==='success'&&result.url){const {error:exchangeError}=await supabase.auth.exchangeCodeForSession(result.url);if(exchangeError)throw exchangeError;onDone();}
    }catch(e:any){setError(e.message||'Google sign-in failed.');}
  };
  return <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView contentContainerStyle={styles.authWrap}>
    <View style={styles.authMark}><Text style={styles.authMarkText}>p.</Text></View>
    <Text style={[styles.h1,{color:colors.ink,textAlign:'center'}]}>{isSignup?'A home for your next story.':'Good to see you again.'}</Text>
    <Text style={[styles.body,{color:colors.muted,textAlign:'center'}]}>{isSignup?'Create a free account to read, publish and connect.':'Sign in to pick up where you left off.'}</Text>
    <Pressable style={[styles.googleButton,{borderColor:colors.border,backgroundColor:colors.card}]} onPress={google}><Text style={[styles.googleText,{color:colors.ink}]}>G  Continue with Google</Text></Pressable>
    <Text style={[styles.or,{color:colors.muted}]}>OR CONTINUE WITH EMAIL</Text>
    {isSignup&&<><Field label="Display name" value={name} onChange={setName} colors={colors}/><Field label="Username" value={username} onChange={setUsername} colors={colors} autoCapitalize="none"/></>}
    <Field label="Email" value={email} onChange={setEmail} colors={colors} keyboardType="email-address" autoCapitalize="none"/>
    <Field label="Password" value={password} onChange={setPassword} colors={colors} secureTextEntry/>
    {!!error&&<Text style={styles.error}>{error}</Text>}
    <Pressable style={styles.primaryButton} onPress={submit} disabled={busy}><Text style={styles.primaryText}>{busy?'Please wait…':isSignup?'Create account':'Log in'}</Text></Pressable>
    <Pressable onPress={()=>onSwitch(isSignup?'login':'signup')}><Text style={[styles.switchText,{color:colors.muted}]}>{isSignup?'Already have an account? Log in':'New to Palixia? Create an account'}</Text></Pressable>
  </ScrollView></KeyboardAvoidingView>;
}

function Field({label,value,onChange,colors,secureTextEntry,keyboardType,autoCapitalize}:any){
  return <View style={{marginBottom:13}}><Text style={[styles.fieldLabel,{color:colors.ink}]}>{label}</Text><TextInput value={value} onChangeText={onChange} secureTextEntry={secureTextEntry} keyboardType={keyboardType||'default'} autoCapitalize={autoCapitalize||'sentences'} placeholder={label} placeholderTextColor={colors.muted} style={[styles.input,{backgroundColor:colors.card,borderColor:colors.border,color:colors.ink}]}/></View>;
}

function HomeScreen({colors,user,refreshKey,onOpenBook,onExplore,onRefresh}:any){
  const [books,setBooks]=useState<Book[]>([]); const [loading,setLoading]=useState(true);
  useEffect(()=>{let active=true;(async()=>{const {data,error}=await supabase.from('book_cards').select(BOOK_FIELDS).eq('book_type','text').order('reads',{ascending:false}).limit(12);if(active){setBooks(error?[]:(data||[]) as Book[]);setLoading(false);}})();return()=>{active=false};},[refreshKey]);
  return <ScrollView contentContainerStyle={styles.page} refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={PURPLE}/>}>
    <View style={styles.hero}><Text style={styles.eyebrow}>A HOME FOR INDEPENDENT STORIES</Text><Text style={styles.heroTitle}>Your next favourite story is waiting.</Text><Text style={styles.heroCopy}>Discover original fiction, meet the writers behind it, and find a place for your own words.</Text><Pressable style={styles.heroButton} onPress={onExplore}><Text style={styles.heroButtonText}>Explore stories  →</Text></Pressable></View>
    <SectionTitle title="Popular on Palixia" subtitle="Stories readers are discovering" colors={colors}/>
    {loading?<ActivityIndicator color={PURPLE}/>:books.length===0?<EmptyState colors={colors} text="Stories will appear here when the catalogue is available."/>:<FlatList horizontal data={books} keyExtractor={b=>b.id} showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingVertical:8}} renderItem={({item})=><BookTile book={item} colors={colors} onPress={()=>onOpenBook(item)}/>}/>}
    <SectionTitle title="Read. Publish. Connect." subtitle="Everything starts with a story." colors={colors}/>
    <View style={[styles.featureCard,{backgroundColor:colors.card,borderColor:colors.border}]}><Ionicons name="create-outline" size={24} color={PURPLE}/><View style={{flex:1}}><Text style={[styles.cardTitle,{color:colors.ink}]}>Your writing belongs here</Text><Text style={[styles.body,{color:colors.muted}]}>Create a reader account, explore stories and build your place in the Palixia community.</Text></View></View>
  </ScrollView>;
}

function DiscoverScreen({colors,refreshKey,onOpenBook}:any){
  const [q,setQ]=useState('');const [books,setBooks]=useState<Book[]>([]);const [loading,setLoading]=useState(true);
  const search=async(term=q)=>{setLoading(true);let query=supabase.from('book_cards').select(BOOK_FIELDS).eq('book_type','text').order('reads',{ascending:false}).limit(40);if(term.trim())query=query.ilike('search','%'+term.trim().replace(/[%,()]/g,' ')+'%');const {data}=await query;setBooks((data||[]) as Book[]);setLoading(false);};
  useEffect(()=>{search('');},[refreshKey]);
  return <View style={{flex:1}}><View style={styles.searchWrap}><Ionicons name="search" size={19} color={colors.muted}/><TextInput value={q} onChangeText={setQ} onSubmitEditing={()=>search()} placeholder="Search books, writers or genres" placeholderTextColor={colors.muted} style={[styles.searchInput,{color:colors.ink}]}/><Pressable onPress={()=>search()}><Text style={styles.searchAction}>Search</Text></Pressable></View>
    {loading?<ActivityIndicator style={{marginTop:24}} color={PURPLE}/>:<FlatList data={books} keyExtractor={b=>b.id} contentContainerStyle={styles.listPage} renderItem={({item})=><BookRow book={item} colors={colors} onPress={()=>onOpenBook(item)}/> } ListEmptyComponent={<EmptyState colors={colors} text="No stories matched that search."/>}/>}
  </View>;
}

function BookTile({book,colors,onPress}:any){
  return <Pressable onPress={onPress} style={styles.tile}><Cover book={book}/><Text numberOfLines={2} style={[styles.tileTitle,{color:colors.ink}]}>{book.title}</Text><Text numberOfLines={1} style={[styles.small,{color:colors.muted}]}>{book.author_name||'Independent author'}</Text></Pressable>;
}
function BookRow({book,colors,onPress}:any){
  return <Pressable onPress={onPress} style={[styles.bookRow,{backgroundColor:colors.card,borderColor:colors.border}]}><Cover book={book}/><View style={{flex:1}}><Text style={[styles.cardTitle,{color:colors.ink}]}>{book.title}</Text><Text style={[styles.small,{color:colors.muted}]}>{book.author_name||'Independent author'} · {book.genre_name||'Fiction'}</Text><Text numberOfLines={2} style={[styles.body,{color:colors.muted,marginTop:6}]}>{book.description||'Discover this story on Palixia.'}</Text><Text style={styles.bookMeta}>{Number(book.reads||0).toLocaleString()} reads</Text></View></Pressable>;
}
function Cover({book}:any){
  return <View style={styles.cover}>{book.cover_url?<Image source={{uri:book.cover_url}} style={styles.coverImage}/>:<View style={styles.coverFallback}><Text style={styles.coverLetter}>{(book.title||'P').slice(0,1).toUpperCase()}</Text><Text style={styles.coverBrand}>PALIXIA</Text></View>}</View>;
}
function SectionTitle({title,subtitle,colors}:any){return <View style={styles.sectionTitle}><Text style={[styles.sectionHeading,{color:colors.ink}]}>{title}</Text><Text style={[styles.small,{color:colors.muted}]}>{subtitle}</Text></View>;}
function EmptyState({colors,text}:any){return <View style={[styles.empty,{borderColor:colors.border}]}><Ionicons name="book-outline" size={25} color={PURPLE}/><Text style={[styles.body,{color:colors.muted,textAlign:'center'}]}>{text}</Text></View>;}

function BookScreen({book,colors,user,onRead,onBack}:any){
  const [chapters,setChapters]=useState<Chapter[]>([]);const [loading,setLoading]=useState(true);const [saved,setSaved]=useState(false);
  useEffect(()=>{let active=true;(async()=>{const {data}=await supabase.from('chapters').select('id,title,chapter_number,status').eq('book_id',book.id).eq('status','published').order('chapter_number');if(active){setChapters((data||[]) as Chapter[]);setLoading(false);}})();return()=>{active=false};},[book.id]);
  const toggleSave=async()=>{if(!user){Alert.alert('Log in required','Log in to save this story.');return;}const {data,error}=await supabase.from('bookmarks').select('id').eq('user_id',user.id).eq('book_id',book.id).is('chapter_id',null).maybeSingle();if(error){Alert.alert('Could not check library',error.message);return;}if(data){const result=await supabase.from('bookmarks').delete().eq('id',data.id);if(result.error){Alert.alert('Could not remove story',result.error.message);return;}setSaved(false);}else{const result=await supabase.from('bookmarks').insert({user_id:user.id,book_id:book.id,chapter_id:null,shelf:'want'});if(result.error){Alert.alert('Could not save story',result.error.message);return;}setSaved(true);}};
  useEffect(()=>{if(!user){setSaved(false);return;}supabase.from('bookmarks').select('id').eq('user_id',user.id).eq('book_id',book.id).is('chapter_id',null).maybeSingle().then(({data})=>setSaved(Boolean(data)));},[user?.id,book.id]);
  return <ScrollView contentContainerStyle={styles.page}><View style={styles.bookHero}><Cover book={book}/><View style={{flex:1}}><Text style={[styles.h2,{color:colors.ink}]}>{book.title}</Text><Text style={[styles.small,{color:colors.muted,marginTop:5}]}>by {book.author_name||'Independent author'}</Text><Text style={styles.bookMeta}>{book.genre_name||'Fiction'} · {Number(book.reads||0).toLocaleString()} reads</Text><Pressable onPress={toggleSave} style={[styles.secondaryButton,{borderColor:colors.border}]}><Text style={styles.secondaryText}>{saved?'✓ Saved to library':'＋  Save to library'}</Text></Pressable></View></View>
    <Text style={[styles.sectionHeading,{color:colors.ink,marginTop:22}]}>About this story</Text><Text style={[styles.body,{color:colors.muted,marginTop:8,lineHeight:24}]}>{book.description||'Read this original story on Palixia.'}</Text>
    <SectionTitle title="Chapters" subtitle={chapters.length+' published chapters'} colors={colors}/>
    {loading?<ActivityIndicator color={PURPLE}/>:chapters.map(ch=><Pressable key={ch.id} onPress={()=>onRead(ch)} style={[styles.chapterRow,{backgroundColor:colors.card,borderColor:colors.border}]}><View style={styles.chapterNumber}><Text style={styles.chapterNumberText}>{ch.chapter_number}</Text></View><Text style={[styles.cardTitle,{color:colors.ink,flex:1}]}>{ch.title||'Chapter '+ch.chapter_number}</Text><Ionicons name="chevron-forward" color={colors.muted} size={20}/></Pressable>)}
    </ScrollView>;
}

function ReaderScreen({book,chapter,colors,user,onBack}:any){
  const [content,setContent]=useState('');const [loading,setLoading]=useState(true);const [size,setSize]=useState(18);const [marked,setMarked]=useState(false);const [lastSavedProgress,setLastSavedProgress]=useState(0);
  useEffect(()=>{let active=true;(async()=>{const {data}=await supabase.from('chapters').select('id,book_id,chapter_number,title,content,status').eq('id',chapter.id).maybeSingle();if(active){setContent(data?.content||'');setLoading(false);}if(user){const {data:bm}=await supabase.from('bookmarks').select('id').eq('user_id',user.id).eq('chapter_id',chapter.id).maybeSingle();if(active)setMarked(Boolean(bm));const {data:progress}=await supabase.from('reading_progress').select('progress').eq('user_id',user.id).eq('book_id',book.id).maybeSingle();if(!progress&&active){await supabase.from('reading_progress').upsert({user_id:user.id,book_id:book.id,chapter_id:chapter.id,progress:0,updated_at:new Date().toISOString()},{onConflict:'user_id,book_id'});}}if(data?.status==='published'&&user)await supabase.rpc('record_read',{p_chapter:chapter.id});})();return()=>{active=false};},[chapter.id,book.id,user]);
  const onReaderScroll=(event:any)=>{if(!user)return;const {contentOffset,contentSize,layoutMeasurement}=event.nativeEvent;const max=contentSize.height-layoutMeasurement.height;if(max<=0)return;const progress=Math.min(100,Math.max(0,Math.round((contentOffset.y/max)*100)));if(progress>=lastSavedProgress+5||progress===100){setLastSavedProgress(progress);supabase.from('reading_progress').upsert({user_id:user.id,book_id:book.id,chapter_id:chapter.id,progress,updated_at:new Date().toISOString()},{onConflict:'user_id,book_id'});}};
  const toggleBookmark=async()=>{if(!user){Alert.alert('Log in required','Log in to bookmark chapters.');return;}const {data}=await supabase.from('bookmarks').select('id').eq('user_id',user.id).eq('chapter_id',chapter.id).maybeSingle();if(data)await supabase.from('bookmarks').delete().eq('id',data.id);else await supabase.from('bookmarks').insert({user_id:user.id,book_id:book.id,chapter_id:chapter.id,shelf:'reading'});setMarked(!data);};
  const display=content.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\n/g,'\n');
  return <View style={{flex:1}}><View style={[styles.readerTools,{borderBottomColor:colors.border}]}><Pressable onPress={()=>setSize(v=>Math.max(15,v-1))}><Text style={[styles.toolText,{color:colors.ink}]}>A−</Text></Pressable><Text style={[styles.small,{color:colors.muted}]}>Text size</Text><Pressable onPress={()=>setSize(v=>Math.min(25,v+1))}><Text style={[styles.toolText,{color:colors.ink}]}>A＋</Text></Pressable><Pressable onPress={toggleBookmark}><Ionicons name={marked?'bookmark':'bookmark-outline'} size={21} color={PURPLE}/></Pressable></View>
    <ScrollView onScroll={onReaderScroll} scrollEventThrottle={1000} contentContainerStyle={styles.readerPage}><Text style={[styles.readerBook,{color:colors.muted}]}>{book.title}</Text><Text style={[styles.readerTitle,{color:colors.ink}]}>{chapter.title||'Chapter '+chapter.chapter_number}</Text>{loading?<ActivityIndicator color={PURPLE}/>:<Text selectable style={[styles.readerText,{color:colors.ink,fontSize:size}]}>{display}</Text>}<Pressable onPress={onBack} style={styles.readerEnd}><Text style={styles.secondaryText}>Back to chapters</Text></Pressable></ScrollView></View>;
}

function LibraryScreen({colors,user,onLogin,onOpenBook,refreshKey}:any){
  const [rows,setRows]=useState<any[]>([]);const [loading,setLoading]=useState(true);
  const load=async()=>{if(!user){setRows([]);setLoading(false);return;}setLoading(true);const {data,error}=await supabase.from('reading_progress').select('book_id,chapter_id,progress,updated_at,books(id,title,cover_url,author_id,status)').eq('user_id',user.id).order('updated_at',{ascending:false}).limit(30);if(error)Alert.alert('Library unavailable',error.message);setRows(data||[]);setLoading(false);};
  useEffect(()=>{load();},[user?.id,refreshKey]);
  if(!user)return <View style={styles.centerPad}><Ionicons name="library-outline" size={40} color={PURPLE}/><Text style={[styles.h2,{color:colors.ink,marginTop:12}]}>Your library</Text><Text style={[styles.body,{color:colors.muted,textAlign:'center'}]}>Log in to keep your reading progress, bookmarks and saved stories together.</Text><Pressable style={styles.primaryButton} onPress={onLogin}><Text style={styles.primaryText}>Log in</Text></Pressable></View>;
  return <FlatList data={rows} keyExtractor={(r,i)=>r.book_id||String(i)} contentContainerStyle={styles.listPage} ListHeaderComponent={<SectionTitle title="Continue reading" subtitle="Pick up where you left off" colors={colors}/>} refreshControl={<RefreshControl refreshing={loading} onRefresh={load}/>} renderItem={({item})=>item.books?<Pressable onPress={()=>onOpenBook({id:item.books.id,title:item.books.title,cover_url:item.books.cover_url} as Book)} style={[styles.bookRow,{backgroundColor:colors.card,borderColor:colors.border}]}><Cover book={item.books}/><View style={{flex:1}}><Text style={[styles.cardTitle,{color:colors.ink}]}>{item.books.title}</Text><Text style={[styles.small,{color:colors.muted}]}>{Math.round(Number(item.progress||0))}% complete</Text><View style={styles.progressTrack}><View style={[styles.progressFill,{width:Math.max(2,Number(item.progress||0))+'%'}]}/></View></View></Pressable>:null} ListEmptyComponent={<EmptyState colors={colors} text="Your reading progress will appear here as you read."}/>}/>;
}

function CommunityScreen({colors,user,onLogin,refreshKey}:any){
  const [posts,setPosts]=useState<any[]>([]);const [loading,setLoading]=useState(true);const [draft,setDraft]=useState('');const [busy,setBusy]=useState(false);
  const load=async()=>{const {data,error}=await supabase.from('community_posts').select('id,user_id,category,topic,body,created_at,profiles!community_posts_user_id_fkey(name,username,avatar_url),community_likes(user_id),community_comments(id,body,user_id,created_at)').eq('status','visible').order('created_at',{ascending:false}).limit(40);if(error)Alert.alert('Community unavailable',error.message);setPosts(data||[]);setLoading(false);};
  useEffect(()=>{load();},[refreshKey]);
  const publish=async()=>{if(!user){onLogin();return;}if(!draft.trim())return;setBusy(true);const {error}=await supabase.from('community_posts').insert({user_id:user.id,category:'general',topic:null,body:draft.trim(),status:'visible'});setBusy(false);if(error)Alert.alert('Could not post',error.message);else{setDraft('');load();}};
  const like=async(post:any)=>{if(!user){onLogin();return;}const liked=(post.community_likes||[]).some((l:any)=>l.user_id===user.id);const result=liked?await supabase.from('community_likes').delete().eq('post_id',post.id).eq('user_id',user.id):await supabase.from('community_likes').insert({post_id:post.id,user_id:user.id});if(result.error)Alert.alert('Like not saved',result.error.message);else load();};
  return <FlatList data={posts} keyExtractor={p=>p.id} contentContainerStyle={styles.listPage} refreshControl={<RefreshControl refreshing={loading} onRefresh={load}/>} ListHeaderComponent={<View><SectionTitle title="Palixia Community" subtitle="A space for readers and writers to connect" colors={colors}/><View style={[styles.composer,{backgroundColor:colors.card,borderColor:colors.border}]}><TextInput value={draft} onChangeText={setDraft} multiline placeholder={user?'What is on your mind?':'Log in to join the conversation'} placeholderTextColor={colors.muted} style={[styles.composerInput,{color:colors.ink}]}/><Pressable onPress={publish} disabled={busy} style={styles.primaryButton}><Text style={styles.primaryText}>{busy?'Posting…':'Post'}</Text></Pressable></View></View>} renderItem={({item})=><View style={[styles.postCard,{backgroundColor:colors.card,borderColor:colors.border}]}><Text style={[styles.cardTitle,{color:colors.ink}]}>{item.profiles?.name||'Palixia member'} <Text style={[styles.small,{color:colors.muted}]}>@{item.profiles?.username||'reader'}</Text></Text><Text style={[styles.body,{color:colors.ink,marginTop:9,lineHeight:23}]}>{item.body}</Text><View style={styles.postActions}><Pressable onPress={()=>like(item)} style={styles.postAction}><Ionicons name={(item.community_likes||[]).some((l:any)=>l.user_id===user?.id)?'heart':'heart-outline'} size={19} color={PURPLE}/><Text style={[styles.small,{color:colors.muted}]}>{(item.community_likes||[]).length} likes</Text></Pressable><Text style={[styles.small,{color:colors.muted}]}>{(item.community_comments||[]).length} comments</Text></View></View>} ListEmptyComponent={!loading?<EmptyState colors={colors} text="No community posts to show yet."/>:null}/>;
}

function ProfileScreen({colors,user,profile,onLogin,onSignOut,onStudio,onSparks,onGroups,onTheme}:any){
  if(!user)return <View style={styles.centerPad}><View style={styles.authMark}><Text style={styles.authMarkText}>p.</Text></View><Text style={[styles.h2,{color:colors.ink}]}>Your Palixia account</Text><Text style={[styles.body,{color:colors.muted,textAlign:'center'}]}>Log in to manage your profile, publish stories and support writers.</Text><Pressable style={styles.primaryButton} onPress={onLogin}><Text style={styles.primaryText}>Log in / Create account</Text></Pressable><Pressable onPress={onTheme}><Text style={styles.switchText}>Toggle appearance</Text></Pressable></View>;
  return <ScrollView contentContainerStyle={styles.page}><View style={[styles.profileCard,{backgroundColor:colors.card,borderColor:colors.border}]}><View style={styles.avatar}><Text style={styles.avatarText}>{(profile?.name||user.email||'P').slice(0,1).toUpperCase()}</Text></View><Text style={[styles.h2,{color:colors.ink,marginTop:12}]}>{profile?.name||'Palixia reader'}</Text><Text style={[styles.small,{color:colors.muted}]}>@{profile?.username||'member'}</Text><Text style={[styles.body,{color:colors.muted,textAlign:'center',marginTop:8}]}>{profile?.bio||'A member of the Palixia community.'}</Text></View>
    {profile?.role==='author'||profile?.role==='admin'?<MenuRow icon="create-outline" title="Author studio" subtitle="Manage your books and chapters" onPress={onStudio} colors={colors}/>:null}
    <MenuRow icon="sparkles-outline" title="Sparks wallet" subtitle="Your balance and support activity" onPress={onSparks} colors={colors}/>
    <MenuRow icon="people-outline" title="Reading groups" subtitle="Find your people" onPress={onGroups} colors={colors}/>
    <MenuRow icon="moon-outline" title="Appearance" subtitle="Switch light and dark mode" onPress={onTheme} colors={colors}/>
    <MenuRow icon="log-out-outline" title="Log out" subtitle={user.email||''} onPress={onSignOut} colors={colors}/>
  </ScrollView>;
}
function MenuRow({icon,title,subtitle,onPress,colors}:any){return <Pressable onPress={onPress} style={[styles.menuRow,{backgroundColor:colors.card,borderColor:colors.border}]}><Ionicons name={icon} size={22} color={PURPLE}/><View style={{flex:1}}><Text style={[styles.cardTitle,{color:colors.ink}]}>{title}</Text><Text style={[styles.small,{color:colors.muted}]}>{subtitle}</Text></View><Ionicons name="chevron-forward" size={19} color={colors.muted}/></Pressable>;}

function StudioScreen({colors,user,profile,onLogin}:any){
  const [books,setBooks]=useState<Book[]>([]);const [loading,setLoading]=useState(true);
  useEffect(()=>{if(!user){setLoading(false);return;}supabase.from('books').select('id,title,cover_url,status,story_status,reads').eq('author_id',user.id).order('updated_at',{ascending:false}).then(({data})=>{setBooks((data||[]) as Book[]);setLoading(false);});},[user]);
  if(!user)return <View style={styles.centerPad}><Text style={[styles.body,{color:colors.muted}]}>Log in to open your author studio.</Text><Pressable style={styles.primaryButton} onPress={onLogin}><Text style={styles.primaryText}>Log in</Text></Pressable></View>;
  return <ScrollView contentContainerStyle={styles.page}><View style={styles.hero}><Text style={styles.eyebrow}>PALIXIA CREATOR SPACE</Text><Text style={styles.heroTitle}>Your stories, your studio.</Text><Text style={styles.heroCopy}>Your existing author account and books are shared with the Palixia website.</Text></View><SectionTitle title="Your books" subtitle="Author dashboard connection" colors={colors}/>{loading?<ActivityIndicator color={PURPLE}/>:books.map(b=><View key={b.id} style={[styles.bookRow,{backgroundColor:colors.card,borderColor:colors.border}]}><Cover book={b}/><View style={{flex:1}}><Text style={[styles.cardTitle,{color:colors.ink}]}>{b.title}</Text><Text style={[styles.small,{color:colors.muted}]}>{b.status||'Draft'} · {Number(b.reads||0)} reads</Text></View></View>)}<Text style={[styles.body,{color:colors.muted}]}>Native chapter editing, uploads, publishing controls and detailed earnings are scheduled for the next build phase. The website editor remains available in the meantime.</Text><Pressable style={styles.secondaryButton} onPress={()=>Linking.openURL(SITE_URL+'/dashboard')}><Text style={styles.secondaryText}>Open full author dashboard ↗</Text></Pressable></ScrollView>;
}

function SparksScreen({colors,user,onLogin}:any){
  const [balance,setBalance]=useState(0);const [history,setHistory]=useState<any[]>([]);const [loading,setLoading]=useState(true);
  useEffect(()=>{if(!user){setLoading(false);return;}supabase.from('reader_spark_ledger').select('id,entry_type,sparks_amount,description,created_at').eq('reader_id',user.id).order('created_at',{ascending:false}).then(({data,error})=>{const rows=data||[];const total=rows.reduce((sum:any,row:any)=>sum+(String(row.entry_type).endsWith('_credit')?Number(row.sparks_amount||0):-Number(row.sparks_amount||0)),0);setBalance(total);setHistory(rows.slice(0,15));if(error)Alert.alert('Wallet history unavailable',error.message);setLoading(false);});},[user]);
  if(!user)return <View style={styles.centerPad}><Text style={[styles.body,{color:colors.muted}]}>Log in to view your Sparks wallet.</Text><Pressable style={styles.primaryButton} onPress={onLogin}><Text style={styles.primaryText}>Log in</Text></Pressable></View>;
  return <ScrollView contentContainerStyle={styles.page}><View style={styles.sparksCard}><Text style={styles.eyebrow}>YOUR AVAILABLE BALANCE</Text><Text style={styles.sparksBalance}>{loading?'…':balance.toLocaleString()} ✦</Text><Text style={styles.heroCopy}>Use Sparks to support authors whose stories you enjoy.</Text></View><Text style={[styles.sectionHeading,{color:colors.ink,marginTop:24}]}>Recent activity</Text>{history.map(h=><View key={h.id} style={[styles.menuRow,{backgroundColor:colors.card,borderColor:colors.border}]}><View style={{flex:1}}><Text style={[styles.cardTitle,{color:colors.ink}]}>{h.description||'Sparks activity'}</Text><Text style={[styles.small,{color:colors.muted}]}>{new Date(h.created_at).toLocaleDateString()}</Text></View><Text style={styles.bookMeta}>{h.entry_type==='tip_debit'?'−':'+'}{h.sparks_amount} ✦</Text></View>)}<Text style={[styles.body,{color:colors.muted}]}>Purchases and author tipping will use Palixia’s existing secure payment endpoints. Do not enter payment details in this app until checkout integration has been enabled and tested.</Text></ScrollView>;
}


function GroupsScreen({colors,user,onLogin}:any){
  const [groups,setGroups]=useState<any[]>([]);const [joined,setJoined]=useState<string[]>([]);const [name,setName]=useState('');const [description,setDescription]=useState('');const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);
  const load=async()=>{setLoading(true);const {data,error}=await supabase.from('reading_groups').select('id,name,description,group_type,visibility,creator_id,created_at').order('created_at',{ascending:false}).limit(50);if(error)Alert.alert('Groups unavailable',error.message);setGroups(data||[]);if(user){const {data:members}=await supabase.from('reading_group_members').select('group_id').eq('user_id',user.id);setJoined((members||[]).map((m:any)=>m.group_id));}else setJoined([]);setLoading(false);};
  useEffect(()=>{load();},[user?.id]);
  const create=async()=>{if(!user){onLogin();return;}if(!name.trim()){Alert.alert('Group name required','Enter a name for your reading group.');return;}setBusy(true);const {error}=await supabase.from('reading_groups').insert({creator_id:user.id,name:name.trim(),description:description.trim(),group_type:'community',visibility:'public'});setBusy(false);if(error){Alert.alert('Could not create group',error.message);return;}setName('');setDescription('');await load();Alert.alert('Group created','Your public reading group is ready.');};
  const join=async(id:string)=>{if(!user){onLogin();return;}const {error}=await supabase.from('reading_group_members').insert({group_id:id,user_id:user.id,member_role:'member'});if(error&& !/duplicate|already exists/i.test(error.message)){Alert.alert('Could not join group',error.message);return;}setJoined(v=>v.includes(id)?v:[...v,id]);};
  return <ScrollView contentContainerStyle={styles.page}><View style={styles.hero}><Text style={styles.eyebrow}>READ TOGETHER</Text><Text style={styles.heroTitle}>Find your reading people.</Text><Text style={styles.heroCopy}>Join a public group or create a space for readers who share your interests.</Text></View>
    <SectionTitle title="Create a group" subtitle="Start a public reading circle" colors={colors}/>
    <View style={[styles.composer,{backgroundColor:colors.card,borderColor:colors.border}]}><Text style={[styles.fieldLabel,{color:colors.ink}]}>Group name</Text><TextInput value={name} onChangeText={setName} placeholder="e.g. Fantasy Readers" placeholderTextColor={colors.muted} style={[styles.input,{backgroundColor:colors.bg,borderColor:colors.border,color:colors.ink}]}/><Text style={[styles.fieldLabel,{color:colors.ink,marginTop:12}]}>Description</Text><TextInput value={description} onChangeText={setDescription} multiline placeholder="What will your group talk about?" placeholderTextColor={colors.muted} style={[styles.input,{height:76,textAlignVertical:'top',paddingTop:12,backgroundColor:colors.bg,borderColor:colors.border,color:colors.ink}]}/><Pressable style={styles.primaryButton} onPress={create} disabled={busy}><Text style={styles.primaryText}>{busy?'Creating…':'Create group'}</Text></Pressable></View>
    <SectionTitle title="Discover groups" subtitle="Public communities on Palixia" colors={colors}/>{loading?<ActivityIndicator color={PURPLE}/>:groups.length===0?<EmptyState colors={colors} text="No public groups yet. Start the first one."/>:groups.map(g=><View key={g.id} style={[styles.postCard,{backgroundColor:colors.card,borderColor:colors.border}]}><Text style={[styles.cardTitle,{color:colors.ink}]}>{g.name}</Text><Text style={[styles.body,{color:colors.muted,marginTop:5}]}>{g.description||'A Palixia reading group.'}</Text><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:12}}><Text style={[styles.small,{color:colors.muted}]}>{g.visibility==='public'?'Public group':'Private group'}</Text>{joined.includes(g.id)?<Text style={{color:PURPLE,fontWeight:'800',fontSize:12}}>✓ Joined</Text>:<Pressable onPress={()=>join(g.id)} style={[styles.secondaryButton,{marginTop:0}]}><Text style={styles.secondaryText}>Join group</Text></Pressable>}</View></View>)}
  </ScrollView>;
}
function NotificationsScreen({colors,user,onLogin}:any){
  const [items,setItems]=useState<any[]>([]);const [loading,setLoading]=useState(true);
  const load=async()=>{if(!user){setItems([]);setLoading(false);return;}setLoading(true);const {data,error}=await supabase.from('notifications').select('id,kind,message,link_url,read_at,created_at,actor_id').eq('recipient_id',user.id).order('created_at',{ascending:false}).limit(60);if(error)Alert.alert('Notifications unavailable',error.message);setItems(data||[]);setLoading(false);};
  useEffect(()=>{load();},[user?.id]);
  const open=async(item:any)=>{if(user&&!item.read_at){const {error}=await supabase.from('notifications').update({read_at:new Date().toISOString()}).eq('id',item.id).eq('recipient_id',user.id);if(!error)setItems(v=>v.map(n=>n.id===item.id?{...n,read_at:new Date().toISOString()}:n));}if(item.link_url){const url=item.link_url.startsWith('http')?item.link_url:SITE_URL+(item.link_url.startsWith('/')?'':'/')+item.link_url;Linking.openURL(url);}};
  if(!user)return <View style={styles.centerPad}><Ionicons name="notifications-outline" size={38} color={PURPLE}/><Text style={[styles.h2,{color:colors.ink}]}>Your notifications</Text><Text style={[styles.body,{color:colors.muted,textAlign:'center'}]}>Log in to see replies, follows and story updates.</Text><Pressable style={styles.primaryButton} onPress={onLogin}><Text style={styles.primaryText}>Log in</Text></Pressable></View>;
  return <FlatList data={items} keyExtractor={n=>n.id} contentContainerStyle={styles.listPage} refreshControl={<RefreshControl refreshing={loading} onRefresh={load}/>} renderItem={({item})=><Pressable onPress={()=>open(item)} style={[styles.menuRow,{backgroundColor:colors.card,borderColor:colors.border,opacity:item.read_at?0.72:1}]}><View style={{width:38,height:38,borderRadius:13,backgroundColor:colors.soft,alignItems:'center',justifyContent:'center'}}><Ionicons name="notifications-outline" size={19} color={PURPLE}/></View><View style={{flex:1}}><Text style={[styles.body,{color:colors.ink,fontWeight:item.read_at?'500':'800'}]}>{item.message||'You have a new Palixia update.'}</Text><Text style={[styles.small,{color:colors.muted,marginTop:4}]}>{new Date(item.created_at).toLocaleString()}</Text></View>{!item.read_at?<View style={{width:8,height:8,borderRadius:4,backgroundColor:PURPLE}}/>:null}</Pressable>} ListEmptyComponent={!loading?<EmptyState colors={colors} text="You're all caught up. New activity will appear here."/>:null}/>;
}

function SimpleFeature({title,description,colors}:any){return <View style={styles.centerPad}><View style={styles.authMark}><Text style={styles.authMarkText}>p.</Text></View><Text style={[styles.h2,{color:colors.ink,marginTop:12}]}>{title}</Text><Text style={[styles.body,{color:colors.muted,textAlign:'center'}]}>{description}</Text></View>;}

export default function App(){return <SafeAreaProvider><AppShell/></SafeAreaProvider>;}

const styles=StyleSheet.create({
 safe:{flex:1},appHeader:{paddingHorizontal:20,paddingTop:9,paddingBottom:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 brand:{fontSize:29,fontWeight:'900',letterSpacing:-1.5},tagline:{fontSize:9,fontWeight:'800',letterSpacing:1.7,marginTop:1},
 headerActions:{flexDirection:'row',gap:8},iconButton:{height:40,width:40,borderRadius:14,borderWidth:1,alignItems:'center',justifyContent:'center'},
 subHeader:{height:55,paddingHorizontal:13,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},backButton:{height:40,width:40,alignItems:'center',justifyContent:'center'},subTitle:{fontSize:17,fontWeight:'800'},
 tabBar:{height:66,borderTopWidth:1,flexDirection:'row',justifyContent:'space-around',alignItems:'center',paddingBottom:5},tabItem:{flex:1,alignItems:'center',justifyContent:'center',gap:3},tabLabel:{fontSize:10},
 page:{padding:18,paddingBottom:35},listPage:{padding:16,paddingBottom:28},hero:{backgroundColor:'#33204F',borderRadius:24,padding:22,marginBottom:24,overflow:'hidden'},
 eyebrow:{fontSize:9,fontWeight:'900',letterSpacing:1.6,color:'#D7C8FF'},heroTitle:{fontSize:27,lineHeight:33,fontWeight:'900',color:'#FFFFFF',marginTop:12,letterSpacing:-.6},heroCopy:{fontSize:13,lineHeight:20,color:'#E8DFF7',marginTop:9},
 heroButton:{alignSelf:'flex-start',backgroundColor:'#FFFFFF',paddingHorizontal:16,paddingVertical:11,borderRadius:12,marginTop:17},heroButtonText:{color:'#4D2A89',fontSize:12,fontWeight:'800'},
 sectionTitle:{marginTop:5,marginBottom:12},sectionHeading:{fontSize:19,fontWeight:'850',letterSpacing:-.3},small:{fontSize:11,lineHeight:17},body:{fontSize:13,lineHeight:20},h1:{fontSize:27,fontWeight:'900',letterSpacing:-.7},h2:{fontSize:21,fontWeight:'900',letterSpacing:-.5},
 tile:{width:126,marginRight:13},cover:{width:112,height:148,borderRadius:10,overflow:'hidden',backgroundColor:'#E9E0F6',marginBottom:8},coverImage:{width:'100%',height:'100%'},coverFallback:{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:'#E9DDF8'},coverLetter:{fontSize:46,fontWeight:'900',color:'#6D42C7'},coverBrand:{fontSize:8,fontWeight:'900',letterSpacing:2,color:'#6D42C7',marginTop:4},tileTitle:{fontSize:13,fontWeight:'800',lineHeight:17},bookRow:{borderWidth:1,borderRadius:17,padding:12,marginBottom:11,flexDirection:'row',gap:13},cardTitle:{fontSize:14,fontWeight:'800',lineHeight:20},bookMeta:{fontSize:10,color:PURPLE,fontWeight:'800',marginTop:7},
 searchWrap:{margin:15,marginBottom:5,height:48,borderRadius:14,borderWidth:1,borderColor:BORDER,backgroundColor:'#FFFFFF',flexDirection:'row',alignItems:'center',paddingHorizontal:13,gap:8},searchInput:{flex:1,fontSize:13},searchAction:{color:PURPLE,fontWeight:'800',fontSize:12},
 empty:{padding:24,borderWidth:1,borderRadius:17,alignItems:'center',gap:10,marginVertical:10},featureCard:{padding:17,borderWidth:1,borderRadius:17,flexDirection:'row',gap:13,alignItems:'flex-start'},
 bookHero:{flexDirection:'row',gap:17,alignItems:'flex-start'},secondaryButton:{borderWidth:1,borderColor:BORDER,borderRadius:12,paddingHorizontal:12,paddingVertical:10,alignSelf:'flex-start',marginTop:12},secondaryText:{fontSize:11,fontWeight:'800',color:PURPLE},
 chapterRow:{borderWidth:1,borderRadius:13,padding:12,marginTop:8,flexDirection:'row',alignItems:'center',gap:12},chapterNumber:{width:31,height:31,borderRadius:10,backgroundColor:'#F0EAFB',alignItems:'center',justifyContent:'center'},chapterNumberText:{fontWeight:'900',color:PURPLE},
 readerTools:{height:49,borderBottomWidth:1,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:22},toolText:{fontWeight:'900',fontSize:15},readerPage:{paddingHorizontal:23,paddingTop:26,paddingBottom:70},readerBook:{fontSize:11,textAlign:'center',fontWeight:'700'},readerTitle:{fontSize:25,fontWeight:'900',textAlign:'center',marginTop:10,marginBottom:28},readerText:{lineHeight:30},readerEnd:{alignSelf:'center',padding:15,marginTop:30},progressTrack:{height:5,backgroundColor:'#ECE8F2',borderRadius:9,marginTop:8,overflow:'hidden'},progressFill:{height:5,backgroundColor:PURPLE,borderRadius:9},
 center:{flex:1,alignItems:'center',justifyContent:'center'},centerPad:{flex:1,alignItems:'center',justifyContent:'center',padding:30,gap:12},authWrap:{padding:24,paddingTop:32,paddingBottom:45},authMark:{width:58,height:58,borderRadius:19,backgroundColor:PURPLE,alignItems:'center',justifyContent:'center'},authMarkText:{fontSize:31,color:'#FFFFFF',fontWeight:'900'},googleButton:{height:49,borderWidth:1,borderRadius:13,alignItems:'center',justifyContent:'center',marginTop:22},googleText:{fontSize:13,fontWeight:'800'},or:{fontSize:9,fontWeight:'900',letterSpacing:1.4,textAlign:'center',marginVertical:18},fieldLabel:{fontSize:11,fontWeight:'800',marginBottom:6},input:{height:48,borderWidth:1,borderRadius:12,paddingHorizontal:13,fontSize:13},error:{color:'#C03A55',fontSize:12,marginBottom:10},primaryButton:{backgroundColor:PURPLE,borderRadius:13,paddingHorizontal:19,paddingVertical:13,alignItems:'center',justifyContent:'center',alignSelf:'stretch',marginTop:8},primaryText:{color:'#FFFFFF',fontSize:13,fontWeight:'900'},switchText:{textAlign:'center',fontSize:12,marginTop:19,fontWeight:'700'},composer:{padding:12,borderRadius:16,borderWidth:1,marginBottom:16},composerInput:{minHeight:70,fontSize:13,textAlignVertical:'top'},postCard:{borderWidth:1,borderRadius:16,padding:15,marginBottom:12},postActions:{flexDirection:'row',gap:20,marginTop:13,alignItems:'center'},postAction:{flexDirection:'row',gap:6,alignItems:'center'},profileCard:{borderWidth:1,borderRadius:20,padding:22,alignItems:'center',marginBottom:17},avatar:{width:64,height:64,borderRadius:22,backgroundColor:'#EDE5FA',alignItems:'center',justifyContent:'center'},avatarText:{fontSize:25,fontWeight:'900',color:PURPLE},menuRow:{borderWidth:1,borderRadius:15,padding:14,marginBottom:9,flexDirection:'row',alignItems:'center',gap:13},sparksCard:{backgroundColor:'#35214F',borderRadius:22,padding:23},sparksBalance:{fontSize:38,fontWeight:'900',color:'#FFFFFF',marginVertical:13}
});