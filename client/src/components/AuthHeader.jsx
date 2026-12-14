import logo from '../assets/logo.svg';

const AuthHeader=()=>{
    return(
        <header className='reg-header'>
            <img src={logo} alt="BeyondBuy" className='reg-logo'/>
            <span className='reg-brand'>BeyondBuy</span>
        </header>
    )
}
export default AuthHeader;
