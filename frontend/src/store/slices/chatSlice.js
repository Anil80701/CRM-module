import { createSlice } from '@reduxjs/toolkit';

const initialFields = {
  doctor_name: null,
  hospital: null,
  meeting_date: null,
  products: [],
  discussion_summary: null,
  feedback: null,
  sample_requested: false,
  followup_date: null,
  notes: null
};

const initialConfidences = {
  doctor_name: 0.0,
  hospital: 0.0,
  meeting_date: 0.0,
  products: 0.0,
  discussion_summary: 0.0,
  feedback: 0.0,
  sample_requested: 0.0,
  followup_date: 0.0,
  notes: 0.0
};

const initialState = {
  messages: [
    {
      role: 'assistant',
      content: "Hello! I'm your AI log assistant. Tell me about your HCP visit naturally, e.g., 'Met Dr. Ravi today at Apollo Hospital. We discussed CardioPlus. He requested samples and wants to meet next Tuesday.' I'll extract the details for you!"
    }
  ],
  extractedFields: initialFields,
  confidenceScores: initialConfidences,
  missingFields: ['doctor_name', 'hospital', 'meeting_date', 'discussion_summary', 'feedback'],
  isComplete: false,
  loading: false,
  error: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    sendMessageStart(state) {
      state.loading = true;
      state.error = null;
    },
    sendMessageSuccess(state, action) {
      state.loading = false;
      state.messages.push(action.payload.newMessage);
      state.messages.push({
        role: 'assistant',
        content: action.payload.reply
      });
      state.extractedFields = action.payload.extracted_fields.fields;
      state.confidenceScores = action.payload.extracted_fields.confidence_scores;
      state.missingFields = action.payload.missing_fields;
      state.isComplete = action.payload.is_complete;
    },
    sendMessageFailure(state, action) {
      state.loading = false;
      state.error = action.payload;
    },
    addManualMessage(state, action) {
      state.messages.push(action.payload);
    },
    updateExtractedField(state, action) {
      const { field, value } = action.payload;
      state.extractedFields[field] = value;
      // When user edits a field manually, mark confidence as high (1.0)
      state.confidenceScores[field] = 1.0;
      
      // Update missing fields
      const reqFields = ['doctor_name', 'hospital', 'meeting_date', 'discussion_summary', 'feedback'];
      state.missingFields = reqFields.filter(f => {
        const val = state.extractedFields[f];
        return val === null || val === "" || (Array.isArray(val) && val.length === 0);
      });
      
      state.isComplete = state.missingFields.length === 0;
    },
    resetChat(state) {
      state.messages = [
        {
          role: 'assistant',
          content: "Hello! I'm your AI log assistant. Tell me about your HCP visit naturally, e.g., 'Met Dr. Ravi today at Apollo Hospital. We discussed CardioPlus. He requested samples and wants to meet next Tuesday.' I'll extract the details for you!"
        }
      ];
      state.extractedFields = initialFields;
      state.confidenceScores = initialConfidences;
      state.missingFields = ['doctor_name', 'hospital', 'meeting_date', 'discussion_summary', 'feedback'];
      state.isComplete = false;
      state.loading = false;
      state.error = null;
    }
  },
});

export const { 
  sendMessageStart, 
  sendMessageSuccess, 
  sendMessageFailure, 
  addManualMessage,
  updateExtractedField, 
  resetChat 
} = chatSlice.actions;
export default chatSlice.reducer;
