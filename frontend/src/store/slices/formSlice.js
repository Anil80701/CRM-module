import { createSlice } from '@reduxjs/toolkit';

const initialFormData = {
  hcp_id: '',
  doctor_name: '',
  hospital: '',
  meeting_date: '',
  products: '',
  discussion_summary: '',
  feedback: '',
  sample_requested: false,
  followup_date: '',
  notes: ''
};

const initialState = {
  formData: initialFormData,
  loading: false,
  error: null,
  success: false
};

const formSlice = createSlice({
  name: 'form',
  initialState,
  reducers: {
    updateFormField(state, action) {
      const { field, value } = action.payload;
      state.formData[field] = value;
    },
    setFormData(state, action) {
      state.formData = { ...state.formData, ...action.payload };
    },
    clearForm(state) {
      state.formData = initialFormData;
      state.loading = false;
      state.error = null;
      state.success = false;
    },
    saveFormStart(state) {
      state.loading = true;
      state.error = null;
      state.success = false;
    },
    saveFormSuccess(state) {
      state.loading = false;
      state.success = true;
      state.formData = initialFormData; // reset
    },
    saveFormFailure(state, action) {
      state.loading = false;
      state.error = action.payload;
      state.success = false;
    }
  },
});

export const { updateFormField, setFormData, clearForm, saveFormStart, saveFormSuccess, saveFormFailure } = formSlice.actions;
export default formSlice.reducer;
