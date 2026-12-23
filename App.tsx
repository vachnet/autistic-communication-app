import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, AppState, FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Speech from 'expo-speech';
import { STAGES, SEED_WORDS, canFinish, getOptions, pageOf, type Stage, type Usage, type Word } from './src/domain';
import { initialSession, tapWord, editWord, finishSentence, sentenceWords, type Session } from './src/session';
import { PALETTES, layoutFor, shapeFor, type Palette, type Shape } from './src/design';
import { defaultPreferences, type Preferences as PreferenceValues } from './src/storageCore';
import { loadData, saveData } from './src/storage';
import { setPlaybackVolume, setSpeechRate, speakWords, stopSpeaking } from './src/playback';
import { Action, FadeIn, Notice, WordCard, focusHeading, focusable } from './src/ui';
import { MotionContext, ShapeContext, ThemeContext } from './src/theme';
import AddWord from './src/AddWord';
import Preferences from './src/Preferences';

const labels: Record<Stage, string> = { subject: 'ใคร', verb: 'ทำอะไร', object: 'อะไร / ที่ไหน', modifier: 'แบบไหน' };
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
  const [custom, setCustom] = useState<Word[]>([]);
  const [usage, setUsage] = useState<Usage>({});
  const [preferences, setPreferences] = useState<PreferenceValues>(defaultPreferences);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsAsked, setSettingsAsked] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const layout = layoutFor(width, fontScale, insets.left, insets.right);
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
  const heading = useRef<React.ComponentRef<typeof Text>>(null);
  const focusedScreen = useRef('subject-false');
  const [speaking, setSpeaking] = useState(false);
  const [spokenId, setSpokenId] = useState<string>();
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => subscription.remove();
  }, []);
  const latestData = useRef({ words: custom, usage, preferences });
  latestData.current = { words: custom, usage, preferences };

  useEffect(() => {
    mounted.current = true;
    let active = true;
    void loadData().then(data => {
      if (active) {
        setCustom(data.words); setUsage(data.usage); setPreferences(data.preferences);
        latestData.current = data; setLoaded(true);
      }
    }).catch(() => { if (active) { setLoadFailed(true); setLoaded(true); setError('อ่านข้อมูลเดิมไม่ได้ บัตรคำเดิมจะไม่ถูกเขียนทับ กรุณาปิดและเปิดแอปใหม่'); } });
    void Speech.getAvailableVoicesAsync().then(voices => {
      if (active && !voices.some(v => v.language.startsWith('th'))) setError(previous => previous || 'ไม่พบเสียงภาษาไทย กรุณาติดตั้งเสียงภาษาไทยในการตั้งค่าเสียงของอุปกรณ์ บัตรคำที่บันทึกเสียงเองยังใช้ได้');
    }).catch(() => {});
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
  const opened = settingsOpen ? 'preferences' : adding ? 'add-word' : undefined;
  useEffect(() => {
    if (!opened || Platform.OS !== 'web') return;
    return () => document.querySelector<HTMLElement>(`[data-testid="${opened}"]`)?.focus();
  }, [opened]);

  const words = [...SEED_WORDS, ...custom];
  const addWords = async (added: Word[]) => {
    const next = { ...latestData.current, words: [...latestData.current.words, ...added] };
    await saveData(next);
    latestData.current = next; setCustom(next.words);
  };
  const stop = () => { audioRun.current++; stopSpeaking(); setSpeaking(false); setSpokenId(undefined); };
  const play = async (words: Word[]) => {
    const run = ++audioRun.current;
    setSpeaking(true);
    try { await speakWords(words, word => { if (mounted.current && run === audioRun.current) setSpokenId(word.id); }); }
    catch { if (mounted.current && run === audioRun.current) setError(previous => previous || 'เล่นเสียงไม่ได้ กรุณาตรวจสอบเสียงภาษาไทยและระดับเสียงของอุปกรณ์'); }
    finally { if (mounted.current && run === audioRun.current) { setSpeaking(false); setSpokenId(undefined); } }
  };
  const persist = () => {
    if (loadFailed) return;
    void saveData(latestData.current).catch(() => {
      if (mounted.current) setError('บันทึกข้อมูลไม่สำเร็จ กรุณาตรวจสอบพื้นที่ว่างของอุปกรณ์');
    });
  };
  const finish = () => {
    const next = finishSentence(sessionRef.current);
    commitSession(next);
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
      const counts = { ...latestData.current.usage, [word.id]: (latestData.current.usage[word.id] || 0) + 1 };
      setUsage(counts); latestData.current = { ...latestData.current, usage: counts }; persist();
      if (state.summary && preferences.autoSpeak) void play(sentenceWords(state.selection));
    } else if (next.playback.length) void play(next.playback);
  };
  const openSettings = () => {
    stop(); commitSession({ ...sessionRef.current, armed: undefined }); setSettingsAsked(false); setSettingsOpen(true);
  };
  const reset = () => { stop(); commitSession(initialSession()); };
  const edit = (key: Stage) => { stop(); commitSession(editWord(sessionRef.current, key)); };
  const selected = sentenceWords(selection);
  const { cards, pages, current: currentPage } = pageOf(getOptions(stage, selection, words, usage, preferences.sortByUse), preferences.cardsPerPage, page);

  const header = <>
    <View style={s.brandRow}>
      <View style={s.brandLabel}><Text accessibilityRole="header" aria-level={1} style={s.brand}>สื่อสารด้วยกัน</Text><Text style={s.small}>ทุกคำของคุณมีความหมาย</Text></View>
      <Pressable testID="preferences" accessibilityRole="button" accessibilityState={{ expanded: settingsAsked }} aria-expanded={settingsAsked}
        delayLongPress={800} onLongPress={openSettings} onPress={() => setSettingsAsked(!settingsAsked)} style={s.settings}><Text style={s.settingsText}>ปรับสีและเสียง</Text><Text style={s.settingsHint}>กดค้างเพื่อเปิด</Text></Pressable>
    </View>
    {/* Holding is hard for some hands and impossible on a keyboard, so a tap offers a second button instead. */}
    {settingsAsked && <Action testID="open-preferences" title="เปิดหน้าปรับแต่ง (สำหรับผู้ใหญ่)" secondary onPress={openSettings} />}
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
      <Text accessibilityLiveRegion="polite" style={s.instruction}>{armed ? '✓ แตะรูปเดิมอีกครั้งเพื่อเลือก หรือแตะรูปอื่นเพื่อฟัง' : 'แตะรูปเพื่อฟัง · แตะรูปเดิมอีกครั้งเพื่อเลือก'}</Text>
    </View>}
  </>;

  return <ThemeContext.Provider value={colors}><ShapeContext.Provider value={shape}><MotionContext.Provider value={preferences.motion && !reduceMotion}>
    <SafeAreaView style={s.safe}>
      <StatusBar style="dark" />
      <View role="main" aria-label="บัตรคำช่วยสื่อสาร" style={s.container}>
        {!loaded ? <ActivityIndicator size="large" accessibilityLabel="กำลังเปิดบัตรคำ" /> : summary ?
          <ScrollView contentContainerStyle={[s.scrollContent, { paddingHorizontal: layout.padding }]}>
            {header}
            <View style={s.summary}>
              <Text ref={heading} {...focusable} accessibilityRole="header" aria-level={2} style={s.heading}>นี่คือสิ่งที่ฉันอยากบอก</Text>
              <Text style={s.description}>แตะฟังอีกครั้งได้เสมอ</Text>
              <View style={s.summaryCards}>{selected.map((word, i) => <WordCard key={word.id} word={word} chosen armed={spokenId === word.id} width={summaryWidth} onPress={() => edit(word.stage)} position={i + 1} />)}</View>
              <Action title={speaking ? '■ หยุดเสียง' : '♫ พูดอีกครั้ง'} onPress={() => speaking ? stop() : void play(selected)} />
              <Action testID="restart-sentence" title="↺ เริ่มประโยคใหม่" secondary onPress={reset} />
            </View>
          </ScrollView> :
          <FlatList ref={list} key={layout.columns} data={cards} numColumns={layout.columns} keyExtractor={word => word.id}
            contentContainerStyle={[s.grid, { paddingHorizontal: layout.padding }]}
            columnWrapperStyle={layout.columns > 1 ? { gap: 12 } : undefined}
            ListHeaderComponent={header}
            renderItem={({ item, index }) => <FadeIn><WordCard word={item} width={layout.cardWidth} armed={armed === item.id} onPress={() => choose(item)} position={index + 1} /></FadeIn>}
            ListEmptyComponent={<Notice>ยังไม่มีคำที่เข้ากัน คุณเพิ่มบัตรคำใหม่ได้</Notice>}
            ListFooterComponent={<View style={s.footer}>
              {pages > 1 && <Action testID="more-cards" title={`ดูบัตรอื่น · หน้า ${currentPage + 1} จาก ${pages}`} secondary onPress={() => {
                stop(); commitSession({ ...sessionRef.current, armed: undefined }); setPage((currentPage + 1) % pages);
              }} />}
              {speaking && <Action title="■ หยุดเสียง" secondary onPress={stop} />}
              <Action testID="add-word" title="＋ เพิ่มบัตรคำ · รูปและเสียง" secondary disabled={loadFailed} onPress={() => {
                stop(); commitSession({ ...sessionRef.current, armed: undefined }); setAdding(true);
              }} />
              {selected.length > 0 && <Action title="↺ เริ่มใหม่" secondary onPress={reset} />}
              <Text style={s.footerNote}>{Platform.OS === 'web' ? 'ตัวอย่างบนเว็บ: บัตรคำที่เพิ่มจะหายไปเมื่อปิดหน้านี้' : 'รูปและเสียงของคุณเก็บอยู่ในอุปกรณ์นี้'}</Text>
            </View>} />}
      </View>
      {adding && <AddWord stage={stage} onClose={() => setAdding(false)} onSave={async word => {
        await addWords([word]);
        setPage(Infinity); setAdding(false); // New cards go last: show the page they are on.
      }} />}
      {settingsOpen && <Preferences value={preferences} words={custom} onRestore={addWords} disabled={loadFailed} onClose={() => setSettingsOpen(false)} onChange={next => {
        stop(); setPreferences(next); latestData.current = { ...latestData.current, preferences: next }; persist();
      }} />}
    </SafeAreaView>
  </MotionContext.Provider></ShapeContext.Provider></ThemeContext.Provider>;
}
const createStyles = (colors: Palette, shape: Shape) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  container: { flex: 1, width: '100%', maxWidth: 1100, alignSelf: 'center' },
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
  heading: { fontSize: 29, color: colors.ink, fontWeight: '800' }, description: { fontSize: 16, color: colors.muted },
  instruction: { color: colors.primary, fontSize: 16, lineHeight: 26 }, grid: { gap: 12, paddingTop: 12, paddingBottom: 24 },
  footer: { marginTop: 12, gap: 6 }, footerNote: { color: colors.muted, fontSize: 14, textAlign: 'center', marginVertical: 12 },
  summary: { paddingTop: 26, paddingBottom: 30, gap: 14 },
  summaryCards: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginVertical: 12 },
});
