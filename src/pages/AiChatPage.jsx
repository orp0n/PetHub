import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';

const QUICK_PROMPTS = [
  'How often should I vaccinate?',
  'My cat keeps scratching',
  'What should I feed a puppy?',
  'How do I adopt?',
];

export default function AiChatPage() {
  const { user, toast } = usePetHub();
  const boxRef = useRef(null);
  const replyTimerRef = useRef(null);

  const [messages, setMessages] = useState([
    {
      who: 'bot',
      text: `Hi ${user.name.split(' ')[0]} — I am PetHub's pet care assistant. Ask me anything about feeding, vaccination, scratching, training or adopting.`,
      at: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    if (boxRef.current) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight;
    }
  }, [messages, typing]);

  const send = async (text) => {
    if (!text.trim()) return;
    const userMsg = { who: 'me', text, at: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);

    try {
      const res = await api.post('/care/chat', { text, userName: user.name });
      replyTimerRef.current = setTimeout(() => {
        setTyping(false);
        setMessages((prev) => [...prev, res.data.botMsg]);
      }, 600);
    } catch (err) {
      setTyping(false);
      toast(getApiError(err, 'Failed to get reply.'));
    }
  };

  const handleSubmitInput = () => {
    const val = input;
    setInput('');
    send(val);
  };

  return (
    <InnerLayout activeNav="care" pageClass="ai-chat-page" title="Pet care assistant — PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>Pet care assistant</h1>
            <p>Everyday questions about feeding, health and training — answered instantly.</p>
          </div>
          <Link className="btn btn-ghost" to="/scratch-check">
            Scratch check
          </Link>
        </div>

        <div className="chatwrap">
          <section className="chat glass">
            <div className="chead">
              <span className="bot">AI</span>
              <div>
                <b>PetHub AI</b>
                <span>Online · answers in a second</span>
              </div>
            </div>

            <div className="msgs" id="msgs" ref={boxRef}>
              {messages.map((m, idx) => (
                <div className={`msg ${m.who}`} key={idx}>
                  {m.text}
                  {m.who === 'bot' && <small>PetHub AI · not a vet</small>}
                </div>
              ))}
              {typing && (
                <div className="msg bot typing">
                  <i></i>
                  <i></i>
                  <i></i>
                </div>
              )}
            </div>

            <div className="quick">
              {QUICK_PROMPTS.map((q) => (
                <button key={q} type="button" onClick={() => send(q)}>
                  {q}
                </button>
              ))}
            </div>

            <div className="cinput">
              <input
                id="input"
                placeholder="Ask about your pet…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSubmitInput();
                }}
              />
              <button
                type="button"
                className="btn btn-primary"
                id="send"
                onClick={handleSubmitInput}
              >
                Send
              </button>
            </div>
          </section>

          <aside className="side glass">
            <h3>Good to know</h3>
            <p>The assistant answers from general pet care guidance. It cannot examine your pet.</p>
            <ul>
              <li>
                Red flags — bleeding, breathing trouble, repeated vomiting, seizures — go to a vet
                immediately.
              </li>
              <li>Use the Vets page to find a clinic with a phone number.</li>
              <li>Your chat is saved on this device only.</li>
            </ul>
          </aside>
        </div>
      </div>
    </InnerLayout>
  );
}
