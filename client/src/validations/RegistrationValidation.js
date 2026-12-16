import * as yup from 'yup';

export const RegistrationValidation = yup.object().shape({
    fname: yup.string().trim().required("Enter your first name."),
    lname: yup.string().trim().required("Enter your last name."),
    email: yup.string().required("Enter your email address.").email("Enter a valid email address, such as alex@example.com."),
   password: yup.string().required("Enter a password.")
    .test("bcrypt-byte-limit", "Password must be no longer than 72 UTF-8 bytes.", value => !value || new TextEncoder().encode(value).length <= 72)
        .min(12, "Use at least 12 characters.")
    .matches(/[0-9]/, "Include at least one number.")
    .matches(/[!@#$%^&*]/, "Include at least one symbol (!@#$%^&*)."),
    cpassword: yup.string().required("Confirm your password.").oneOf([yup.ref("password")], "Passwords do not match."),
    terms: yup.boolean().oneOf([true], "You must agree to the Terms of use and Privacy policy."),
});
