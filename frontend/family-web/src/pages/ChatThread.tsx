import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePolling } from '../hooks/usePolling';
import { useAction } from '../hooks/useAsync';
import { getChatConversation, sendChatMessage } from '../lib/endpoints';
import { formatDateTime, formatTime } from '../lib/format';
import type { ChatThread as ChatThreadData } from '../lib/types';
import { ErrorNote, Loading } from '../components/Feedback';
import { IconArrowLeft, IconSend, IconSpinner, IconUser } from '../components/Icons';

/**
 * A single support conversation. Messages poll at 3s (same cadence as live
 * booking tracking); the composer sends and then refetches immediately so the
 * family sees their own message land without waiting for the next poll.
 */
export function ChatThread() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data, error, loading, refetch } = usePolling<ChatThreadData>(
    () => getChatConversation(id),
    3000,
    { enabled: !!id },
  );

  const messageCount = data?.messages.length ?? 0;

  // Keep the newest message in view as the thread grows.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messageCount]);

  const send = useAction(async () => {
    const body = draft.trim();
    if (!body) return;
    await sendChatMessage(id, body);
    setDraft('');
    await refetch();
  });

  if (loading && !data) {
    return (
      <div className="page-narrow">
        <Loading label="Loading conversation" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="page-narrow stack stack-md">
        <ErrorNote error={error} onRetry={refetch} />
        <button className="btn btn-secondary" onClick={() => navigate('/chat')}>
          Back to messages
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { conversation, messages } = data;

  return (
    <div className="page-narrow stack stack-md">
      <button
        className="btn btn-ghost btn-sm"
        style={{ alignSelf: 'flex-start' }}
        onClick={() => navigate('/chat')}
      >
        <IconArrowLeft size={15} />
        Messages
      </button>

      {/* --- header: who this thread is about --- */}
      <div className="card row" style={{ gap: 13 }}>
        <span
          style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--primary-soft) 0%, var(--bg-sunken) 100%)',
            color: 'var(--primary)',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <IconUser size={22} />
        </span>
        <div className="stack" style={{ gap: 2, minWidth: 0 }}>
          <span className="strong" style={{ fontSize: '1.05rem' }}>
            {conversation.care_recipient_name ?? 'Care recipient'}
          </span>
          <span className="small muted">
            Support chat · about {conversation.caretaker_name ?? 'your caretaker'}
          </span>
        </div>
      </div>

      {/* --- messages --- */}
      <div className="stack stack-sm" style={{ minHeight: 200 }}>
        {messages.length === 0 ? (
          <p className="small faint" style={{ textAlign: 'center', padding: '24px 0' }}>
            Send your first message and our team will get back to you here.
          </p>
        ) : (
          messages.map((m) => <Bubble key={m.id} own={m.sender_role === 'family'} body={m.body} at={m.created_at} />)
        )}
        <div ref={bottomRef} />
      </div>

      {/* --- composer --- */}
      <div className="card stack stack-sm" style={{ position: 'sticky', bottom: 16 }}>
        <ErrorNote error={send.error} />
        <textarea
          className="input"
          placeholder="Write a message to our team…"
          value={draft}
          rows={2}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void send.run();
            }
          }}
        />
        <div className="row-between">
          <span className="tiny faint">Enter to send · Shift+Enter for a new line</span>
          <button
            className="btn"
            disabled={send.pending || !draft.trim()}
            onClick={() => void send.run()}
          >
            {send.pending ? <IconSpinner size={16} /> : <IconSend size={16} />}
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

function Bubble({ own, body, at }: { own: boolean; body: string; at: string }) {
  return (
    <div
      className="fade-in"
      style={{ display: 'flex', justifyContent: own ? 'flex-end' : 'flex-start' }}
    >
      <div
        className="stack"
        style={{
          gap: 3,
          maxWidth: '80%',
          padding: '10px 13px',
          borderRadius: 'var(--radius-lg)',
          borderBottomRightRadius: own ? 4 : 'var(--radius-lg)',
          borderBottomLeftRadius: own ? 'var(--radius-lg)' : 4,
          background: own ? 'var(--primary)' : 'var(--bg-sunken)',
          color: own ? '#fff' : 'var(--text)',
        }}
      >
        <span className="small" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {body}
        </span>
        <span
          className="tiny"
          style={{ alignSelf: 'flex-end', opacity: 0.7 }}
          title={formatDateTime(at)}
        >
          {formatTime(at)}
        </span>
      </div>
    </div>
  );
}
