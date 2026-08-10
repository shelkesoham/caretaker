import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePolling } from '../hooks/usePolling';
import { useAsync, useAction } from '../hooks/useAsync';
import {
  listChatConversations,
  listCareRecipients,
  listChatCaretakers,
  startChatConversation,
} from '../lib/endpoints';
import { formatRelative } from '../lib/format';
import type {
  ChatCaretakerOption,
  ChatConversationSummary,
  CareRecipient,
} from '../lib/types';
import { ErrorNote, Loading, EmptyState } from '../components/Feedback';
import { IconMessage, IconPlus, IconArrowLeft, IconUser, IconSpinner } from '../components/Icons';

/**
 * The family's support inbox: a list of their conversations with admin, plus a
 * "new message" flow that picks a care recipient and then the caretaker the
 * concern is about. Polls at 5s so admin replies land without a manual refresh.
 */
export function Chat() {
  const navigate = useNavigate();
  const [composing, setComposing] = useState(false);

  const {
    data: conversations,
    error,
    loading,
    refetch,
  } = usePolling<ChatConversationSummary[]>(() => listChatConversations(), 5000);

  return (
    <div className="page-narrow stack stack-md">
      <div className="row-between row-wrap">
        <div className="stack" style={{ gap: 2 }}>
          <h1>Support</h1>
          <p className="muted small">Message our team about a caretaker or a visit.</p>
        </div>
        {!composing && (
          <button className="btn" onClick={() => setComposing(true)}>
            <IconPlus size={16} />
            New message
          </button>
        )}
      </div>

      {composing ? (
        <NewConversation
          onCancel={() => setComposing(false)}
          onStarted={(id) => {
            setComposing(false);
            navigate(`/chat/${id}`);
          }}
        />
      ) : (
        <>
          {error && !conversations && <ErrorNote error={error} onRetry={refetch} />}
          {loading && !conversations && <Loading label="Loading messages" />}

          {conversations && conversations.length === 0 && (
            <div className="card">
              <EmptyState
                icon={<IconMessage size={28} />}
                title="No messages yet"
                description="Have a concern about a caretaker? Start a message and our team will respond here."
                action={
                  <button className="btn" onClick={() => setComposing(true)}>
                    <IconPlus size={16} />
                    New message
                  </button>
                }
              />
            </div>
          )}

          {conversations && conversations.length > 0 && (
            <div className="stack stack-sm">
              {conversations.map((c) => (
                <ConversationRow key={c.id} conversation={c} onOpen={() => navigate(`/chat/${c.id}`)} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ConversationRow({
  conversation: c,
  onOpen,
}: {
  conversation: ChatConversationSummary;
  onOpen: () => void;
}) {
  const preview = c.last_message_body
    ? `${c.last_message_sender_role === 'admin' ? 'Admin: ' : 'You: '}${c.last_message_body}`
    : 'No messages yet';

  return (
    <button className="card card-lift row" onClick={onOpen} style={{ gap: 13, textAlign: 'left', width: '100%' }}>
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
        <IconMessage size={20} />
      </span>

      <div className="stack" style={{ gap: 3, minWidth: 0, flex: 1 }}>
        <span className="row-between" style={{ gap: 8 }}>
          <span className="strong" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {c.care_recipient_name ?? 'Care recipient'}
          </span>
          <span className="tiny faint" style={{ flexShrink: 0 }}>
            {c.last_message_at ? formatRelative(c.last_message_at) : ''}
          </span>
        </span>

        <span className="tiny muted">
          About caretaker: {c.caretaker_name ?? '—'}
        </span>

        <span
          className="small muted"
          style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
        >
          {preview}
        </span>
      </div>

      {c.unread_count > 0 && (
        <span className="badge badge-primary" style={{ flexShrink: 0 }}>
          {c.unread_count}
        </span>
      )}
    </button>
  );
}

/** Two-step composer: choose the recipient, then the caretaker the concern is about. */
function NewConversation({
  onCancel,
  onStarted,
}: {
  onCancel: () => void;
  onStarted: (conversationId: string) => void;
}) {
  const [recipient, setRecipient] = useState<CareRecipient | null>(null);

  const { data: recipients, error, loading } = useAsync<CareRecipient[]>(() => listCareRecipients(), []);

  return (
    <div className="card stack stack-md">
      <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={onCancel}>
        <IconArrowLeft size={15} />
        Back to messages
      </button>

      {!recipient ? (
        <div className="stack stack-sm">
          <span className="section-title">Who is this about?</span>
          {error && <ErrorNote error={error} />}
          {loading && <Loading label="Loading your people" />}
          {recipients && recipients.length === 0 && (
            <p className="small muted">
              You haven't added anyone to care for yet, so there's nothing to message about.
            </p>
          )}
          {recipients?.map((r) => (
            <button
              key={r.id}
              className="card card-lift row"
              onClick={() => setRecipient(r)}
              style={{ gap: 12, textAlign: 'left', width: '100%' }}
            >
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: 'var(--primary-soft)',
                  color: 'var(--primary)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <IconUser size={18} />
              </span>
              <span className="strong">{r.full_name}</span>
            </button>
          ))}
        </div>
      ) : (
        <PickCaretaker recipient={recipient} onBack={() => setRecipient(null)} onStarted={onStarted} />
      )}
    </div>
  );
}

function PickCaretaker({
  recipient,
  onBack,
  onStarted,
}: {
  recipient: CareRecipient;
  onBack: () => void;
  onStarted: (conversationId: string) => void;
}) {
  const { data: caretakers, error, loading } = useAsync<ChatCaretakerOption[]>(
    () => listChatCaretakers(recipient.id),
    [recipient.id],
  );

  const start = useAction(async (caretakerId: string) => {
    const conversation = await startChatConversation({
      care_recipient_id: recipient.id,
      caretaker_id: caretakerId,
    });
    onStarted(conversation.id);
  });

  return (
    <div className="stack stack-sm">
      <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={onBack}>
        <IconArrowLeft size={15} />
        Choose someone else
      </button>

      <span className="section-title">
        Which caretaker is your message about?
      </span>
      <p className="tiny muted">For {recipient.full_name}</p>

      {error && <ErrorNote error={error} />}
      {start.error && <ErrorNote error={start.error} />}
      {loading && <Loading label="Loading caretakers" />}

      {caretakers && caretakers.length === 0 && (
        <p className="small muted">
          No caretaker has completed a visit for {recipient.full_name} yet, so there's no one to
          raise a concern about.
        </p>
      )}

      {caretakers?.map((ct) => (
        <button
          key={ct.caretaker_id}
          className="card card-lift row"
          disabled={start.pending}
          onClick={() => void start.run(ct.caretaker_id)}
          style={{ gap: 12, textAlign: 'left', width: '100%' }}
        >
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: 'var(--bg-sunken)',
              color: 'var(--primary)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <IconUser size={18} />
          </span>
          <div className="stack" style={{ gap: 1, minWidth: 0, flex: 1 }}>
            <span className="strong">{ct.caretaker_name ?? 'Caretaker'}</span>
            {ct.last_booking_at && (
              <span className="tiny faint">Last visit {formatRelative(ct.last_booking_at)}</span>
            )}
          </div>
          {start.pending && <IconSpinner size={16} />}
        </button>
      ))}
    </div>
  );
}
