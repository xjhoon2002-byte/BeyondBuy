
import './App.css'
import 'bootstrap/dist/css/bootstrap.min.css';
import Login from './components/Login'
import Home from './components/Home'
import Registration from './components/Registration'
import ForgotPass from './components/ForgotPass'
import ResetPass from './components/ResetPass'
import AdminLogin from './components/AdminLogin'
import AdminDashboard from './components/AdminDashboard'
import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom'
import { useSelector } from 'react-redux'

function App() {
  const user=useSelector((state)=>state.user.user);
  const token=useSelector((state)=>state.user.token);
  const email=user.email;
  const isLoggedIn=!!email && !!token;
  const isAdmin=isLoggedIn && user.role==="admin";
  const landing=isAdmin?"/admin/dashboard":"/home";
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={isLoggedIn?<Navigate to={landing} replace/>:<Login/>}/>
        <Route path="/home" element={isLoggedIn?<Home/>:<Navigate to="/" replace/>}/>
        <Route path="/register" element={<Registration/>}/>
        <Route path="/forgot-password" element={<ForgotPass/>}/>
        <Route path="/reset-password" element={<ResetPass/>}/>
        <Route path="/admin/login" element={isAdmin?<Navigate to="/admin/dashboard" replace/>:<AdminLogin/>}/>
        <Route path="/admin/dashboard" element={isAdmin?<AdminDashboard/>:<Navigate to="/admin/login" replace/>}/>
        <Route path="*" element={<Navigate to={isLoggedIn?landing:"/"} replace/>}/>
      </Routes>
    </BrowserRouter>
  )
}
export default App
