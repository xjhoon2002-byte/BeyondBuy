
import * as Yup from 'yup';

export const ResetPassValidation=Yup.object({
    password:Yup.string()
        .required('Password is required')
        .test("bcrypt-byte-limit", "Password must be no longer than 72 UTF-8 bytes.", value => !value || new TextEncoder().encode(value).length <= 72)
        .min(12,'Password must be at least 12 characters')
        .matches(/[0-9]/,'Password must include a number')
        .matches(/[!@#$%^&*]/,'Password must include a symbol'),

    cpassword:Yup.string()
        .required('Confirm password is required')
        .oneOf([Yup.ref('password')],'Passwords must match')
});
