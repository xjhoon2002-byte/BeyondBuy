import { useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {Alert, Button, Col, Container, FormGroup, Label, Row, Spinner} from 'reactstrap';
import { FaExclamationCircle, FaShieldAlt, FaEye, FaEyeSlash } from 'react-icons/fa';
import { LoginValidation } from '../validations/LoginValidation';
import AuthHeader from './AuthHeader';
import AuthIntro from './AuthIntro';
import AuthFooter from './AuthFooter';
import { useSelector,useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { adminLogin,resetStatus } from '../features/UserSlice';

const AdminLogin = () => {
    const {isLoading,isError,message}=useSelector((state)=>state.user);
    const dispatch=useDispatch();
    const navigate=useNavigate();
    const [showPass,setShowPass]=useState(false);

    const handleAdminLogin=async(values,{resetForm})=>{
        dispatch(resetStatus());
        const {email,password}=values;
        const result=await dispatch(adminLogin({email,password}));
        if(adminLogin.fulfilled.match(result)){
            resetForm();
            navigate("/admin/dashboard",{replace:true});
        }
    }

    return (
        <div className='registration-page'>

            <AuthHeader/>

            <Container className='reg-main'>
                <Row className='justify-content-center'>

                    <Col xs='12' lg='4' className='reg-intro'>
                        <AuthIntro label='Admin sign in'/>
                    </Col>

                    <Col xs='12' lg='8'>
                        <div className='registration-box'>
                            <h2 className='mb-1'>Administrator sign in</h2>
                            <p className='reg-sub'>Sign in with an administrator account to manage BeyondBuy.</p>

                            <Formik
                                initialValues={{ email:'',password:''}}
                                validationSchema={LoginValidation}
                                onSubmit={handleAdminLogin}
                            >
                                {({errors,touched})=>{
                                    const fieldClass=(name)=>"form-control"+((touched[name] && errors[name]) || isError?" field-error":"");
                                    return(
                                <Form noValidate>
                                    {isError && (
                                        <Alert color="danger" className='form-banner'>
                                            <FaExclamationCircle className='banner-icon'/>
                                            <div>
                                                <strong>We couldn't sign you in</strong>
                                                <p>{message}</p>
                                            </div>
                                        </Alert>
                                    )}

                                    <FormGroup>
                                        <Label for="email">Administrator email</Label>
                                        <Field name="email" id="email" type="email" placeholder="Enter your admin email" className={fieldClass("email")} />
                                        <ErrorMessage name="email" component="p" className="error-text"/>
                                    </FormGroup>

                                    <FormGroup>
                                        <Label for="password">Password</Label>
                                        <div className='password-field'>
                                            <Field name="password" id="password" type={showPass?"text":"password"} placeholder="Enter your password" className={fieldClass("password")} />
                                            <button type="button" className='password-toggle' aria-label={showPass?"Hide password":"Show password"} onClick={()=>setShowPass(!showPass)}>
                                                {showPass?<FaEyeSlash/>:<FaEye/>}
                                            </button>
                                        </div>
                                        <ErrorMessage name="password" component="p" className="error-text"/>
                                    </FormGroup>

                                    <Button type='submit' className='btn-register' disabled={isLoading}>
                                        {isLoading?(<>
                                        <Spinner size="sm" className='me-2'>Signing in...</Spinner>Signing in
                                        </>):(<><FaShieldAlt className='btn-icon'/>Sign in as administrator</>)}
                                    </Button>
                                </Form>
                                )}}
                            </Formik>

                            <p className='reg-signin'>
                                Not an administrator? <Link to="/" className='neutral-link' onClick={()=>dispatch(resetStatus())}>User sign in</Link>
                            </p>

                            <p className='reg-caption'>Administrator accounts are created by the system owner. There is no public admin registration.</p>
                        </div>
                    </Col>

                </Row>
            </Container>

            <AuthFooter/>

        </div>
    );
};

export default AdminLogin;
