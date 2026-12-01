// app/(standalone)/frenchAI/useConversationEngine.ts
//
// Shared state/handlers for the three "chat-shaped" modes — conversation,
// correction, and roleplay — extracted from the old useFrenchAITutor so
// each mode can live on its own screen. Pronunciation doesn't use this
// (no message thread, so it's simple enough to inline in its own screen).

import { useCallback, useEffect, useRef, useState } from 'react';
import { ensureMicPermission, RecordingPresets, setPlaybackSession, setVoiceChatSession, stopPlayback, useAudioRecorder } from '@/utils/audio';

import { useChat, useTranscribe, useTTS, type Mode, type RoleplayScene } from '@/hooks/useFrenchAI';
import type { BubbleMessage } from '@/components/French/ConversationBubble';
import { useFrenchAIContext } from '@/context/FrenchAIContext';

const WELCOME_TEXT        = 'Bonjour! Commençons la conversation. De quoi voulez-vous parler?';
const WELCOME_TRANSLATION = "Hello! Let's start the conversation. What would you like to talk about?";

function makeWelcomeMessage(): BubbleMessage {
  return { id: `welcome-${Date.now()}`, role: 'assistant', text: WELCOME_TEXT, translation: WELCOME_TRANSLATION };
}

function makeOpenerMessage(scene: RoleplayScene): BubbleMessage {
  return {
    id: `opener-${Date.now()}`,
    role: 'assistant',
    text: scene.aiOpener,
    translation: '(AI opened the scene — respond in French!)',
  };
}

export function useConversationEngine(mode: Mode, scene?: RoleplayScene) {
  const { level } = useFrenchAIContext();

  const [messages,  setMessages]  = useState<BubbleMessage[]>(() =>
    mode === 'roleplay' && scene ? [makeOpenerMessage(scene)] : [makeWelcomeMessage()],
  );
  const [textInput, setTextInput] = useState('');
  const [recording, setRecording] = useState(false);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const { send, loading: chatLoading, suggestions, clearSuggestions } = useChat();
  const { transcribe, loading: transcLoading } = useTranscribe();
  const { speak, loading: ttsLoading } = useTTS();

  // Re-seed the thread when the roleplay scene changes.
  const sceneKeyRef = useRef(scene?.scene);
  useEffect(() => {
    if (mode !== 'roleplay' || !scene || scene.scene === sceneKeyRef.current) return;
    sceneKeyRef.current = scene.scene;
    setMessages([makeOpenerMessage(scene)]);
    clearSuggestions();
  }, [scene?.scene]);

  // Stop any tutor audio when leaving the screen
  useEffect(() => () => stopPlayback(), []);

  const sendText = useCallback(async (text: string) => {
    if (!text.trim()) return;
    setTextInput('');

    const userMsg: BubbleMessage = { id: Date.now().toString(), role: 'user', text: text.trim() };
    setMessages(prev => [...prev, userMsg]);

    const history = [...messages, userMsg].map(m => ({ role: m.role as 'user' | 'assistant', content: m.text }));

    const reply = await send({
      messages: history,
      mode,
      userLevel: level,
      roleplayScene: mode === 'roleplay' ? scene?.scene : undefined,
    });

    // The new assistant bubble auto-plays its own audio
    if (reply) setMessages(prev => [...prev, reply]);
  }, [messages, mode, level, scene, send]);

  const startRecording = useCallback(async () => {
    try {
      if (!(await ensureMicPermission())) return;
      stopPlayback();                      // talking over the tutor stops it
      await setVoiceChatSession();
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecording(true);
    } catch (e) {
      console.error('Start recording error', e);
    }
  }, [recorder]);

  const stopRecordingAndTranscribe = useCallback(async () => {
    try {
      setRecording(false);
      await recorder.stop();
      const uri = recorder.uri;
      await setPlaybackSession();
      if (!uri) return;
      const result = await transcribe(uri);
      if (result?.text) sendText(result.text);
    } catch (e) {
      console.error('Stop recording error', e);
    }
  }, [transcribe, sendText, recorder]);

  return {
    messages, textInput, setTextInput, recording,
    sendText, chatLoading, suggestions,
    startRecording, stopRecordingAndTranscribe, transcLoading,
    speak, ttsLoading,
  };
}