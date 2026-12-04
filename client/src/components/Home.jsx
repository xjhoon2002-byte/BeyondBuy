import { Button, Container } from 'reactstrap';
import AuthHeader from './AuthHeader';
import { useSelector,useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { resetStatus } from '../features/UserSlice';

const Home = () => {
    const user=useSelector((state)=>state.user.user);
    const dispatch=useDispatch();
    const navigate=useNavigate();

    const handleLogout=()=>{
        dispatch(resetStatus());
        navigate("/",{replace:true});
    }

    return (
        <div className='registration-page'>
            <AuthHeader/>
            <Container className='reg-main'>
                <div className='registration-box'>
                    <h2>Welcome, {user.fname} {user.lname}</h2>
                    <p className='reg-sub'>You are signed in as {user.email}.</p>
                    <Button className='btn-register' onClick={handleLogout}>Sign out</Button>
                </div>
            </Container>
        </div>
    );
};

export default Home;
