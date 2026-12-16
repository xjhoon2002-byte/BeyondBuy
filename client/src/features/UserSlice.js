
import {createSlice,createAsyncThunk} from '@reduxjs/toolkit';
import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3003', timeout: 45000 });

export const login=createAsyncThunk("user/login",async(udata,{rejectWithValue})=>{
    try{
        const response=await api.post("/login",udata);
        if(response.data.user)
            return response.data;
        else
            return rejectWithValue(response?.data?.message||"Invalid email or password");
    }
    catch(error){
        return rejectWithValue(error.response?.data?.message||(!error.response ? "Cannot reach the server. Check that it is running." : null)||"Invalid email or password");
    }
});

export const register=createAsyncThunk("user/register",async(udata,{rejectWithValue})=>{
    try{
        const response=await api.post("/register",udata);
        if(response.data)
            return response.data;
        else
            return rejectWithValue(response?.data?.message||"Error in Registration");
    }
    catch(error){
        return rejectWithValue(error.response?.data?.message||(!error.response ? "Cannot reach the server. Check that it is running." : null)||"Error in Registration");
    }
});

export const forgotPassword=createAsyncThunk("user/forgotPassword",async(udata,{rejectWithValue})=>{
    try{
        const response=await api.post("/forgot-password",udata);
        if(response.data && response.data.success)
            return response.data;
        else
            return rejectWithValue(response?.data?.message||"Error in sending reset link");
    }
    catch(error){
        return rejectWithValue(error.response?.data?.message||(!error.response ? "Cannot reach the server. Check that it is running." : null)||"Error in sending reset link");
    }
});

export const resetPassword=createAsyncThunk("user/resetPassword",async(udata,{rejectWithValue})=>{
    try{
        const response=await api.post("/reset-password",udata);
        if(response.data && response.data.success)
            return response.data;
        else
            return rejectWithValue(response?.data?.message||"Error in resetting password");
    }
    catch(error){
        return rejectWithValue(error.response?.data?.message||(!error.response ? "Cannot reach the server. Check that it is running." : null)||"Error in resetting password");
    }
});

const initialState={
    user:{},
    isLoading:false,
    isSucess:false,
    isError:false,
    message:""
}

export const UserSlice=createSlice({
    name:"user",
    initialState,
    reducers:{
        resetStatus:(state)=>{
            state.user={};
            state.isLoading=false;
            state.isSucess=false;
            state.isError=false;
            state.message="";
        }
    },
    extraReducers:(builder)=>{
        builder.addCase(login.pending,(state)=>{
            state.isLoading=true;
            state.isError=false;
            state.isSucess=false;
            state.message="";
        })
        .addCase(login.fulfilled,(state,action)=>{
            state.isLoading=false;
            state.user=action.payload.user;
            state.message=action.payload.message;
            state.isSucess=true;
        })
        .addCase(login.rejected,(state,action)=>{
            state.isLoading=false;
            state.isError=true;
            state.message=action.payload;
        })
        .addCase(register.pending,(state)=>{
            state.isLoading=true;
            state.isError=false;
            state.isSucess=false;
            state.message="";
        })
        .addCase(register.fulfilled,(state,action)=>{
            state.isLoading=false;
            state.message=action.payload.message;
            state.isSucess=true;
        })
        .addCase(register.rejected,(state,action)=>{
            state.isLoading=false;
            state.isError=true;
            state.message=action.payload;
        })
        .addCase(forgotPassword.pending,(state)=>{
            state.isLoading=true;
            state.isError=false;
            state.isSucess=false;
            state.message="";
        })
        .addCase(forgotPassword.fulfilled,(state,action)=>{
            state.isLoading=false;
            state.message=action.payload.message;
            state.isSucess=true;
        })
        .addCase(forgotPassword.rejected,(state,action)=>{
            state.isLoading=false;
            state.isError=true;
            state.message=action.payload;
        })
        .addCase(resetPassword.pending,(state)=>{
            state.isLoading=true;
            state.isError=false;
            state.isSucess=false;
            state.message="";
        })
        .addCase(resetPassword.fulfilled,(state,action)=>{
            state.isLoading=false;
            state.message=action.payload.message;
            state.isSucess=true;
        })
        .addCase(resetPassword.rejected,(state,action)=>{
            state.isLoading=false;
            state.isError=true;
            state.message=action.payload;
        })
    }
});

export const {resetStatus}=UserSlice.actions;
export default UserSlice.reducer;
