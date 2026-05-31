import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  activeVideo: null,
};

const videoSlice = createSlice({
  name: "video",
  initialState,
  reducers: {
    setActiveVideo: (state, action) => {
      state.activeVideo = action.payload;
    },
    clearActiveVideo: (state) => {
      state.activeVideo = null;
    },
  },
});

export const { setActiveVideo, clearActiveVideo } = videoSlice.actions;
export default videoSlice.reducer;
