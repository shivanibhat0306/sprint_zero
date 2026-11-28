import { useNavigate } from 'react-router-dom';
import { useSession } from './SessionProvider.jsx';
import AuthForm from './AuthForm.jsx';

export default function LoginPage() {
  const { signIn } = useSession();
  const navigate = useNavigate();

  return (
    <AuthForm
      title="Log in"
      submitLabel="Log in"
      submitTestId="login-button"
      onSubmit={async (email, password) => {
        await signIn(email, password);
        navigate('/budget', { replace: true });
      }}
      switchText="New here?"
      switchLabel="Sign up"
      switchTo="/signup"
      switchTestId="go-to-signup"
    />
  );
}
