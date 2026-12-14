
import * as Yup from 'yup';

export const ResetPassValidation=Yup.object({
    password:Yup.string()
        .required('Password is required')
        .min(12,'Password must be at least 12 characters')
        .matches(/[0-9]/,'Password must include a number')
        .matches(/[^A-Za-z0-9\s]/,'Password must include a symbol'),

    cpassword:Yup.string()
        .required('Confirm password is required')
        .oneOf([Yup.ref('password')],'Passwords must match')
});
