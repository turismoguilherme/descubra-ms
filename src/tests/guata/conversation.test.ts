import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';

const invoke = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }));
vi.mock('@/utils/guataSession', () => ({
  getGuataSessionId: () => 'sessao-teste', resetGuataSessionId: () => undefined,
}));
import { useGuataConversation } from '../../hooks/useGuataConversation';

describe('Shared Guatá Channel conversation', () => {
  beforeEach(() => { invoke.mockReset(); sessionStorage.clear(); });

  it('shares the protected channel response and history between views in this tab', async () => {
    const first = renderHook(() => useGuataConversation());
    const second = renderHook(() => useGuataConversation());
    act(() => first.result.current.clear());
    invoke.mockResolvedValue({ data: { reply: 'Bonito tem atrações naturais.', lead: { destination: 'Bonito' }, stage: 'informacional' }, error: null });
    await act(async () => { await first.result.current.send('O que fazer em Bonito?', '/descubrams'); });
    expect(second.result.current.messages.map(m => m.text)).toEqual(['O que fazer em Bonito?', 'Bonito tem atrações naturais.']);
    await act(async () => { await second.result.current.send('Duas pessoas', '/descubrams/guata'); });
    expect(invoke.mock.calls[1]).toEqual(['guata-channel-chat', { body: {
      sessionId: 'sessao-teste', message: 'Duas pessoas', pageContext: '/descubrams/guata',
      history: [{ role: 'user', content: 'O que fazer em Bonito?' }, { role: 'assistant', content: 'Bonito tem atrações naturais.' }],
      lead: { destination: 'Bonito' },
    } }]);
    expect(sessionStorage.getItem('guata_channel_conversation')).toContain('Bonito');
    expect(localStorage.getItem('guata_channel_conversation')).toBeNull();
    act(() => second.result.current.clear());
    expect(first.result.current.messages).toHaveLength(0);
  });

  it('uses the same channel for the totem and preserves its WhatsApp CTA', async () => {
    const hook = renderHook(() => useGuataConversation());
    act(() => hook.result.current.clear());
    const whatsappCta = { url: 'https://wa.me/5567999999999', label: 'Continuar no WhatsApp' };
    invoke.mockResolvedValue({ data: { reply: 'Vamos continuar?', whatsappCta }, error: null });
    await act(async () => { await hook.result.current.send('Quero uma viagem', '/descubrams/chatguata', { totem: true }); });
    expect(invoke.mock.calls[0][1].body.pageContext).toBe('/chatguata');
    expect(hook.result.current.response?.whatsappCta).toEqual(whatsappCta);
  });

  it('does not restore a late response after starting a new conversation', async () => {
    let finish: (value: unknown) => void = () => undefined;
    invoke.mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const hook = renderHook(() => useGuataConversation());
    act(() => hook.result.current.clear());
    let pending: Promise<void> | undefined;
    act(() => { pending = hook.result.current.send('Bonito', '/descubrams'); });
    expect(hook.result.current.loading).toBe(true);
    act(() => hook.result.current.clear());
    await act(async () => { finish({ data: { reply: 'Resposta antiga' }, error: null }); await pending; });
    expect(hook.result.current.messages).toEqual([]);
  });

  it('shows a recoverable failure without fabricating an answer', async () => {
    const hook = renderHook(() => useGuataConversation());
    act(() => hook.result.current.clear());
    invoke.mockResolvedValue({ data: null, error: { context: { status: 429 } } });
    await act(async () => { await hook.result.current.send('Bonito', '/descubrams'); });
    expect(hook.result.current.error).toContain('Aguarde');
    expect(hook.result.current.messages.filter(m => !m.isUser)).toEqual([]);
    expect(hook.result.current.loading).toBe(false);
  });
});