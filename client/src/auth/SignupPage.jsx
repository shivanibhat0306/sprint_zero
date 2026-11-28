import { useNavigate } from 'react-router-dom';
import { useSession } from './SessionProvider.jsx';
import AuthForm from './AuthForm.jsx';

export default function SignupPage() {
  const { signUp } = useSession();
  const navigate = useNavigate();

  return (
    <AuthForm
      title="Sign up"
      submitLabel="Sign up"
      submitTestId="signup-button"
      onSubmit={async (email, password) => {
        await signUp(email, password);
        navigate('/budget', { replace: true });
      }}
      switchText="Already have an account?"
      switchLabel="Log in"
      switchTo="/login"
      switchTestId="go-to-login"
    />
  );
}
