import { useState, useEffect } from "react";
import { supabase } from "./shared/lib/supabaseClient";
import Login from "./shared/auth/Login";
import MainApp from "./MainApp";
import { pintarFondo } from "./shared/tema";

export default function App() {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // La pantalla de entrada solo existe en claro.
  useEffect(() => { if (!checking && !session) pintarFondo(false); }, [checking, session]);

  if (checking) return null;
  if (!session) return <Login />;
  return <MainApp session={session} />;
}
