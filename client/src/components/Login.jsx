import { useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {Alert, Button, Col, Container, FormGroup, Label, Row, Spinner} from 'reactstrap';
import { FaExclamationCircle, FaCheckCircle, FaArrowRight, FaShieldAlt, FaEye, FaEyeSlash } from 'react-icons/fa';
import { LoginValidation } from '../validations/LoginValidation';
import AuthHeader from './AuthHeader';
import AuthIntro from './AuthIntro';
import AuthFooter from './AuthFooter';
import { useSelector,useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { login,resetStatus } from '../features/UserSlice';

const Login = () => {
    const {isLoading,isError,isSucess,message}=useSelector((state)=>state.user);
    const dispatch=useDispatch();
    const navigate=useNavigate();
    const [showPass,setShowPass]=useState(false);
    const rememberedEmail=localStorage.getItem("rememberedEmail")||"";

    const handleLogin=async(values,{resetForm})=>{
        dispatch(resetStatus());
        const {email,password,remember}=values;
        const result=await dispatch(login({email,password}));
        if(login.fulfilled.match(result)){
            if(remember)
                localStorage.setItem("rememberedEmail",email);
            else
                localStorage.removeItem("rememberedEmail");
            resetForm();
            navigate(result.payload.user.role==="admin"?"/admin/dashboard":"/home",{replace:true});
        }
    }

    return (
        <div className='registration-page'>

            <AuthHeader/>

            <Container className='reg-main'>
                <Row className='justify-content-center'>

                    <Col xs='12' lg='4' className='reg-intro'>
                        <AuthIntro label='Sign in'/>
                    </Col>

                    <Col xs='12' lg='8'>
                        <div className='registration-box'>
                            <h2 className='mb-1'>Welcome back</h2>
                            <p className='reg-sub'>Sign in to your personal BeyondBuy workspace.</p>

                            <Formik
                                initialValues={{ email:rememberedEmail,password:'',remember:rememberedEmail!==""}}
                                validationSchema={LoginValidation}
                                onSubmit={handleLogin}
                            >
                                {({errors,touched})=>{
                                    const fieldClass=(name)=>"form-control"+((touched[name] && errors[name]) || isError?" field-error":"");
                                    return(
                                <Form noValidate>
                                    {isSucess && (
                                        <Alert color="success" className='form-banner form-banner-success'>
                                            <FaCheckCircle className='banner-icon'/>
                                            <div>
                                                <strong>Account created</strong>
                                                <p>You can now sign in with your email and password.</p>
                                            </div>
                                        </Alert>
                                    )}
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
                                        <Label for="email">Email address</Label>
                                        <Field name="email" id="email" type="email" placeholder="Enter your email" className={fieldClass("email")} />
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

                                    <div className='login-options'>
                                        <FormGroup check className='remember-check mb-0'>
                                            <Field name="remember" id="remember" type="checkbox" className="form-check-input" />
                                            <Label for="remember" check>Remember me</Label>
                                        </FormGroup>
                                        <Link to="/forgot-password" className='forgot-link' onClick={()=>dispatch(resetStatus())}>Forgot password?</Link>
                                    </div>

                                    <Button type='submit' className='btn-register' disabled={isLoading}>
                                        {isLoading?(<>
                                        <Spinner size="sm" className='me-2'>Signing in...</Spinner>Signing in
                                        </>):(<><FaArrowRight className='btn-icon'/>Sign in</>)}
                                    </Button>
                                </Form>
                                )}}
                            </Formik>

                            <p className='reg-signin'>
                                New to BeyondBuy? <Link to="/register" className='neutral-link' onClick={()=>dispatch(resetStatus())}>Create an account</Link>
                            </p>

                            <div className='admin-section'>
                                <p className='admin-title'>Managing the platform?</p>
                                {/* admin sign-in is a separate route */}
                                <Link to="/admin/login" className='btn-admin'><FaShieldAlt /> Administrator sign in</Link>
                                <p className='reg-caption mt-2'>Administrator access uses a separate sign-in route.</p>
                            </div>
                        </div>
                    </Col>

                </Row>
            </Container>

            <AuthFooter/>

        </div>
    );
};

export default Login;
