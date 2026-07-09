import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import hcpReducer from './slices/hcpSlice';
import chatReducer from './slices/chatSlice';
import formReducer from './slices/formSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    hcp: hcpReducer,
    chat: chatReducer,
    form: formReducer,
  },
});
