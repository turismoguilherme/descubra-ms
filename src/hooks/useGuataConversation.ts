import { useSyncExternalStore } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { channelRequestSchema, channelResponseSchema } from '@/services/guata/channelContract';
import { getGuataSessionId, resetGuataSessionId } from '@/utils/guataSession';
import type { ChannelResponse, ChannelMessage } from '@/services/guata/channelContract';
import type { GuataPendingMessage } from '@/utils/guataPendingAction';

const KEY = 'guata_channel_conversation';

type State = { messages: ChannelMessage[]; response: ChannelResponse | null; loading: boolean; error: string | null };
const initial: State = { messages: [], response: null, loading: false, error: null };

function restore(): State {
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (!stored || !Array.isArray(stored.messages)) return initial;
    const parsedResponse = channelResponseSchema.safeParse(stored.response);
    const response = parsedResponse.success ? parsedResponse.data : null;
    return { ...initial, messages: stored.messages.slice(-40).map((m: ChannelMessage) => ({ ...m, timestamp: new Date(m.timestamp) })), response };
  } catch { return initial; }
}

let state = restore();
let generation = 0;
const listeners = new Set<() => void>();

function update(next: State) {
  state = next;
  try { sessionStorage.setItem(KEY, JSON.stringify({ messages: next.messages.slice(-40), response: next.response })); } catch { /* Storage can be unavailable. */ }
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }

export function useGuataConversation() {
  const snapshot = useSyncExternalStore(subscribe, () => state);
  async function send(message: string, _pageContext: string, options: { userId?: string; totem?: boolean } = {}) {
    const text = message.trim();
    if (!text || state.loading) return;
    if (text.length > 1500) { update({ ...state, error: 'Envie mensagens com até 1.500 caracteres.' }); return; }
    const requestGeneration = generation;
    const history = state.messages.slice(-20).map(m => ({ role: m.isUser ? 'user' as const : 'assistant' as const, content: m.text }));
    const lead = state.response?.lead;
    update({ ...state, error: null, loading: true, messages: [...state.messages, { id: crypto.randomUUID(), text, isUser: true, timestamp: new Date() }] });
    try {
      const body = channelRequestSchema.parse({
        sessionId: getGuataSessionId(), message: text,
        pageContext: options.totem ? '/chatguata' : _pageContext,
        history, ...(lead ? { lead } : {}),
      });
      const { data, error: requestError } = await supabase.functions.invoke('guata-channel-chat', { body });
      if (requestError) {
        const status = requestError.context?.status;
        throw new Error(status === 429 ? 'Aguarde um instante antes de enviar outra mensagem.' : 'O Guatá está indisponível no momento. Tente novamente.');
      }
      const result = channelResponseSchema.parse(data);
      if (generation !== requestGeneration) return;
      const answer = result.reply;
      update({
        ...state,
        loading: false,
        error: null,
        response: result,
        messages: [...state.messages, { id: crypto.randomUUID(), text: answer, isUser: false, timestamp: new Date() }],
      });
    } catch (error) {
      if (generation !== requestGeneration) return;
      update({ ...state, loading: false, error: error instanceof Error ? error.message : 'Não foi possível enviar. Tente novamente.' });
    }
  }
  function clear() {
    generation++;
    resetGuataSessionId();
    update(initial);
    try { sessionStorage.removeItem(KEY); } catch { /* No persistence available. */ }
  }
  function resume(messages: GuataPendingMessage[]) {
    if (!messages.length || state.loading) return;
    generation++;
    update({ ...initial, messages: messages.slice(-40).map(message => ({
      id: crypto.randomUUID(), text: message.text, isUser: message.isUser,
      timestamp: message.timestamp ? new Date(message.timestamp) : new Date(),
    })) });
  }
  return { ...snapshot, send, clear, resume };
}
