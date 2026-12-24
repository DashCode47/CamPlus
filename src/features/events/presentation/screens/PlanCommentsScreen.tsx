import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import { KeyboardAvoidingView } from '../../../../components/ui/KeyboardAvoidingView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LoadError } from '../../../../components/LoadError';
import { ScreenHeader } from '../../../../components/ScreenHeader';
import { EmptyState } from '../../../../components/ui/EmptyState';
import { valley } from '../../../../config/colors';
import { dayHeading, toDateKey } from '../utils/plan-format';
import { EventStackParamList } from '../../../../navigation/types';
import { PlanCommentBubble } from '../components/PlanCommentBubble';
import { PlanChatMessage, PlanMessageType } from '../../domain/entities/plan.entity';
import { useHideNavbar } from '../../../../hooks/useHideNavbar';
import { usePlanStore } from '../store/plan.store';
import { useAuthStore } from '../../../auth/presentation/store/auth.store';
import { Text, TextInput } from '../../../../components/ui/Text';
import { askToBlock } from '../../../blocks/blocks';

type Props = NativeStackScreenProps<EventStackParamList, 'PlanComments'>;

export const PlanCommentsScreen: React.FC<Props> = ({ navigation, route }) => {
  const { planId, planTitle } = route.params;
  const insets = useSafeAreaInsets();
  const [inputText, setInputText] = useState('');
  const { user } = useAuthStore();
  const currentUserId = user?.id ?? null;
  const [creatorId, setCreatorId] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  useHideNavbar(true);

  const { sendMessage, subscribeToPlanChat, fetchPlanById, fetchChatMessages } = usePlanStore();
  const [comments, setComments] = useState<PlanChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sendError, setSendError] = useState(false);
  const [typing, setTyping] = useState(false);
  // System notes ("X se unió al plan") are shown but are not comments.
  const textCount = comments.filter(c => c.messageType !== PlanMessageType.SYSTEM).length;

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let left = false;
    const initChat = async () => {
      setLoading(true);
      const planData = await fetchPlanById(planId);
      if (planData) {
        setCreatorId(planData.creatorId);
      }

      const messages = await fetchChatMessages(planId);
      setComments(messages);

      // Leaving while it loaded: nothing to listen to any more.
      if (left) {return;}
      setFailed(!planData || !!usePlanStore.getState().error);
      setLoading(false);
      unsubscribe = subscribeToPlanChat(planId, (newMessage) => {
        setComments(prev => {
          if (prev.find(c => c.id === newMessage.id)) return prev;
          return [...prev, newMessage];
        });
      });
    };
    initChat();
    return () => {
      left = true;
      unsubscribe?.();
    };
  }, [attempt, planId, fetchPlanById, subscribeToPlanChat, fetchChatMessages]);

  useEffect(() => {
    if (comments.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [comments.length]);

  useEffect(() => {
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    const showSubscription = Keyboard.addListener('keyboardDidShow', () => {
      setTyping(true);
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const handleSend = async () => {
    if (!inputText.trim() || sending) return;
    const text = inputText.trim();
    setInputText('');
    setSendError(false);
    setSending(true);

    // Optimistic update
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: PlanChatMessage = {
      id: tempId,
      planId,
      senderId: currentUserId || '',
      message: text,
      messageType: PlanMessageType.TEXT,
      createdAt: new Date().toISOString(),
      user: {
        id: currentUserId || '',
        name: user?.name || 'Yo',
        avatarUrl: user?.avatarUrl || null,
      }
    };

    setComments(prev => [...prev, optimisticMsg]);

    try {
      const msg = await sendMessage(planId, { message: text });
      if (msg) {
        // Replace the optimistic message with the real one, unless realtime brought it first.
        setComments(prev => prev.some(c => c.id === msg.id)
          ? prev.filter(c => c.id !== tempId)
          : prev.map(c => c.id === tempId ? msg : c));
      } else {
        // Rollback on error
        setComments(prev => prev.filter(c => c.id !== tempId));
        setInputText(text);
        setSendError(true);
      }
    } catch {
      setComments(prev => prev.filter(c => c.id !== tempId));
      setInputText(text);
      setSendError(true);
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({ item, index }: { item: PlanChatMessage; index: number }) => {
    const day = toDateKey(new Date(item.createdAt));
    const previous = comments[index - 1];
    const newDay = !previous || toDateKey(new Date(previous.createdAt)) !== day;
    return (
      <>
        {newDay ? <Text style={styles.day}>{dayHeading(day)}</Text> : null}
        {item.messageType === PlanMessageType.SYSTEM ? (
          <Text style={styles.system}>{item.message}</Text>
        ) : (
          <PlanCommentBubble
            comment={item}
            isOwn={item.senderId === currentUserId}
            isCreator={item.senderId === creatorId}
            onPerson={() => askToBlock(
              { id: item.senderId, name: item.user?.name },
              () => setComments(prev => prev.filter(c => c.senderId !== item.senderId)),
            )}
          />
        )}
      </>
    );
  };

  const canSend = !!inputText.trim() && !sending;

  return (
    <KeyboardAvoidingView style={styles.container}>
      <ScreenHeader
        title={planTitle || 'Comentarios'}
        caption={loading || failed ? undefined : `${textCount} ${textCount === 1 ? 'comentario' : 'comentarios'}`}
        onBack={() => navigation.goBack()}
      />

      {loading ? (
        <ActivityIndicator style={styles.fill} size="large" color={valley.selva} />
      ) : failed && comments.length === 0 ? (
        <LoadError what="los comentarios" onRetry={() => setAttempt(n => n + 1)} style={styles.fill} />
      ) : (
        <FlatList
          ref={flatListRef}
          data={comments}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          ListFooterComponent={textCount === 0 ? (
            <EmptyState icon="chat-outline" title="Nadie ha comentado todavía" text="Pregunta algo o ponte de acuerdo con los que van." />
          ) : null}
        />
      )}

      <View style={[styles.bar, { paddingBottom: typing ? 10 : insets.bottom + 10 }]}>
        {sendError ? <Text style={styles.error} accessibilityRole="alert">No se envió. Intenta de nuevo.</Text> : null}
        <View style={styles.compose}>
          <TextInput
            style={styles.input}
            placeholder="Escribe un comentario"
            placeholderTextColor="#5F6461"
            accessibilityLabel="Comentario"
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.send, !canSend && styles.sendOff]}
            onPress={handleSend}
            disabled={!canSend}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSend }}
            accessibilityLabel="Enviar comentario">
            {sending ? <ActivityIndicator color={valley.tinta} /> : <MaterialCommunityIcons name="send" size={22} color={valley.tinta} />}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: valley.papel },
  fill: { flex: 1, justifyContent: 'center' },
  list: { flexGrow: 1, paddingTop: 4, paddingBottom: 12 },
  day: { fontSize: 18, fontWeight: '800', color: valley.tinta, textAlign: 'center', marginTop: 10, marginBottom: 8 },
  system: { fontSize: 14, color: '#4C5A53', textAlign: 'center', paddingHorizontal: 40, marginBottom: 10 },
  bar: { paddingHorizontal: 20, paddingTop: 10, backgroundColor: '#FFFFFF' },
  error: { fontSize: 14, fontWeight: '600', color: '#B42318', marginBottom: 6 },
  compose: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 130,
    paddingHorizontal: 16,
    paddingTop: 13,
    paddingBottom: 13,
    borderRadius: 4,
    fontSize: 16,
    color: valley.tinta,
    backgroundColor: valley.papel,
  },
  send: { width: 52, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 6, borderTopRightRadius: 24, backgroundColor: valley.maiz },
  sendOff: { backgroundColor: '#E1E9E6' },
});
