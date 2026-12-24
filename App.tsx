import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, AppState, BackHandler, FlatList, Image, Platform, Pressable, ScrollView, StyleSheet, Text as FixedText, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { STAGES, STAGE_LABELS as labels, SEED_WORDS, canFinish, getOptions, pageOf, type Stage, type Word } from './src/domain';
import { initialSession, tapWord, editWord, finishSentence, sentenceWords, type Session } from './src/session';
import { CARD_SIZES, PALETTES, TEXT_SIZES, layoutFor, shapeFor, type Palette, type Shape } from './src/design';
import { emptyData, withoutWord, type SavedData } from './src/storageCore';
import { deleteMedia, loadData, saveData } from './src/storage';
import { setPlaybackVolume, setSpeechRate, speakWords, stopSpeaking } from './src/playback';
import { TIME_UP } from './src/activityCore';
import { Action, FadeIn, Notice, Picture, WordCard, focusHeading, focusable, wordName } from './src/ui';
import { CardContext, LabelContext, MotionContext, ShapeContext, TextScaleContext, ThemeContext } from './src/theme';
import { Text } from './src/text';
import { ManageCards } from './src/AdultPages';
import AddWord from './src/AddWord';
import Preferences from './src/Preferences';
import Today, { type RunningTimer } from './src/Today';
import Activities from './src/Activities';
import Calm from './src/Calm';
import Practice from './src/Practice';
import { rememberSentence } from './src/practiceCore';

// One-colour icons, so the bar does not look like word cards. Material icons (Apache-2.0).
const TABS = [['talk', require('./assets/icons/talk.png'), 'พูด'], ['today', require('./assets/icons/today.png'), 'วันนี้'],
  ['practice', require('./assets/icons/star.png'), 'ฝึก'], ['activities', require('./assets/icons/activities.png'), 'กิจกรรม'], ['calm', require('./assets/icons/calm.png'), 'พัก']] as const;
