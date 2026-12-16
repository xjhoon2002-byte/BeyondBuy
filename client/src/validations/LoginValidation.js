import * as yup from 'yup';

export const LoginValidation = yup.object().shape({
    email: yup.string().required("Enter your email address.").email("Enter a valid email address, such as alex@example.com."),
    password: yup.string().required("Enter your password.")
});
 
