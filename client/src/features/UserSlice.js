
import {createSlice,createAsyncThunk} from '@reduxjs/toolkit';
import axios from 'axios';

axios.interceptors.request.use((config)=>{
    const token=localStorage.getItem("token");
    if(token)
        config.headers.Authorization="Bearer "+token;
    return config;
});

export const login=createAsyncThunk("user/login",async(udata,{rejectWithValue})=>{
    try{
        const response=await axios.post("http://localhost:3003/login",udata);
        if(response.data.user)
            return response.data;
        else
            return rejectWithValue(response?.data?.message||"Invalid email or password");
    }
    catch(error){
        return rejectWithValue(error.response?.data?.message||"Invalid email or password");
    }
});

export const adminLogin=createAsyncThunk("user/adminLogin",async(udata,{rejectWithValue})=>{
    try{
        const response=await axios.post("http://localhost:3003/admin/login",udata);
        if(response.data.user)
            return response.data;
        else
            return rejectWithValue(response?.data?.message||"Invalid email or password");
    }
    catch(error){
        return rejectWithValue(error.response?.data?.message||"Invalid email or password");
    }
});

export const register=createAsyncThunk("user/register",async(udata,{rejectWithValue})=>{
    try{
        const response=await axios.post("http://localhost:3003/register",udata);
        if(response.data)
            return response.data;
        else
            return rejectWithValue(response?.data?.message||"Error in Registration");
    }
    catch(error){
        return rejectWithValue(error.response?.data?.message||"Error in Registration");
    }
});

export const forgotPassword=createAsyncThunk("user/forgotPassword",async(udata,{rejectWithValue})=>{
    try{
        const response=await axios.post("http://localhost:3003/forgot-password",udata);
        if(response.data && response.data.success)
            return response.data;
        else
            return rejectWithValue(response?.data?.message||"Error in sending reset link");
    }
    catch(error){
        return rejectWithValue(error.response?.data?.message||"Error in sending reset link");
    }
});

export const resetPassword=createAsyncThunk("user/resetPassword",async(udata,{rejectWithValue})=>{
    try{
        const response=await axios.post("http://localhost:3003/reset-password",udata);
        if(response.data && response.data.success)
            return response.data;
        else
            return rejectWithValue(response?.data?.message||"Error in resetting password");
    }
    catch(error){
        return rejectWithValue(error.response?.data?.message||"Error in resetting password");
    }
});

const loadUser=()=>{
    try{
        return JSON.parse(localStorage.getItem("user"))||{};
    }
    catch{
        return {};
    }
}

const initialState={
    user:loadUser(),
    token:localStorage.getItem("token")||"",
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
            state.isLoading=false;
            state.isSucess=false;
            state.isError=false;
            state.message="";
        },
        logout:(state)=>{
            state.user={};
            state.token="";
            state.isLoading=false;
            state.isSucess=false;
            state.isError=false;
            state.message="";
            localStorage.removeItem("token");
            localStorage.removeItem("user");
        }
    },
    extraReducers:(builder)=>{
        builder.addCase(login.pending,(state)=>{
            state.isLoading=true;
        })
        .addCase(login.fulfilled,(state,action)=>{
            state.isLoading=false;
            state.user=action.payload.user;
            state.token=action.payload.token;
            state.message=action.payload.message;
            state.isSucess=true;
            localStorage.setItem("token",action.payload.token);
            localStorage.setItem("user",JSON.stringify(action.payload.user));
        })
        .addCase(login.rejected,(state,action)=>{
            state.isLoading=false;
            state.isError=true;
            state.message=action.payload;
        })
        .addCase(adminLogin.pending,(state)=>{
            state.isLoading=true;
            state.isError=false;
            state.isSucess=false;
            state.message="";
        })
        .addCase(adminLogin.fulfilled,(state,action)=>{
            state.isLoading=false;
            state.user=action.payload.user;
            state.token=action.payload.token;
            state.message=action.payload.message;
            state.isSucess=true;
            localStorage.setItem("token",action.payload.token);
            localStorage.setItem("user",JSON.stringify(action.payload.user));
        })
        .addCase(adminLogin.rejected,(state,action)=>{
            state.isLoading=false;
            state.isError=true;
            state.message=action.payload;
        })
        .addCase(register.pending,(state)=>{
            state.isLoading=true;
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

export const {resetStatus,logout}=UserSlice.actions;
export default UserSlice.reducer;
