import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Send, 
  Sparkles, 
  FileText, 
  Trash2, 
  Plus, 
  Check, 
  HelpCircle,
  AlertCircle,
  RefreshCw,
  Search,
  CheckCircle2
} from 'lucide-react';
import { showToast } from '../components/Toast';
import { 
  sendMessageStart, 
  sendMessageSuccess, 
  sendMessageFailure, 
  updateExtractedField, 
  resetChat,
  addManualMessage
} from '../store/slices/chatSlice';
import { 
  updateFormField, 
  setFormData, 
  clearForm,
  saveFormStart,
  saveFormSuccess,
  saveFormFailure
} from '../store/slices/formSlice';

export default function LogInteraction() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const token = localStorage.getItem('token');
  const config = { headers: { Authorization: `Bearer ${token}` } };

  const [activeTab, setActiveTab] = useState('form'); // 'form' or 'ai'

  // Form states from Redux
  const { formData, loading: formSaving, success: formSaved } = useSelector(state => state.form);

  // AI Chat states from Redux
  const { 
    messages, 
    extractedFields, 
    confidenceScores, 
    missingFields, 
    isComplete, 
    loading: chatProcessing 
  } = useSelector(state => state.chat);

  // List of doctors for structured form autocomplete lookup
  const [hcpList, setHcpList] = useState([]);
  const [showHcpDropdown, setShowHcpDropdown] = useState(false);
  const [hcpSearchVal, setHcpSearchVal] = useState('');
  
  // Chat input
  const [chatInput, setChatInput] = useState('');
  const chatBottomRef = useRef(null);

  // Fetch doctors list for selection dropdown
  useEffect(() => {
    const loadHcps = async () => {
      try {
        const res = await axios.get('http://localhost:8000/hcp', config);
        setHcpList(res.data);
      } catch (err) {
        console.error('Error fetching doctors list', err);
      }
    };
    loadHcps();
  }, [token]);

  // Scroll chat to bottom on new messages
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, chatProcessing]);

  // --- STRUCTURED FORM ACTIONS ---

  const handleFormChange = (field, value) => {
    dispatch(updateFormField({ field, value }));
  };

  const handleSelectHcp = (hcp) => {
    dispatch(setFormData({
      hcp_id: hcp.id,
      doctor_name: hcp.doctor_name,
      hospital: hcp.hospital
    }));
    setHcpSearchVal(hcp.doctor_name);
    setShowHcpDropdown(false);
  };

  const handleClearForm = () => {
    dispatch(clearForm());
    setHcpSearchVal('');
  };

  const handleSaveForm = async (e) => {
    e.preventDefault();
    if (!formData.doctor_name || !formData.hospital || !formData.meeting_date || !formData.discussion_summary || !formData.feedback) {
      showToast('Please fill out all required fields marked with *', 'error');
      return;
    }

    dispatch(saveFormStart());
    try {
      await axios.post('http://localhost:8000/interaction', {
        hcp_id: formData.hcp_id ? parseInt(formData.hcp_id) : null,
        doctor_name: formData.doctor_name,
        hospital: formData.hospital,
        meeting_date: formData.meeting_date,
        products: formData.products || 'General Discuss',
        discussion_summary: formData.discussion_summary,
        feedback: formData.feedback,
        sample_requested: formData.sample_requested,
        followup_date: formData.followup_date || null,
        notes: formData.notes || null
      }, config);

      dispatch(saveFormSuccess());
      showToast('Interaction successfully recorded in database!');
      setHcpSearchVal('');
      navigate('/history');
    } catch (err) {
      const errMsg = err.response?.data?.detail || 'Error saving interaction report.';
      dispatch(saveFormFailure(errMsg));
      showToast(errMsg, 'error');
    }
  };

  // --- AI CONVERSATION ACTIONS ---

  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || chatProcessing) return;

    const userMsgText = chatInput.trim();
    setChatInput('');
    
    // Add user message to state
    dispatch(sendMessageStart());
    dispatch(addManualMessage({ role: 'user', content: userMsgText }));

    try {
      // Setup payload including chat history and extraction state
      const chatHistory = messages.map(m => ({ role: m.role, content: m.content }));
      
      const payload = {
        message: userMsgText,
        chat_history: chatHistory,
        extracted_so_far: {
          fields: extractedFields,
          confidence_scores: confidenceScores
        }
      };

      const res = await axios.post('http://localhost:8000/chat', payload, config);
      
      // Update Redux state with AI reply and newly extracted parameters
      dispatch(sendMessageSuccess({
        newMessage: { role: 'user', content: userMsgText },
        reply: res.data.reply,
        extracted_fields: res.data.extracted_fields,
        missing_fields: res.data.missing_fields,
        is_complete: res.data.is_complete
      }));

    } catch (err) {
      const errMsg = err.response?.data?.detail || 'Error communicating with AI agent.';
      dispatch(sendMessageFailure(errMsg));
      showToast(errMsg, 'error');
    }
  };

  const handleSaveExtractedFields = async () => {
    if (missingFields.length > 0) {
      showToast(`Cannot save yet. Missing required details: ${missingFields.map(f => f.replace('_', ' ')).join(', ')}`, 'error');
      return;
    }

    dispatch(saveFormStart());
    try {
      await axios.post('http://localhost:8000/interaction', {
        doctor_name: extractedFields.doctor_name,
        hospital: extractedFields.hospital,
        meeting_date: extractedFields.meeting_date,
        products: Array.isArray(extractedFields.products) ? extractedFields.products.join(', ') : extractedFields.products,
        discussion_summary: extractedFields.discussion_summary,
        feedback: extractedFields.feedback,
        sample_requested: extractedFields.sample_requested,
        followup_date: extractedFields.followup_date || null,
        notes: extractedFields.notes || null
      }, config);

      dispatch(saveFormSuccess());
      dispatch(resetChat());
      showToast('AI-extracted interaction saved and doctor updated!');
      navigate('/history');
    } catch (err) {
      showToast('Error saving AI interaction.', 'error');
    }
  };

  // Helper to color code confidence level
  const getConfidenceLevel = (val) => {
    if (val >= 0.8) return { label: 'High', color: '#10B981', bg: 'bg-emerald-500' };
    if (val >= 0.4) return { label: 'Mid', color: '#F59E0B', bg: 'bg-amber-500' };
    return { label: 'Low', color: '#EF4444', bg: 'bg-rose-500' };
  };

  const filteredHcpDropdown = hcpList.filter(hcp => 
    hcp.doctor_name.toLowerCase().includes(hcpSearchVal.toLowerCase()) ||
    hcp.hospital.toLowerCase().includes(hcpSearchVal.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div>
        <h1>Log Practitioner Interaction</h1>
        <p className="text-muted">Register details of your visit with medical professionals. Select a structured form or talk to the AI assistant.</p>
      </div>

      {/* Tabs Menu */}
      <div className="tabs-container">
        <div 
          className={`tab ${activeTab === 'form' ? 'active' : ''}`}
          onClick={() => setActiveTab('form')}
        >
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Structured Form
          </div>
        </div>
        <div 
          className={`tab ${activeTab === 'ai' ? 'active' : ''}`}
          onClick={() => setActiveTab('ai')}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            AI Conversational Assistant
          </div>
        </div>
      </div>

      {/* Tab 1: Structured Form */}
      {activeTab === 'form' && (
        <form onSubmit={handleSaveForm} className="card space-y-6" style={{ maxWidth: '800px' }}>
          <h2 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
            Structured Session Report
          </h2>

          <div className="grid grid-cols-2 gap-4">
            {/* Doctor Name Auto-complete Input */}
            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Doctor Name *</label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Type name to search or enter a new doctor..."
                  value={formData.doctor_name || hcpSearchVal}
                  onChange={(e) => {
                    handleFormChange('doctor_name', e.target.value);
                    setHcpSearchVal(e.target.value);
                    // Clear bound HCP ID if they change name manually
                    if (formData.hcp_id) handleFormChange('hcp_id', '');
                    setShowHcpDropdown(true);
                  }}
                  onFocus={() => setShowHcpDropdown(true)}
                  className="form-input"
                  required
                />
                <Search className="w-4 h-4" style={{ position: 'absolute', right: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              </div>
              
              {/* Autocomplete Dropdown list */}
              {showHcpDropdown && hcpSearchVal && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  width: '100%',
                  maxHeight: '200px',
                  overflowY: 'auto',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--border-color)',
                  borderRadius: '0.75rem',
                  boxShadow: 'var(--shadow-lg)',
                  zIndex: 20,
                  marginTop: '0.25rem'
                }}>
                  {filteredHcpDropdown.length > 0 ? (
                    filteredHcpDropdown.map((hcp) => (
                      <div
                        key={hcp.id}
                        onClick={() => handleSelectHcp(hcp)}
                        style={{
                          padding: '0.75rem 1rem',
                          cursor: 'pointer',
                          borderBottom: '1px solid #F1F5F9',
                          fontSize: '0.85rem'
                        }}
                        className="hover:bg-slate-50"
                      >
                        <span style={{ fontWeight: 700, color: '#1E293B' }}>{hcp.doctor_name}</span>
                        <span style={{ fontSize: '0.75rem', color: '#64748B', display: 'block' }}>
                          {hcp.hospital} ({hcp.specialization})
                        </span>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '0.75rem 1rem', fontSize: '0.8rem', color: '#64748B' }}>
                      No matches found. This doctor will be registered as a new HCP in the CRM database upon saving.
                    </div>
                  )}
                  <div
                    onClick={() => setShowHcpDropdown(false)}
                    style={{
                      padding: '0.5rem 1rem',
                      cursor: 'pointer',
                      textAlign: 'center',
                      backgroundColor: '#F8FAFC',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: 'var(--primary)'
                    }}
                  >
                    Close Dropdown
                  </div>
                </div>
              )}
            </div>

            {/* Hospital */}
            <div className="form-group">
              <label className="form-label">Hospital / Medical Center *</label>
              <input
                type="text"
                placeholder="e.g. Apollo Hospital"
                value={formData.hospital}
                onChange={(e) => handleFormChange('hospital', e.target.value)}
                className="form-input"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Meeting Date */}
            <div className="form-group">
              <label className="form-label">Meeting Date *</label>
              <input
                type="text"
                placeholder="e.g. Today, Yesterday, or 2026-07-08"
                value={formData.meeting_date}
                onChange={(e) => handleFormChange('meeting_date', e.target.value)}
                className="form-input"
                required
              />
            </div>

            {/* Product Discussed */}
            <div className="form-group">
              <label className="form-label">Products Discussed</label>
              <input
                type="text"
                placeholder="e.g. CardioPlus, NeuroB (comma-separated)"
                value={formData.products}
                onChange={(e) => handleFormChange('products', e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          {/* Discussion Summary */}
          <div className="form-group">
            <label className="form-label">Discussion Summary *</label>
            <textarea
              placeholder="Provide a detailed log of your interaction with the practitioner..."
              rows="4"
              value={formData.discussion_summary}
              onChange={(e) => handleFormChange('discussion_summary', e.target.value)}
              className="form-textarea"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Feedback */}
            <div className="form-group">
              <label className="form-label">HCP Feedback *</label>
              <input
                type="text"
                placeholder="e.g. Highly Interested, Requested data, Skeptical"
                value={formData.feedback}
                onChange={(e) => handleFormChange('feedback', e.target.value)}
                className="form-input"
                required
              />
            </div>

            {/* Follow-up Date */}
            <div className="form-group">
              <label className="form-label">Follow-up Date</label>
              <input
                type="text"
                placeholder="e.g. Next Tuesday, Next Friday, or 2026-07-15"
                value={formData.followup_date}
                onChange={(e) => handleFormChange('followup_date', e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          {/* Additional Notes */}
          <div className="form-group">
            <label className="form-label">Additional Notes / Action Items</label>
            <textarea
              placeholder="e.g. Bring kidney clinical sheets, dispatch starter packs"
              rows="2"
              value={formData.notes}
              onChange={(e) => handleFormChange('notes', e.target.value)}
              className="form-textarea"
            />
          </div>

          {/* Samples Checkbox */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="samples"
              checked={formData.sample_requested}
              onChange={(e) => handleFormChange('sample_requested', e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
            />
            <label htmlFor="samples" className="form-label" style={{ margin: 0, userSelect: 'none' }}>
              Practitioner Requested Sample Packs
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', marginTop: '2rem' }}>
            <button 
              type="button" 
              onClick={handleClearForm} 
              className="btn btn-outline"
              disabled={formSaving}
            >
              <Trash2 className="w-4 h-4" />
              Clear Fields
            </button>
            <button 
              type="submit" 
              className="btn btn-primary"
              disabled={formSaving}
            >
              {formSaving ? 'Saving...' : 'Save Interaction Log'}
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: AI Conversation */}
      {activeTab === 'ai' && (
        <div className="grid grid-cols-12 gap-6" style={{ alignItems: 'start' }}>
          {/* Chat Panel - Left */}
          <div className="chat-container" style={{ gridColumn: 'span 7' }}>
            <div className="chat-messages">
              {messages.map((msg, index) => (
                <div 
                  key={index}
                  className={`message-bubble ${msg.role === 'user' ? 'message-user' : 'message-assistant'}`}
                >
                  <p style={{ margin: 0 }}>{msg.content}</p>
                </div>
              ))}
              
              {/* Typing State Loader */}
              {chatProcessing && (
                <div className="message-bubble message-assistant">
                  <div className="typing-indicator">
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                    <div className="typing-dot" />
                  </div>
                </div>
              )}
              
              <div ref={chatBottomRef} />
            </div>

            {/* Chat form input */}
            <form onSubmit={handleSendChatMessage} className="chat-input-area">
              <input
                type="text"
                placeholder="Talk naturally, e.g., 'Met Dr. Ananya today at Max clinic...'"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="form-input"
                style={{ flex: 1 }}
                disabled={chatProcessing}
              />
              <button 
                type="submit" 
                className="btn btn-primary" 
                style={{ borderRadius: '0.75rem', padding: '0.75rem' }}
                disabled={chatProcessing || !chatInput.trim()}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Structured Fields live preview - Right */}
          <div className="extracted-preview" style={{ gridColumn: 'span 5' }}>
            <div className="flex items-center justify-between" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>AI Extracted Fields</h2>
              <button 
                onClick={() => dispatch(resetChat())}
                className="btn btn-outline"
                style={{ padding: '0.3rem 0.6rem', fontSize: '0.7rem' }}
              >
                <RefreshCw className="w-3 h-3" />
                Reset Agent
              </button>
            </div>

            {/* Fields List */}
            <div className="flex-1 space-y-4 overflow-y-auto" style={{ paddingRight: '0.25rem' }}>
              {[
                { label: 'Doctor Name *', field: 'doctor_name', placeholder: 'Not extracted yet', type: 'text' },
                { label: 'Hospital/Clinic *', field: 'hospital', placeholder: 'Not extracted yet', type: 'text' },
                { label: 'Meeting Date *', field: 'meeting_date', placeholder: 'Not extracted yet', type: 'text' },
                { label: 'Products discussed', field: 'products', placeholder: 'e.g. CardioPlus', type: 'products' },
                { label: 'Discussion Summary *', field: 'discussion_summary', placeholder: 'Summarizing details...', type: 'textarea' },
                { label: 'HCP Feedback *', field: 'feedback', placeholder: 'e.g. Positive', type: 'text' },
                { label: 'Followup Date', field: 'followup_date', placeholder: 'e.g. Next Tuesday', type: 'text' },
                { label: 'Additional Notes', field: 'notes', placeholder: 'Add note details...', type: 'textarea' }
              ].map((cfg) => {
                const rawVal = extractedFields[cfg.field];
                // Handle products array/comma string representation
                const valStr = cfg.type === 'products' 
                  ? (Array.isArray(rawVal) ? rawVal.join(', ') : (rawVal || ''))
                  : (rawVal || '');
                  
                const confidence = confidenceScores[cfg.field] || 0.0;
                const level = getConfidenceLevel(confidence);

                return (
                  <div key={cfg.field} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem',
                    backgroundColor: '#FAFBFD',
                    border: '1px solid #F1F5F9',
                    borderRadius: '0.75rem',
                    padding: '0.75rem 1rem'
                  }}>
                    <div className="flex justify-between items-center">
                      <span className="form-label" style={{ margin: 0, fontSize: '0.75rem' }}>{cfg.label}</span>
                      
                      {/* Confidence Score tag */}
                      <div className="flex items-center gap-1.5">
                        <span style={{ fontSize: '0.65rem', color: level.color, fontWeight: 700 }}>
                          {level.label} ({Math.round(confidence * 100)}%)
                        </span>
                        <div className="confidence-bar-container">
                          <div className={`confidence-bar ${level.bg}`} style={{ width: `${confidence * 100}%` }} />
                        </div>
                      </div>
                    </div>

                    {cfg.type === 'textarea' ? (
                      <textarea
                        rows="2"
                        className="form-textarea"
                        style={{ border: 'none', padding: 0, backgroundColor: 'transparent', resize: 'none', fontSize: '0.8rem', minHeight: '40px' }}
                        value={valStr}
                        onChange={(e) => dispatch(updateExtractedField({ field: cfg.field, value: e.target.value }))}
                        placeholder={cfg.placeholder}
                      />
                    ) : (
                      <input
                        type="text"
                        className="form-input"
                        style={{ border: 'none', padding: 0, backgroundColor: 'transparent', fontSize: '0.8rem', height: 'auto' }}
                        value={valStr}
                        onChange={(e) => {
                          const val = cfg.type === 'products' ? e.target.value.split(',').map(s=>s.trim()) : e.target.value;
                          dispatch(updateExtractedField({ field: cfg.field, value: val }));
                        }}
                        placeholder={cfg.placeholder}
                      />
                    )}
                  </div>
                );
              })}

              {/* Sample requested checkbox */}
              <div className="flex items-center gap-2" style={{ padding: '0.5rem 1rem' }}>
                <input
                  type="checkbox"
                  id="ai-samples"
                  checked={extractedFields.sample_requested || false}
                  onChange={(e) => dispatch(updateExtractedField({ field: 'sample_requested', value: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                />
                <label htmlFor="ai-samples" className="form-label" style={{ margin: 0, userSelect: 'none', fontSize: '0.8rem' }}>
                  HCP requested sample packages
                </label>
              </div>
            </div>

            {/* Validation & Save Section */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.25rem', marginTop: '1.25rem' }}>
              {missingFields.length > 0 ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'start',
                  gap: '0.5rem',
                  backgroundColor: 'rgba(245, 158, 11, 0.08)',
                  border: '1px solid rgba(245, 158, 11, 0.2)',
                  borderRadius: '0.75rem',
                  padding: '0.75rem 1rem',
                  marginBottom: '1rem',
                  fontSize: '0.75rem',
                  color: '#D97706'
                }}>
                  <AlertCircle className="w-4 h-4 flex-shrink-0" style={{ marginTop: '0.125rem' }} />
                  <div>
                    <span style={{ fontWeight: 700 }}>Awaiting Details: </span>
                    <span>The AI agent requires further descriptions for: <strong>{missingFields.map(f => f.replace('_', ' ')).join(', ')}</strong></span>
                  </div>
                </div>
              ) : (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  backgroundColor: 'rgba(16, 185, 129, 0.08)',
                  border: '1px solid rgba(16, 185, 129, 0.2)',
                  borderRadius: '0.75rem',
                  padding: '0.75rem 1rem',
                  marginBottom: '1rem',
                  fontSize: '0.75rem',
                  color: '#059669'
                }}>
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span>Validation check complete. You can now save the session.</span>
                </div>
              )}

              <button
                onClick={handleSaveExtractedFields}
                className="btn btn-primary w-full"
                disabled={missingFields.length > 0 || formSaving}
                style={{ padding: '0.75rem' }}
              >
                {formSaving ? 'Saving session...' : 'Confirm & Save Interaction'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
