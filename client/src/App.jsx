import './App.css'
import 'bootstrap/dist/css/bootstrap.min.css';
import Login from './components/Login'
import Home from './components/Home'
import Registration from './components/Registration'
import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom'
import { useSelector } from 'react-redux'

function App() {
  const email=useSelector((state)=>state.user.user.email);
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={email?<Navigate to="/home" replace/>:<Login/>}/>
        <Route path="/home" element={email?<Home/>:<Navigate to="/" replace/>}/>
        <Route path="/register" element={<Registration/>}/>
        {/* teammate: add <Route path="/forgot-password" .../> for the reset password pages here */}
        <Route path="*" element={<Navigate to={email?"/home":"/"} replace/>}/>
      </Routes>
    </BrowserRouter>
  )
}
export default App
