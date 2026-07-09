import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  list: [],
  selectedHcp: null,
  loading: false,
  error: null,
};

const hcpSlice = createSlice({
  name: 'hcp',
  initialState,
  reducers: {
    fetchHcpStart(state) {
      state.loading = true;
      state.error = null;
    },
    fetchHcpSuccess(state, action) {
      state.loading = false;
      state.list = action.payload;
    },
    fetchHcpFailure(state, action) {
      state.loading = false;
      state.error = action.payload;
    },
    setSelectedHcp(state, action) {
      state.selectedHcp = action.payload;
    },
    addHcpSuccess(state, action) {
      state.list.unshift(action.payload);
    }
  },
});

export const { fetchHcpStart, fetchHcpSuccess, fetchHcpFailure, setSelectedHcp, addHcpSuccess } = hcpSlice.actions;
export default hcpSlice.reducer;
