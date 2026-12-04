import { Formik, Form, Field, ErrorMessage } from 'formik';
import {Alert, Button, Col, Container, FormGroup, Label, Row, Spinner} from 'reactstrap';
import { FaExclamationCircle } from 'react-icons/fa';
import { RegistrationValidation } from '../validations/RegistrationValidation';
import AuthHeader from './AuthHeader';
import AuthIntro from './AuthIntro';
import AuthFooter from './AuthFooter';
import { useSelector,useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { register,resetStatus } from '../features/UserSlice';

const numWords=['zero','one','two','three','four','five','six'];

const Registration = () => {
    const {isLoading,isError,message}=useSelector((state)=>state.user);
    const dispatch=useDispatch();
    const navigate=useNavigate();

    const handleRegister=async(values,{resetForm})=>{
        dispatch(resetStatus());
        const {fname,lname,email,password}=values;
        const result=await dispatch(register({fname,lname,email,password}));
        if(register.fulfilled.match(result)){
            resetForm();
            navigate("/",{replace:true});
        }
    }

    return (
        <div className='registration-page'>

            <AuthHeader/>

            <Container className='reg-main'>
                <Row className='justify-content-center'>

                    <Col xs='12' lg='4' className='reg-intro'>
                        <AuthIntro label='Register'/>
                    </Col>

                    <Col xs='12' lg='8'>
                        <div className='registration-box'>
                            <h2 className='mb-1'>Create your account</h2>
                            <p className='reg-sub'>A simpler way to look after your purchases.</p>

                            <Formik
                                initialValues={{ fname:'',lname:'',email:'',password:'',cpassword:'',terms:false}}
                                validationSchema={RegistrationValidation}
                                onSubmit={handleRegister}
                            >
                                {({errors,touched,submitCount})=>{
                                    const fieldClass=(name)=>"form-control"+(touched[name] && errors[name]?" field-error":"");
                                    const errCount=Object.keys(errors).length;
                                    return(
                                <Form noValidate>
                                    <Row>
                                        <Col xs='12' md='6'>
                                            <FormGroup>
                                                <Label for="fname">First name *</Label>
                                                <Field name="fname" id="fname" type="text" placeholder="Enter your first name" className={fieldClass("fname")} />
                                                <ErrorMessage name="fname" component="p" className="error-text"/>
                                            </FormGroup>
                                        </Col>
                                        <Col xs='12' md='6'>
                                            <FormGroup>
                                                <Label for="lname">Last name *</Label>
                                                <Field name="lname" id="lname" type="text" placeholder="Enter your last name" className={fieldClass("lname")} />
                                                <ErrorMessage name="lname" component="p" className="error-text"/>
                                            </FormGroup>
                                        </Col>
                                    </Row>

                                    <FormGroup>
                                        <Label for="email">Email address *</Label>
                                        <Field name="email" id="email" type="email" placeholder="Enter your email" className={fieldClass("email")} />
                                        <ErrorMessage name="email" component="p" className="error-text"/>
                                    </FormGroup>

                                    <Row>
                                        <Col xs='12' md='6'>
                                            <FormGroup>
                                                <Label for="password">Password *</Label>
                                                <Field name="password" id="password" type="password" placeholder="Enter your password" className={fieldClass("password")} />
                                                <ErrorMessage name="password" component="p" className="error-text"/>
                                            </FormGroup>
                                        </Col>
                                        <Col xs='12' md='6'>
                                            <FormGroup>
                                                <Label for="cpassword">Confirm password *</Label>
                                                <Field name="cpassword" id="cpassword" type="password" placeholder="Confirm your password" className={fieldClass("cpassword")} />
                                                <ErrorMessage name="cpassword" component="p" className="error-text"/>
                                            </FormGroup>
                                        </Col>
                                    </Row>

                                    <p className='password-hint'>Password requirements: 12+ characters, including a number and a symbol.</p>

                                    <FormGroup check className='terms-check'>
                                        <Field name="terms" id="terms" type="checkbox" className="form-check-input" />
                                        <Label for="terms" check>
                                            I agree to the <a href="#terms">Terms of use</a> and <a href="#privacy">Privacy policy</a>.
                                        </Label>
                                        <ErrorMessage name="terms" component="p" className="error-text"/>
                                    </FormGroup>

                                    {submitCount>0 && errCount>0 && (
                                        <Alert color="danger" className='form-banner'>
                                            <FaExclamationCircle className='banner-icon'/>
                                            <div>
                                                <strong>Please check the highlighted fields</strong>
                                                <p>Your account has not been created. Fix the {numWords[errCount]} field{errCount>1?"s":""} above to continue.</p>
                                            </div>
                                        </Alert>
                                    )}
                                    {isError && (
                                        <Alert color="danger" className='form-banner'>
                                            <FaExclamationCircle className='banner-icon'/>
                                            <div>
                                                <strong>We couldn't create your account</strong>
                                                <p>{message}</p>
                                            </div>
                                        </Alert>
                                    )}

                                    <Button type='submit' className='btn-register' disabled={isLoading}>
                                        {isLoading?(<>
                                        <Spinner size="sm" className='me-2'>Creating...</Spinner>Creating account
                                        </>):("Create account")}
                                    </Button>
                                </Form>
                                )}}
                            </Formik>

                            <p className='reg-signin'>
                                Already have an account? <Link to="/" onClick={()=>dispatch(resetStatus())}>Sign in</Link>
                            </p>
                        </div>
                    </Col>

                </Row>
            </Container>

            <AuthFooter/>

        </div>
    );
};

export default Registration;
