import { useEffect, useState } from 'react';
import { Alert, Button, Col, Container, Row, Spinner } from 'reactstrap';
import axios from 'axios';
import AuthHeader from './AuthHeader';
import { useSelector,useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout } from '../features/UserSlice';

const AdminDashboard = () => {
    const user=useSelector((state)=>state.user.user);
    const dispatch=useDispatch();
    const navigate=useNavigate();
    const [summary,setSummary]=useState(null);
    const [isLoading,setIsLoading]=useState(true);
    const [isError,setIsError]=useState(false);
    const [message,setMessage]=useState("");

    useEffect(()=>{
        const loadOverview=async()=>{
            try{
                const response=await axios.get("http://localhost:3003/admin/overview");
                setSummary(response.data);
            }
            catch(error){
                if(error.response?.status===401 || error.response?.status===403){
                    dispatch(logout());
                    navigate("/admin/login",{replace:true});
                }
                else{
                    setIsError(true);
                    setMessage(error.response?.data?.message||"Error in loading admin overview");
                }
            }
            finally{
                setIsLoading(false);
            }
        }
        loadOverview();
    },[dispatch,navigate]);

    const handleLogout=()=>{
        dispatch(logout());
        navigate("/admin/login",{replace:true});
    }

    return (
        <div className='registration-page'>
            <AuthHeader/>
            <Container className='reg-main'>
                <div className='registration-box'>
                    <h2>Admin dashboard</h2>
                    <p className='reg-sub'>You are signed in as {user.email}.</p>

                    {isLoading && (
                        <p className='reg-caption'>
                            <Spinner size="sm" className='me-2'/>Loading admin overview...
                        </p>
                    )}
                    {isError && (
                        <Alert color="danger" className='form-banner'>
                            <div>
                                <strong>We couldn't load the admin overview</strong>
                                <p>{message}</p>
                            </div>
                        </Alert>
                    )}
                    {summary && (
                        <Row className='mb-4'>
                            <Col xs='6'>
                                <div className='admin-stat-card'>
                                    <div className='admin-stat'>{summary.totalUsers}</div>
                                    <p className='reg-caption mb-0'>Registered users</p>
                                </div>
                            </Col>
                            <Col xs='6'>
                                <div className='admin-stat-card'>
                                    <div className='admin-stat'>{summary.totalAdmins}</div>
                                    <p className='reg-caption mb-0'>Administrators</p>
                                </div>
                            </Col>
                        </Row>
                    )}

                    <Button className='btn-register' onClick={handleLogout}>Sign out</Button>
                </div>
            </Container>
        </div>
    );
};

export default AdminDashboard;
