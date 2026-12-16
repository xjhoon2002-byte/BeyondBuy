
import { useState,useEffect } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {Alert, Button, Col, Container, FormGroup, Label, Row, Spinner} from 'reactstrap';
import { FaExclamationCircle, FaCheckCircle } from 'react-icons/fa';
import { ResetPassValidation } from '../validations/ResetPassValidation';
import AuthHeader from './AuthHeader';
import AuthIntro from './AuthIntro';
import AuthFooter from './AuthFooter';
import { useSelector,useDispatch } from 'react-redux';
import { useSearchParams, Link } from 'react-router-dom';
import { resetPassword,resetStatus } from '../features/UserSlice';

const ResetPass = () => {
    const {isLoading,isError,message}=useSelector((state)=>state.user);
    const dispatch=useDispatch();
    const [searchParams]=useSearchParams();
    const rawToken=searchParams.get("token");
    const token=rawToken && /^[a-f0-9]{64}$/.test(rawToken) ? rawToken : null;
    const [isReset,setIsReset]=useState(false);

    useEffect(()=>{
        dispatch(resetStatus());
    },[dispatch]);

    const handleResetPass=async(values,{resetForm})=>{
        dispatch(resetStatus());
        const {password}=values;
        const result=await dispatch(resetPassword({token,password}));

        if(resetPassword.fulfilled.match(result)){
            resetForm();
            setIsReset(true);
        }
    }

    return (
        <div className='registration-page'>

            <AuthHeader/>

            <Container className='reg-main'>
                <Row className='justify-content-center'>

                    <Col xs='12' lg='4' className='reg-intro'>
                        <AuthIntro label='Reset password'/>
                    </Col>

                    <Col xs='12' lg='8'>
                        <div className='registration-box'>
                            <h2 className='mb-1'>Reset your password</h2>
                            <p className='reg-sub'>Create a new password for your BeyondBuy account.</p>

                            {isReset && (
                                <Alert color="success" className='form-banner form-banner-success'>
                                    <FaCheckCircle className='banner-icon'/>
                                    <div>
                                        <strong>Password reset successfully</strong>
                                        <p>You can now sign in with your new password.</p>
                                    </div>
                                </Alert>
                            )}

                            {!token && (
                                <Alert color="danger" className='form-banner'>
                                    <FaExclamationCircle className='banner-icon'/>
                                    <div>
                                        <strong>Invalid reset link</strong>
                                        <p>Please request a new password reset link.</p>
                                        <Link to="/forgot-password" className='forgot-link' onClick={()=>dispatch(resetStatus())}>Request a new link</Link>
                                    </div>
                                </Alert>
                            )}

                            {token && !isReset && (
                                <Formik
                                    initialValues={{password:'',cpassword:''}}
                                    validationSchema={ResetPassValidation}
                                    onSubmit={handleResetPass}
                                >
                                    {({errors,touched})=>{
                                        const fieldClass=(name)=>"form-control"+(touched[name] && errors[name]?" field-error":"");

                                        return(
                                            <Form noValidate>

                                                <FormGroup>
                                                    <Label for="password">New password *</Label>
                                                    <Field name="password" id="password" type="password" placeholder="Enter your new password" className={fieldClass("password")} autoComplete="new-password"/>
                                                    <ErrorMessage name="password" component="p" className="error-text"/>
                                                </FormGroup>

                                                <FormGroup>
                                                    <Label for="cpassword">Confirm password *</Label>
                                                    <Field name="cpassword" id="cpassword" type="password" placeholder="Confirm your new password" className={fieldClass("cpassword")} autoComplete="new-password"/>
                                                    <ErrorMessage name="cpassword" component="p" className="error-text"/>
                                                </FormGroup>

                                                <p className='password-hint'>Password requirements: 12+ characters, including a number and a symbol.</p>

                                                {isError && (
                                                    <Alert color="danger" className='form-banner'>
                                                        <FaExclamationCircle className='banner-icon'/>
                                                        <div>
                                                            <strong>We couldn't reset your password</strong>
                                                            <p>{message}</p>
                                                            <Link to="/forgot-password" className='forgot-link' onClick={()=>dispatch(resetStatus())}>Request a new link</Link>
                                                        </div>
                                                    </Alert>
                                                )}

                                                <Button type='submit' className='btn-register' disabled={isLoading}>
                                                    {isLoading?(<>
                                                        <Spinner size="sm" className='me-2'>Resetting...</Spinner>Resetting password
                                                    </>):("Reset password")}
                                                </Button>

                                            </Form>
                                        )
                                    }}
                                </Formik>
                            )}

                            <p className='reg-signin'>
                                <Link to="/" className='neutral-link' onClick={()=>dispatch(resetStatus())}>Back to sign in</Link>
                            </p>

                        </div>
                    </Col>

                </Row>
            </Container>

            <AuthFooter/>

        </div>
    );
};

export default ResetPass;
