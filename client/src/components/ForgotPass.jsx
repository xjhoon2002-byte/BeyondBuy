
import { useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {Alert, Button, Col, Container, FormGroup, Label, Row, Spinner} from 'reactstrap';
import { FaExclamationCircle, FaCheckCircle } from 'react-icons/fa';
import { ForgotPassValidation } from '../validations/ForgotPassValidation';
import AuthHeader from './AuthHeader';
import AuthIntro from './AuthIntro';
import AuthFooter from './AuthFooter';
import { useSelector,useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { forgotPassword,resetStatus } from '../features/UserSlice';

const ForgotPass = () => {
    const {isLoading,isError,message}=useSelector((state)=>state.user);
    const dispatch=useDispatch();
    const [isSent,setIsSent]=useState(false);
    const [localMode,setLocalMode]=useState(false);

    const handleForgotPass=async(values,{resetForm})=>{
        dispatch(resetStatus());
        const {email}=values;
        const result=await dispatch(forgotPassword({email}));
        if(forgotPassword.fulfilled.match(result)){
            resetForm();
            setLocalMode(result.payload.deliveryMode === "console");
            setIsSent(true);
        }
    }

    return (
        <div className='registration-page'>

            <AuthHeader/>

            <Container className='reg-main'>
                <Row className='justify-content-center'>

                    <Col xs='12' lg='4' className='reg-intro'>
                        <AuthIntro label='Forgot password'/>
                    </Col>

                    <Col xs='12' lg='8'>
                        <div className='registration-box'>
                            <h2 className='mb-1'>Forgot your password?</h2>
                            <p className='reg-sub'>Enter your email address to request a password reset link.</p>

                            <Formik
                                initialValues={{email:''}}
                                validationSchema={ForgotPassValidation}
                                onSubmit={handleForgotPass}
                            >
                                {({errors,touched})=>{
                                    const fieldClass=(name)=>"form-control"+(touched[name] && errors[name]?" field-error":"");
                                    return(
                                <Form noValidate>

                                    {isSent && (
                                        <Alert color="success" className='form-banner form-banner-success'>
                                            <FaCheckCircle className='banner-icon'/>
                                            <div>
                                                <strong>{localMode ? "Check the server terminal" : "Check your email"}</strong>
                                                <p>{localMode ? "If an account exists, a local password reset link is printed in the server terminal. No email is sent in test mode." : "If an account exists with this email address, you will receive a password reset link."}</p>
                                            </div>
                                        </Alert>
                                    )}

                                    {isError && (
                                        <Alert color="danger" className='form-banner'>
                                            <FaExclamationCircle className='banner-icon'/>
                                            <div>
                                                <strong>We couldn't process your request</strong>
                                                <p>{message}</p>
                                            </div>
                                        </Alert>
                                    )}

                                    {!isSent && (
                                        <>
                                            <FormGroup>
                                                <Label for="email">Email address</Label>
                                                <Field name="email" id="email" type="email" placeholder="Enter your email" className={fieldClass("email")}/>
                                                <ErrorMessage name="email" component="p" className="error-text"/>
                                            </FormGroup>

                                            <Button type='submit' className='btn-register' disabled={isLoading}>
                                                {isLoading?(<>
                                                <Spinner size="sm" className='me-2'>Sending...</Spinner>Sending reset link
                                                </>):("Send reset link")}
                                            </Button>
                                        </>
                                    )}

                                </Form>
                                )}}
                            </Formik>

                            <p className='reg-signin'>
                                Remember your password? <Link to="/" className='neutral-link' onClick={()=>dispatch(resetStatus())}>Sign in</Link>
                            </p>
                        </div>
                    </Col>

                </Row>
            </Container>

            <AuthFooter/>

        </div>
    );
};

export default ForgotPass;
