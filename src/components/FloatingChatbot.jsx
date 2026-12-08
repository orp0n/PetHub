import { useEffect, useRef, useState } from 'react';
import api, { getApiError } from '../api/client';
import { usePetHub } from '../context/PetHubContext';
import MarkdownLite from './MarkdownLite';

const WELCOME =
  "Hey! This is Cocoa, your PetHub AI assistant. How can I help you and your pet today?";

const QUICK_PROMPTS = [
  'How often should I vaccinate my pet?',
  'My cat keeps scratching. What should I do?',
  'What should I feed my puppy?',
  'How can I take care of a newly adopted pet?',
];

export default function FloatingChatbot() {
  const { user, toast } = usePetHub();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ who: 'bot', text: WELCOME, at: Date.now() }]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const boxRef = useRef(null);
  const replyTimerRef = useRef(null);

  const firstName = user?.name ? user.name.split(' ')[0] : 'there';

  useEffect(() => {
    if (!open) return;
    let active = true;
    api
      .get('/care/chat')
      .then((res) => {
        if (active && Array.isArray(res.data?.history) && res.data.history.length) {
          setMessages(res.data.history);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      clearTimeout(replyTimerRef.current);
    };
  }, [open]);

  useEffect(() => {
    if (boxRef.current) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  const send = async (text) => {
    if (!text.trim() || typing) return;
    setShowSuggestions(false);
    const userMsg = { who: 'me', text, at: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);

    try {
      const res = await api.post('/care/chat', { text, userName: user?.name || 'Friend' });
      replyTimerRef.current = setTimeout(() => {
        setTyping(false);
        setMessages((prev) => [...prev, res.data.botMsg]);
      }, 500);
    } catch (err) {
      setTyping(false);
      toast(getApiError(err, 'Failed to get reply.'));
    }
  };

  const clearChat = async () => {
    clearTimeout(replyTimerRef.current);
    setTyping(false);
    setMessages([{ who: 'bot', text: WELCOME, at: Date.now() }]);
    try {
      await api.delete('/care/chat');
    } catch {
      // local reset is enough even if the server call fails
    }
  };

  const handleSubmit = () => {
    const val = input;
    setInput('');
    send(val);
  };

  return (
    <div className="cocoa-fab">
      {open && (
        <div className="cocoa-window" role="dialog" aria-label="Cocoa AI chat">
          <div className="cocoa-head">
            <span className="cocoa-avatar">AI</span>
            <div style={{ flex: 1 }}>
              <b>Cocoa AI</b>
              <span className="cocoa-status">
                <i></i> Online
              </span>
            </div>
            <button
              type="button"
              className="cocoa-iconbtn"
              aria-label="Clear chat"
              title="Clear chat"
              onClick={clearChat}
            >
              ⟳
            </button>
            <button
              type="button"
              className="cocoa-iconbtn"
              aria-label="Close chat"
              title="Close"
              onClick={() => setOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="cocoa-body" ref={boxRef}>
            {messages.map((m, idx) => (
              <div className={`cocoa-msg ${m.who}`} key={idx}>
                {m.who === 'bot' ? <MarkdownLite text={m.text} /> : m.text}
              </div>
            ))}
            {typing && (
              <div className="cocoa-msg bot cocoa-typing">
                <i></i>
                <i></i>
                <i></i>
              </div>
            )}
          </div>

          <div className={`cocoa-quick${showSuggestions ? ' open' : ''}`}>
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                tabIndex={showSuggestions ? 0 : -1}
                onClick={() => send(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <div className="cocoa-input">
            <input
              placeholder={`Ask about your pet, ${firstName}…`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmit();
              }}
            />
            <button type="button" className="btn btn-primary cocoa-send" onClick={handleSubmit}>
              Send
            </button>
          </div>

          <button
            type="button"
            className="cocoa-suggest-toggle"
            aria-expanded={showSuggestions}
            onClick={() => setShowSuggestions((s) => !s)}
          >
            Suggested questions
            <span className={showSuggestions ? 'caret up' : 'caret'}></span>
          </button>

          <p className="cocoa-disclaimer">
            Cocoa AI provides general pet care information and is not a replacement for a
            veterinarian.
          </p>
        </div>
      )}

      <button
        type="button"
        className="cocoa-fab-btn"
        aria-label={open ? 'Close Cocoa AI' : 'Open Cocoa AI'}
        onClick={() => setOpen((o) => !o)}
      >
        <img src="/logos/cat-paw-logo.png" alt="Cocoa AI" />
      </button>
    </div>
  );
}