type Tab = (typeof TABS)[number][0];
export default function App() { return <SafeAreaProvider><CommunicationApp /></SafeAreaProvider>; }
function CommunicationApp() {
  const [session, setSession] = useState(initialSession);
  const sessionRef = useRef(session);
  const [page, setPage] = useState(0);
  const commitSession = (next: Session) => {
    if (next.stage !== sessionRef.current.stage) setPage(0);
    sessionRef.current = next; setSession(next);
  };
  const { selection, stage, summary, armed } = session;
  const [tab, setTab] = useState<Tab>('talk');
  const [data, setData] = useState(emptyData);
  const latestData = useRef(data);
  const { words: custom, usage, preferences, hidden, plan, phrases, practice, choices } = data;
  const [timer, setTimer] = useState<RunningTimer>();
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState<Stage>();
  /** Not saved: the app always opens on the child's side. */
  const [adult, setAdult] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsAsked, setSettingsAsked] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // The window width includes a browser scrollbar, which would push the last card of each row down. The scrolled content's width does not.
  const [measured, setMeasured] = useState<{ window: number; content: number }>();
  const measure = (content: number) => setMeasured(old => old?.window === width && old.content === content ? old : { window: width, content });
  const layout = measured?.window === width ? layoutFor(measured.content, fontScale, 0, 0, preferences.cardSize)
    : layoutFor(width, fontScale, insets.left, insets.right, preferences.cardSize);
  // Two finished words side by side even on a narrow phone, so the sentence is seen whole; large text still gets full width.
  const summaryWidth = layout.columns > 1 || fontScale > 1.2 ? layout.cardWidth : (layout.contentWidth - 12) / 2;
  const colors = PALETTES[preferences.palette];
  const shape = shapeFor(preferences.look, Platform.OS);
  const s = createStyles(colors, shape);
  useEffect(() => { setPlaybackVolume(preferences.volume); }, [preferences.volume]);
  useEffect(() => { setSpeechRate(preferences.speechRate); }, [preferences.speechRate]);
  const audioRun = useRef(0);
  const mounted = useRef(true);
  const list = useRef<FlatList<Word>>(null);
  const tabScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const toTop = () => tabScroll.current?.scrollTo({ y: 0, animated: false });
  const heading = useRef<React.ComponentRef<typeof Text>>(null);
  const focusedScreen = useRef('subject-false');
  const [speaking, setSpeaking] = useState(false);
  const speakingNow = useRef(speaking);
  speakingNow.current = speaking;
  const [spokenId, setSpokenId] = useState<string>();
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    void loadData().then(saved => {
      if (active) { latestData.current = saved; setData(saved); setLoaded(true); }
    }).catch(() => { if (active) { setLoadFailed(true); setLoaded(true); setError('อ่านข้อมูลเดิมไม่ได้ บัตรคำเดิมจะไม่ถูกเขียนทับ กรุณาปิดและเปิดแอปใหม่'); } });
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        audioRun.current++; stopSpeaking(); setSpeaking(false); setSpokenId(undefined);
        commitSession({ ...sessionRef.current, armed: undefined });
      }
    });
    return () => { active = false; mounted.current = false; audioRun.current++; stopSpeaking(); subscription.remove(); };
  }, []);
  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
    const screen = `${stage}-${summary}`;
    if (focusedScreen.current === screen || !heading.current) return;
    focusedScreen.current = screen;
    focusHeading(heading.current);
  }, [stage, summary]);
  // On the web a closed dialog must hand focus back to its button (WCAG 2.4.3); native platforms do this themselves.
  const opened = settingsOpen ? 'preferences' : adding ? `add-${adding}` : undefined;
  useEffect(() => {
    if (!opened || Platform.OS !== 'web') return;
    return () => document.querySelector<HTMLElement>(`[data-testid="${opened}"]`)?.focus();
  }, [opened]);

  const allWords = [...SEED_WORDS, ...custom];
  const words = allWords.filter(w => !hidden.includes(w.id));
  /** For changes that must be on disk before the screen shows them. */
  const commitData = async (change: (current: SavedData) => SavedData) => {
    const next = change(latestData.current);
    await saveData(next);
    latestData.current = next; setData(next);
  };
  const addWords = (added: Word[]) => commitData(current => ({ ...current, words: [...current.words, ...added] }));
  const update = (patch: Partial<SavedData>) => {
    latestData.current = { ...latestData.current, ...patch }; setData(latestData.current);
    if (loadFailed) return;
    void saveData(latestData.current).catch(() => {
      if (mounted.current) setError('บันทึกข้อมูลไม่สำเร็จ กรุณาตรวจสอบพื้นที่ว่างของอุปกรณ์');
    });
  };
  const stop = () => { audioRun.current++; stopSpeaking(); setSpeaking(false); setSpokenId(undefined); };
  const play = async (words: Word[]) => {
    const run = ++audioRun.current;
    setSpeaking(true);
    try { await speakWords(words, word => { if (mounted.current && run === audioRun.current) setSpokenId(word.id); }); }
    catch { if (mounted.current && run === audioRun.current) setError(previous => previous || 'เล่นเสียงไม่ได้ กรุณาตรวจสอบระดับเสียงของอุปกรณ์'); }
    finally { if (mounted.current && run === audioRun.current) { setSpeaking(false); setSpokenId(undefined); } }
  };
  const speak = (spoken: Word[]) => void play(spoken);
  const changeTab = (next: Tab) => { stop(); commitSession({ ...sessionRef.current, armed: undefined }); setTab(next); };
  useEffect(() => {
    if (!timer) return;
    // Never talk over the child's own sentence: wait until it is finished.
    const announce = () => { if (speakingNow.current) end = setTimeout(announce, 2000); else speak([TIME_UP]); };
    let end = setTimeout(announce, Math.max(0, timer.endsAt - Date.now()));
    return () => clearTimeout(end);
  }, [timer]);
  useEffect(() => {
    if (tab === 'talk') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => { changeTab('talk'); return true; });
    return () => back.remove();
  }, [tab]);
  /** Sentences the child makes can be practised later. */
  const remember = (state: Session) => ({ practice: rememberSentence(latestData.current.practice, sentenceWords(state.selection).map(w => w.id)) });
  /** The child's side can have fewer tabs. */
  const changeMode = (next: boolean) => { stop(); setAdult(next); if (!next && hidden.includes(`tab-${tab}`)) changeTab('talk'); };
  const onHidden = (next: string[]) => { update({ hidden: next }); if (!adult && next.includes(`tab-${tab}`)) changeTab('talk'); };
  const finish = () => {
    const next = finishSentence(sessionRef.current);
    commitSession(next);
    if (next.summary) update(remember(next));
    if (next.summary && preferences.autoSpeak) void play(sentenceWords(next.selection));
    else stop();
  };
  const choose = (word: Word) => {
    const next = tapWord(sessionRef.current, word);
    // When no card can follow (feelings), the sentence is complete: do not leave the child on an empty step.
    const ended = next.confirmed && !getOptions(next.state.stage, next.state.selection, words).length;
    const state = ended ? finishSentence(next.state) : next.state;
    commitSession(state);
    if (next.confirmed) {
      stop();
      const { usage: counts } = latestData.current;
      update({ usage: { ...counts, [word.id]: (counts[word.id] || 0) + 1 }, ...state.summary ? remember(state) : {} });
      if (state.summary && preferences.autoSpeak) void play(sentenceWords(state.selection));
    } else if (next.playback.length) void play(next.playback);
  };
  const openSettings = () => {
    stop(); commitSession({ ...sessionRef.current, armed: undefined }); setSettingsAsked(false); setSettingsOpen(true);
  };
  const reset = () => { stop(); commitSession(initialSession()); };
  const edit = (key: Stage) => { stop(); commitSession(editWord(sessionRef.current, key)); };
  const selected = sentenceWords(selection);
  const phraseId = selected.map(w => w.id).join();
  const saved = phrases.some(phrase => phrase.join() === phraseId);
  const savedSentences = phrases.map(phrase => phrase.flatMap(id => allWords.find(w => w.id === id) ?? [])).filter((found, i) => found.length === phrases[i].length);
  const openSentence = (sentence: Word[]) => {
    commitSession({ selection: Object.fromEntries(sentence.map(w => [w.stage, w])), stage: 'modifier', summary: true });
    speak(sentence);
  };
  const { cards, pages, current: currentPage } = pageOf(getOptions(stage, selection, words, usage, preferences.sortByUse), preferences.cardsPerPage, page);

  const brand = <>
    <View style={s.brandRow}>
      {/* Fixed like the bar at the bottom: large text here would push the cards off a small screen. */}
      <View style={s.brandLabel}><FixedText accessibilityRole="header" aria-level={1} style={s.brand}>สื่อสารด้วยกัน</FixedText><FixedText style={s.small}>ทุกคำของคุณมีความหมาย</FixedText></View>
      <Pressable testID="preferences" accessibilityRole="button" accessibilityState={{ expanded: settingsAsked }} aria-expanded={settingsAsked}
        delayLongPress={800} onLongPress={openSettings} onPress={() => adult ? openSettings() : setSettingsAsked(!settingsAsked)} style={s.settings}><FixedText style={s.settingsText}>ตั้งค่า</FixedText>{!adult && <FixedText style={s.settingsHint}>กดค้างเพื่อเปิด</FixedText>}</Pressable>
    </View>
    {/* Holding is hard for some hands and impossible on a keyboard, so a tap offers a second button instead. */}
    {settingsAsked && <Action testID="open-preferences" title="เปิดหน้าตั้งค่า (สำหรับผู้ใหญ่)" secondary onPress={openSettings} />}
  </>;
  const header = <>
    {brand}
    {/* Steps and sentence are one strip of four places, so the cards below stay put as the sentence grows. */}
    {!summary && <>
      <Text style={s.caption}>ประโยคของฉัน{selected.length > 0 && ' · แตะคำเพื่อเลือกใหม่'}</Text>
      <View role="list" aria-label="ประโยคของฉัน" style={s.strip}>{STAGES.map((key, i) => {
        const word = selection[key];
        const current = stage === key;
        return <View key={key} role="listitem" aria-current={current ? 'step' : undefined} style={[s.slot, { flexBasis: 64 * Math.max(1, fontScale) }]}>
          {word ? <FadeIn key={word.id}><WordCard word={word} chosen compact onPress={() => edit(key)} position={i + 1} /></FadeIn>
            : <View style={[s.place, current && s.currentPlace]} />}
          <Text style={[s.stepText, current && s.currentStep]}>{word ? '✓' : i + 1} {labels[key]}</Text>
        </View>;
      })}</View>
    </>}
    {!!error && <Notice>{error}</Notice>}
    {!summary && <View style={s.sectionHeader}>
      <View style={s.headingRow}>
        <Text ref={heading} {...focusable} accessibilityRole="header" aria-level={2} style={s.heading}>{labels[stage]}</Text>
        {canFinish(selection) ? <Action testID="finish-sentence" title="♫ พูดเลย" onPress={finish} />
          : <View aria-hidden style={s.reserved}><Action title="♫ พูดเลย" onPress={finish} disabled /></View>}
      </View>
      <Text accessibilityLiveRegion="polite" style={s.instruction}>{armed ? '✓ แตะอีกครั้งเพื่อเลือก · แตะรูปอื่นเพื่อฟัง' : 'แตะรูปเพื่อฟัง · แตะรูปเดิมอีกครั้งเพื่อเลือก'}</Text>
    </View>}
  </>;

  return <ThemeContext.Provider value={colors}><ShapeContext.Provider value={shape}><TextScaleContext.Provider value={TEXT_SIZES[preferences.textSize].scale}><LabelContext.Provider value={preferences.showLabels}><CardContext.Provider value={CARD_SIZES[preferences.cardSize].card}><MotionContext.Provider value={preferences.motion && !reduceMotion}>
    <SafeAreaView style={s.safe}>
      <StatusBar style="dark" />
      {adult && <View role="region" aria-label="โหมดผู้ใหญ่" style={s.adultBar}>
        <Text style={s.adultText}>โหมดผู้ใหญ่</Text>
        <Pressable testID="to-child" accessibilityRole="button" onPress={() => changeMode(false)} style={s.toChild}><Text style={s.toChildText}>กลับโหมดเด็ก</Text></Pressable>
      </View>}
      <View role="main" aria-label="บัตรคำช่วยสื่อสาร" style={s.container}>
        {!loaded ? <ActivityIndicator size="large" accessibilityLabel="กำลังเปิดบัตรคำ" /> : tab !== 'talk' || adult ?
          <ScrollView ref={tabScroll} key={`${tab}-${adult}`} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" onContentSizeChange={measure} contentContainerStyle={[s.scrollContent, { paddingHorizontal: layout.padding }]}>
            {brand}
            {!!error && <Notice>{error}</Notice>}
            {tab === 'talk' ? <ManageCards words={custom} usage={usage} hidden={hidden} onHidden={onHidden} disabled={loadFailed} cardWidth={layout.cardWidth} toTop={toTop} onAdd={next => { stop(); setAdding(next); }}
                onDelete={async word => {
                  await commitData(current => withoutWord(current, word.id));
                  reset(); deleteMedia(word.imageUri); deleteMedia(word.audioUri);
                }} />
              : tab === 'today' ? <Today adult={adult} plan={plan} words={custom} onChange={next => update({ plan: next })} speak={speak} autoSpeak={preferences.autoSpeak} cardWidth={layout.cardWidth} timer={timer} onTimer={next => { stop(); setTimer(next); }} toTop={toTop} />
              : tab === 'activities' ? <Activities adult={adult} hidden={hidden} onHidden={onHidden} words={words} choices={choices} onChoices={next => update({ choices: next })} toTop={toTop} speak={speak} stop={stop} autoSpeak={preferences.autoSpeak} cardWidth={layout.cardWidth} />
              : tab === 'practice' ? <Practice adult={adult} practice={practice} phrases={phrases} words={words} cardWidth={layout.cardWidth} speak={speak} stop={stop} toTop={toTop} onChange={next => update({ practice: next })} />
              : <Calm adult={adult} hidden={hidden} onHidden={onHidden} speak={speak} cardWidth={layout.cardWidth} />}
          </ScrollView> : summary ?
          <ScrollView onContentSizeChange={measure} contentContainerStyle={[s.scrollContent, { paddingHorizontal: layout.padding }]}>
            {header}
            <View style={s.summary}>
              <Text ref={heading} {...focusable} accessibilityRole="header" aria-level={2} style={s.heading}>นี่คือสิ่งที่ฉันอยากบอก</Text>
              {/* Above the cards: below them it is off screen for longer sentences. */}
              <Action title={speaking ? '■ หยุดเสียง' : '♫ พูดอีกครั้ง'} onPress={() => speaking ? stop() : void play(selected)} />
              <View style={s.summaryCards}>{selected.map((word, i) => <WordCard key={word.id} word={word} chosen armed={spokenId === word.id} width={summaryWidth} onPress={() => edit(word.stage)} position={i + 1} />)}</View>
              <Action testID="save-sentence" title={saved ? '★ เก็บประโยคนี้แล้ว' : '☆ เก็บประโยคนี้ไว้'} selected={saved} secondary
                onPress={() => update({ phrases: saved ? phrases.filter(phrase => phrase.join() !== phraseId) : [...phrases, selected.map(w => w.id)] })} />
              <Action testID="restart-sentence" title="↺ เริ่มประโยคใหม่" secondary onPress={reset} />
            </View>
          </ScrollView> :
          <FlatList ref={list} key={layout.columns} data={cards} numColumns={layout.columns} keyExtractor={word => word.id}
            onContentSizeChange={measure} contentContainerStyle={[s.grid, { paddingHorizontal: layout.padding }]}
            columnWrapperStyle={layout.columns > 1 ? { gap: 12 } : undefined}
            ListHeaderComponent={header}
            renderItem={({ item, index }) => <FadeIn><WordCard word={item} width={layout.cardWidth} armed={armed === item.id} onPress={() => choose(item)} position={index + 1} /></FadeIn>}
            ListEmptyComponent={<Notice>ยังไม่มีคำที่เข้ากัน คุณเพิ่มบัตรคำใหม่ได้</Notice>}
            ListFooterComponent={<View style={s.footer}>
              {pages > 1 && <Action testID="more-cards" title={`ดูบัตรอื่น · หน้า ${currentPage + 1} จาก ${pages}`} secondary onPress={() => {
                stop(); commitSession({ ...sessionRef.current, armed: undefined }); setPage((currentPage + 1) % pages);
              }} />}
              {speaking && <Action title="■ หยุดเสียง" secondary onPress={stop} />}
              {stage === 'subject' && savedSentences.length > 0 && <View role="group" aria-label="ประโยคที่เก็บไว้" style={s.phrases}>
                <Text accessibilityRole="header" aria-level={2} style={s.phrasesTitle}>ประโยคที่เก็บไว้</Text>
                {savedSentences.map((sentence, i) => <Pressable key={i} testID={`phrase-${i}`} accessibilityRole="button" accessibilityLabel={sentence.map(wordName).join(' ')}
                  onPress={() => openSentence(sentence)} style={s.phrase}>
                  {sentence.map(word => <Picture key={word.id} word={word} size={36} />)}
                  <Text style={s.phraseText}>{sentence.map(wordName).join(' ')}</Text>
                </Pressable>)}
              </View>}
              {selected.length > 0 && <Action title="↺ เริ่มใหม่" secondary onPress={reset} />}
              <Text style={s.footerNote}>{Platform.OS === 'web' ? 'ตัวอย่างบนเว็บ: บัตรคำที่เพิ่มจะหายไปเมื่อปิดหน้านี้' : 'รูปและเสียงของคุณเก็บอยู่ในอุปกรณ์นี้'}</Text>
            </View>} />}
      </View>
      {loaded && <View role="navigation" aria-label="หน้าหลัก" style={s.nav}>{TABS.filter(([id]) => adult || !hidden.includes(`tab-${id}`)).map(([id, icon, label]) => <Pressable key={id} testID={`tab-${id}`}
        accessibilityRole="button" accessibilityState={{ selected: tab === id }} aria-current={tab === id ? 'page' : undefined}
        onPress={() => changeTab(id)} style={[s.tab, tab === id && s.currentTab]}>
        <Image source={icon} style={{ width: 28, height: 28, tintColor: tab === id ? colors.primary : colors.muted }} />
        {/* Five labels must fit side by side, so only the device's own text size applies here. */}
        <FixedText style={[s.tabText, tab === id && s.currentStep]}>{label}</FixedText>
      </Pressable>)}</View>}
      {adding && <AddWord stage={adding} onClose={() => setAdding(undefined)} onSave={async word => {
        await addWords([word]);
        setAdding(undefined);
      }} />}
      {settingsOpen && <Preferences value={preferences} adult={adult} onMode={next => { changeMode(next); setSettingsOpen(false); }} words={custom} onRestore={addWords} hidden={hidden} disabled={loadFailed} onTry={speak}
        onClose={() => { stop(); setSettingsOpen(false); }} onHidden={onHidden} onChange={next => { stop(); update({ preferences: next }); }} />}
    </SafeAreaView>
  </MotionContext.Provider></CardContext.Provider></LabelContext.Provider></TextScaleContext.Provider></ShapeContext.Provider></ThemeContext.Provider>;
}
const createStyles = (colors: Palette, shape: Shape) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  container: { flex: 1, width: '100%', maxWidth: 1100, alignSelf: 'center' },
  adultBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.primary },
  adultText: { color: colors.onPrimary, fontSize: 17, fontWeight: '800' }, toChildText: { color: colors.primary, fontSize: 16, fontWeight: '700' },
  toChild: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: shape.button, backgroundColor: colors.paper },
  scrollContent: { paddingTop: 12, paddingBottom: 28 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' },
  brandLabel: { flexGrow: 1, flexShrink: 1 },
  brand: { fontSize: 21, fontWeight: '800', color: colors.ink }, small: { fontSize: 15, color: colors.muted },
  settings: { backgroundColor: colors.soft, borderRadius: shape.button, paddingHorizontal: 18, borderWidth: shape.border, borderColor: colors.line, paddingVertical: 12, minHeight: 48, justifyContent: 'center' },
  settingsText: { color: colors.primary, fontSize: 16, fontWeight: '700', textAlign: 'center' }, settingsHint: { color: colors.muted, fontSize: 14, textAlign: 'center' },
  caption: { color: colors.muted, fontSize: 15, marginBottom: 8 },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, slot: { flexGrow: 1, flexShrink: 1, gap: 6 },
  place: { minHeight: 96, borderRadius: shape.compact, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line },
  currentPlace: { borderWidth: 3, borderStyle: 'solid', borderColor: colors.primary, backgroundColor: colors.selected },
  stepText: { color: colors.muted, fontSize: 14, textAlign: 'center' }, currentStep: { color: colors.primary, fontWeight: '800' },
  sectionHeader: { marginVertical: 8, gap: 4 },
  headingRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'space-between', columnGap: 12 },
  reserved: { opacity: 0 }, // keeps the button's space, so the cards do not move when it appears
  heading: { fontSize: 29, color: colors.ink, fontWeight: '800' },
  instruction: { color: colors.primary, fontSize: 16, lineHeight: 26 }, grid: { gap: 12, paddingTop: 12, paddingBottom: 24 },
  footer: { marginTop: 12, gap: 6 }, footerNote: { color: colors.muted, fontSize: 14, textAlign: 'center', marginVertical: 12 },
  phrases: { gap: 8, marginVertical: 12 }, phrasesTitle: { fontSize: 20, fontWeight: '800', color: colors.ink },
  phrase: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, minHeight: 60, padding: 12, borderWidth: shape.border, borderColor: colors.line, borderRadius: shape.compact, backgroundColor: colors.surface },
  phraseText: { fontSize: 19, fontWeight: '700', color: colors.ink },
  nav: { flexDirection: 'row', gap: 4, padding: 6, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, width: '100%', maxWidth: 1100, alignSelf: 'center' },
  tab: { flex: 1, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: shape.compact, borderWidth: 2, borderColor: 'transparent' },
  currentTab: { backgroundColor: colors.selected, borderColor: colors.primary }, tabText: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  summary: { paddingTop: 26, paddingBottom: 30, gap: 14 },
  summaryCards: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginVertical: 12 },
});
