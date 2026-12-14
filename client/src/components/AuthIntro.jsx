import { FaShieldAlt, FaRegCopy, FaWrench } from 'react-icons/fa';

const AuthIntro=({label})=>{
    return(
        <>
            <p className='reg-eyebrow'>A / Account access · {label}</p>
            <h1 className='reg-tagline'>A little care.<br/>A longer life.</h1>
            <p className='reg-lead'>Keep track of what you own, what's covered, and what needs attention next.</p>
            <ul className='reg-points'>
                <li><FaShieldAlt /> Know your warranty</li>
                <li><FaRegCopy /> Keep every document</li>
                <li><FaWrench /> Remember the next service</li>
            </ul>
            <p className='reg-caption'>Digital warranty &amp; after-sales care</p>
        </>
    )
}
export default AuthIntro;
