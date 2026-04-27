import React, { useState, useEffect, useRef } from 'react';
import { aiAPI } from '../services/api';
import toast from 'react-hot-toast';
import { Mic, MicOff, Send, Volume2 } from 'lucide-react';

export default function MagicMic() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [command, setCommand] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setSupported(false);
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'hi-IN';

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }
      setTranscript(finalTranscript || interimTranscript);
      if (finalTranscript) setCommand(finalTranscript);
    };

    recognition.onend = () => setIsListening(false);
    recognition.onerror = (e) => {
      console.error('Speech error:', e);
      setIsListening(false);
      toast.error('Microphone error. Please try again.');
    };

    recognitionRef.current = recognition;
  }, []);

  const toggleListening = () => {
    if (!supported) { toast.error('Speech recognition not supported in this browser. Use Chrome.'); return; }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      recognitionRef.current.start();
      setIsListening(true);
      toast.success('Listening... speak now!');
    }
  };

  const processCommand = async (cmd) => {
    const finalCmd = cmd || command;
    if (!finalCmd.trim()) { toast.error('Please enter or speak a command.'); return; }
    setLoading(true);
    setResult(null);
    try {
      const res = await aiAPI.processCommand(finalCmd);
      setResult(res.data);
      setHistory(prev => [{ command: finalCmd, result: res.data, time: new Date() }, ...prev.slice(0, 9)]);
      toast.success(`${res.data.intent} processed successfully!`);
      setCommand('');
      setTranscript('');
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'AI processing failed.';
      toast.error(errorMsg);
      if (errorMsg.includes('quota') || errorMsg.includes('429')) {
        toast.error('Gemini API quota exceeded. Try again tomorrow or use a new API key.', { duration: 5000 });
      }
    } finally {
      setLoading(false);
    }
  };

  const examples = [
    'Add 20 packets of Maggi Noodles at 14 rupees each',
    'Sell 2 Amul Milk and 3 Parle-G to Rajesh, cash payment',
    '5 kg aata 280 rupay mein add karo',
    'Create a poster for 20% off on dairy products this weekend',
    'Sell 1 Aashirvaad Atta to Priya, UPI payment'
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Magic Mic</h1>
          <p style={{ color: '#888', fontSize: 14, marginTop: 4 }}>
            Speak or type in Hindi/English to manage your shop
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16 }}>
        <div>
          <div className="card" style={{ marginBottom: 16, textAlign: 'center', padding: '2rem' }}>
            <button onClick={toggleListening}
              style={{
                width: 90, height: 90, borderRadius: '50%', border: 'none',
                background: isListening ? '#E24B4A' : '#1D9E75',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 16px', cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: isListening ? '0 0 0 12px rgba(226,75,74,0.15)' : 'none'
              }}>
              {isListening
                ? <MicOff size={36} color="white" />
                : <Mic size={36} color="white" />}
            </button>

            <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 8, color: isListening ? '#E24B4A' : '#1a1a1a' }}>
              {isListening ? 'Listening...' : 'Tap to speak'}
            </div>

            {transcript && (
              <div style={{
                background: '#f9f9f9', borderRadius: 10, padding: '10px 16px',
                fontSize: 14, color: '#444', marginBottom: 12, fontStyle: 'italic'
              }}>
                "{transcript}"
              </div>
            )}

            {!supported && (
              <div style={{ background: '#FCEBEB', borderRadius: 10, padding: 12, marginBottom: 12 }}>
                <p style={{ fontSize: 13, color: '#E24B4A' }}>
                  Voice not supported. Please use Chrome browser. You can still type commands below.
                </p>
              </div>
            )}
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 13, fontWeight: 500, display: 'block', marginBottom: 8 }}>
              Type or edit your command
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                placeholder="e.g. Sell 2 Amul Milk to Rajesh, cash mein..."
                value={command}
                onChange={e => setCommand(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && processCommand()}
                style={{ flex: 1 }}
              />
              <button className="btn btn-primary" onClick={() => processCommand()} disabled={loading}
                style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                <Send size={15} /> {loading ? 'Processing...' : 'Send'}
              </button>
            </div>
          </div>

          {result && (
            <div className="card" style={{ marginBottom: 16, border: '1px solid #9FE1CB', background: '#f0fdf8' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <span style={{ background: '#1D9E75', color: 'white', padding: '2px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500 }}>
                  {result.intent}
                </span>
                <span style={{ fontSize: 14, fontWeight: 500, color: '#0F6E56' }}>{result.message}</span>
              </div>

              {result.intent === 'BILL' && result.bill && (
                <div>
                  <div style={{ fontSize: 13, color: '#555', marginBottom: 8 }}>
                    Customer: <strong>{result.bill.customer_name}</strong> | Mode: <strong>{result.bill.payment_mode}</strong>
                  </div>
                  <table>
                    <thead>
                      <tr>
                        <th>Item</th><th>Qty</th><th>Price</th><th>Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.bill.items?.map((item, i) => (
                        <tr key={i}>
                          <td style={{ fontSize: 13 }}>{item.product_name}</td>
                          <td>{item.quantity}</td>
                          <td>₹{item.price}</td>
                          <td style={{ fontWeight: 500 }}>₹{item.subtotal}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end', gap: 20, fontSize: 14 }}>
                    <span>GST: ₹{result.bill.gst_amount}</span>
                    <strong>Total: ₹{result.bill.total_amount}</strong>
                  </div>
                </div>
              )}

              {result.intent === 'ADD' && (
                <div style={{ fontSize: 13, color: '#555' }}>
                  Action: <strong>{result.action}</strong> |
                  Product: <strong>{result.data?.name}</strong> |
                  Price: <strong>₹{result.data?.price}</strong> |
                  Qty: <strong>{result.data?.stock_quantity}</strong>
                </div>
              )}

              {result.intent === 'POSTER' && result.poster && (
                <div style={{ background: 'white', borderRadius: 10, padding: 16, border: '1px solid #e0e0e0' }}>
                  <div style={{ fontSize: 20, fontWeight: 600, marginBottom: 6 }}>{result.poster.headline}</div>
                  <div style={{ fontSize: 14, color: '#555', marginBottom: 8 }}>{result.poster.subheadline}</div>
                  <div style={{ fontSize: 13, color: '#1D9E75', marginBottom: 8 }}>{result.poster.offer_text}</div>
                  <div style={{ fontSize: 12, color: '#888' }}>{result.poster.footer}</div>
                </div>
              )}
            </div>
          )}

          {history.length > 0 && (
            <div className="card">
              <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 12 }}>Command history</h3>
              {history.map((h, i) => (
                <div key={i} style={{ padding: '10px 0', borderBottom: '1px solid #f0f0f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ background: '#E1F5EE', color: '#0F6E56', padding: '1px 8px', borderRadius: 20, fontSize: 11 }}>{h.result.intent}</span>
                    <span style={{ fontSize: 11, color: '#888' }}>{h.time.toLocaleTimeString('en-IN')}</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#444', fontStyle: 'italic' }}>"{h.command}"</div>
                  <div style={{ fontSize: 12, color: '#1D9E75', marginTop: 2 }}>{h.result.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Volume2 size={16} color="#1D9E75" />
              <h3 style={{ fontSize: 15, fontWeight: 500 }}>Example commands</h3>
            </div>
            <p style={{ fontSize: 12, color: '#888', marginBottom: 12 }}>Click any example to try it</p>
            {examples.map((ex, i) => (
              <button key={i} onClick={() => { setCommand(ex); processCommand(ex); }}
                style={{
                  width: '100%', textAlign: 'left', background: '#f9f9f9',
                  border: '1px solid #e0e0e0', borderRadius: 8, padding: '10px 12px',
                  marginBottom: 8, cursor: 'pointer', fontSize: 13, color: '#444',
                  transition: 'all 0.15s'
                }}
                onMouseOver={e => { e.currentTarget.style.borderColor = '#1D9E75'; e.currentTarget.style.background = '#E1F5EE'; }}
                onMouseOut={e => { e.currentTarget.style.borderColor = '#e0e0e0'; e.currentTarget.style.background = '#f9f9f9'; }}>
                "{ex}"
              </button>
            ))}

            <div style={{ marginTop: 16, padding: 12, background: '#FAEEDA', borderRadius: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: '#633806', marginBottom: 6 }}>Supported intents</div>
              <div style={{ fontSize: 12, color: '#854F0B' }}>
                <div style={{ marginBottom: 4 }}><strong>ADD</strong> — Add products to inventory</div>
                <div style={{ marginBottom: 4 }}><strong>BILL</strong> — Generate bills & sell items</div>
                <div><strong>POSTER</strong> — Create promotional posters</div>
              </div>
            </div>

            <div style={{ marginTop: 12, padding: 12, background: '#E6F1FB', borderRadius: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: '#0C447C', marginBottom: 4 }}>Languages supported</div>
              <div style={{ fontSize: 12, color: '#185FA5' }}>Hindi, English, and Hinglish mix</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}